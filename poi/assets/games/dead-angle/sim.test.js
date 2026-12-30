import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { LEVELS } from "./levels.js";
import { SIZES } from "./paint.js";
import { createState, createTriageDeck, makeRobot, seconds, stepState } from "./sim.js";
import { ENDING, TOLD } from "./story.js";

const still = (state) => ({ mx: 0, my: 0, aimX: state.player.x + 80, aimY: state.player.y, fire: false, dash: false, use: false });

function runRobot(levelIndex, style, seed = 7, maxSteps = 4500, bag = null, nudge = 0) {
  const state = createState(levelIndex, dice(seed), bag);
  if (nudge) {
    state.player.x += Math.cos(nudge * 1.57) * 10;
    state.player.y += Math.sin(nudge * 1.57) * 10;
  }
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

test("nobody is hurt before they have pressed anything", () => {
  for (let i = 0; i < LEVELS.length; i += 1) {
    const state = createState(i, dice(7));
    for (let s = 0; s < 1200; s += 1) stepState(state, still(state));
    assert.equal(state.player.hp, 2, `sector ${i + 1} shot somebody who had not started`);
    assert.equal(state.alarmTimer, 0, `sector ${i + 1} raised the alarm on somebody who had not started`);
  }
});

test("the dark hides the player from a guard who is not close", () => {
  const isAimedAt = (distance, x, y) => {
    const state = createState(0, dice(7));
    state.entry = 0;
    Object.assign(state.player, { x, y });
    for (const e of state.enemies.slice(1)) e.alive = false;
    const [guard] = state.enemies;
    Object.assign(guard, { x: x + distance, y, route: [[x + distance, y]], wp: 0, shootCd: 0 });
    stepState(state, still(state));
    return guard.windup > 0;
  };
  assert.equal(isAimedAt(150, 60, 480), false, "seen in the dark from a distance");
  assert.equal(isAimedAt(70, 60, 480), true, "not seen in the dark from close by");
  assert.equal(isAimedAt(150, 160, 130), true, "not seen in the light");
});

test("every sector can be cleared by playing it, and by nothing less", () => {
  assert.equal(LEVELS.length, 9);
  // One run turns on a single shot, so each kind of player has several, from places a step or two apart.
  const clears = (i, style, steps) =>
    [0, 1, 2, 3, 4].filter((n) => runRobot(i, style, 7, steps, null, n).status === "cleared").length;
  for (let i = 0; i < LEVELS.length; i += 1) {
    const name = `sector ${i + 1} (${LEVELS[i].name})`;
    assert.ok(LEVELS[i].brief.length <= 74, `the brief of ${name} is too long (${LEVELS[i].brief.length})`);
    assert.equal(clears(i, "naive", 1200), 0, `running at the guards must not clear ${name}`);
    assert.equal(clears(i, "cautious", 1200), 0, `camping by a phone must not clear ${name}`);
    const human = clears(i, "human", 2400);
    assert.ok(human >= 3, `a human pace cleared ${name} ${human} times in 5`);
    const tactical = clears(i, "tactical", 2400);
    assert.ok(tactical >= 3, `a quick player cleared ${name} ${tactical} times in 5`);
  }
});

test("a click in the frozen steps after a hit is kept, and nothing shakes in them", () => {
  const state = createState(0, dice(7));
  state.entry = 0;
  state.hitstop = 3;
  const { x, y } = state.player;
  stepState(state, { ...still(state), fire: true });
  assert.equal(state.dryClicks, 0);
  assert.deepEqual([state.player.x, state.player.y], [x, y]);
  for (let i = 0; i < 6; i += 1) stepState(state, still(state));
  assert.equal(state.dryClicks, 1);
});

test("a payphone says whether anybody heard it", () => {
  for (const isNear of [true, false]) {
    const state = createState(0, dice(7));
    const phone = state.phones[0];
    [state.player.x, state.player.y] = [phone.x + 10, phone.y + 20];
    for (const [i, e] of state.enemies.entries()) [e.x, e.y] = isNear ? [phone.x + 60 + i * 20, phone.y + 60] : [phone.x, phone.y + 5000];
    stepState(state, { ...still(state), use: true });
    const call = state.events.find((ev) => ev.kind === "phone");
    assert.equal(call.heard > 0, isNear);
    assert.equal(/NOBODY/.test(state.activeTag.text), !isNear);
  }
});

test("every floor has its furniture, its windows and its words", () => {
  for (const level of LEVELS) {
    for (const [kind] of level.pieces.map((piece) => [piece].flat())) assert.ok(SIZES[kind], `${level.name}: ${kind}`);
    assert.ok(level.back.filter(([kind]) => kind === "window").length <= 8, level.name);
    assert.ok(TOLD[level.id].length > 0, level.name);
  }
  assert.equal(TOLD.length, LEVELS.length + 1);
  const count = (name) => LEVELS.reduce((sum, level) => sum + level[name].length, 0);
  assert.equal(count("cameras"), 38);
  assert.match(ENDING[0], /thirty-eight cameras on nine floors/);
});

test("the clock starts when the player does", () => {
  const state = createState(0, dice(7));
  for (let i = 0; i < 120; i += 1) stepState(state, still(state));
  assert.equal(seconds(state), 0);
  for (let i = 0; i < 60; i += 1) stepState(state, { ...still(state), mx: 1 });
  assert.equal(seconds(state), 1);
});

test("nobody walks at a wall that stands between two cells of the grid", () => {
  for (let level = 0; level < LEVELS.length; level += 1) {
    for (const style of ["human", "tactical", "cautious"]) {
      const state = createState(level, dice(7));
      const bot = makeRobot(style);
      const pushing = new Map();
      for (let i = 0; i < 2400 && state.status === "playing"; i += 1) {
        const ctrl = bot(state);
        const { x, y } = state.player;
        const isFrozen = state.hitstop > 0;
        stepState(state, ctrl);
        if (isFrozen) continue;
        const isPushing = (who, isTrying, moved) => {
          pushing.set(who, isTrying && moved < 0.3 ? (pushing.get(who) ?? 0) + 1 : 0);
          return pushing.get(who) >= 60;
        };
        for (const e of state.enemies) {
          const isStuck = isPushing(e, e.alive && (e.vx || e.vy), Math.hypot(e.x - e.prevX, e.y - e.prevY));
          assert.ok(!isStuck, `${LEVELS[level].name}, ${style}: a guard at ${e.x | 0}, ${e.y | 0}`);
        }
        const isStuck = isPushing(state.player, ctrl.mx || ctrl.my, Math.hypot(state.player.x - x, state.player.y - y));
        assert.ok(!isStuck, `${LEVELS[level].name}, ${style}: the player at ${x | 0}, ${y | 0}`);
      }
    }
  }
});

test("a payphone fetches the two nearest guards, in whatever order they are listed", () => {
  const state = createState(0, dice(7));
  state.entry = 0;
  const [phone] = state.phones;
  state.phones.length = 1;
  phone.range = 1000;
  Object.assign(state.player, { x: phone.x, y: phone.y + 30 });
  state.enemies.forEach((e, i) => Object.assign(e, { x: phone.x + 300 - i * 30, y: phone.y + 60, investigate: null, alert: 0 }));
  stepState(state, { ...still(state), use: true });
  const near = [...state.enemies].sort((a, b) => Math.hypot(a.x - phone.x, a.y - phone.y) - Math.hypot(b.x - phone.x, b.y - phone.y));
  assert.deepEqual(near.map((e) => e.investigateReason === "phone"), near.map((_, i) => i < 2));
});
