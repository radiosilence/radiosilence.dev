// The players made of numbers, who say whether a job can be done and whether it matters how.

import assert from "node:assert/strict";
import { test } from "node:test";
import { fresh, homeFor, settle } from "./campaign.js";
import { HOPS, JOBS } from "./jobs.js";
import { homeRobot, play, playHome, robot } from "./robot.js";

const via = (...ids) => ids.map((id) => HOPS.find((hop) => hop.id === id));
const job = (id) => JOBS.find((one) => one.id === id);
const wins = (id, hops, kind) => [1, 2, 3].filter((seed) => (
  play(job(id), hops, seed * 7919, kind ? robot({ ...kind, seed }) : () => {}).over === "out"
)).length;

test("nobody gets past a guard by leaving Pia to it", () => {
  for (const { id, guards } of JOBS) if (guards.length) assert.equal(wins(id, HOPS), 0, id);
});

test("every job can be done by somebody who takes a quarter of a second to react, on the way that it suggests", () => {
  for (const { id, route } of JOBS) if (id !== "pell") assert.ok(wins(id, via(...route), { reaction: 250 }) >= 2, id);
});

test("somebody who orders a door when Pia is already at it doesn't get through the clinic", () => {
  assert.equal(wins("clinic", via("carpark", "bowling", "aquarium"), { reaction: 250, leads: false }), 0);
});

test("the last night can be won, whoever has been helped", () => {
  for (const helped of ["box", "petition"]) {
    const kept = fresh();
    settle(kept, job(helped), []);
    const won = [1, 2, 3].filter((seed) => playHome(homeFor(kept), via("dentist"), seed * 7919, homeRobot({ seed })).over === "out");
    assert.ok(won.length >= 2, helped);
  }
});
