// The colours, and how light picks between them.
//
// A pixel is kept as what it is made of and how pale that is, and not as a colour. How much light falls on it, and from
// what sort of lamp, picks the colour off a ramp, with an ordered dither between one step and the next.

export const COLOURS = [
  "0d0f1a", "141828", "1a2034", "232a40", "2e3754", "3a4560", "56638a", "93a1c4", "dfe7f5",
  "1d1722", "35222a", "653826", "9c5426", "cc7a30", "f2a03d", "ffd98a", "fff3cf",
  "0f2229", "17393f", "1f5e5e", "2f8f8a", "5dbbb2", "a9e6dc",
  "4b5a1a", "8fa526", "d8f23a",
  "2b1a1b", "543226", "875638", "c08656",
  "3a2a30", "7d5a55", "b98a78", "e6bfa2",
  "3a141d", "7a2430", "c23a3c", "ec6a55",
];
export const at = Object.fromEntries(COLOURS.map((colour, index) => [colour, index]));
const ramp = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
export const COOL = ramp(0, 8), WARM = [0, ...ramp(9, 16)], TEAL = [0, ...ramp(17, 22)];
const VEST = ramp(23, 25), DARK = [0, ...ramp(26, 29)], FAIR = [0, ...ramp(30, 33)], RED = [0, ...ramp(34, 37)];
/** What things are made of: the ramp under the sky and white lamps, under the street lamps, and by a phone box. */
export const STUFF = { stone: [COOL, WARM, TEAL], paint: [TEAL, TEAL, TEAL], vest: [VEST, VEST, VEST], dark: [DARK, DARK, DARK], fair: [FAIR, FAIR, FAIR], red: [RED, RED, RED], wood: [WARM, WARM, WARM] };
export const KINDS = Object.keys(STUFF);
/** Each colour, one step darker on its own ramp: what water makes of it. */
export const DARKER = new Uint8Array(COLOURS.length);
for (const steps of [COOL, WARM, TEAL, VEST, DARK, FAIR, RED]) steps.forEach((colour, index) => { DARKER[colour] = steps[Math.max(0, index - 1)]; });
DARKER[at["4b5a1a"]] = at["232a40"];
const parts = COLOURS.map((colour) => { const n = Number.parseInt(colour, 16); return [n >> 16, (n >> 8) & 255, n & 255]; });
/** Each colour as a canvas keeps it, and how bright it looks. */
export const INK = Uint32Array.from(parts, ([r, g, b]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0);
export const LEVEL = Float32Array.from(parts, ([r, g, b]) => (r * 0.3 + g * 0.59 + b * 0.11) / 255);

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((step) => (step + 0.5) / 16);
export const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export const hash = (a, b = 0, c = 0) => {
  let n = Math.imul(a + 7, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 29, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise, for cloud and for where the puddles lie. */
export const cloud = (x, y) => {
  const [a, b] = [Math.floor(x), Math.floor(y)], ease = (t) => t * t * (3 - 2 * t), u = ease(x - a), v = ease(y - b);
  return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v;
};

/** Which side of a figure a pixel is on, since an edge that faces a lamp catches it. */
export const EDGE = { left: 1, right: 2, inside: 3 };
/** The colour of something `tone` pale, under so much sky, street lamp and phone box, at a pixel of the picture. */
export const shade = (kind, tone, sky, lamp, call, x, y, edge = 0) => {
  if (edge === 1) lamp *= 2.1; else if (edge === 2) call *= 1.9; else if (edge === 3) { lamp *= 0.85; call *= 0.7; }
  const all = sky + lamp + call, pick = dither(x + 2, y + 1);
  const which = lamp / all > 0.32 + pick * 0.3 ? 1 : call / all > 0.3 + pick * 0.3 ? 2 : 0;
  const steps = STUFF[KINDS[kind]][which];
  const value = tone * all * (which === 0 ? 6.6 : which === 1 ? 5.2 : 4.4) * (kind === 2 ? 0.55 : 1);
  return steps[Math.max(0, Math.min(steps.length - 1, Math.floor(value + dither(x, y) - 0.35)))];
};
