import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { LEVELS } from "./levels.js";
import { createState, createTriageDeck, makeRobot, stepState } from "./sim.js";

function runRobot(levelIndex, style, seed = 7, maxSteps = 4500, bag = null) {
  const state = createState(levelIndex, dice(seed), bag);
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
  const e = state.enemies[0];
  e.x = 180;
  e.y = 445;
  stepState(state, { mx: 0, my: 0, aimX: e.x, aimY: e.y, fire: true, dash: false, use: false });
  assert.equal(e.alive, true, "enemy in dark cannot be shot");
  assert.equal(state.dryClicks, 1, "gun clicks dry with no visual lock");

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

test("buffered click fires automatically when cooldown finishes", () => {
  const state = createState(0, dice(7));
  const c1 = state.cameras.find((c) => c.id === "c1");
  const e1 = state.enemies[0];
  const e2 = state.enemies[1];
  state.player.x = 110;
  state.player.y = 220;
  e1.x = c1.x + Math.cos(c1.angle) * 125;
  e1.y = c1.y + Math.sin(c1.angle) * 125;
  e2.x = c1.x + Math.cos(c1.angle + 0.14) * 165;
  e2.y = c1.y + Math.sin(c1.angle + 0.14) * 165;

  // Fire at e1
  stepState(state, { mx: 0, my: 0, aimX: e1.x, aimY: e1.y, fire: true, dash: false, use: false });
  assert.equal(e1.alive, false);
  // Advance past hitstop (3 steps), then click while fireCd is still ticking down
  for (let i = 0; i < 6; i += 1) {
    stepState(state, { mx: 0, my: 0, aimX: e2.x, aimY: e2.y, fire: i === 5, dash: false, use: false });
  }
  assert.equal(e2.alive, true, "still on cooldown before buffer fires");
  // Let remaining cooldown elapse without pressing fire again
  for (let i = 0; i < 8; i += 1) {
    stepState(state, { mx: 0, my: 0, aimX: e2.x, aimY: e2.y, fire: false, dash: false, use: false });
  }
  assert.equal(e2.alive, false, "buffered click fired automatically as soon as gun cycled");
});

test("triage jokes do not repeat across an entire campaign run", () => {
  const bag = createTriageDeck(dice(99));
  const seen = new Set();
  for (let i = 0; i < LEVELS.length; i += 1) {
    const st = runRobot(i, "tactical", 7 + i, 4500, bag);
    for (const line of st.triageLog) {
      assert.equal(seen.has(line), false, `duplicate triage tag across campaign: ${line}`);
      seen.add(line);
    }
  }
  assert.ok(seen.size >= 40, `expected 40+ unique triage tags across campaign, got ${seen.size}`);
});

test("blackout finale warns smoothly before dropping a camera", () => {
  const st = createState(LEVELS.length - 1, dice(7));
  let sawWarn = false;
  let sawOff = false;
  for (let i = 0; i < 420; i += 1) {
    stepState(st, { mx: 0, my: 0, aimX: 200, aimY: 455, fire: false, dash: false, use: false });
    if (st.brownoutWarnCam >= 0 && st.cameras[st.brownoutWarnCam].brownoutWarn > 0) sawWarn = true;
    if (st.brownoutCam >= 0) {
      assert.equal(sawWarn, true, "camera must warn before going offline");
      sawOff = true;
      break;
    }
  }
  assert.equal(sawOff, true, "blackout should cut a camera during cycle");
});

test("all nine sectors have short non-truncating briefs and pass simulated players", () => {
  assert.equal(LEVELS.length, 9);
  for (let i = 0; i < LEVELS.length; i += 1) {
    assert.ok(LEVELS[i].brief.length <= 74, `sector ${i + 1} brief too long (${LEVELS[i].brief.length})`);
    const naive = runRobot(i, "naive", 7, 2400);
    const cautious = runRobot(i, "cautious", 7, 3000);
    const human = runRobot(i, "human", 7, 4800);
    const tactical = runRobot(i, "tactical", 7, 4800);
    assert.notEqual(naive.status, "cleared", `naive bot must not clear sector ${i + 1}`);
    assert.notEqual(cautious.status, "cleared", `cautious camping must not clear sector ${i + 1} (${LEVELS[i].name})`);
    assert.equal(
      human.status,
      "cleared",
      `human-paced bot should clear sector ${i + 1} (${LEVELS[i].name}): ${human.status} at ${(human.step / 60).toFixed(1)}s`,
    );
    assert.equal(
      tactical.status,
      "cleared",
      `tactical bot should clear sector ${i + 1} (${LEVELS[i].name}): ${tactical.status} at ${(tactical.step / 60).toFixed(1)}s`,
    );
  }
  // Concourse (sector 6, index 5) has zero starting yellow cones, so cautious camping fails
  assert.notEqual(runRobot(5, "cautious", 7, 3000).status, "cleared", "cautious camping must fail Concourse");
});
