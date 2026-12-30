import assert from "node:assert/strict";
import { test } from "node:test";
import { atDoor, begin, near, open, step } from "./room.js";
import { rooms } from "./market.js";
import { replay, runs } from "./runner.js";

const play = (room, plan, mashEvery = null) => {
  const s = begin(room);
  for (const action of replay(plan)) {
    if (mashEvery === null) step(s, action);
    else step(s, { ...action, pull: mashEvery > 0 && s.time % mashEvery === 0 });
    if (s.lost || s.won) break;
  }
  return s;
};

test("the porter repeats turns exactly 90 steps behind", () => {
  const s = begin(0);
  const feet = [s.player];
  for (const action of replay("R44 D10 L26 U4 R10 D5 R12 L9 U6")) {
    step(s, action);
    feet.push(s.player);
    assert.deepEqual(s.porter, feet[Math.max(0, s.time - 90)]);
  }
});

test("a return takes 15 steps along the actual corner and spends the line", () => {
  const s = play(3, "R86 D24 L24");
  const trail = [s.porter, ...s.path];
  const before = s.time;
  for (let i = 1; i <= 15; i++) {
    step(s, { pull: true });
    assert.deepEqual(s.player, trail[90 - i * 6]);
    assert.equal(s.porter, trail[0]);
    assert.ok(!s.room.walls.some((wall) => near(s.player, wall, 10)));
  }
  assert.equal(s.time - before, 15);
  assert.equal(s.path.length, 0);
  assert.equal(s.pulled, 2);
  assert.ok(open(s));
  for (let i = 0; i < 60; i++) step(s, { dx: 1, pull: true });
  assert.equal(s.returns, 1);
  assert.ok(s.won);
});

test("a missed trap, a premature return and a deliberate catch have distinct outcomes", () => {
  assert.match(play(0, "R80 D111").lost, /porter hit/);
  const early = play(0, "R80 D30 S15");
  assert.match(early.notice, /Too soon/);
  assert.ok(!open(early));
  assert.ok(open(play(0, "R80 D57 S15")));
});

test("ice is safe for the leader and lethal only on the later footfall", () => {
  assert.equal(play(1, "R138").lost, "");
  assert.match(play(1, "R139").lost, /slipped/);
  const s = play(1, "R122 S15");
  assert.ok(open(s));
  assert.equal(s.returns, 1);
});

test("the trolley rolls back unless the porter is on the pad", () => {
  const miss = play(2, "R91 S15");
  assert.equal(miss.tray.x, miss.room.tray.x);
  assert.equal(miss.tray.y, miss.room.tray.y);
  const hit = play(2, "R88 D45 S15");
  assert.ok(near(hit.parked, hit.room.tray.pad));
  assert.ok(open(hit));
});

test("single catches are refused for linked guards and the lift has a deadline", () => {
  assert.match(play(3, "R88 D24 S15").notice, /both/);
  assert.match(play(4, "R75 S15 R92 U34 R33 S15 R301").lost, /lift left/);
});

for (const [index, room] of rooms.entries()) {
  test(room.name + " rewards timed pulls over repeated or missing presses", () => {
    const s = play(index, runs[index]);
    assert.equal(s.lost, "");
    assert.ok(s.won);
    if (room.shutter) assert.ok(atDoor(s, s.player) && atDoor(s, s.porter));
    const finish = s.time;
    step(s, { dx: -1, pull: true });
    assert.equal(s.time, finish);
    for (const interval of [0, 6, 8, 12, 15]) {
      assert.ok(!play(index, runs[index], interval).won);
    }
  });

  test(room.name + " allows at least a third of a second for the last pull", () => {
    const commands = runs[index].split(" ");
    const lastMove = commands.lastIndexOf("S15") - 1;
    const original = commands[lastMove];
    let streak = 0, best = 0;
    for (let duration = 1; duration <= Number(original.slice(1)) + 90; duration++) {
      commands[lastMove] = original[0] + duration;
      const s = play(index, commands.join(" "));
      streak = s.won ? streak + 1 : 0;
      best = Math.max(best, streak);
    }
    assert.ok(best >= 20, room.name + " gives " + best + " steps");
  });
}
