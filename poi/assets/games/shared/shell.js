// What is around every game: when it starts, stops and is thrown away, and the settings that they all have.

import { clock, dice } from "./loop.js";
import { input } from "./input.js";
import { save } from "./save.js";
import { sound } from "./sound.js";

const root = document.querySelector("[data-game]");
const host = root.querySelector("[data-stage]");
const part = (name) => root.querySelector(`[data-part="${name}"]`);
const button = (name) => root.querySelector(`[data-do="${name}"]`);
const [plate, word, play] = [part("plate"), part("word"), button("play")];

const asked = new URLSearchParams(location.search);
// One moment, drawn and left alone, for whoever wants to look at it: /stub?seed=7&at=600.
const isStill = asked.has("at");
// Ten minutes. The steps are all taken at once, and the tab can do nothing else meanwhile.
const FURTHEST = 36_000;
const number = (name) => Math.max(0, Number.parseInt(asked.get(name), 10) || 0);
const calmly = matchMedia("(prefers-reduced-motion: reduce)");

const storage = (() => { try { return isStill ? null : localStorage; } catch { return null; } })();
const { locks } = navigator;
const chosen = save("poi.games", storage, undefined, undefined, locks);
// Only what somebody has chosen here is kept, so that the system's own setting counts until then.
const settings = { calm: calmly.matches || asked.has("calm"), half: false, ...chosen.game.read(1) };
// Another tab may have chosen the other one.
chosen.game.joins((was, now) => ({ ...was, ...now }));
const kept = save(`poi.games.${root.dataset.game}`, storage, () => {
  if (!isStill) part("note").textContent = "This browser won't let the page keep anything, so your progress goes when you leave.";
}, () => setTimeout(heed), locks); // Later, since the game is in the middle of a step.

// The stage is behind a shadow root, so that the site's styles stay out of the game and the game's stay in it.
const shade = host.attachShadow({ mode: "open" });
const plain = new CSSStyleSheet();
plain.replaceSync(`
  :host { display: block; }
  *, ::before, ::after { box-sizing: border-box; }
  .stage { position: relative; width: 100%; height: 100%; overflow: hidden; }
  canvas { display: block; }
  [hidden] { display: none !important; }
`);
shade.adoptedStyleSheets = [plain];
const stage = document.createElement("div");
stage.className = "stage";

const keys = input(host);
const heard = sound();
let state = "ready", game, module, turn = 0, tick, last, next, isLeaving = false, isInterrupted = false;

const set = (now, says, does) => {
  state = now;
  root.dataset.state = now;
  const isUp = now === "playing" || now === "still";
  plate.hidden = isUp;
  if (says) word.textContent = says;
  if (does) play.textContent = does;
  play.disabled = now === "loading";
  button("pause").disabled = now !== "playing";
  // One exact moment stays the one that was asked for.
  play.hidden = button("forget").disabled = isStill;
  button("again").disabled = !game || isStill;
  // What's under the plate can't be reached with the Tab key, or it could be played while it's paused.
  host.inert = now !== "playing";
  keys.live(now === "playing");
  heard.hold(now !== "playing");
};

const broke = (error) => {
  console.error(error);
  cancelAnimationFrame(next);
  set("broken", "Something in the game has gone wrong. What it had saved is safe.", "Start again");
};
/** Runs a piece of the game, and says whether it held. */
const safely = (run) => { try { run(); return true; } catch (error) { broke(error); return false; } };

const size = () => game?.resize?.(host.clientWidth, host.clientHeight, Math.min(devicePixelRatio || 1, 2));
new ResizeObserver(() => {
  if (!game || state === "broken") return;
  // A canvas is emptied by a new size, and would be seen empty.
  safely(() => { size(); game.draw(0); });
}).observe(host);

const frame = (now) => {
  if (state !== "playing") return;
  // A game that removes or hides the element with the focus leaves the keys with nobody.
  if (!isLeaving && document.activeElement === document.body) host.focus({ preventScroll: true });
  const { steps, between } = tick(now - (last ?? now), settings.half ? 0.5 : 1);
  last = now;
  const held = safely(() => {
    for (let step = 0; step < steps; step += 1) { game.step(); keys.stepped(); }
    game.draw(between);
  });
  if (held) next = requestAnimationFrame(frame);
};

const go = () => {
  set("playing");
  tick = clock();
  last = undefined;
  // Without scrolling, since somebody may have the page where they want it.
  host.focus({ preventScroll: true });
  next = requestAnimationFrame(frame);
};
const pause = () => {
  if (state === "loading") isInterrupted = true;
  if (state !== "playing") return;
  cancelAnimationFrame(next);
  const isHere = document.activeElement === host;
  set("paused", "Paused", "Go on");
  if (isHere) play.focus({ preventScroll: true });
};

const clear = () => {
  cancelAnimationFrame(next);
  const old = game;
  game = undefined;
  try { old?.destroy?.(); } catch (error) { console.error(error); }
  keys.unbind();
  heard.empty();
  kept.begin();
  stage.replaceChildren();
};

const load = async () => {
  if (root.dataset.style && !shade.querySelector("link")) {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: root.dataset.style });
    await new Promise((done) => { link.onload = done; link.onerror = done; shade.append(link); });
  }
  if (!stage.isConnected) shade.append(stage);
  return import(root.dataset.main);
};

/** Puts a new game on the stage. Answers whether it's there. */
const mount = async () => {
  const mine = (turn += 1);
  clear();
  set("loading", "Loading", "Play");
  const seed = asked.has("seed") ? number("seed") : crypto.getRandomValues(new Uint32Array(1))[0];
  let made;
  try {
    module ??= await load();
    if (mine !== turn) return false;
    made = await module.mount({
      stage, seed, asked, settings, dice: dice(seed), input: keys.game, sound: heard.game, save: kept.game,
      say: (text) => { part("said").textContent = text; },
    });
  } catch (error) {
    if (mine !== turn) return false;
    if (module) broke(error);
    else { console.error(error); set("broken", "The game didn't load.", "Reload the page"); }
    return false;
  }
  if (mine !== turn) { made.destroy?.(); return false; }
  game = made;
  return safely(size);
};
const start = async () => {
  isInterrupted = false;
  if (!await mount()) return;
  // Somebody may have gone elsewhere while it loaded, and come back.
  if (isInterrupted || document.hidden || !document.hasFocus()) {
    if (safely(() => game.draw(0))) set("paused", "Paused", "Go on");
  } else go();
};

const BEHIND = {
  forgotten: "Your progress was forgotten in another tab.",
  ahead: "You've played on in another tab. Play goes on from there.",
};
/** A game that another tab has left behind is thrown away, since all it can do is to bring the old progress back. */
const heed = () => {
  const how = kept.behind();
  if (!how) return;
  const isHere = state === "playing" && [host, document.body].includes(document.activeElement);
  turn += 1;
  clear();
  set("ready", BEHIND[how], "Play");
  if (isHere) play.focus({ preventScroll: true });
};
addEventListener("storage", heed);
// The browser may have put the page away, and told it nothing meanwhile.
addEventListener("pageshow", heed);

const shown = () => {
  button("half").textContent = `Half speed: ${settings.half ? "on" : "off"}`;
  button("calm").textContent = `Calm: ${settings.calm ? "on" : "off"}`;
};
const choose = (name) => {
  settings[name] = !settings[name];
  chosen.game.write(1, { [name]: settings[name] });
  shown();
  if (state === "paused" || state === "still") safely(() => game.draw(0));
};

let hasSound = false, sure;
const does = {
  play() {
    // All of the stage, where the screen is too short to show it with what's above it.
    root.querySelector(".screen").scrollIntoView({ block: "nearest" });
    if (state === "paused") go();
    // A browser doesn't ask again for a script that it failed to get.
    else if (state === "broken" && !module) location.reload();
    else start();
  },
  pause,
  again: start,
  sound() {
    hasSound = !hasSound;
    heard.turn(hasSound);
    button("sound").textContent = `Sound: ${hasSound ? "on" : "off"}`;
  },
  half: () => choose("half"),
  calm: () => choose("calm"),
  full: () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()),
  // Asks once more, on the button itself, for as long as it takes to read.
  async forget() {
    const is = button("forget"), isSure = is.dataset.sure;
    const settle = (text, asks = "") => { clearTimeout(sure); is.dataset.sure = asks; is.textContent = text; };
    if (isSure) {
      settle("Forgetting");
      const isGone = await kept.forget();
      settle(isGone ? "Forgotten" : "Couldn't forget it");
      if (isGone && (game || state === "loading")) start();
    } else settle("Forget it all?", "yes");
    sure = setTimeout(() => settle("Forget my progress"), 4000);
  },
};
root.addEventListener("click", (event) => does[event.target.closest("[data-do]")?.dataset.do]?.());
// A button pressed with a mouse leaves the keys with the game.
root.addEventListener("mousedown", (event) => { if (event.target.closest("[data-do]")) event.preventDefault(); });

document.addEventListener("keydown", (event) => { if (event.key === "Escape") pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
document.addEventListener("fullscreenchange", () => {
  button("full").textContent = document.fullscreenElement ? "Leave full screen" : "Full screen";
  // Escape leaves full screen without anybody being told that it was pressed.
  if (!document.fullscreenElement) pause();
});
addEventListener("blur", pause);
addEventListener("pagehide", () => { pause(); kept.hurry(); chosen.hurry(); });
host.addEventListener("focusout", (event) => {
  // The stage gives up the focus by itself when it's made inert.
  if (state !== "playing") return;
  const [was] = event.composedPath();
  isLeaving = true;
  setTimeout(() => {
    isLeaving = false;
    if (document.activeElement !== host && was.checkVisibility()) pause();
  });
});

const still = async () => {
  const at = number("at");
  if (at > FURTHEST) { set("broken", `The furthest moment is at=${FURTHEST}.`); return; }
  if (!await mount()) return;
  const go = (steps) => safely(() => {
    for (let step = 0; step < steps; step += 1) { game.step(); keys.stepped(); }
    game.draw(0);
  });
  if (!go(at)) return;
  // poi/checks/look.mjs goes on from here a step at a time.
  host.addEventListener("advance", (event) => go(event.detail ?? 1));
  set("still");
};

shown();
button("full").hidden = !document.fullscreenEnabled;
if (isStill) still(); else set("ready");
