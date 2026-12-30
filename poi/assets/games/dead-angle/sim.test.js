import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { LEVELS } from "./levels.js";
import { createState, makeRobot, stepState } from "./sim.js";

function runRobot(levelIndex, style, seed = 7, maxSteps = 3600) {
  const state = createState(levelIndex, dice(seed));
  const bot = makeRobot(style);
  for (let s = 0; s < maxSteps && state.status === "playing"; s += 1) {
    stepState(state, bot(state));
  }
  return state;
}

test("same seed and inputs produce identical state", () => {
  const a = runRobot(0, "tactical", 42, 600);
  const b = runRobot(0, "tactical", 42, 600);
  assert.equal(a.step, b.step);
  assert.equal(a.score, b.score);
  assert.equal(a.status, b.status);
  assert.equal(a.player.x, b.player.x);
  assert.equal(a.player.y, b.player.y);
});

test("gun is strictly useless in the dark and in red cones", () => {
  const state = createState(0, dice(7));
  // Place enemy 0 in open dark spot directly in front of player
  const e = state.enemies[0];
  e.x = 180;
  e.y = 445;
  stepState(state, { mx: 0, my: 0, aimX: e.x, aimY: e.y, fire: true, dash: false, use: false });
  assert.equal(e.alive, true, "enemy in dark cannot be shot");
  assert.equal(state.dryClicks, 1, "gun clicks dry with no visual lock");

  // Place enemy inside an active red cone (c3 covers SE corner)
  const c3 = state.cameras.find((c) => c.id === "c3");
  state.player.x = 760;
  state.player.y = 445;
  e.x = c3.x + Math.cos(c3.angle) * 100;
  e.y = c3.y + Math.sin(c3.angle) * 100;
  state.player.fireCd = 0;
  stepState(state, { mx: 0, my: 0, aimX: e.x, aimY: e.y, fire: true, dash: false, use: false });
  assert.equal(e.alive, true, "enemy in hostile red cone cannot be shot");
  assert.equal(state.dryClicks, 2, "gun clicks dry on hostile feed");
});

test("gun cleanly one-taps enemies inside a friendly yellow cone and records triage tag", () => {
  const state = createState(0, dice(7));
  const c1 = state.cameras.find((c) => c.id === "c1");
  const e = state.enemies[0];
  // Put player and enemy in clear LOS inside c1 yellow cone
  state.player.x = 110;
  state.player.y = 220;
  e.x = c1.x + Math.cos(c1.angle) * 140;
  e.y = c1.y + Math.sin(c1.angle) * 140;
  stepState(state, { mx: 0, my: 0, aimX: e.x, aimY: e.y, fire: true, dash: false, use: false });
  assert.equal(e.alive, false, "enemy inside yellow cone is incapacitated in one shot");
  assert.equal(state.triageLog.length, 1, "triage tag logged");
});

test("flipping a junction converts linked red cameras to yellow and alerts relay techs", () => {
  const state = createState(2, dice(7)); // Sector 3 has techs
  const j1 = state.junctions[0];
  state.player.x = j1.x;
  state.player.y = j1.y + 10;
  stepState(state, { mx: 0, my: 0, aimX: j1.x, aimY: j1.y, fire: false, dash: false, use: true });
  const linked = state.cameras.filter((c) => c.junction === j1.id);
  assert.ok(linked.length > 0 && linked.every((c) => c.side === "yellow"), "linked cams flipped yellow");
  const tech = state.enemies.find((e) => e.kind === "tech");
  assert.equal(tech.repairTarget, j1.id, "relay tech dispatched to reclaim junction");
});

test("simulated players prove fighting for cones is required and every sector is clearable", () => {
  const summary = [];
  for (let i = 0; i < LEVELS.length; i += 1) {
    const naive = runRobot(i, "naive", 7, 2400);
    const cautious = runRobot(i, "cautious", 7, 3000);
    const human = runRobot(i, "human", 7, 4200);
    const tactical = runRobot(i, "tactical", 7, 4200);
    summary.push({
      sector: i + 1,
      naive: `${naive.status} (${naive.dryClicks} dry)`,
      cautious: `${cautious.status} (${cautious.enemies.filter((e) => !e.alive).length}/${cautious.enemies.length})`,
      human: `${human.status} in ${(human.step / 60).toFixed(1)}s`,
      tactical: `${tactical.status} in ${(tactical.step / 60).toFixed(1)}s (flips:${tactical.conesFlipped}, blinds:${tactical.camsBlinded}, phones:${tactical.phonesRung})`,
    });
    assert.notEqual(naive.status, "cleared", `naive bot must not clear sector ${i + 1} without cones`);
    assert.equal(human.status, "cleared", `300ms human-paced bot should clear sector ${i + 1}: ${JSON.stringify(summary.at(-1))}`);
    assert.equal(tactical.status, "cleared", `tactical bot should clear sector ${i + 1}: ${JSON.stringify(summary.at(-1))}`);
  }
  // Sector 4 has zero starting yellow cones, so cautious camping cannot clear it
  assert.notEqual(runRobot(3, "cautious", 7, 3000).status, "cleared", "cautious camping must fail sector 4");
});
