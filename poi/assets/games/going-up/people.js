// People, as solids. The same solids are drawn and are what a beanbag hits.
//
// A person stands at x and z and turns by `face`, which is 0 towards the lift. Hands and feet are put somewhere, as
// [to the right, up, ahead] from the person, and the elbows and knees follow.

import { B, T, add, cross, dot, frame, mix, place, put, sub, tube, turned, unit } from "./solid.js";
import { THINGS } from "./things.js";

export { THINGS };
const [HIP, SHOULDER, ARM, LEG] = [0.9, 1.44, 0.6, 0.422];
const feet = { fl: [-0.11, 0, 0], fr: [0.11, 0, 0] };
const [HANG, SIDE] = [[-0.29, 0.87, 0.05], [0.29, 0.87, 0.05]];
/**
 * Where the hands and feet are, and how far the hips have dropped. `aims` is for the hand that holds: it goes to the
 * target, by that much of an arm. `hips` go to the side and ahead, `chest` leans from there, and `nod` is where the head goes.
 */
export const POSES = {
  stand: { l: HANG, r: SIDE, ...feet, hips: [0.02, 0] },
  slouch: { l: [-0.24, 0.94, 0.16], r: SIDE, fl: [-0.09, 0, 0.12], fr: [0.13, 0, -0.04], hips: [0.06, 0.04], chest: [-0.03, -0.05], nod: -0.1 },
  hip: { l: [-0.2, 1.0, 0.03], r: SIDE, fl: [-0.16, 0, 0.06], fr: [0.1, 0, 0], hips: [0.06, 0], chest: [-0.05, 0], out: true },
  low: { l: HANG, r: [0.28, 0.98, 0.3], ...feet },
  aim: { l: [-0.3, 0.94, -0.02], aims: 1, fl: [-0.2, 0, 0.2], fr: [0.17, 0, -0.2], drop: 0.04, chest: [0, 0.03] },
  both: { aims: 0.93, joins: true, fl: [-0.24, 0, 0.16], fr: [0.24, 0, -0.12], drop: 0.08, chest: [0, 0.05], nod: -0.05 },
  show: { l: HANG, aims: 0.62, fl: [-0.1, 0, 0.04], fr: [0.12, 0, 0], hips: [0.05, 0], chest: [-0.04, -0.02] },
  snap: { l: [-0.1, 1.5, 0.34], r: [0.1, 1.5, 0.34], fl: [-0.16, 0, 0.08], fr: [0.14, 0, -0.08], drop: 0.06, chest: [0, 0.06], spread: true },
  up: { l: [-0.38, 1.94, 0.05], r: [0.38, 1.94, 0.05], ...feet, chest: [0, -0.03] },
  scared: { l: [-0.3, 1.62, 0.26], r: [0.3, 1.62, 0.26], fl: [-0.08, 0, 0], fr: [0.08, 0, 0.02], drop: 0.08, chest: [0, -0.07], spread: true },
  coat: { l: HANG, r: [-0.06, 1.24, 0.15], ...feet, spread: true, nod: -0.12 },
  back: { l: [-0.38, 1.94, 0.05], r: [0.2, 1.0, -0.2], ...feet, spread: true },
  look: { l: HANG, r: [0.08, 1.26, 0.32], ...feet, nod: -0.25 },
  carry: { l: [-0.22, 1.1, 0.4], r: [0.22, 1.1, 0.4], ...feet, chest: [0, -0.05] },
  raise: { l: HANG, r: [0.26, 2.0, 0.08], ...feet, hips: [-0.03, 0] },
  sit: { l: [-0.17, 0.72, 0.36], r: [0.17, 0.72, 0.36], fl: [-0.1, 0, 0.44], fr: [0.1, 0, 0.44], drop: 0.38, chest: [0, -0.03] },
  lounge: { l: [-0.34, 0.86, 0.1], r: [0.3, 0.78, 0.3], fl: [-0.12, 0, 0.62], fr: [0.16, 0.05, 0.66], drop: 0.42, hips: [0, 0.12], chest: [0, -0.2] },
  crouch: { l: [-0.2, 0.72, 0.36], r: [0.2, 0.72, 0.36], fl: [-0.15, 0, 0.16], fr: [0.15, 0, -0.12], drop: 0.45, chest: [0, 0.18] },
  knee: { aims: 1, l: [-0.2, 0.5, 0.25], fl: [-0.18, 0, 0.34], fr: [0.14, 0.05, -0.36], drop: 0.42, chest: [0, 0.06] },
  propose: { r: [0.1, 1.1, 0.45], l: [-0.22, 0.62, 0.3], fl: [-0.15, 0, 0.32], fr: [0.13, 0.06, -0.36], drop: 0.42, nod: 0.25 },
  hurt: { l: [-0.12, 0.45, 0.4], r: [0.12, 0.45, 0.4], fl: [-0.14, 0, 0.1], fr: [0.14, 0.04, -0.3], drop: 0.45, chest: [0, 0.24], nod: -0.5 },
  point: { l: [-0.2, 1.0, 0.03], aims: 1, fl: [-0.13, 0, 0.1], fr: [0.12, 0, -0.04], hips: [0.04, 0] },
  lean: { l: [-0.24, 0.98, 0.34], r: [0.24, 0.98, 0.34], fl: [-0.12, 0, -0.1], fr: [0.12, 0, -0.16], chest: [0, 0.22], nod: 0.1 },
  bow: { l: [-0.06, 1.02, 0.42], r: [0.24, 0.9, -0.14], fl: [-0.1, 0, 0.12], fr: [0.12, 0, -0.08], chest: [0, 0.34], nod: -0.5 },
  tada: { l: [-0.55, 1.62, 0.12], r: [0.55, 1.62, 0.12], fl: [-0.2, 0, 0.06], fr: [0.12, 0, 0], hips: [0.05, 0], chest: [-0.04, -0.06], nod: 0.15 },
  star: { l: [-0.56, 1.72, 0], r: [0.56, 1.72, 0], fl: [-0.42, 0, 0], fr: [0.42, 0, 0], drop: 0.12 },
  tree: { l: [-0.05, 2.04, 0.04], r: [0.05, 2.04, 0.04], fl: [-0.02, 0, 0], fr: [0.05, 0.52, 0.02], sole: true, spread: true },
  lunge: { l: [-0.5, 1.46, -0.3], r: [0.42, 1.5, 0.42], fl: [-0.1, 0, 0.55], fr: [0.1, 0, -0.5], drop: 0.26 },
  dance: { l: [-0.3, 1.9, 0.1], r: [0.3, 1.02, 0.05], fl: [-0.2, 0, 0.05], fr: [0.24, 0, 0], hips: [0.1, 0], chest: [-0.09, 0], out: true, nod: 0.15 },
  pray: { l: [-0.03, 1.28, 0.27], r: [0.03, 1.28, 0.27], fl: [-0.07, 0, 0], fr: [0.07, 0, 0], spread: true, nod: -0.35 },
  fold: { l: [0.13, 1.17, 0.2], r: [-0.13, 1.2, 0.22], fl: [-0.14, 0, 0.04], fr: [0.14, 0, 0], chest: [0, -0.03] },
  behind: { l: [-0.05, 0.98, -0.16], r: [0.05, 0.98, -0.16], ...feet, chest: [0, -0.03] },
  read: { l: [-0.1, 1.22, 0.3], r: [0.1, 1.22, 0.3], ...feet, hips: [0.04, 0], nod: -0.35 },
  call: { l: HANG, r: [0.13, 1.6, 0.05], ...feet, hips: [0.05, 0], chest: [-0.03, 0], spread: true },
  sip: { l: HANG, r: [0.05, 1.46, 0.22], ...feet, hips: [0.05, 0], chest: [-0.03, -0.04], spread: true },
  play: { l: [-0.28, 1.06, 0.3], r: [0.04, 1.12, 0.24], fl: [-0.18, 0, 0.1], fr: [0.16, 0, -0.06], hips: [-0.05, 0.03], chest: [0.02, -0.08], nod: -0.2 },
  fiddle: { l: [-0.42, 1.5, 0.28], r: [0.24, 1.42, 0.34], ...feet, hips: [0.04, 0], spread: true, nod: -0.1 },
  conduct: { l: [-0.48, 1.66, 0.3], r: [0.42, 1.78, 0.24], fl: [-0.16, 0, 0], fr: [0.16, 0, 0], chest: [0, 0.05], nod: 0.1, spread: true },
  salute: { l: HANG, r: [0.13, 1.7, 0.12], fl: [-0.05, 0, 0], fr: [0.05, 0, 0], spread: true },
  type: { l: [-0.12, 0.8, 0.42], r: [0.12, 0.8, 0.42], fl: [-0.1, 0, 0.4], fr: [0.1, 0, 0.36], drop: 0.38, chest: [0, 0.06], nod: -0.15 },
  watch: { l: [-0.02, 1.3, 0.27], r: SIDE, ...feet, spread: true, nod: -0.4 },
  tie: { l: [-0.03, 1.34, 0.17], r: [0.04, 1.4, 0.17], ...feet, spread: true, nod: 0.15 },
  ceiling: { l: [-0.05, 0.98, -0.16], r: [0.05, 0.98, -0.16], ...feet, nod: 0.8 },
  button: { l: HANG, r: [0.6, 1.24, 0.24], ...feet, chest: [0.04, 0.02] },
  yawn: { l: [-0.42, 1.86, -0.06], r: [0.02, 1.6, 0.17], ...feet, chest: [0, -0.08], nod: 0.35, spread: true },
  lie: { l: [-0.3, 0.5, 0.1], r: [0.3, 0.5, 0.1], fl: [-0.1, 0.45, 0.9], fr: [0.1, 0.45, 0.9], drop: 0.45, chest: [0, -0.52], nod: 0.6, flat: 0.5 },
  float: { l: [-0.5, 1.5, 0.2], r: [0.5, 1.3, 0.2], fl: [-0.2, 0.3, -0.3], fr: [0.2, 0.45, -0.2], drop: -0.1, chest: [0, 0.12], nod: 0.2 },
  conga: { l: [-0.2, 1.36, 0.44], r: [0.2, 1.36, 0.44], ...feet, chest: [0, 0.05], nod: 0.1 },
  hug: { l: [-0.12, 1.3, 0.42], r: [0.12, 1.2, 0.42], ...feet, chest: [0, 0.08], spread: true },
};
const REST = { drop: 0, hips: [0, 0], chest: [0, 0], nod: 0, spread: 0, sole: 0, flat: 0 };

// What people do without stopping, as something added to where a hand is, or to the whole of them. `t` is in steps.
const DOES = {
  shake: (t) => ({ r: [0, Math.sin(t * 0.7) * 0.07, 0] }), wave: (t) => ({ r: [Math.sin(t * 0.25) * 0.12, 0, 0] }),
  stir: (t) => ({ r: [Math.cos(t * 0.16) * 0.05, 0, Math.sin(t * 0.16) * 0.05] }), bow: (t) => ({ r: [Math.sin(t * 0.11) * 0.13, Math.sin(t * 0.11) * -0.05, 0] }),
  beat: (t) => ({ r: [Math.sin(t * 0.105) * 0.12, Math.abs(Math.cos(t * 0.105)) * 0.14, 0], l: [Math.sin(t * 0.105) * -0.1, Math.abs(Math.cos(t * 0.105)) * 0.12, 0] }),
  sway: (t) => ({ hips: [Math.sin(t * 0.08) * 0.05, 0], chest: [Math.sin(t * 0.08 + 0.6) * -0.05, 0] }),
  hop: (t) => ({ y: Math.abs(Math.sin(t * 0.13)) * 0.14 }), bob: (t) => ({ drop: 0.03 + Math.sin(t * 0.21) * 0.03 }),
  jig: (t) => ({ drop: 0.04 + Math.sin(t * 0.21) * 0.04, hips: [Math.sin(t * 0.105) * 0.08, 0], l: [0, Math.sin(t * 0.21) * 0.1, 0], r: [0, Math.sin(t * 0.21 + 2) * 0.1, 0] }),
  // Three steps and a kick, to each side in turn.
  conga: (t) => { const beat = (t * 0.067) % 8, kick = (from) => Math.max(0, Math.sin((beat - from) * Math.PI)) * (beat > from && beat < from + 1 ? 1 : 0); return { drop: 0.03 + Math.sin(t * 0.42) * 0.03, hips: [Math.sin(t * 0.21) * 0.07, 0], fl: [kick(7) * -0.3, kick(7) * 0.24, 0.05], fr: [kick(3) * 0.3, kick(3) * 0.24, 0.05] }; },
  tap: (t) => ({ fr: [0, Math.max(0, Math.sin(t * 0.2)) * 0.07, 0.02] }), nod: (t) => ({ nod: Math.sin(t * 0.14) * 0.16 }),
  type: (t) => ({ l: [0, Math.abs(Math.sin(t * 0.33)) * 0.05, 0], r: [0, Math.abs(Math.cos(t * 0.33)) * 0.05, 0] }),
  press: (t) => ({ r: [Math.max(0, Math.sin(t * 0.22)) * 0.08, 0, 0] }), tremble: (t) => ({ l: [Math.sin(t * 0.9) * 0.012, 0, 0], r: [Math.sin(t * 0.8) * 0.012, 0, 0] }),
  spin: (t) => ({ face: t * 0.07 }), drift: (t) => ({ y: 0.25 + Math.sin(t * 0.04) * 0.1 }), breathe: (t) => ({ chest: [Math.sin(t * 0.035) * 0.006, 0], nod: Math.sin(t * 0.021) * 0.03 }),
};

const put_ = (to, more) => { for (const [name, is] of Object.entries(more)) if (name in to) to[name] = Array.isArray(is) ? is.map((one, at) => to[name][at] + one) : to[name] + is; };
/** The hands, feet, hips and head of somebody now, between the pose they had and the one they have. */
const limbs = (who, aim, reach = 1) => {
  const of = (name) => {
    const pose = { ...REST, ...POSES[name] }, r = pose.aims ? add([0.2 + pose.hips[0] + pose.chest[0], SHOULDER - pose.drop, pose.hips[1] + pose.chest[1]], aim, ARM * pose.aims * reach) : pose.r;
    return { l: pose.joins ? add(r, [-0.045, -0.05, -0.02]) : pose.l, r, fl: pose.fl, fr: pose.fr, hips: pose.hips, chest: pose.chest, drop: pose.drop, nod: pose.nod, spread: +pose.spread, sole: +pose.sole, out: +Boolean(pose.out), flat: pose.flat };
  };
  let now = of(who.pose);
  if (who.eased < 1 && who.was) {
    const was = of(who.was), by = who.eased * who.eased * (3 - 2 * who.eased);
    now = Object.fromEntries(Object.entries(now).map(([name, is]) => [name, Array.isArray(is) ? mix(was[name], is, by) : was[name] + (is - was[name]) * by]));
  }
  const clock = (who.age ?? 0) + (who.x ?? 0) * 17;
  put_(now, DOES.breathe(clock));
  if (who.does && (!who.pace || who.does === "conga")) put_(now, DOES[who.does](clock));
  return now;
};
export const doing = (who) => (who.does && DOES[who.does]((who.age ?? 0) + who.x * 17)) || {};

/** Where a joint is, between two places, when each half is `long`. It bends towards `way`. */
const joint = (from, to, long, way) => {
  const along = sub(to, from), far = Math.hypot(...along);
  if (far >= long * 1.995) return mix(from, to, 0.5);
  const u = unit(along), off = dot(way, u);
  return add(mix(from, to, 0.5), unit(sub(way, u.map((is) => is * off))), Math.sqrt(long * long - (far * far) / 4));
};

// From the middle of the head: right, up, ahead.
const HAIR = {
  short: [T("hair", 0, 0.045, -0.035, 0.112, 0, 0.06, 0.0, 0.112)],
  side: [T("hair", 0, 0.05, -0.035, 0.112, 0, 0.07, 0.0, 0.113), T("hair", -0.05, 0.135, 0.06, 0.045, 0.07, 0.15, 0.03, 0.05)],
  bob: [T("hair", 0, 0.05, -0.03, 0.12, 0, 0.07, 0, 0.118), T("hair", 0, -0.09, -0.045, 0.12, 0, 0.05, -0.03, 0.125, 0.85, true)],
  long: [T("hair", 0, 0.05, -0.03, 0.12, 0, 0.07, 0, 0.118), T("hair", 0, -0.34, -0.1, 0.1, 0, 0.05, -0.035, 0.122, 0.6, true)],
  bun: [T("hair", 0, 0.045, -0.035, 0.113, 0, 0.06, 0, 0.113), T("hair", 0, 0.19, -0.07, 0.062, 0, 0.2, -0.07, 0.062)],
  tail: [T("hair", 0, 0.045, -0.035, 0.113, 0, 0.06, 0, 0.113), T("hair", 0, 0.08, -0.14, 0.045, 0, -0.17, -0.19, 0.02)],
  afro: [T("hair", 0, 0.07, -0.04, 0.185, 0, 0.09, -0.03, 0.185)],
  hive: [T("hair", 0, 0.04, -0.03, 0.125, 0, 0.3, -0.06, 0.07)],
  blown: [T("hair", 0, 0.05, -0.03, 0.115, 0, 0.42, -0.02, 0.2), T("hair", 0, 0.1, -0.03, 0.06, -0.28, 0.36, 0, 0.03), T("hair", 0, 0.1, -0.03, 0.06, 0.28, 0.38, 0, 0.03), T("hair", 0, 0.2, -0.03, 0.06, -0.15, 0.56, 0, 0.02), T("hair", 0, 0.2, -0.03, 0.06, 0.17, 0.57, 0, 0.02)],
  rest: [T("hair", 0, -0.02, -0.06, 0.1, 0, 0.02, -0.055, 0.105)],
  bald: [],
};
const brim = (ink, y, r) => T(ink, 0, y, 0, r, 0, y + 0.015, 0, r, 1, true);
const HATS = {
  party: [T("main", 0, 0.12, 0, 0.09, 0, 0.36, 0, 0.004, 1, true), T("paper", 0, 0.36, 0, 0.03, 0, 0.37, 0, 0.03)],
  bowler: [brim("ink", 0.085, 0.18), T("ink", 0, 0.1, 0, 0.122, 0, 0.14, 0, 0.115)],
  fedora: [brim("hue", 0.085, 0.2), T("hue", 0, 0.1, 0, 0.125, 0, 0.23, 0, 0.1, 1, true), T("ink", 0, 0.1, 0, 0.128, 0, 0.13, 0, 0.126, 1, true)],
  cap: [T("hue", 0, 0.08, -0.01, 0.122, 0, 0.1, -0.01, 0.118), T("hue", 0, 0.09, 0.08, 0.09, 0, 0.08, 0.16, 0.085, 0.18)],
  chef: [T("paper", 0, 0.09, 0, 0.118, 0, 0.26, 0, 0.12, 1, true), T("paper", 0, 0.3, 0, 0.15, 0, 0.34, 0, 0.14)],
  hard: [brim("hue", 0.07, 0.155), T("hue", 0, 0.08, 0, 0.13, 0, 0.1, 0, 0.126)],
  top: [brim("ink", 0.085, 0.19), T("ink", 0, 0.1, 0, 0.12, 0, 0.36, 0, 0.13, 1, true), T("main", 0, 0.1, 0, 0.123, 0, 0.14, 0, 0.123, 1, true)],
  pillbox: [T("hue", 0, 0.1, -0.01, 0.112, 0, 0.19, -0.01, 0.112, 1, true), T("paper", 0, 0.1, -0.01, 0.115, 0, 0.115, -0.01, 0.115, 1, true)],
  towel: [T("paper", 0, 0.07, -0.02, 0.135, 0, 0.22, -0.05, 0.1), T("paper", 0.02, 0.2, -0.05, 0.08, 0.03, 0.27, -0.09, 0.04)],
  mortar: [T("ink", 0, 0.07, 0, 0.118, 0, 0.12, 0, 0.112, 1, true), B("ink", 0, 0.14, 0, 0.19, 0.01, 0.19), T("main", 0.17, 0.14, 0.15, 0.012, 0.18, 0, 0.16, 0.016)],
  beret: [T("hue", 0.03, 0.12, -0.02, 0.15, 0.05, 0.15, -0.03, 0.12, 0.9)],
  helmet: [T("hue", 0, 0.03, -0.01, 0.15, 0, 0.06, 0, 0.15)],
  bubble: [T("pale", 0, 0.02, 0, 0.18, 0, 0.05, 0, 0.18), T("ink", -0.05, 0.03, 0.085, 0.105, 0.05, 0.03, 0.085, 0.105)],
  antlers: [T("hair", -0.06, 0.13, 0, 0.018, -0.2, 0.38, 0, 0.012), T("hair", 0.06, 0.13, 0, 0.018, 0.2, 0.38, 0, 0.012), T("hair", -0.13, 0.26, 0, 0.014, -0.05, 0.38, 0, 0.01), T("hair", 0.13, 0.26, 0, 0.014, 0.05, 0.38, 0, 0.01)],
  cowboy: [T("hue", 0, 0.09, 0, 0.27, 0, 0.105, 0, 0.27, 0.68, true), T("hue", 0, 0.1, 0, 0.12, 0, 0.23, 0, 0.09, 1, true)],
  crown: [T("rust", 0, 0.1, 0, 0.105, 0, 0.17, 0, 0.12, 1, true), ...[0, 1, 2, 3, 4].map((at) => T("rust", Math.sin(at * 1.257) * 0.1, 0.16, Math.cos(at * 1.257) * 0.1, 0.035, Math.sin(at * 1.257) * 0.12, 0.25, Math.cos(at * 1.257) * 0.12, 0.004))],
  hood: [T("top", 0, 0, -0.04, 0.135, 0, 0.09, -0.04, 0.12)],
  veil: [T("paper", 0, 0.1, -0.02, 0.12, 0, 0.11, -0.02, 0.12), T("paper", 0, 0.08, -0.08, 0.1, 0, -0.75, -0.24, 0.3, 0.3, true)],
  wig: [T("paper", 0, 0.05, -0.03, 0.125, 0, 0.07, 0, 0.12), T("paper", -0.11, -0.13, -0.02, 0.045, -0.105, 0.05, 0, 0.05), T("paper", 0.11, -0.13, -0.02, 0.045, 0.105, 0.05, 0, 0.05)],
  halo: [T("cream", 0, 0.24, 0, 0.13, 0, 0.25, 0, 0.13, 1, true)],
  ears: [T("hue", 0, 0.07, -0.01, 0.12, 0, 0.09, 0, 0.115), T("hue", -0.06, 0.18, 0, 0.032, -0.09, 0.42, -0.01, 0.026, 0.5), T("hue", 0.06, 0.18, 0, 0.032, 0.09, 0.42, -0.01, 0.026, 0.5)],
};

const plain = (name) => (Array.isArray(name) ? name : [0.5, 0.5, 0.5]);
/** Somebody as solids, each with the `zone` that is hit there. Everything that has no zone is for show. */
export const boxes = (who, squeeze = 1) => {
  const wear = who.wear ?? {}, inks = who.inks ?? {}, ink = (name) => inks[wear[name] ?? name] ?? plain(wear[name] ?? name);
  const more = doing(who), face = who.face + (more.face ?? 0), axes = turned(face), up = (who.y ?? 0) + (more.y ?? 0);
  const home = [who.x * squeeze, up, who.z], world = ([a, b, c]) => place(home, axes, a, b, c), way = (a, b, c) => place([0, 0, 0], axes, a, b, c);
  // The way from the shoulder to what is aimed at, in the person's own directions.
  const to = who.at ? sub([who.at[0] * (who.at[3] ? 1 : squeeze), who.at[1], who.at[2]], world([0.2, SHOULDER, 0])) : way(0, 0, 9), goes = unit(to);
  const aim = [dot(goes, axes[0]), goes[1], dot(goes, axes[2])];
  // The arm bends for somebody near, or what it holds would be inside them.
  const is = limbs(who, aim, Math.max(0.3, Math.min(1, (Math.hypot(...to) - 0.68) / ARM))), size = who.size ?? 1;
  const swing = who.pace ? Math.sin(who.stride) : 0, lean = who.pace > 0.03 ? 0.13 : 0;
  const steps = ([a, b, c], by) => [a, b + Math.max(0, by) * 0.1, c + swing * 0 + by * 0.34];
  const [hx, hz] = is.hips, hip = HIP - is.drop, cx = hx + is.chest[0], cz = hz + is.chest[1] + lean, bend = Math.min(0.5, Math.hypot(is.chest[0], is.chest[1])), neck = SHOULDER - is.drop - bend * bend * 0.85 - is.flat * 0.35;
  const out = [];
  const add_ = (zone, name, a, b, r, R, flat, cut, side = axes[0]) => { const one = { zone, ink: ink(name), cut, ...tube(world(a), world(b), r * size, (R ?? r) * size, flat ? side : undefined, flat ?? 1) }; out.push(one); return one; };
  const isSkirt = wear.skirt, stout = wear.stout ?? 1;
  // Legs and shoes.
  for (const [side, foot] of [[-1, steps(is.fl, swing)], [1, steps(is.fr, -swing)]]) {
    const top = [hx + side * 0.085, hip - 0.02, hz], ankle = [foot[0], foot[1] + 0.075, foot[2] - 0.02];
    const knee = joint(top, ankle, LEG, is.sole && side > 0 ? [1, 0, 0.1] : [side * 0.12, 0.1, 1]), leg = isSkirt ? "skin" : "legs";
    add_("leg", leg, top, knee, isSkirt ? 0.06 : 0.09 * stout, isSkirt ? 0.045 : 0.068);
    add_("leg", leg, knee, isSkirt ? ankle : [ankle[0], ankle[1] - 0.01, ankle[2]], isSkirt ? 0.045 : 0.068, isSkirt ? 0.026 : 0.058, undefined, !isSkirt);
    add_("leg", "shoes", [ankle[0], foot[1] + 0.035, ankle[2] - 0.03], [ankle[0] + side * 0.02, foot[1] + 0.03, ankle[2] + 0.14], 0.042, 0.036, 0.9);
  }
  // The body, from the hips to a yoke across the shoulders.
  const low = [hx, hip + 0.02, hz], high = [cx, neck - 0.13, cz];
  if (isSkirt) add_("body", "skirt", low, mix(low, high, 0.45), 0.135 * stout, 0.128 * stout, 0.72);
  else {
    add_("leg", "legs", [hx - 0.065, hip + 0.01, hz], [hx + 0.065, hip + 0.01, hz], 0.1 * stout);
    add_("body", wear.waist ? "waist" : "top", mix(low, high, 0.06), mix(low, high, 0.45), 0.152 * stout, 0.128 * stout, 0.7, true);
  }
  add_("body", "top", mix(low, high, 0.4), high, 0.13 * stout, 0.168 * Math.sqrt(stout), 0.66);
  add_("body", "top", [cx - 0.165, neck - 0.035, cz], [cx + 0.165, neck - 0.035, cz], 0.07, 0.07);
  if (isSkirt) { const hem = is.drop > 0.3 ? [hx, hip - 0.06, hz + 0.34] : [hx + (is.fl[0] + is.fr[0]) / 3, wear.gown ? 0.06 : 0.46, hz + (is.fl[2] + is.fr[2]) / 3 + lean * -1]; add_("body", "skirt", low, hem, 0.14, wear.gown ? 0.36 : 0.25, 0.8, true); }
  if (wear.coat) for (const side of [-1, 1]) add_("body", "top", [hx + side * 0.05, hip + 0.1, hz - 0.01], [hx + side * 0.1, Math.max(0.12, hip - 0.42), hz - 0.02 - lean * 1.6], 0.11, 0.135, 0.85, true);
  if (wear.cape) add_("body", "cape", [cx, neck, cz - 0.05], [hx, Math.max(0.1, hip - 0.5), hz - 0.2 - lean * 2.5], 0.14, 0.32, 0.25, true);
  // What is worn at the front, as flat pieces laid on the chest.
  const front = (name, y, r, Y, R, out_ = 0) => add_("body", name, [cx + (hx - cx) * (1 - y), low[1] + (high[1] - low[1]) * y, cz + (hz - cz) * (1 - y) + 0.095 * stout + out_], [cx + (hx - cx) * (1 - Y), low[1] + (high[1] - low[1]) * Y, cz + (hz - cz) * (1 - Y) + 0.075 * stout + out_], r, R, 0.3, true);
  if (wear.shirt) front("shirt", 1.32, 0.07, 0.5, 0.004, 0.012);
  if (wear.tie) front("tie", 1.2, 0.016, 0.42, 0.034, 0.03);
  if (wear.apron) { front("apron", 1, 0.1, 0.1, 0.13, 0.022); add_("body", "apron", [hx, hip + 0.02, hz + 0.075], [hx, hip - 0.36, hz + 0.1], 0.135, 0.17, 0.45, true); }
  if (wear.sash) add_("body", "sash", [cx - 0.15, neck - 0.02, cz + 0.05], [hx + 0.12, hip + 0.05, hz + 0.08], 0.045, 0.045, 0.5, true, unit(way(1, 1, 0)));
  // Arms.
  const bare = wear.bare ? "skin" : wear.sleeve ? "sleeve" : "top";
  const arm = (side, hand, zone) => {
    const from = [cx + side * 0.19, neck - 0.04, cz], to = [hand[0], hand[1], hand[2] + (who.pace ? lean : 0)];
    const elbow = joint(from, to, ARM / 2, is.spread > 0.5 ? [side, -0.9, 0] : is.out > 0.5 ? [side, 0, -0.5] : [side * 0.35, -1, -0.45]), wrist = mix(elbow, to, 0.86);
    add_(zone, bare, from, elbow, 0.058, 0.046);
    add_(zone, bare, elbow, wrist, 0.047, 0.038, undefined, true);
    if (wear.shirt) add_(zone, "shirt", mix(elbow, to, 0.8), mix(elbow, to, 0.9), 0.035, 0.035, undefined, true);
    add_(zone, wear.gloves ? "gloves" : "skin", mix(elbow, to, 0.9), add(to, unit(sub(to, elbow)), 0.035), 0.034, 0.03);
  };
  const isWalking = who.pace && !who.holds && ["stand", "slouch", "hip"].includes(who.pose), hand = (at, by) => (isWalking ? [at[0], at[1] + Math.abs(by) * 0.04, at[2] + by * 0.26] : at);
  arm(-1, hand(is.l, -swing), "body");
  arm(1, hand(is.r, swing), "arm");
  // The head, which has its own directions: it looks where the person does, and nods.
  const gaze = (who.gaze ?? 0) + is.nod, turn = who.turn ?? 0, ahead = unit(add(add(axes[2].map((one) => one * Math.cos(gaze)), [0, 1, 0], Math.sin(gaze)), axes[0], turn)), skull = frame(ahead);
  // `frame` is right-handed and people are drawn left-handed, so the head's right is turned about.
  if (dot(skull[0], axes[0]) < 0) skull[0] = skull[0].map((one) => -one);
  const top = [cx + is.chest[0] * 0.25, neck + 0.215 - Math.abs(is.chest[1]) * 0.12 - is.flat * 0.1, cz + is.chest[1] * 0.3 + 0.02], head = world(top);
  add_("head", "skin", [cx, neck - 0.03, cz], [top[0], top[1] - 0.05, top[2] - 0.02], 0.056, 0.05);
  const on = (model, zone = "head") => put(model, head, skull, ink, zone, out);
  on([T("skin", 0, -0.06, 0.02, 0.074, 0, 0.055, 0.0, 0.103), T("skin", 0, 0.01, 0.1, 0.018, 0, -0.03, 0.125, 0.021)]);
  const hat = HATS[wear.hat];
  on(HAIR[hat && ["afro", "hive", "blown", "bun", "side"].includes(wear.cut) ? "short" : wear.cut ?? "short"]);
  if (hat) on(hat);
  if (wear.beard) on([T("hair", 0, -0.09, 0.045, 0.072, 0, wear.beard === "long" ? -0.3 : -0.12, 0.05, wear.beard === "long" ? 0.03 : 0.06), T("hair", -0.045, -0.045, 0.105, 0.016, 0.045, -0.045, 0.105, 0.016)]);
  if (wear.tash) on([T("hair", 0, -0.04, 0.115, 0.02, -0.075, -0.055, 0.085, 0.008), T("hair", 0, -0.04, 0.115, 0.02, 0.075, -0.055, 0.085, 0.008)]);
  if (wear.glasses) on([B("ink", 0, 0.03, 0.085, 0.098, 0.022, 0.024)]);
  if (wear.mask) on([B("mask", 0, -0.05, 0.06, 0.082, 0.045, 0.062)]);
  if (wear.nose) on([T("rust", 0, -0.01, 0.13, 0.036, 0, -0.01, 0.135, 0.036)]);
  if (who.holds) {
    const thing = THINGS[who.holds], at = world([is.r[0], is.r[1], is.r[2] + (who.pace ? lean : 0)]);
    const isAimed = POSES[who.pose].aims;
    const points = thing.up ? unit(way(0.05, 1, 0.12)) : isAimed ? goes : who.pose === "low" ? unit(way(0, -1, 0.25)) : who.pose === "back" || who.pose === "coat" ? [0, -1, 0] : unit(way(0, 0.08, 1));
    const held = frame(points);
    if (dot(held[0], axes[0]) < 0) held[0] = held[0].map((one) => -one);
    put(thing.is, at, held, ink, "thing", out);
    if (thing.hangs) out.push({ zone: "cable", ink: ink("ink"), ...tube(add(at, [0, -0.16, 0]), [at[0] + 0.1, 0.02, at[2] + 0.5], 0.011) });
    out.muzzle = place(at, held, 0, 0.075, 0.45);
    out.points = points;
  }
  return out;
};

/** Something that has left a hand, turned by its own spin. */
export const loose = ({ thing, at, spin, inks = {} }) => {
  const ahead = unit([Math.cos(spin) * Math.cos(spin * 0.7), Math.sin(spin), Math.cos(spin) * Math.sin(spin * 0.7)]);
  return put(THINGS[thing].is, at, frame(ahead), (name) => inks[name] ?? plain(name), "thing");
};
