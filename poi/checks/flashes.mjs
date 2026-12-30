// Whether a run of pictures flashes. A flash is brighter and back, or darker and back, by a tenth of the whole range with
// the darker of the two under 0.8, as WCAG 2.3.1 has it. Its limit is three in a second over a part of the picture. Over
// the whole picture the limit here is none.

export const RATE = 60;
export const [ACROSS, DOWN] = [16, 9];
const CHANGE = 0.1;
const BRIGHT = 0.8;
/** How many of the 144 cells may break the limit at once: about the area that WCAG allows. */
const CELLS = 3;

/** The steps at which something turned from getting brighter to getting darker, or the other way, each by enough. */
const turns = (levels) => {
  const found = [];
  let [low, high, way] = [levels[0], levels[0], 0];
  levels.forEach((level, step) => {
    if (way <= 0 && level - low >= CHANGE && low < BRIGHT) { found.push(step); way = 1; high = level; }
    else if (way >= 0 && high - level >= CHANGE && level < BRIGHT) { found.push(step); way = -1; low = level; }
    if (way > 0) { high = Math.max(high, level); low = high; }
    else if (way < 0) { low = Math.min(low, level); high = low; }
    else { low = Math.min(low, level); high = Math.max(high, level); }
  });
  return found;
};

/** `frames` has an array of cells for each step, each with its relative luminance from 0 to 1. Gives what is wrong. */
export const flashes = (frames) => {
  const wrong = [];
  const whole = turns(frames.map((cells) => cells.reduce((sum, level) => sum + level, 0) / cells.length));
  whole.forEach((step, at) => {
    if (at && step - whole[at - 1] <= RATE) wrong.push(`the whole picture flashes at step ${step}`);
  });
  const over = [];
  for (let cell = 0; cell < frames[0].length; cell += 1) {
    const found = turns(frames.map((cells) => cells[cell]));
    // A flash is two turns, so a fourth flash in a second is the eighth.
    found.forEach((step, at) => {
      if (at >= 7 && step - found[at - 7] <= RATE) over.push({ step, cell });
    });
  }
  over.sort((a, b) => a.step - b.step);
  const worst = over.find((from) => new Set(
    over.filter(({ step }) => step >= from.step && step < from.step + RATE).map(({ cell }) => cell),
  ).size > CELLS);
  if (worst) wrong.push(`part of the picture flashes more than three times in the second before step ${worst.step}`);
  return wrong;
};
