// Looks at a game without playing it, in a Chrome of its own. The address has to name a moment with `at`.
//
//   node checks/look.mjs 'http://127.0.0.1:3000/stub?seed=7&at=600' stub.png        draws that moment
//   node checks/look.mjs 'http://127.0.0.1:3000/stub?seed=7&at=600' --flashes 5     watches the five seconds after it

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { ACROSS, DOWN, RATE, flashes } from "./flashes.mjs";

const [address, what, many = "5"] = process.argv.slice(2);
if (!address || !what || !new URL(address).searchParams.has("at")) {
  console.error("usage: look.mjs <address with ?at=> <picture.png | --flashes [seconds]>");
  process.exit(2);
}
const CHROMES = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];
const chrome = CHROMES.find((path) => path && existsSync(path));
if (!chrome) throw new Error("no Chrome: say where one is in CHROME");

const profile = await mkdtemp(join(tmpdir(), "poi-look-"));
const browser = spawn(chrome, [
  "--headless=new", "--remote-debugging-pipe", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars",
  "--enable-unsafe-swiftshader", "--window-size=1280,900", "about:blank",
], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
const [, , , into, from] = browser.stdio;

let last = 0, heard = "";
const waiting = new Map(), said = [];
from.setEncoding("utf8").on("data", (some) => {
  const all = (heard + some).split("\0");
  heard = all.pop();
  for (const message of all.map((text) => JSON.parse(text))) {
    if (message.id) {
      const { done, fail } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) fail(new Error(message.error.message)); else done(message.result);
    } else if (message.method === "Runtime.exceptionThrown") said.push(message.params.exceptionDetails.exception?.description);
    else if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      said.push(message.params.args.map((arg) => arg.description ?? arg.value).join(" "));
    }
  }
});
let sessionId;
const send = (method, params = {}) => new Promise((done, fail) => {
  last += 1;
  waiting.set(last, { done, fail });
  into.write(`${JSON.stringify({ id: last, method, params, sessionId })}\0`);
});
const run = async (expression) => {
  const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
};

/** The relative luminance of each cell of a small PNG, as Chrome writes them: eight bits, not interlaced. */
const cells = (png) => {
  const parts = [];
  let wide = 0, high = 0, bytes = 4;
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at), kind = png.toString("latin1", at + 4, at + 8), body = png.subarray(at + 8, at + 8 + length);
    if (kind === "IHDR") [wide, high, bytes] = [body.readUInt32BE(0), body.readUInt32BE(4), body[9] === 2 ? 3 : 4];
    if (kind === "IDAT") parts.push(body);
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(parts)), line = wide * bytes, rows = Buffer.alloc(high * line);
  for (let y = 0; y < high; y += 1) {
    const filter = raw[y * (line + 1)];
    for (let x = 0; x < line; x += 1) {
      const left = x < bytes ? 0 : rows[y * line + x - bytes], up = y ? rows[(y - 1) * line + x] : 0;
      const corner = y && x >= bytes ? rows[(y - 1) * line + x - bytes] : 0;
      const guess = left + up - corner;
      const [a, b, c] = [left, up, corner].map((near) => Math.abs(guess - near));
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      rows[y * line + x] = raw[y * (line + 1) + 1 + x] + [0, left, up, (left + up) >> 1, paeth][filter];
    }
  }
  const light = (value) => (value <= 10 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
  const sums = new Float64Array(ACROSS * DOWN), counts = new Float64Array(ACROSS * DOWN);
  for (let y = 0; y < high; y += 1) {
    for (let x = 0; x < wide; x += 1) {
      const at = y * line + x * bytes, cell = Math.floor((y * DOWN) / high) * ACROSS + Math.floor((x * ACROSS) / wide);
      sums[cell] += 0.2126 * light(rows[at]) + 0.7152 * light(rows[at + 1]) + 0.0722 * light(rows[at + 2]);
      counts[cell] += 1;
    }
  }
  return Array.from(sums, (sum, cell) => sum / counts[cell]);
};

try {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  ({ sessionId } = await send("Target.attachToTarget", { targetId, flatten: true }));
  await send("Runtime.enable");
  await send("Page.enable");
  const { errorText } = await send("Page.navigate", { url: address });
  if (errorText) throw new Error(`${address}: ${errorText}`);
  const until = Date.now() + 60_000;
  let state;
  do {
    await new Promise((done) => { setTimeout(done, 50); });
    state = await run(`document.querySelector("[data-game]")?.dataset.state ?? (document.readyState === "complete" ? "not there" : "loading")`);
  } while (!["still", "broken", "not there"].includes(state) && Date.now() < until);
  if (state !== "still") throw new Error(`the game is ${state}\n${said.join("\n")}`);

  const box = await run(`(({ x, y, width, height }) => ({ x: x + scrollX, y: y + scrollY, width, height }))(document.querySelector("[data-stage]").getBoundingClientRect())`);
  const picture = async (scale) => {
    const { data } = await send("Page.captureScreenshot", { format: "png", clip: { ...box, scale } });
    return Buffer.from(data, "base64");
  };
  if (what === "--flashes") {
    const frames = [];
    for (let step = 0; step <= Number(many) * RATE; step += 1) {
      if (step) await run(`document.querySelector("[data-stage]").dispatchEvent(new CustomEvent("advance"))`);
      frames.push(cells(await picture(160 / box.width)));
    }
    const wrong = [...flashes(frames), ...said];
    console.log(wrong.length ? wrong.join("\n") : `no flashes in ${many} seconds`);
    process.exitCode = wrong.length ? 1 : 0;
  } else await writeFile(what, await picture(1));
} finally {
  browser.kill();
  await new Promise((done) => { browser.once("exit", done); if (browser.exitCode !== null || browser.signalCode) done(); });
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}
