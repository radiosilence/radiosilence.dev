import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { lines, play } from "./play.js";
import { EARS, wanderer } from "./robot.js";
import { ASKED, BOLTS, LAST, LOCK, LOOKS, THINGS } from "./script.js";

const STYLES = [
  () => EARS.chase(20), EARS.ahead, EARS.stay, () => () => "b",
  () => EARS.editor(["warm", "key", "len", "ask", "kettle", "ward", "asha", "plot"], ["harm"]),
];

test("whatever anybody does they get home, and every line outside a call is said to somebody", { timeout: 60000 }, () => {
  const seen = new Set(), ends = {};
  let backs = 0, longest = 0;
  for (let seed = 1; seed <= 220; seed += 1) {
    // Some begin on the second night after a bad first one, because what is left to do for Sunny is easy to miss.
    const game = play(seed % 4 ? {} : { was: { night: 2, taken: [3, 6], flags: ["lockDone", "robbed"], known: [] } }), { s } = game;
    const robot = wanderer({ dice: dice(seed), ear: STYLES[seed % STYLES.length](), rings: 0.9, takes: 0.3 });
    let step = 0, last = null;
    for (; step < 200000 && !s.isOver; step += 1) {
      if (s.mode === "say") for (const line of s.say) seen.add(line.pieces ? line.kind : line.text);
      if (s.lastly) seen.add(s.lastly.looks);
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
  for (const [id, some] of Object.entries(LAST)) for (const [when, one] of some) want(`last ${id} ${when}`, one.looks);
  for (const block of [...Object.values(ASKED), ...Object.values(LOCK)]) want("said", lines(block).findLast(({ pieces }) => !pieces).text);
  assert.equal(Object.keys(ends).length, 7, JSON.stringify(ends));
  assert.ok(backs > 0 && longest < 200000);
  assert.deepEqual(missing, []);
});
