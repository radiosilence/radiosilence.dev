import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { play } from "./play.js";
import { EARS, wanderer } from "./robot.js";
import { ASKED, BOLTS, CALLS, HEARD, LAST, LOCK, LOOKS, THINGS } from "./script.js";
import { listen, parse } from "./wire.js";

const everyFlag = (name) => name === "box3";
const hear = (id, ear) => {
  const wire = listen(parse(CALLS[id], everyFlag));
  while (!wire.isOver) {
    const want = ear(wire);
    if (want !== undefined) wire.move(want);
    wire.step();
  }
  const words = wire.heard.flat();
  return { wire, share: words.filter(Boolean).length / words.length };
};
const average = (make) => Object.keys(CALLS).reduce((sum, id) => sum + hear(id, make()).share, 0) / Object.keys(CALLS).length;

test("a call reads the same to the page as it does in the script", () => {
  for (const [id, text] of Object.entries(CALLS)) {
    const call = parse(text, everyFlag);
    assert.ok(call.a && call.b && call.line && call.lines.length > 7, id);
    assert.ok(call.length < 75 * 60, `${id} is ${Math.round(call.length / 60)} seconds long`);
    for (const line of call.lines) assert.ok(!/[#{}~]/.test(line.said), `${id}: ${line.said}`);
  }
});

test("one wire is half of it, and watching what is coming hears more than running after it", () => {
  const [stays, slow, quick, looks] = [average(EARS.stay), average(() => EARS.chase(30)), average(() => EARS.chase(12)), average(EARS.ahead)];
  assert.ok(stays < 0.55, `staying hears ${stays}`);
  assert.ok(slow < quick && quick < looks - 0.15, `chasing hears ${slow} and ${quick}, looking ahead ${looks}`);
  assert.ok(looks < 0.95, `nobody hears it all: ${looks}`);
});

test("the last thing on the wires says one thing on one of them, and another on both", () => {
  const { wire } = hear("self3", EARS.stay());
  const said = (which) => wire.call.lines.filter((_, index) => which(index)).map(({ said: text }) => text).join(" ");
  assert.equal(said((index) => wire.heard[index].every(Boolean)), "Please do not Hang up There is nobody I need Help");
  assert.equal(hear("self3", EARS.ahead()).share, 1);
});

/** Presses through whatever is being said, and gives up after a while. */
const until = (game, done, does = () => ({}), most = 6000) => {
  for (let step = 0; step < most; step += 1) {
    if (done(game.s)) return;
    game.step(["say", "card"].includes(game.s.mode) ? { pressed: { use: true } } : does(game));
  }
  assert.fail(`stuck: ${JSON.stringify({ ...game.s, menu: game.s.menu.length, wire: null })}`);
};
const go = (game, kind, id) => {
  const at = () => game.spots().find((spot) => spot.kind === kind && (id === undefined || spot.id === id));
  until(game, (s) => s.mode === "street" && Math.abs(s.x - at().x) < 2, () => ({ goto: at().x }));
};
const drive = (game, to) => {
  go(game, "van");
  game.step({});
  until(game, (s) => s.mode === "van", () => ({ use: true }));
  game.step({ pick: to });
};
const take = (game, id) => {
  const { street } = { 1: "cutler", 2: "cutler", 3: "basin", 4: "basin", 5: "approach", 6: "approach", 7: "approach" }[id] ? { street: ["", "cutler", "cutler", "basin", "basin", "approach", "approach", "approach"][id] } : {};
  until(game, (s) => s.mode === "street");
  if (game.s.street !== street) { drive(game, `drive ${street}`); until(game, (s) => s.mode === "street"); }
  go(game, "phone", id);
  until(game, (s) => s.taken.includes(id), (now) => ({ use: !now.s.held }));
};

test("whichever six she takes there is a way home, and something at the last one", () => {
  const seven = [1, 2, 3, 4, 5, 6, 7];
  const pairs = (from) => from.flatMap((a, index) => from.slice(index + 1).map((b) => [a, b]));
  for (const one of pairs(seven)) for (const two of pairs(seven.filter((id) => !one.includes(id)))) {
    const rest = seven.filter((id) => ![...one, ...two].includes(id));
    // The third night has the same rules as the second, so one of its three pairs will do for each of these.
    const three = pairs(rest)[(one[0] + two[1]) % 3];
    const game = play();
    for (const night of [one, two, three]) {
      for (const id of night) take(game, id);
      drive(game, "home");
    }
    until(game, (s) => s.mode === "street");
    assert.equal(game.s.taken.length, 6);
    assert.ok(game.s.lastly.looks);
    go(game, "van");
    until(game, (s) => s.isOver, (now) => ({ use: !now.s.held }));
  }
});

test("everybody can be helped by somebody who has listened, whichever phones went first", () => {
  const works = (call, flags, taken) => HEARD.some((rule) => rule.call === call && rule.set && !flags.includes(rule.unless)
    && (Number.isNaN(Number(rule.to)) || !taken.includes(Number(rule.to))));
  for (let a = 1; a <= 7; a += 1) for (let b = a + 1; b <= 7; b += 1) {
    // Only somebody who left the driver to it and then took both of the nearest phones has made it impossible, or nearly.
    assert.ok(works("kettle2", [], [a, b]), `nobody to send with ${a} and ${b} gone`);
    assert.ok(works("ward2", [], [a, b]), `nobody at the lock with ${a} and ${b} gone`);
  }
});

test("every line in the script is said to somebody", { timeout: 60000 }, () => {
  const seen = new Set(), ends = {}, helped = { clumsy: 0, careful: 0 };
  let backs = 0;
  const note = (game) => {
    const { s } = game;
    if (s.mode === "say" && s.say.length) seen.add(s.say[0].text);
    if (s.mode === "street") { const spot = game.near(); if (spot && !s.note) seen.add(game.looks(spot)); }
    if (s.lastly) seen.add(s.lastly.looks);
  };
  const styles = { clumsy: () => EARS.chase(20), careful: EARS.ahead, upper: EARS.stay, lower: () => () => "b" };
  for (let seed = 1; seed <= 700; seed += 1) {
    const game = play(), whim = dice(seed), names = Object.keys(styles), style = names[seed % names.length];
    const robot = wanderer({ dice: whim, ear: styles[style](), rings: 0.85, takes: 0.3 });
    let step = 0;
    for (; step < 300000 && !game.s.isOver; step += 1) { note(game); game.step(robot(game)); }
    assert.ok(game.s.isOver, `seed ${seed} never got home: ${game.s.mode} ${game.s.night}`);
    ends[game.s.last] = (ends[game.s.last] ?? 0) + 1;
    backs += game.s.putBack;
  }
  const missing = [];
  const want = (name, text) => { if (![...seen].some((line) => line === text)) missing.push(`${name}: ${text}`); };
  const lines = (block) => block.trim().split("\n").filter((line) => !line.startsWith(">")).map((line) => line.replace(/^(\* |[^:*]+: )/, ""));
  for (const [id, all] of Object.entries(LOOKS)) for (const [when, text] of all) want(`look ${id} ${when}`, text);
  for (const [id, all] of Object.entries(BOLTS)) for (const [when, text] of all) want(`bolts ${id} ${when}`, text);
  for (const [id, thing] of Object.entries(THINGS)) for (const [when, text] of thing.looks) want(`thing ${id} ${when}`, text);
  for (const [id, all] of Object.entries(LAST)) for (const [when, last] of all) want(`last ${id} ${when}`, last.looks);
  for (const [id, block] of Object.entries(ASKED)) want(`asked ${id}`, lines(block).at(-1));
  for (const [id, block] of Object.entries(LOCK)) want(`lock ${id}`, lines(block).at(-1));
  for (const rule of HEARD) for (const says of typeof rule.says === "string" ? [rule.says] : Object.values(rule.says)) want(`heard ${rule.call} by ${rule.to}`, lines(says)[0]);
  assert.equal(Object.keys(ends).length, 7, JSON.stringify(ends));
  assert.ok(backs > 0 && helped);
  assert.deepEqual(missing, []);
});
