import assert from "node:assert/strict";
import { test } from "node:test";
import { ACROSS, DOWN, flashes } from "./flashes.mjs";

const CELLS = ACROSS * DOWN;
/** Two seconds of a picture whose first `lit` cells are as bright as `level` says and whose others stay dark. */
const film = (level, lit = CELLS) => Array.from({ length: 120 }, (_, step) => (
  Array.from({ length: CELLS }, (_, cell) => (cell < lit ? level(step) : 0.05))
));

test("what stays as it is, or changes once, doesn't flash", () => {
  assert.deepEqual(flashes(film(() => 0.5)), []);
  assert.deepEqual(flashes(film((step) => (step < 60 ? 0 : 1))), []);
  assert.deepEqual(flashes(film((step) => step / 120)), []);
});

test("one flash of the whole picture is one too many", () => {
  assert.match(flashes(film((step) => (step === 40 ? 1 : 0)))[0], /whole picture flashes at step 41/);
});

test("a flash that fades is a flash", () => {
  assert.equal(flashes(film((step) => (step < 40 ? 0 : Math.max(0, 1 - (step - 40) / 30)))).length, 1);
});

test("a part may flash three times in a second and no more", () => {
  const blinks = (many) => (step) => (step < many * 10 && step % 10 < 5 ? 1 : 0);
  assert.deepEqual(flashes(film(blinks(3), 10)), []);
  assert.match(flashes(film(blinks(6), 10))[0], /part of the picture/);
  assert.deepEqual(flashes(film(blinks(6), 3)), [], "somewhere small enough");
});
