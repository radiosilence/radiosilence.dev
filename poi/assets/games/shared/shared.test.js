import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, dice } from "./loop.js";
import { input } from "./input.js";
import { save } from "./save.js";

test("a seed is a run of numbers, and another seed is another", () => {
  const some = (seed) => { const roll = dice(seed); return Array.from({ length: 200 }, roll); };
  assert.deepEqual(some(7), some(7));
  assert.notDeepEqual(some(7), some(8));
  assert.ok(some(0).every((number) => number >= 0 && number < 1));
  const roll = dice(1);
  assert.deepEqual([...new Set(Array.from({ length: 200 }, () => roll.below(4)))].sort(), [0, 1, 2, 3]);
});

test("a second is sixty steps on any screen, and thirty at half speed", () => {
  for (const [rate, pace, steps] of [[60, 1, 60], [120, 1, 60], [144, 1, 60], [50, 1, 60], [60, 0.5, 30]]) {
    const tick = clock();
    let many = 0;
    for (let frame = 0; frame < rate; frame += 1) many += tick(1000 / rate, pace).steps;
    assert.ok(Math.abs(many - steps) <= 1, `${many} steps at ${rate} Hz`);
  }
});

test("a screen that wavers has one step to a frame", () => {
  const tick = clock();
  const frames = [16.6, 16.7, 16.7, 16.9, 16.4, 16.6];
  assert.deepEqual(frames.map((passed) => tick(passed).steps), [1, 1, 1, 1, 1, 1]);
});

test("a long gap isn't caught up with", () => {
  assert.equal(clock()(60_000).steps, 6);
});

const stage = () => {
  const is = new EventTarget();
  is.style = {};
  is.ownerDocument = new EventTarget();
  is.getBoundingClientRect = () => ({ left: 10, top: 20 });
  is.captured = [];
  is.setPointerCapture = (id) => is.captured.push(id);
  const keys = input(is);
  keys.game.bind({ left: ["ArrowLeft", "KeyA"], fire: ["Space", "Pointer"], duck: ["Pointer2"] });
  keys.live(true);
  const send = (kind, of) => {
    const event = Object.assign(new Event(kind, { cancelable: true }), of);
    is.dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { is, keys, send, on: keys.game };
};

test("an action is held for as long as any of its keys is", () => {
  const { send, on } = stage();
  assert.ok(send("keydown", { code: "KeyA" }), "the page doesn't get it as well");
  send("keydown", { code: "ArrowLeft" });
  send("keyup", { code: "KeyA" });
  assert.ok(on.held("left"));
  send("keyup", { code: "ArrowLeft" });
  assert.ok(!on.held("left"));
  assert.ok(!send("keydown", { code: "KeyQ" }), "what isn't bound is the page's");
});

test("a press is seen by one step, however short it was", () => {
  const { keys, send, on } = stage();
  send("keydown", { code: "Space" });
  send("keyup", { code: "Space" });
  assert.ok(on.pressed("fire") && !on.held("fire"));
  keys.stepped();
  assert.ok(!on.pressed("fire"));
});

test("one button of a mouse can be held while the other is pressed", () => {
  const { send, on } = stage();
  send("pointerdown", { button: 2, buttons: 2, clientX: 15, clientY: 30 });
  assert.ok(on.held("duck") && !on.held("fire"));
  send("pointermove", { button: 0, buttons: 3, clientX: 16, clientY: 30 });
  assert.ok(on.held("duck") && on.held("fire"));
  assert.deepEqual([on.pointer.x, on.pointer.y], [6, 10]);
  send("pointerup", { button: 0, buttons: 0, clientX: 16, clientY: 30 });
  assert.ok(!on.held("duck") && !on.held("fire"));
});

test("a button let go of outside the stage isn't still held", () => {
  const { is, send, on } = stage();
  on.bind({ aim: ["Pointer2"] });
  send("pointerdown", { button: 0, buttons: 1, pointerId: 4 });
  assert.deepEqual(is.captured, [], "a press that the game has no use for is left alone");
  send("pointermove", { button: 2, buttons: 3, pointerId: 4 });
  assert.ok(on.held("aim"));
  assert.deepEqual(is.captured, [4]);
  send("lostpointercapture", { pointerId: 4 });
  assert.ok(!on.held("aim"));
});

test("a button is let go of wherever the finger lifts, and when the button has gone", () => {
  const { is, keys, on } = stage();
  const button = () => {
    const made = Object.assign(new EventTarget(), { style: {}, dataset: {}, isConnected: true, isShown: true });
    made.checkVisibility = () => made.isConnected && made.isShown;
    on.button(made, "left");
    return made;
  };
  const tell = (whom, kind, pointerId) => whom.dispatchEvent(Object.assign(new Event(kind), { pointerId }));
  const step = () => { const was = [on.pressed("left"), on.held("left")]; keys.stepped(); return was; };

  // The finger lifts somewhere else, and nothing but the page is told.
  for (const kind of ["pointerup", "pointercancel"]) {
    tell(button(), "pointerdown", 1);
    assert.deepEqual(step(), [true, true]);
    tell(is.ownerDocument, kind, 2);
    assert.ok(on.held("left"), "another finger");
    tell(is.ownerDocument, kind, 1);
    assert.ok(!on.held("left"), kind);
  }
  // The game takes the button away in answer to the press, and the finger is still down.
  for (const does of [(made) => { made.isConnected = false; }, (made) => { made.isShown = false; }]) {
    const first = button();
    tell(first, "pointerdown", 3);
    does(first);
    assert.deepEqual(step(), [true, false]);
    // A press on whatever is there next is a new one, though that finger never lifted.
    const second = button();
    tell(second, "pointerdown", 4);
    assert.deepEqual(step(), [true, true]);
    tell(is.ownerDocument, "pointerup", 3);
    assert.ok(on.held("left"));
    tell(second, "pointerleave", 4);
    assert.ok(!on.held("left"));
  }
});

test("the pointer is seen only by the game that's running", () => {
  const { keys, send, on } = stage();
  send("pointermove", { button: -1, buttons: 0, clientX: 15, clientY: 30, pointerType: "pen" });
  keys.live(false);
  send("pointermove", { button: -1, buttons: 0, clientX: 90, clientY: 90, pointerType: "touch" });
  assert.deepEqual(on.pointer, { x: 5, y: 10, kind: "pen" });
  keys.unbind();
  assert.deepEqual(on.pointer, { x: 0, y: 0, kind: "mouse" });
});

test("nothing is held once the game has stopped, or the system has taken a shortcut", () => {
  const { keys, send, on } = stage();
  send("keydown", { code: "KeyA" });
  keys.live(false);
  assert.ok(!on.held("left"));
  assert.ok(!send("keydown", { code: "KeyA" }) && !on.held("left"));
  keys.live(true);
  send("keydown", { code: "KeyA" });
  send("keydown", { code: "Tab", metaKey: true });
  assert.ok(!on.held("left"));
});

test("a game can't have the keys that get somebody out of it", () => {
  const { on } = stage();
  for (const code of ["Tab", "Escape", "ControlLeft"]) assert.throws(() => on.bind({ out: [code] }), code);
});

const storage = () => {
  const all = new Map();
  return { all, getItem: (name) => all.get(name) ?? null, setItem: (name, value) => all.set(name, value), removeItem: (name) => all.delete(name) };
};

test("a record is there next time, unless its shape has changed or it was forgotten", () => {
  const kept = storage();
  save("one", kept).game.write(1, { best: 3 });
  assert.deepEqual(save("one", kept).game.read(1), { best: 3 });
  assert.equal(save("one", kept).game.read(2), null);
  assert.equal(save("two", kept).game.read(1), null);
  save("one", kept).forget();
  assert.equal(save("one", kept).exists(), false);
  kept.all.set("one", "not JSON");
  assert.equal(save("one", kept).game.read(1), null);
});

test("a record lasts as long as the page where nothing can be kept, and that's said once", () => {
  let told = 0;
  const here = save("one", null, () => { told += 1; });
  here.game.write(1, "a");
  here.game.write(1, "b");
  assert.equal(here.game.read(1), "b");
  assert.equal(told, 1);
});

/** The same game in so many tabs, each of which has read what there was. */
const tabs = (kept, many, how) => Array.from({ length: many }, () => {
  const told = [], tab = save("one", kept, undefined, () => told.push(tab.behind()));
  if (how) tab.game.joins(how);
  return { ...tab, told, was: tab.game.read(1), write: (record) => tab.game.write(1, record) };
});
const most = (was, now) => ({ best: Math.max(was.best, now.best) });

test("the better of two scores is kept, whichever tab writes last", () => {
  const kept = storage(), [one, two] = tabs(kept, 2, most);
  one.write({ best: 9 });
  assert.deepEqual(two.write({ best: 4 }), { best: 9 }, "and the tab with the worse one is told of it");
  assert.deepEqual(two.write({ best: 12 }), { best: 12 });
  assert.deepEqual(one.write({ best: 10 }), { best: 12 });
  assert.deepEqual(save("one", kept).game.read(1), { best: 12 });
  assert.deepEqual([...one.told, ...two.told], []);
});

test("a story is one tab's or the other's, and the one left behind doesn't write", () => {
  const kept = storage();
  save("one", kept).game.write(1, { night: 1, taken: [2] });
  const [one, two] = tabs(kept, 2);
  one.write({ night: 2, taken: [2, 1] });
  one.write({ night: 3, taken: [2, 1, 4] });
  assert.equal(one.behind(), "");
  assert.equal(two.behind(), "ahead");
  two.write({ night: 1, taken: [2, 7] });
  assert.deepEqual(two.told, ["ahead"]);
  assert.deepEqual(save("one", kept).game.read(1), { night: 3, taken: [2, 1, 4] });
  // The game that takes its place goes on from there.
  two.begin();
  assert.equal(two.behind(), "");
  assert.deepEqual(two.game.read(1), { night: 3, taken: [2, 1, 4] });
  two.write({ night: 3, taken: [2, 1, 4, 5] });
  assert.equal(one.behind(), "ahead");
});

test("what was forgotten in one tab isn't brought back by another", () => {
  for (const how of [most, undefined]) for (const first of [JSON.stringify({ version: 1, record: { best: 20 } }), null]) {
    const kept = storage();
    if (first) kept.setItem("one", first); else save("one", kept).game.write(1, { best: 20 });
    const [one, two] = tabs(kept, 2, how);
    one.forget();
    assert.equal(two.behind(), "forgotten");
    two.write({ best: 21 });
    assert.equal(kept.getItem("one"), null);
    // Something new has been kept since, before the other tab had looked.
    one.begin();
    if (how) one.game.joins(how);
    one.game.read(1);
    one.write({ best: 2 });
    assert.equal(two.behind(), "forgotten");
    two.write({ best: 21 });
    assert.deepEqual(two.told, ["forgotten", "forgotten"]);
    assert.deepEqual(save("one", kept).game.read(1), { best: 2 });
  }
});

test("a record that the storage won't take is still the game's own", () => {
  const kept = storage(), [one] = tabs(kept, 1, most);
  one.write({ best: 3 });
  kept.setItem = () => { throw new Error("full"); };
  assert.deepEqual(one.write({ best: 5 }), { best: 5 });
  assert.deepEqual(one.write({ best: 4 }), { best: 5 });
  assert.equal(one.behind(), "");
  one.forget();
  assert.equal(one.exists(), false);
});
