// Time and chance. A game moves in steps of a sixtieth of a second and takes every random number from its seed, so the
// same seed and the same number of steps are the same moment.

export const RATE = 60;

/** Numbers from 0 up to 1 that look random and are the same for the same seed. `below(n)` is a whole one under `n`. */
export const dice = (seed) => {
  let state = seed >>> 0;
  const roll = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
  roll.below = (n) => Math.floor(roll() * n);
  return roll;
};

/** Turns the milliseconds between two frames into whole steps, and how far it is to the next one. */
export const clock = () => {
  let owed = 0;
  return (passed, pace = 1) => {
    // After a long gap the game goes on from where it was, and doesn't hurry to catch up.
    let frames = (Math.min(Math.max(passed, 0), 100) * RATE) / 1000;
    // A screen's own timing wavers by a little, which would show as a step missed here and doubled there.
    const near = Math.round(frames * 2) / 2;
    if (near && Math.abs(frames - near) < 0.04) frames = near;
    owed += frames * pace;
    const steps = Math.floor(owed);
    owed -= steps;
    return { steps, between: owed };
  };
};
