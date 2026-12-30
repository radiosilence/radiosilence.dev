import assert from "node:assert/strict";
import { test } from "node:test";
import { atDoor, begin, doomed, enemy, lit, near, onLine, open, ready, step, wound } from "./room.js";
import { rooms } from "./market.js";
import { join, kept, recall } from "./progress.js";
import { pulls, replay, runs, targets } from "./runner.js";
import { ALONE, hint, verdict } from "./words.js";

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
  const s = play(3, "R92 D23 L38");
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

test("a short return can lift ice without a guard or a misleading warning", () => {
  const s = play(4, "R58 S15");
  assert.equal(s.ice, null);
  assert.equal(s.notice, "");
  assert.equal(s.pulled, 0);
  const together = play(4, "R113 S15");
  assert.equal(together.ice, null);
  assert.equal(together.pulled, 1);
  assert.equal(together.lost, "");
});

test("the line shows where the porter will come to harm, and when", () => {
  for (const [index, room] of rooms.entries()) {
    const s = begin(index), told = [];
    for (const action of replay(runs[index].replaceAll("S15", "R0") + " R200")) {
      step(s, action);
      if (s.lost || s.won) break;
      const first = doomed(s).indexOf(true);
      if (first >= 0) told.push(s.time + 91 - s.path.length + first);
    }
    if (!/porter/.test(s.lost)) continue;
    assert.ok(told.length > 40, `${room.name} gave ${told.length} steps of warning`);
    assert.equal(told.at(-1), s.time, room.name);
  }
  assert.ok(!doomed(play(0, "R40")).includes(true));
  assert.ok(doomed(play(0, "R80 D57")).includes(true));
  assert.ok(!doomed(play(0, "R80 D57 S15 D20")).includes(true));
});

test("the outer edge of the leader can trip a guard ring", () => {
  const s = play(1, "R77");
  assert.ok(s.guards[0].x - s.player.x > 24);
  assert.equal(s.guards[0].age, 0);
});

test("only the porter can sound the bell", () => {
  assert.ok(play(8, "R57").bell);
  assert.equal(play(8, "R123").bell, null);
});

test("a partial collection leaves all the numbered slips in place", () => {
  const partial = play(5, "R110 S15 D30 R95 S15");
  assert.equal(partial.tickets.length, 2);
  assert.match(partial.notice, /highest to 1/);
  const done = play(5, runs[5]);
  assert.equal(done.tickets, null);
  assert.deepEqual(done.hits.map((hit) => hit.kind), ["guard", "slip", "slip"]);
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

  // How many steps early or late the pull after `upto` may come, still walking the same way, and catch the same things.
  const slack = (commands, pull) => {
    const [, way, steps] = commands[pull - 1].match(/^([A-Z]+)(\d+)$/);
    const caught = (duration) => {
      const s = play(index, [...commands.slice(0, pull - 1), way + duration, "S15"].join(" "));
      return s.lost || s.hits.map((hit) => hit.kind).sort().join();
    };
    const wanted = caught(Number(steps));
    let from = Number(steps), to = from;
    while (from > 1 && caught(from - 1) === wanted) from--;
    while (to < Number(steps) + 90 && caught(to + 1) === wanted) to++;
    return to - from + 1;
  };

  test(room.name + " allows time for every pull", () => {
    for (const [plan, least] of [[runs[index], 18], [room.fewest, 12]]) {
      const commands = plan?.split(" ") ?? [];
      commands.forEach((command, at) => {
        if (command !== "S15") return;
        const steps = slack(commands, at);
        assert.ok(steps >= least, `${room.name} gives ${steps} steps for the pull after ${commands.slice(0, at).join(" ")}`);
      });
    }
  });

  if (room.fewest) test(room.name + " can be done in fewer pulls than its demonstration", () => {
    const s = play(index, room.fewest);
    assert.equal(s.lost, "");
    assert.ok(s.won);
    assert.equal(s.returns, targets[index]);
    assert.ok(targets[index] < pulls(runs[index]));
  });
}

test("the line has to go all the way round the winch, either way, and close to it or not", () => {
  const winch = { x: 100, y: 100 };
  const round = (degrees, radius) => Array.from({ length: 60 }, (_, i) => {
    const angle = degrees / 180 * Math.PI * i / 59;
    return { x: 100 + radius * Math.cos(angle), y: 100 + radius * Math.sin(angle) };
  });
  for (const way of [1, -1]) for (const radius of [22, 40]) {
    assert.ok(wound(round(way * 300, radius), winch).turn < 1);
    assert.equal(wound(round(way * 345, radius), winch).turn, 1);
  }
  assert.ok(wound([...round(200, 30), ...round(200, 30).reverse()], winch).turn < 1);
});

test("the shutter is in the way until the winch is turned", () => {
  const blocked = play(13, "R30 D9 R40 U9 R125");
  assert.ok(blocked.player.x < blocked.gate.x);
  const half = play(13, "R30 D9 R28 U18 S15");
  assert.ok(half.winch);
  assert.match(half.notice, /Nothing caught/);
  const turned = play(13, "R30 D9 R28 U18 L28 D7 S15 D9 R40 U9 R40");
  assert.equal(turned.winch, null);
  assert.ok(turned.player.x > turned.room.gate.x);
  assert.ok(!near(turned.player, { ...turned.room.winch, w: 0, h: 0 }, 19));
});

test("a loop that is too wide for the line says so, and so does one that stops short", () => {
  const wide = play(13, "R28 D16 R32 U32 L32 D16 S15");
  assert.ok(wide.winch);
  assert.match(wide.notice, /closer/);
  // What was walked before that pull doesn't count towards the next.
  assert.match(play(13, "R28 D16 R32 U32 L32 D16 S15 L10 S15").notice, /Nothing caught/);
  const short = play(13, "R30 D9 R28 U18 L14 S15");
  assert.ok(short.winch);
  assert.match(short.notice, /Not quite/);
});

test("the lift takes whoever is drawn on its edge, and says who was missing when it goes", () => {
  const lift = (you, porter) => {
    const s = begin(4);
    Object.assign(s, { ice: null, guards: [], closes: 10, player: you, porter, path: Array(90).fill(porter) });
    for (let i = 0; i < 10; i++) step(s, {});
    return s;
  };
  const { exit } = rooms[4], edge = { x: 580, y: exit + 42 }, away = { x: 480, y: exit + 120 };
  assert.ok(lift(edge, edge).won);
  assert.match(lift(edge, away).lost, /Give the porter time/);
  assert.match(lift(away, away).lost, /Both of you/);
});

test("a finished room doesn't ask for anything while the line comes in", () => {
  const s = begin(17);
  for (const action of replay(runs[17])) {
    step(s, action);
    if (open(s) && !s.won) assert.equal(hint(s), s.room.quip);
  }
  assert.ok(s.won);
});

test("slips round a winch can only be collected one way", () => {
  const s = play(16, "R70 S15 R92 U23 L18");
  for (const action of replay("L14 D23 R18 S15")) step(s, action);
  assert.equal(s.tickets.length, 4);
});

test("a guard's lamps go out before he moves, and nobody stands on another", () => {
  for (const [index, room] of rooms.entries()) {
    const { guards } = begin(index);
    guards.forEach((g, i) => {
      assert.ok(g.lamps >= 1 && g.lamps <= 3, room.name);
      assert.equal(lit(g), g.lamps);
      assert.deepEqual([-1, 0, g.lamps * 4, g.lamps * 8, 90].map((age) => ready({ ...g, age })), [0, 0, 0.5, 1, 1]);
      for (let age = 0; age < 60; age++) assert.equal(lit({ ...g, age }) > 0, age < g.lamps * 8);
      assert.deepEqual(enemy({ ...g, age: g.lamps * 8 }), { x: g.x, y: g.from });
      for (const other of guards.slice(i + 1)) assert.ok(Math.hypot(g.x - other.x, g.from - other.from) > 40, room.name);
    });
  }
});

test("a line that caught nothing is only too soon if a guard is still coming", () => {
  assert.match(play(0, "R80 D30 S15").notice, /Too soon/);
  assert.equal(play(0, "R20 S15").notice, "Nothing caught on that line.");
});

test("late rooms keep the hint back, but not what has just happened", () => {
  for (const [index, room] of rooms.entries()) {
    const s = begin(index);
    assert.ok(hint(s), room.name);
    assert.equal(hint(s, { help: false }), "");
  }
  assert.deepEqual(rooms.filter((room) => room.teaches).map((room) => rooms.indexOf(room) >= ALONE), [true, true]);
  assert.match(hint(play(7, "R10 S15"), { help: false }), /line/);
  assert.match(hint(play(0, "R80 D111"), { help: false }), /porter/);
  assert.match(hint(play(8, "R78 U33 R60")), /the guard onto/);
  const armed = play(0, "R80 D57");
  assert.ok(onLine(armed, enemy(armed.guards[0])));
  assert.match(hint(armed, { press: "Pull" }), /^Press Pull /);
});

test("the verdict gives the player's own pulls beside the target", () => {
  assert.equal(verdict(3, 2), "3 pulls, 2 is possible");
  assert.equal(verdict(1, 1), "1 pull, the fewest");
  assert.equal(verdict(1, 2), "1 pull, fewer than we managed");
});

test("saves from before the rooms were rebuilt open where they were left", () => {
  const old = { level: 24, unlocked: 23, best: Array(24).fill(2) };
  const now = recall(old, 24);
  assert.equal(now.level, 23);
  assert.equal(now.unlocked, 23);
  assert.deepEqual(now.best.flatMap((n, i) => (n ? [] : [i])), [13, 14, 16, 20, 22]);
  assert.deepEqual(recall(JSON.parse(JSON.stringify(kept({ unlocked: 23, best: Array(24).fill(2) }))), 24).best, Array(24).fill(2));
  assert.deepEqual(recall({ level: 4 }, 24), { level: 3, unlocked: 3, best: Array(24).fill(null) });
});

test("two tabs keep the furthest room and the fewest pulls of either", () => {
  const of = (unlocked, ...pulls) => kept({ unlocked, best: Array.from({ length: 24 }, (_, i) => pulls[i] ?? null) });
  assert.deepEqual(join(of(4, 3, 1, null, 5), of(2, 2, 4)), of(4, 2, 1, null, 5));
  assert.deepEqual(join(of(1, 3), of(3, 4, 2, 2)), of(3, 3, 2, 2));
  // What was kept before the rooms were rebuilt is only good for the rooms that weren't.
  const old = { level: 24, unlocked: 23, best: Array(24).fill(1) }, now = join(old, of(0, 2));
  assert.equal(now.unlocked, 23);
  assert.deepEqual(now, kept(recall(old, 24)));
  for (const was of [7, "x", [], { best: "x", unlocked: 99 }]) assert.deepEqual(join(was, of(2, 2)), of(2, 2));
});

test("a damaged save starts from what can be made out", () => {
  const nothing = { level: 0, unlocked: 0, best: Array(24).fill(null) };
  for (const record of [null, undefined, 7, "x", [], {}, { level: null, unlocked: null, best: null },
    { level: 99, unlocked: 99, best: "x" }, { level: -1, unlocked: -1 }, { level: 2.5, unlocked: "length", best: { length: 3 } }]) {
    assert.deepEqual(recall(record, 24), nothing);
  }
  assert.deepEqual(recall({ level: 2, unlocked: 1, best: [null, -3, "a", {}, 1.5, 2] }, 24).best.slice(0, 6), [null, null, null, null, null, 2]);
});
