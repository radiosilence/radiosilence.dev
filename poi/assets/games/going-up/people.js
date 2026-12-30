// People and what they hold, as boxes. The same boxes are drawn and are what a beanbag hits.
//
// A box is its centre and three half-axes, twelve numbers. A person stands at x and z and turns by `face`, which is 0
// towards the lift. Hands and feet are put somewhere, as [to the right, up, forward] from the person, and the limbs follow.

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, by = 1) => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const long = Math.hypot(...a) || 1; return a.map((is) => is / long); };
const mix = (a, b, by) => a.map((is, at) => is + (b[at] - is) * by);

export const box = (centre, half) => [...centre, half[0], 0, 0, 0, half[1], 0, 0, 0, half[2]];

/** The axes of something that points along `ahead`: right, up, ahead. */
const frame = (ahead) => {
  const right = unit(cross(Math.abs(ahead[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], ahead));
  return [right, cross(ahead, right), ahead];
};
const placed = (at, [right, up, ahead], [x, y, z, a, b, c]) => [
  ...add(add(add(at, right, x), up, y), ahead, z), ...right.map((is) => is * a), ...up.map((is) => is * b), ...ahead.map((is) => is * c),
];
const limb = (from, to, thick) => {
  const along = sub(to, from), [right, up, ahead] = frame(unit(along));
  return [...mix(from, to, 0.5), ...right.map((is) => is * thick), ...up.map((is) => is * thick), ...ahead.map((is) => is * Math.hypot(...along) / 2)];
};

/** Where a ray first meets a box, or Infinity. `wider` is added to each side of it. */
export const meet = (from, way, b, wider = 0) => {
  let near = -Infinity, far = Infinity;
  for (let at = 3; at < 12; at += 3) {
    const axis = [b[at], b[at + 1], b[at + 2]], long = Math.hypot(...axis), size = long + wider;
    const e = ((b[0] - from[0]) * axis[0] + (b[1] - from[1]) * axis[1] + (b[2] - from[2]) * axis[2]) / long;
    const f = dot(way, axis) / long;
    if (Math.abs(f) < 1e-9) { if (Math.abs(e) > size) return Infinity; continue; }
    const [a, c] = [(e - size) / f, (e + size) / f];
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
  }
  return near <= far && far > 0 ? Math.max(near, 0) : Infinity;
};

// Right, up, ahead from the hand, then half sizes, then how light it is.
export const THINGS = {
  pistol: { name: "a gun", is: [[0, 0.07, 0.15, 0.035, 0.05, 0.25, 0.08], [0, -0.06, -0.03, 0.033, 0.1, 0.05, 0.08]] },
  dryer: { name: "a hairdryer", hangs: true, is: [[0, 0.07, 0.07, 0.085, 0.085, 0.15, 0.2], [0, 0.07, 0.27, 0.12, 0.035, 0.06, 0.2], [0, -0.09, 0, 0.035, 0.11, 0.04, 0.2]] },
  drill: { name: "a drill", is: [[0, 0.07, 0.05, 0.055, 0.065, 0.15, 0.16], [0, 0.07, 0.28, 0.012, 0.012, 0.12, 0.5], [0, -0.06, -0.02, 0.035, 0.09, 0.04, 0.16], [0, -0.17, 0.01, 0.07, 0.04, 0.1, 0.16]] },
  banana: { name: "a banana", is: [[0, 0.02, 0, 0.035, 0.05, 0.1, 0.85], [0, 0.07, 0.14, 0.03, 0.045, 0.08, 0.85], [0, 0.14, 0.23, 0.02, 0.05, 0.03, 0.85]] },
  phone: { name: "a phone", is: [[0, 0.06, 0.02, 0.055, 0.1, 0.012, 0.1]] },
  camera: { name: "a camera", is: [[0, 0.04, 0, 0.14, 0.09, 0.05, 0.12], [0, 0.04, 0.1, 0.055, 0.055, 0.07, 0.3], [0.07, 0.15, 0, 0.03, 0.02, 0.03, 0.12]] },
  umbrella: { name: "an umbrella", is: [[0, 0, 0.35, 0.03, 0.03, 0.42, 0.14], [0, -0.04, -0.12, 0.015, 0.06, 0.015, 0.5]] },
  fish: { name: "a fish", is: [[0, 0.02, 0.16, 0.03, 0.09, 0.24, 0.62], [0, 0.02, -0.12, 0.012, 0.12, 0.05, 0.62]] },
  popper: { name: "a party popper", is: [[0, 0.03, 0.06, 0.04, 0.04, 0.09, 0.75], [0, 0.03, 0.17, 0.055, 0.055, 0.02, 0.75]] },
  paddle: { name: "a paddle", up: true, is: [[0, 0, 0.05, 0.015, 0.015, 0.12, 0.4], [0, 0, 0.26, 0.13, 0.015, 0.13, 0.9]] },
  sandwich: { name: "a sandwich", is: [[0, 0.03, 0.04, 0.1, 0.05, 0.07, 0.85]] },
  tray: { name: "a tray", is: [[0, 0.04, 0.05, 0.24, 0.015, 0.18, 0.7], [0, 0.13, 0.05, 0.05, 0.08, 0.05, 0.9]] },
};

const [HIP, SHOULDER, ARM] = [0.86, 1.42, 0.6];
const feet = { fl: [-0.12, 0, 0], fr: [0.12, 0, 0] };
/** Where the hands and feet are, and how far the hips have dropped. `aims` is for the hand that holds: it goes to the target. */
export const POSES = {
  stand: { l: [-0.3, 0.84, 0.06], r: [0.3, 0.84, 0.06], ...feet, drop: 0 },
  low: { l: [-0.3, 0.84, 0.06], r: [0.28, 0.98, 0.3], ...feet, drop: 0 },
  aim: { l: [-0.22, 0.95, 0.1], aims: true, fl: [-0.18, 0, 0.16], fr: [0.16, 0, -0.14], drop: 0.03 },
  both: { aims: true, joins: true, fl: [-0.2, 0, 0.12], fr: [0.2, 0, -0.1], drop: 0.05 },
  up: { l: [-0.36, 1.95, 0.05], r: [0.36, 1.95, 0.05], ...feet, drop: 0 },
  scared: { l: [-0.3, 1.62, 0.3], r: [0.3, 1.62, 0.3], fl: [-0.1, 0, 0], fr: [0.1, 0, 0], drop: 0.06 },
  coat: { l: [-0.3, 0.84, 0.06], r: [-0.08, 1.22, 0.17], ...feet, drop: 0 },
  back: { l: [-0.36, 1.95, 0.05], r: [0.2, 0.98, -0.22], ...feet, drop: 0 },
  look: { l: [-0.3, 0.84, 0.06], r: [0.08, 1.26, 0.38], ...feet, drop: 0 },
  carry: { l: [-0.24, 1.08, 0.42], r: [0.24, 1.08, 0.42], ...feet, drop: 0 },
  raise: { l: [-0.3, 0.84, 0.06], r: [0.3, 1.98, 0.1], ...feet, drop: 0 },
  sit: { l: [-0.2, 0.92, 0.3], r: [0.2, 0.92, 0.3], fl: [-0.12, 0, 0.45], fr: [0.12, 0, 0.45], drop: 0.38 },
  crouch: { l: [-0.2, 0.7, 0.3], r: [0.2, 0.7, 0.3], fl: [-0.15, 0, 0.18], fr: [0.15, 0, -0.1], drop: 0.5 },
  knee: { aims: true, l: [-0.2, 0.45, 0.25], fl: [-0.18, 0, 0.34], fr: [0.14, 0, -0.34], drop: 0.42 },
  hurt: { l: [-0.12, 0.42, 0.34], r: [0.12, 0.42, 0.34], fl: [-0.14, 0, 0.42], fr: [0.14, 0, 0.38], drop: 0.62 },
};

/** The hands, feet and hips of somebody now, between the pose they had and the one they have. */
const limbs = (who, aim) => {
  const of = (name) => {
    const pose = POSES[name], drop = pose.drop;
    const r = pose.aims ? add([0.2, SHOULDER - drop, 0], aim, ARM) : pose.r;
    return { l: pose.joins ? add(r, [-0.05, -0.03, -0.03]) : pose.l, r, fl: pose.fl, fr: pose.fr, drop };
  };
  const now = of(who.pose);
  if (who.eased >= 1 || !who.was) return now;
  const was = of(who.was), by = who.eased * who.eased * (3 - 2 * who.eased);
  return { l: mix(was.l, now.l, by), r: mix(was.r, now.r, by), fl: mix(was.fl, now.fl, by), fr: mix(was.fr, now.fr, by), drop: was.drop + (now.drop - was.drop) * by };
};

/** Somebody as boxes: `is` the box, `zone` what is hit there, `tone` how light it is. */
export const boxes = (who, squeeze = 1) => {
  const [sin, cos] = [Math.sin(who.face), Math.cos(who.face)], x = who.x * squeeze;
  const world = ([a, b, c]) => [x + a * cos + c * sin, b, who.z + a * sin - c * cos];
  // The way from the shoulder to what is aimed at, in the person's own directions.
  const shoulder = world([0.2, SHOULDER, 0]);
  const goes = unit(who.at ? sub([who.at[0] * (who.at[3] ? 1 : squeeze), who.at[1], who.at[2]], shoulder) : [sin, 0, -cos]);
  const aim = [goes[0] * cos + goes[2] * sin, goes[1], goes[0] * sin - goes[2] * cos];
  const { l, r, fl, fr, drop } = limbs(who, aim);
  const swing = who.pace ? Math.sin(who.stride) * 0.38 : 0;
  const step = ([a, b, c], by) => [a, b + Math.max(0, -by) * 0.25, c + by];
  const [hip, neck] = [HIP - drop, SHOULDER - drop];
  const lean = who.pace > 0.03 ? 0.16 : 0;
  const turned = [[cos, 0, sin], [0, 1, 0], [sin, 0, -cos]];
  const [skin, cloth, dark] = [who.skin ?? 0.72, who.cloth ?? 0.45, who.legs ?? 0.3];
  const out = [
    { zone: "leg", tone: dark, is: limb(world([-0.1, hip, 0]), world(step(fl, swing)), 0.075) },
    { zone: "leg", tone: dark, is: limb(world([0.1, hip, 0]), world(step(fr, -swing)), 0.075) },
    { zone: "body", tone: cloth, is: placed(world([0, (hip + neck) / 2 + 0.03, lean / 2]), turned, [0, 0, 0, 0.2, (neck - hip) / 2 + 0.06, 0.12]) },
    { zone: "body", tone: cloth * 0.85, is: limb(world([-0.24, neck, lean]), world(add(l, [0, 0, lean])), 0.055) },
    { zone: "body", tone: cloth * 0.85, is: limb(world([0.24, neck, lean]), world(add(r, [0, 0, lean])), 0.055) },
    { zone: "head", tone: skin, is: placed(world([0, neck + 0.24, lean * 1.4 + (who.gaze ? -0.03 : 0.02)]), frame(unit([sin, who.gaze ?? 0, -cos])), [0, 0, 0, 0.105, 0.135, 0.12]) },
  ];
  if (who.hat) out.push({ zone: "head", tone: 0.15, is: box(world([0, neck + 0.4, 0]), [0.16, 0.05, 0.16]) });
  if (who.holds) {
    const thing = THINGS[who.holds], hand = world(add(r, [0, 0, lean]));
    const ahead = thing.up ? [0, 1, 0] : POSES[who.pose].aims ? goes : unit([sin, who.pose === "low" ? -0.9 : 0.1, -cos]);
    const axes = frame(ahead);
    for (const part of thing.is) out.push({ zone: "thing", tone: part[6], is: placed(hand, axes, part) });
    if (thing.hangs) out.push({ zone: "cable", tone: 0.15, is: limb(add(hand, [0, -0.15, 0]), [hand[0] + 0.1, 0.02, hand[2] + 0.5], 0.012) });
    out.muzzle = add(add(hand, axes[1], 0.07), ahead, 0.42);
  }
  return out;
};

/** Something that has left a hand: turned by its own spin. */
export const loose = ({ thing, at, spin }) => {
  const ahead = [Math.cos(spin) * Math.cos(spin * 0.7), Math.sin(spin), Math.cos(spin) * Math.sin(spin * 0.7)];
  return THINGS[thing].is.map((part) => ({ tone: part[6], is: placed(at, frame(unit(ahead)), part) }));
};
