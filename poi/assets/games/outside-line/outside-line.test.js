import assert from "node:assert/strict";
import { test } from "node:test";
import { cards, flowers, fresh, homeFor, isLast, machines, refuse, restored, settle } from "./campaign.js";
import { ask, beginHome, go, steer, typistStep, youStep } from "./home.js";
import { input } from "../shared/input.js";
import { HOME, HOPS, JOBS } from "./jobs.js";
import { ahead, begin, hold, isHidden, isLaden, order, step, wayLeft } from "./sim.js";

const via = (...ids) => ids.map((id) => HOPS.find((hop) => hop.id === id));
const job = (id) => JOBS.find((one) => one.id === id);
const after = (state, steps) => { for (let many = 0; many < steps; many += 1) step(state); return state; };

test("Pia does in the next steps what was drawn ahead of her", () => {
  const state = begin(job("box"), HOPS, 5);
  order(state, "d1");
  const said = ahead(state, 180);
  after(state, 180);
  assert.deepEqual([said.at(-1).floor, said.at(-1).x], [state.pia.floor, state.pia.x]);
});

test("an order opens its door when it arrives, and not before", () => {
  const state = begin(job("teeth"), via("dentist"), 1);
  order(state, "d1");
  after(state, state.lag - 1);
  assert.equal(state.doors[0].open, 0);
  assert.equal(state.trace.is, false);
  step(state);
  assert.ok(state.doors[0].open);
  assert.equal(state.trace.is, true);
});

test("an order leaves a name on every machine that it goes through, and a wipe takes one off", () => {
  const state = begin(job("teeth"), via("dentist", "library", "carpark"), 1);
  order(state, "d1");
  after(state, state.lag);
  assert.deepEqual(state.names.slice(1), [true, true, true]);
  order(state, "w1");
  after(state, 20);
  assert.deepEqual(state.names.slice(1), [false, true, true]);
  order(state, "w3");
  after(state, 70);
  assert.deepEqual(state.names.slice(1), [true, true, false], "the wipe went through the first two");
  assert.equal(order(state, "w4"), false, "the building isn't a machine");
});

test("Pia stands still for a while in the open, and for as long as it takes in a cupboard", () => {
  const state = begin({ ...job("umbrella"), doors: [], guards: [] }, HOPS, 1);
  hold(state);
  after(state, 200);
  assert.equal(state.pia.held, false);
  while (state.pia.x < 18) step(state);
  hold(state);
  after(state, 600);
  assert.equal(state.pia.held, true);
});

test("a phone that's being talked on keeps the same man for longer", () => {
  const state = begin(job("umbrella"), [], 1);
  order(state, "p1");
  while (state.guards[0].does !== "talk") step(state);
  after(state, 200);
  const left = state.guards[0].left;
  order(state, "p1");
  after(state, state.lag);
  assert.ok(state.guards[0].does === "talk" && state.guards[0].left > left);
});

test("a lock that Pia has started on takes as long as it takes", () => {
  const state = begin(job("teeth"), [], 1);
  while (state.pia.does !== "pick") step(state);
  order(state, "d1");
  after(state, 60);
  assert.ok(state.doors[0].open && state.pia.does === "pick");
});

test("a pocket telephone goes about with its owner, and nobody else answers it", () => {
  const state = begin(job("hotel"), [], 3);
  after(state, 120);
  assert.ok(Math.abs(state.phones[1].x - state.guards[1].x) < 0.1);
  order(state, "p2");
  after(state, 90);
  assert.deepEqual(state.guards.map(({ does }) => does === "talk"), [false, true]);
});

test("a tuba is slow, and doesn't fit in a cupboard", () => {
  const state = begin({ ...job("brass"), doors: [], guards: [] }, [], 1);
  while (!state.pia.got) step(state);
  assert.ok(isLaden(state));
  while (state.pia.x > 20) step(state);
  hold(state);
  assert.equal(isHidden(state), false);
  assert.ok(wayLeft(state) > (state.pia.x - 1) / 2.4 * 60);
});

test("the golf club keeps every name", () => {
  const state = begin(job("teeth"), via("golf"), 1);
  order(state, "d1");
  after(state, 60);
  order(state, "w1");
  after(state, 60);
  assert.equal(state.names[1], true);
});

/** Everything on offer, in order, but for what's refused. */
const campaign = (...refused) => {
  const kept = fresh(), seen = [];
  while (!isLast(kept)) {
    const { job: next } = cards(kept)[0];
    seen.push(next.id);
    if (refused.includes(next.id)) refuse(kept, next); else settle(kept, next, []);
  }
  return { kept, seen };
};

test("what's refused and what isn't decides who asks next, and who comes on the last night", () => {
  const good = campaign("petition"), bad = campaign();
  assert.ok(good.seen.includes("brass") && good.seen.includes("box") && !good.seen.includes("pell"));
  assert.ok(bad.seen.includes("pell") && !bad.seen.includes("brass") && !bad.seen.includes("box"));
  assert.ok(cards(bad.kept).some(({ isLost }) => isLost), "whoever has stopped asking is still in the rack");
  assert.deepEqual([homeFor(good.kept).guards.length, homeFor(bad.kept).guards.length], [3, 4]);
  assert.ok(machines(good.kept, HOME).some(({ id }) => id === "school"));
  assert.ok(machines(bad.kept, HOME).some(({ id }) => id === "golf"));
});

test("a name that's left on a machine is read two jobs later, and flowers put it right", () => {
  const kept = fresh(), of = (id) => machines(kept, job("piano")).find((one) => one.id === id);
  settle(kept, job("teeth"), ["dentist"]);
  assert.equal(of("dentist").isRead, false);
  settle(kept, job("umbrella"), []);
  assert.deepEqual([of("dentist").isRead, of("dentist").hold], [true, 6]);
  assert.equal(flowers(kept, "dentist"), true);
  assert.deepEqual([of("dentist").isRead, kept.money], [false, 80]);
  refuse(kept, job("petition"));
  assert.equal(of("carpark").isShut, true);
});

test("on the last night the player walks, and Pia types it wrong and puts it right", () => {
  const state = beginHome(HOME, via("dentist"), 4), typed = [];
  const move = (steps) => { for (let many = 0; many < steps; many += 1) { step(state, { walks: youStep, types: typistStep }); typed.push(...state.events.splice(0)); } };
  move(60);
  assert.equal(state.pia.x, 34, "nobody moves until they're told to");
  go(state, -1);
  move(60);
  assert.ok(state.pia.x < 32);
  go(state, 0);
  for (let many = 0; many < 6; many += 1) { ask(state, "d"); move(360); }
  assert.ok(typed.some(([kind]) => kind === "slip"));
  assert.ok(typed.some(([kind, name]) => kind === "landed" && name === "d1"));
});

test("a damaged save is a campaign with whatever was still good in it", () => {
  for (const bad of [null, 7, "x", [], { jobs: null }, { money: null }, { due: null, shut: null }, { jobs: [], nights: "3", word: NaN, isOver: 1 }]) {
    assert.deepEqual(restored(bad), fresh());
    assert.ok(cards(restored(bad)).length);
  }
  const mixed = restored({ money: 140, nights: 1, jobs: { teeth: "done", umbrella: null, nothing: "done" }, due: { dentist: 2, school: "x" }, shut: null });
  assert.deepEqual(mixed, { ...fresh(), money: 140, nights: 1, jobs: { teeth: "done" }, due: { dentist: 2 } });
  const { kept } = campaign("petition");
  assert.deepEqual(restored(JSON.parse(JSON.stringify(kept))), kept);
});

test("whoever lets go of an arrow stands still, frozen or paused or not", () => {
  const stage = Object.assign(new EventTarget(), { style: {}, ownerDocument: new EventTarget() }), keys = input(stage), state = beginHome(HOME, [], 4);
  const send = (kind, code) => stage.dispatchEvent(Object.assign(new Event(kind), { code }));
  let was = 0;
  const steps = (isFrozen = false) => { was = steer(state, keys.game, was); if (!isFrozen) step(state, { walks: youStep, types: typistStep }); keys.stepped(); };
  keys.game.bind({ left: ["ArrowLeft"], right: ["ArrowRight"] });
  keys.live(true);
  send("keydown", "ArrowLeft");
  steps();
  assert.ok(state.pia.x < 34);
  steps(true);
  send("keyup", "ArrowLeft");
  steps(true);
  const { x } = state.pia;
  steps();
  assert.equal(state.pia.x, x, "let go of while it was frozen");

  send("keydown", "ArrowLeft");
  steps();
  assert.ok(state.pia.x < x);
  keys.live(false);
  keys.live(true);
  const there = state.pia.x;
  steps();
  assert.equal(state.pia.x, there, "let go of while it was paused");

  go(state, 1);
  steps();
  assert.ok(state.pia.x > there, "a button goes on without a key");
  send("keydown", "ArrowRight");
  send("keydown", "ArrowLeft");
  steps();
  const back = state.pia.x;
  send("keyup", "ArrowLeft");
  steps();
  assert.ok(state.pia.x > back, "the other arrow is still down");
});
