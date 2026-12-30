import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { save as keeper } from "../shared/save.js";
import { mount } from "./main.js";
import { TOP } from "./sim.js";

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
const start = (records, query = "", { seed = 3, held = [], kept } = {}) => {
  const all = page(), written = [], silence = { tone() {}, noise() {}, always() {} };
  const input = { bind() {}, button() {}, held: (what) => held.includes(what), pressed: () => false, pointer: { x: 0, y: 0 } };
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
