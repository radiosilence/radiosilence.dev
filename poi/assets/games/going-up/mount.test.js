import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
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
const start = (records, query = "") => {
  const all = page(), written = [], silence = { tone() {}, noise() {}, always() {} };
  const input = { bind() {}, button() {}, held: () => false, pressed: () => false, pointer: { x: 0, y: 0 } };
  const save = { read: (version) => records[version] ?? null, write: (version, record) => written.push({ version, ...record }) };
  const game = mount({ stage: { append() {} }, dice: dice(3), input, sound: silence, save, settings: { calm: false }, asked: new URLSearchParams(query), say() {} });
  game.resize(1280, 720, 1);
  const go = (steps) => { for (let many = 0; many < steps; many += 1) game.step(); game.draw(); };
  return { all, written, go, menu: all.find((is) => is.className === "menu"), floors: () => all.filter((is) => is.dataset.floor).map((is) => is.dataset.floor) };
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
