import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { lines, play } from "./play.js";
import { EARS, wanderer } from "./robot.js";
import { ASKED, ASKED_AGAIN, BOLTS, BOOKED, LOCK, LOOKS, THINGS } from "./script.js";

const STYLES = [
  () => EARS.chase(20), EARS.ahead, EARS.stay, () => () => "b",
  () => EARS.editor(["warm", "key", "len", "ask", "kettle", "ward", "asha", "plot"], ["harm"]),
];

test("whatever anybody does they get home, and every line outside a call is said to somebody", { timeout: 60000 }, () => {
  const seen = new Set(), ends = {};
  let backs = 0, longest = 0;
  for (let seed = 1; seed <= 220; seed += 1) {
    const game = play({ was: seed % 2 ? null : { night: 1, taken: [], flags: ["again"], known: [] } }), { s } = game;
    const robot = wanderer({ dice: dice(seed), ear: STYLES[seed % STYLES.length](), rings: 0.9, takes: 0.3 });
    let step = 0, last = null;
    for (; step < 200000 && !s.isOver; step += 1) {
      if (s.mode === "say") for (const line of s.say) seen.add(line.pieces ? line.kind : line.text);
      if (step % 8 === 0 && s.mode === "street") { const spot = game.near(); if (spot && spot.x !== last) seen.add(game.looks(spot)); }
      game.step(robot(game));
    }
    assert.ok(s.isOver, `seed ${seed} never got home: ${s.mode}, night ${s.night}`);
    ends[s.last] = (ends[s.last] ?? 0) + 1;
    backs += s.putBack;
    longest = Math.max(longest, step);
  }
  const missing = [];
  const want = (name, text) => { if (!seen.has(text)) missing.push(`${name}: ${text}`); };
  for (const [what, all] of Object.entries({ look: LOOKS, bolts: BOLTS })) for (const [id, some] of Object.entries(all)) for (const [when, text] of some) want(`${what} ${id} ${when}`, text);
  for (const [id, thing] of Object.entries(THINGS)) for (const [when, text] of thing.looks) want(`${id} ${when}`, text);
  const caller = [ASKED, ASKED_AGAIN].flatMap((all) => Object.values(all).flat().map(([, block]) => block));
  for (const block of [...caller, ...Object.values(BOOKED), ...Object.values(LOCK)]) want("said", lines(block).findLast(({ pieces }) => !pieces).text);
  assert.equal(Object.keys(ends).length, 7, JSON.stringify(ends));
  assert.ok(backs > 0 && longest < 200000);
  assert.deepEqual(missing, []);
});
