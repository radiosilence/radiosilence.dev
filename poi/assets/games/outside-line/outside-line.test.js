import assert from "node:assert/strict";
import { test } from "node:test";
import { HOPS, JOBS } from "./jobs.js";
import { play, robot } from "./robot.js";
import { ahead, begin, hold, order, step } from "./sim.js";

const via = (...ids) => ids.map((id) => HOPS.find((hop) => hop.id === id));
const job = (id) => JOBS.find((one) => one.id === id);
const after = (state, steps) => { for (let many = 0; many < steps; many += 1) step(state); return state; };
const wins = (id, hops, kind) => [1, 2, 3].filter((seed) => (
  play(job(id), hops, seed * 7919, kind ? robot({ ...kind, seed }) : () => {}).over === "out"
)).length;

test("Pia does in the next steps what was drawn ahead of her", () => {
  const state = begin(job("bank"), HOPS, 5);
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

test("nobody gets past a guard by leaving Pia to it", () => {
  for (const { id, guards } of JOBS) if (guards.length) assert.equal(wins(id, HOPS), 0, id);
});

test("every job can be done by somebody who takes a quarter of a second to react", () => {
  const ways = { teeth: ["dentist", "library"], umbrella: ["dentist", "library"], piano: ["library", "carpark", "bowling"], clinic: ["carpark", "bowling", "aquarium"], bank: HOPS.map(({ id }) => id) };
  for (const [id, hops] of Object.entries(ways)) assert.ok(wins(id, via(...hops), { reaction: 250 }) >= 2, id);
});

test("somebody who orders a door when Pia is already at it doesn't get through the clinic", () => {
  assert.equal(wins("clinic", via("carpark", "bowling", "aquarium"), { reaction: 250, leads: false }), 0);
});

test("a lock that Pia has started on takes as long as it takes", () => {
  const state = begin(job("teeth"), [], 1);
  while (state.pia.does !== "pick") step(state);
  order(state, "d1");
  after(state, 60);
  assert.ok(state.doors[0].open && state.pia.does === "pick");
});
