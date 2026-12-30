import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { save as keeper } from "../shared/save.js";
import { mount } from "./main.js";
import { DOOR, LENS, TOP, ray, run, seen } from "./sim.js";

// Enough of a page to put the game on. Whatever it asks the graphics for, it gets something.
const anything = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 1 : key === Symbol.iterator ? undefined : anything), apply: () => anything });
const page = () => {
  const all = [];
  globalThis.document = {
    createElement() {
      const names = new Set(), is = { style: { setProperty() {} }, dataset: {}, hidden: false, width: 0, height: 0, append() {}, replaceChildren() {}, addEventListener(what, does) { is[what] = does; }, getContext: () => anything };
      is.classList = { toggle: (name, on) => names[on ? "add" : "delete"](name), contains: (name) => names.has(name) };
      all.push(is);
      return is;
    },
  };
  return all;
};
const start = (records, query = "", { seed = 3, held = [], pressed = [], pointer = { x: 0, y: 0 }, kept } = {}) => {
  const all = page(), written = [], silence = { tone() {}, noise() {}, always() {} };
  const input = { bind() {}, button() {}, held: (what) => held.includes(what), pressed: (what) => pressed.includes(what), pointer };
  const heard = [], save = kept ?? { read: (version) => records[version] ?? null, joins() {}, write(version, record) { written.push({ version, ...record }); return record; } };
  const game = mount({ stage: { append() {} }, dice: dice(seed), input, sound: silence, save, settings: { calm: false }, asked: new URLSearchParams(query), say: (text) => heard.push(text) });
  game.resize(1280, 720, 1);
  const go = (steps) => { for (let many = 0; many < steps; many += 1) game.step(); game.draw(); };
  return { all, written, heard, go, menu: all.find((is) => is.className === "menu"), floors: () => all.filter((is) => is.dataset.floor).map((is) => is.dataset.floor) };
};

test("somebody who comes back finds a lift, whatever they have saved", () => {
  for (const best of [1, 5, 6, 10, 11, 20, 25, TOP]) for (const version of [1, 2]) {
    const { go, menu, floors, all } = start({ [version]: { best, wins: 1 } });
    go(0);
    go(400);
    assert.equal(menu.hidden, best < 11, `best of ${best}`);
    if (menu.hidden) continue;
    assert.deepEqual(floors(), [1, 11, 21, 31].filter((is) => is <= best));
    all.filter((is) => is.dataset.floor).at(-1).click();
    go(200);
    assert.ok(menu.hidden);
  }
});

test("a damaged save costs only the part that is damaged", () => {
  for (const kept of [{}, { best: "lots", wins: null }, { best: -4 }, { best: 1e9 }, { best: Number.NaN }, [], { best: 3.5, wins: 2 }]) {
    const { go, menu } = start({ 2: kept });
    go(100);
    assert.ok(menu.hidden, JSON.stringify(kept));
  }
  assert.deepEqual(start({ 2: { best: 22, wins: "x" } }).floors(), [1, 11, 21]);
});

test("a run is saved when it is over, and not if a robot played it or it began on a floor from the address", () => {
  const { go, written, menu } = start({ 2: { best: 4, wins: 0 } });
  go(6000);
  assert.ok(!menu.hidden && written.length === 1 && written[0].version === 2 && written[0].best === 4);
  for (const query of ["robot=600", "floor=30", "scene=hair"]) {
    const other = start({}, query);
    other.go(30000);
    assert.equal(other.written.length, 0, query);
  }
});

test("a new floor is saved as it is reached, for somebody who leaves in the middle", () => {
  const climbs = Array.from({ length: 48 }, (_, at) => at + 1).map((seed) => {
    const { all, go, menu, written } = start({ 2: { best: 11, wins: 0 } }, "", { seed, held: ["duck"] });
    all.filter((is) => is.dataset.floor).at(-1).click();
    go(2400);
    assert.ok(menu.hidden);
    return written.map((is) => is.best);
  });
  assert.ok(climbs.some((is) => is.length > 1), JSON.stringify(climbs));
  for (const bests of climbs) assert.deepEqual(bests, bests.map((_, nth) => nth + 12));
});

test("a run that ends keeps the higher floor and the more wins of two tabs, and what was kept before the tabs had to agree", () => {
  for (const [version, wins] of [[1, undefined], [2, 2]]) {
    let text = JSON.stringify({ version, record: { best: 4, wins } });
    const storage = { getItem: () => text, setItem: (_, now) => { text = now; } }, stale = keeper("lift", storage), other = keeper("lift", storage);
    const { go, menu, floors } = start({}, "", { kept: stale.game });
    if (version === 2) {
      other.game.read(2);
      other.game.write(2, { best: 21, wins: 1 });
    }
    go(6000);
    assert.ok(!menu.hidden);
    assert.deepEqual(JSON.parse(text).record, version === 2 ? { best: 21, wins: 2 } : { best: 4, wins: 0 });
    assert.deepEqual(floors(), version === 2 ? [1, 11, 21] : [1]);
  }
});

test("the game waits while the browser has taken the picture away, and goes on when it is back", () => {
  const { all, go, heard, menu } = start({}), [canvas] = all;
  let isKept = false;
  go(10);
  canvas.webglcontextlost({ preventDefault() { isKept = true; } });
  go(9000);
  assert.ok(isKept && menu.hidden && /picture/.test(heard.at(-1)));
  canvas.webglcontextrestored();
  assert.ok(!/picture/.test(heard.at(-1)));
  go(9000);
  assert.ok(!menu.hidden);
});

test("what somebody new is told never covers the roof, and is told twice at the most", () => {
  const hints = (query, seed) => { const { go, heard } = start({}, query, { seed }); for (let many = 0; many < 5000; many += 1) go(1); return heard.filter((is) => /behind the door|shuts the doors/.test(is)); };
  assert.deepEqual(hints("floor=40"), []);
  const told = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => hints("floor=3", seed));
  assert.ok(told.some((is) => is.length > 0) && told.every((is) => is.length <= 4), JSON.stringify(told));
});

test("somebody new is told how to hold the doors until somebody has got in, and hears what two guns were worth as well", () => {
  const lens = LENS(1280 / 720);
  let missed = 0, both = 0, after = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const held = [], pressed = [], pointer = { x: 0, y: 0 }, query = "floor=8&scene=duel&someone=runs";
    const { go, heard } = start({}, query, { seed, held, pressed, pointer });
    // The same run beside it, to see where to aim.
    const { w, step } = run({ dice: dice(seed), floor: 8, isNew: true, isTaught: false, scene: { name: "duel", isTrue: true, someone: "runs" } });
    let floors = 0, told = 0;
    for (let many = 0; many < 60 * 60 && floors < 3 && w.phase !== "over"; many += 1) {
      const gun = w.phase === "open" && w.t > 4 && w.cast.find((is) => is.holds === "pistol" && !is.isDone);
      const at = gun && seen(w.cam, lens, w.shape(gun).find((is) => is.zone === "thing").is);
      if (at) Object.assign(pointer, { x: (at[0] + 1) * 640, y: (1 - at[1]) * 360 });
      pressed.splice(0, 9, ...(at ? ["fire"] : []));
      // On the first floor the doors are held for a moment, and let go too soon.
      const isHeld = floors === 0 ? w.phase === "closing" && w.t < 4 : w.phase === "closing";
      held.splice(0, 9, ...(isHeld ? ["hold"] : []));
      const was = w.phase, boarded = w.hasMet, from = heard.length;
      step({ hold: isHeld, duck: false, shot: at && ray(w.cam, lens, (pointer.x / 1280) * 2 - 1, 1 - (pointer.y / 720) * 2) });
      go(1);
      for (const text of heard.slice(from)) if (/holds the doors/.test(text)) { told += 1; assert.ok(!boarded, `seed ${seed}: told after somebody had got in`); if (w.isPair) { both += 1; assert.match(text, /^(Two guns with one bag|Both guns)!.*Somebody wants the lift/); } }
      if (was === "closing" && w.phase === "ride") { floors += 1; if (floors === 1 && !w.hasMet) missed += 1; if (floors === 2 && missed && told > 1) after += 1; }
    }
  }
  assert.ok(missed > 2 && both > 2 && after > 2, `${missed} missed, ${both} with a reward, ${after} told again`);
});
