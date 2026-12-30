// People, forty-odd pixels tall. Heads are drawn by hand, and the rest hangs off a few joints, so that a walk is a table
// of angles and everybody can sit, lean or hold a telephone.

import { EDGE, KINDS } from "./light.js";

const WIDE = 64, HIGH = 72, FEET = [30, 66];
const kinds = Object.fromEntries(KINDS.map((name, index) => [name, index]));

/** A sheet to draw one figure on, from its feet: x to the right, y up the page as negative. */
const cut = () => {
  const kind = new Int8Array(WIDE * HIGH).fill(-1), tone = new Float32Array(WIDE * HIGH);
  const dot = (x, y, what, pale) => {
    const [px, py] = [Math.round(x) + FEET[0], Math.round(y) + FEET[1]];
    if (px < 0 || py < 0 || px >= WIDE || py >= HIGH) return;
    kind[py * WIDE + px] = kinds[what]; tone[py * WIDE + px] = pale;
  };
  return {
    dot,
    box(x, y, wide, high, what, pale) { for (let b = 0; b < high; b += 1) for (let a = 0; a < wide; a += 1) dot(x + a, y + b, what, typeof pale === "function" ? pale(a, b) : pale); },
    /** A limb from one joint to the next, as thick as that at each end. */
    limb([x1, y1], [x2, y2], from, to, what, pale) {
      const long = Math.max(1, Math.hypot(x2 - x1, y2 - y1));
      for (let y = Math.floor(Math.min(y1, y2) - 4); y <= Math.max(y1, y2) + 4; y += 1) {
        for (let x = Math.floor(Math.min(x1, x2) - 4); x <= Math.max(x1, x2) + 4; x += 1) {
          const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / long ** 2));
          if (Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)) <= (from + (to - from) * t) / 2) dot(x, y, what, pale);
        }
      }
    },
    /** Rows of letters, each a stuff and a tone. */
    rows(x, y, text, key) { text.forEach((row, b) => [...row].forEach((letter, a) => { if (letter !== ".") dot(x + a, y + b, ...key[letter]); })); },
    done() {
      const pixels = [];
      const has = (x, y) => x >= 0 && y >= 0 && x < WIDE && y < HIGH && kind[y * WIDE + x] >= 0;
      for (let y = 0; y < HIGH; y += 1) for (let x = 0; x < WIDE; x += 1) {
        if (!has(x, y)) continue;
        const left = !has(x - 1, y) || !has(x, y - 1), right = !has(x + 1, y);
        pixels.push({ x: x - FEET[0], y: y - FEET[1], kind: kind[y * WIDE + x], tone: tone[y * WIDE + x], left, right });
      }
      return pixels;
    },
  };
};
export const edgeOf = ({ left, right }, isBack) => ((isBack ? right : left) ? EDGE.left : (isBack ? left : right) ? EDGE.right : EDGE.inside);

const from = ([x, y], degrees, long) => { const turn = (degrees * Math.PI) / 180; return [x + Math.sin(turn) * long, y + Math.cos(turn) * long]; };

const KEY = {
  h: ["stone", 1.32], H: ["stone", 0.95], s: ["dark", 1.02], S: ["dark", 0.6], g: ["wood", 0.95], G: ["stone", 1.3], o: ["stone", 0.02], m: ["dark", 0.32],
  p: ["stone", 0.05], P: ["stone", 1.45], e: ["dark", 0.72],
};
/** Wren, looking to the right. She is fifty-eight and wears the big glasses that were on offer. */
const HEAD = [
  "...hhhhh...",
  "..hhhhhhhh.",
  ".hhhhhhhhhh",
  ".hhhhhhhsss",
  "hhhhhhhssss",
  "hhhhhhggggg",
  "hHhhesgGogG",
  "hHhheesgggss",
  ".HHhesssssss",
  "..HHSsssssS",
  "...SSSsssmm",
  "....SSSssss",
  "....SSSSs..",
];
/** A handset held to her good ear, over the head. */
const HANDSET = [
  ".PPP",
  "PpppP",
  "PpppP",
  ".PppP",
  "..PppP",
  "...PppP",
  "....PpppP",
  "....Ppppp",
  ".....PPP",
];

/** How far each leg is through its stride in eight pictures. The near knee is the bad one: it hardly bends, so she goes up and over it. */
const STRIDE = [
  { near: [20, 4], far: [-22, 14], arm: 14, up: 0, lean: 1 },
  { near: [13, 8], far: [-14, 48], arm: 9, up: 0, lean: 1 },
  { near: [4, 4], far: [4, 58], arm: 2, up: 1, lean: 0 },
  { near: [-7, 2], far: [22, 34], arm: -6, up: 1, lean: 0 },
  { near: [-16, 4], far: [25, 4], arm: -12, up: 0, lean: 1 },
  { near: [-15, 18], far: [15, 10], arm: -8, up: 0, lean: 1 },
  { near: [0, 20], far: [3, 4], arm: 0, up: 1, lean: 2 },
  { near: [14, 12], far: [-10, 4], arm: 8, up: 1, lean: 2 },
];

const leg = (on, hip, [swing, bend], tone, isFar) => {
  const knee = from(hip, swing, 9), foot = from(knee, swing - bend, 9);
  on.limb(hip, knee, 6, 4.6, "stone", tone);
  on.limb(knee, foot, 4.6, 3.6, "stone", tone * (isFar ? 1 : 0.92));
  const flat = Math.max(-1, Math.min(1, (swing - bend) / 40));
  on.limb([foot[0] - 0.5, foot[1] + 0.4], [foot[0] + 4, foot[1] + 0.6 - flat * 1.6], 3.4, 2.8, "stone", tone * 0.4);
  return foot;
};
/** The vest and the coat, from the shoulders to the hip. */
const torso = (on, [x, y], lean, { isBent = false } = {}) => {
  for (let row = 0; row < 18; row += 1) {
    const slide = Math.round(lean * (1 - row / 17)), wide = row < 2 ? 7 + row : 10, left = Math.round(x) - 5 + slide + (row < 2 ? 1 : 0);
    for (let a = 0; a < wide; a += 1) {
      const isStrip = row === 6 || row === 7 || row === 12 || row === 13, isHem = row > 15;
      on.dot(left + a, Math.round(y) + row, isHem || a === wide - 1 && row > 1 && !isBent ? "stone" : isStrip ? "stone" : "vest", isHem ? 0.62 : isStrip ? 1.75 : a === wide - 1 ? 0.75 : 1.5);
    }
  }
};
const hand = (on, [x, y]) => on.box(Math.round(x) - 1, Math.round(y) - 1, 3, 3, "dark", 1);
const SLEEVE = 0.8, TROUSER = 0.62;
const toolbox = (on, [x, y]) => {
  on.box(x - 6, y + 2, 14, 7, "stone", (a, b) => (b === 0 ? 1.25 : b === 3 ? 0.2 : 0.6)); on.box(x - 2, y, 5, 1, "stone", 0.9); on.dot(x - 3, y + 1, "stone", 0.9); on.dot(x + 3, y + 1, "stone", 0.9); on.box(x, y + 4, 2, 2, "stone", 1.6);
};
/** One of the seven, with its cable cut. */
export const unit = (on, x, y) => {
  on.box(x, y, 10, 15, "paint", (a, b) => (b === 0 || a === 0 ? 1.4 : 0.85)); on.box(x + 1, y + 2, 2, 9, "stone", 0.05); on.box(x + 4, y + 2, 5, 3, "stone", 1.3);
  for (let key = 0; key < 9; key += 1) on.dot(x + 4 + (key % 3) * 2, y + 7 + Math.floor(key / 3) * 2, "stone", 1.5);
};

const wren = {
  stand({ breath = 0, hasBox = true, isCarrying = false } = {}) {
    const on = cut(), down = breath;
    on.limb([-1, -30 + down], [2, -21 + down], 3.6, 3, "stone", SLEEVE * 0.6);
    leg(on, [1, -17], [3, 4], TROUSER * 0.7, true); leg(on, [-1, -17], [1, 2], TROUSER);
    torso(on, [0, -34 + down], 1);
    if (isCarrying) {
      unit(on, 3, -31 + down);
      on.limb([0, -30 + down], [1, -22 + down], 4, 3.6, "stone", SLEEVE); on.limb([1, -22 + down], [7, -18 + down], 3.6, 3.2, "stone", SLEEVE); hand(on, [9, -18 + down]);
    } else {
      on.limb([-1, -31 + down], [-3, -23 + down], 4, 3.4, "stone", SLEEVE); on.limb([-3, -23 + down], [-2, -17 + down], 3.4, 3, "stone", SLEEVE); hand(on, [-2, -15 + down]);
      if (hasBox) toolbox(on, [-2, -14 + down]);
    }
    on.rows(-4, -46 + down, HEAD, KEY);
    return on.done();
  },
  walk({ step = 0, hasBox = true, isCarrying = false } = {}) {
    const on = cut(), { near, far, arm, up, lean } = STRIDE[step % 8], hip = -17 - up;
    if (!isCarrying) { const elbow = from([1, hip - 14], -arm * 1.3, 8); on.limb([1, hip - 14], elbow, 3.6, 3.2, "stone", SLEEVE * 0.6); const wrist = from(elbow, -arm * 1.3 + 16, 6); on.limb(elbow, wrist, 3.2, 2.8, "stone", SLEEVE * 0.6); hand(on, from(elbow, -arm * 1.3 + 16, 8)); }
    leg(on, [1, hip], far, TROUSER * 0.66, true); leg(on, [-1, hip], near, TROUSER);
    torso(on, [0, hip - 17], lean + 1);
    if (isCarrying) {
      unit(on, 3, hip - 14);
      on.limb([0, hip - 13], [1, hip - 5], 4, 3.6, "stone", SLEEVE); on.limb([1, hip - 5], [7, hip - 1], 3.6, 3.2, "stone", SLEEVE); hand(on, [9, hip - 1]);
    } else {
      const elbow = from([0, hip - 14], arm * 0.35 - 6, 8), wrist = from(elbow, arm * 0.35 + 4, 7);
      on.limb([0, hip - 14], elbow, 4, 3.4, "stone", SLEEVE); on.limb(elbow, wrist, 3.4, 3, "stone", SLEEVE); hand(on, from(elbow, arm * 0.35 + 4, 8));
      if (hasBox) { const [x, y] = from(elbow, arm * 0.35 + 4, 9); toolbox(on, [Math.round(x), Math.round(y)]); }
    }
    on.rows(-4 + lean, hip - 29, HEAD, KEY);
    return on.done();
  },
  /** At the box, with the handset to her ear. */
  phone({ breath = 0 } = {}) {
    const on = cut(), down = breath;
    leg(on, [1, -17], [5, 6], TROUSER * 0.7, true); leg(on, [-1, -17], [-2, 1], TROUSER);
    torso(on, [0, -34 + down], 1);
    on.limb([-1, -31 + down], [-4, -23 + down], 4, 3.4, "stone", SLEEVE); on.limb([-4, -23 + down], [-3, -17 + down], 3.4, 3, "stone", SLEEVE); hand(on, [-3, -15 + down]);
    on.rows(-4, -46 + down, HEAD, KEY);
    on.rows(-3, -42 + down, HANDSET, KEY);
    // The elbow out in front, and the hand on the back of the handset.
    on.limb([1, -30 + down], [8, -25 + down], 4, 3.6, "stone", SLEEVE); on.limb([8, -25 + down], [5, -32 + down], 3.4, 3, "stone", SLEEVE * 1.1);
    on.box(2, -37 + down, 3, 4, "dark", 0.95); on.dot(2, -34 + down, "dark", 0.6);
    return on.done();
  },
  /** Down on her good knee, with the spanner on a bolt. `turn` goes from 0 to 1 and back to the start of the next. */
  crouch({ turn = 0 } = {}) {
    const on = cut(), hip = [-4, -11];
    // The bad leg is out in front, because it won't fold.
    on.limb([-3, -10], [6, -10], 6, 5, "stone", TROUSER * 0.75); on.limb([6, -10], [8, -2], 4.8, 3.8, "stone", TROUSER * 0.75); on.limb([8, 0], [12, 0], 3.4, 2.8, "stone", TROUSER * 0.35);
    on.limb(hip, [1, -3], 6.4, 5, "stone", TROUSER); on.limb([1, -2], [-9, -1], 4.6, 3.6, "stone", TROUSER * 0.92); on.limb([-9, -2], [-10, 1], 3.2, 3, "stone", TROUSER * 0.35);
    torso(on, [-3, -28], 3, { isBent: true });
    const angle = (-50 + turn * 95) * (Math.PI / 180), bolt = [15, -17], grip = [bolt[0] - Math.cos(angle) * 6, bolt[1] - Math.sin(angle) * 6];
    on.limb([1, -24], [7, -17], 4, 3.6, "stone", SLEEVE); on.limb([7, -17], [grip[0] - 1, grip[1]], 3.4, 3, "stone", SLEEVE);
    on.limb(grip, bolt, 2, 2, "stone", 1.7); on.box(bolt[0] - 1, bolt[1] - 1, 3, 3, "stone", 1.5);
    hand(on, grip);
    on.rows(-5, -40, HEAD, KEY);
    return on.done();
  },
  /** At the cabinet, on a wire: the test set to her ear and the other hand on the clip. */
  listen({ breath = 0 } = {}) {
    const on = cut(), down = breath;
    on.limb([-3, -10], [6, -10], 6, 5, "stone", TROUSER * 0.75); on.limb([6, -10], [8, -2], 4.8, 3.8, "stone", TROUSER * 0.75); on.limb([8, 0], [12, 0], 3.4, 2.8, "stone", TROUSER * 0.35);
    on.limb([-4, -11], [1, -3], 6.4, 5, "stone", TROUSER); on.limb([1, -2], [-9, -1], 4.6, 3.6, "stone", TROUSER * 0.92); on.limb([-9, -2], [-10, 1], 3.2, 3, "stone", TROUSER * 0.35);
    on.limb([2, -24 + down], [9, -20 + down], 3.6, 3.2, "stone", SLEEVE * 0.6); on.limb([9, -20 + down], [14, -19 + down], 3.2, 2.8, "stone", SLEEVE * 0.6); hand(on, [15, -19 + down]);
    torso(on, [-3, -28 + down], 2, { isBent: true });
    on.rows(-6, -40 + down, HEAD, KEY); on.rows(-5, -36 + down, HANDSET, KEY);
    on.limb([-1, -24 + down], [6, -20 + down], 4, 3.6, "stone", SLEEVE); on.limb([6, -20 + down], [3, -27 + down], 3.4, 3, "stone", SLEEVE * 1.1); on.box(0, -31 + down, 3, 4, "dark", 0.95);
    return on.done();
  },
};
export { wren };

/* Everybody else. */

const FACE = [
  "...hhhh...",
  "..hhhhhhh.",
  ".hhhhhhhss",
  ".hhhhsssss",
  ".hhhsssoss",
  ".hhesssssss",
  ".hhesssssss",
  "..hSsssssS",
  "...Ssssmm.",
  "...SSssss.",
  "....SSS...",
];
const HATS = {
  trilby: [[-1, -3], ["...qqqq", "..qqqqqqq", "..qqqqqqq", "..QQQQQQQ", "qqqqqqqqqqq"]],
  cap: [[0, -1], ["..qqqqq", ".qqqqqqqq", ".qqqqqqqqqqq", ".QQQQQQQQQQQ"]],
  knit: [[0, -2], ["...qqqq", "..qqqqqq", ".qqqqqqqqq", ".qqqqqqqqq", ".QQQQQQQQQ"]],
  scarf: [[-1, -1], ["...qqqqq", "..qqqqqqqq", ".qqqqqqqqq", ".qqqqq", ".qqqq", ".qqqq", ".qqqq", "..qqqq", "..qqqqq"]],
  bun: [[-2, 0], ["", "hhh", "hhhh", "hhh"]],
  hood: [[-1, -2], ["....qqqqq", "..qqqqqqqq", ".qqqqqqqqqq", ".qqqqqqqq", "qqqqqq", "qqqqq", "qqqqq", "qqqqq", "qqqqq", ".qqqqq", ".qqqqqq"]],
};
/**
 * Somebody. `coat` is a stuff and a tone, and `long` is how far down it comes. `pose` is stand, phone, sit or sitphone, and
 * `arms` is what an idle pair of them does: down, crossed or pockets.
 */
export const folk = ({ tall = 0, coat = ["stone", 0.7], long = 0, legs = 0.45, skin = "fair", hair = 0.5, hat, hatted = ["stone", 0.4], pose = "stand", arms = "down", glasses, wide = 9, bag, breath = 0 } = {}) => {
  const on = cut(), isSitting = pose.startsWith("sit"), isRinging = pose.endsWith("phone");
  const hip = isSitting ? -13 : -17 - Math.ceil(tall / 2), top = hip - 16 - Math.floor(tall / 2) + breath, [stuff, tone] = coat;
  const sleeve = (a, b, thick, pale) => on.limb(a, b, thick, thick - 0.5, stuff, tone * pale);
  const near = [-1, top + 3], far = [2, top + 3];
  if (arms === "down" && !isSitting) { sleeve(far, [4, top + 11], 3.4, 0.6); sleeve([4, top + 11], [4, top + 17], 3, 0.6); on.box(3, top + 17, 2, 2, skin, 0.7); }
  if (isSitting) {
    on.limb([0, hip], [9, hip + 1], 5.4, 4.6, "stone", legs * 0.8); on.limb([9, hip + 1], [9, -2], 4.4, 3.4, "stone", legs * 0.8); on.limb([9, 0], [13, 0], 3, 2.6, "stone", legs * 0.4);
    on.limb([-1, hip + 1], [7, hip + 2], 5.6, 4.8, "stone", legs); on.limb([7, hip + 2], [6, -2], 4.4, 3.4, "stone", legs); on.limb([6, 0], [10, 0], 3, 2.6, "stone", legs * 0.4);
  } else {
    on.limb([1, hip], [2, -2], 5.4, 3.6, "stone", legs * 0.7); on.limb([2, 0], [6, 0], 3.2, 2.6, "stone", legs * 0.35);
    on.limb([-1, hip], [-2, -2], 5.4, 3.8, "stone", legs); on.limb([-2, 0], [2, 0], 3.2, 2.6, "stone", legs * 0.4);
  }
  const drop = isSitting ? Math.min(long, 2) : long;
  for (let row = 0; row < hip - top + 2 + drop; row += 1) {
    const flare = Math.max(0, Math.floor((row - (hip - top)) / 5)), size = Math.min(wide, 6 + row) + flare;
    on.box(-Math.floor(wide / 2) - flare + (row < 2 ? 1 : 0), top + row, size + (row < 2 ? 0 : flare), 1, stuff, (a) => tone * (a === size - 2 && row > 3 ? 0.55 : row === hip - top + 1 + drop ? 0.7 : 1));
  }
  if (bag) { on.box(-9, hip - 6, 8, 12, "stone", (a, b) => (b === 0 ? 0.9 : 0.5)); on.limb([-5, hip - 6], [2, top + 2], 1.4, 1.4, "stone", 0.25); }
  const key = { h: ["stone", hair], s: [skin, 1.02], S: [skin, 0.62], e: [skin, 0.76], o: ["stone", 0.02], m: [skin, 0.42], q: hatted, Q: [hatted[0], hatted[1] * 0.45], g: ["stone", 1.3] };
  const hx = -4, hy = top - 11 + breath;
  on.rows(hx, hy, FACE, key);
  if (glasses) { on.box(hx + 6, hy + 4, 4, 1, "stone", 1.2); on.dot(hx + 7, hy + 4, "stone", 0.05); }
  if (hat) { const [[x, y], rows] = HATS[hat]; on.rows(hx + x, hy + y, rows, key); }
  if (isRinging) {
    on.rows(hx + 1, hy + 4, HANDSET, KEY);
    sleeve([1, top + 4], [7, top + 9], 4, 0.9); sleeve([7, top + 9], [4, top + 1], 3.4, 1); on.box(2, top - 3, 3, 3, skin, 0.95);
  } else if (arms === "crossed") { sleeve(near, [-2, top + 10], 4, 0.82); sleeve([-2, top + 10], [6, top + 8], 3.6, 1.15); on.box(5, top + 7, 2, 2, skin, 0.9); } else if (isSitting) {
    sleeve(near, [-1, top + 10], 3.8, 0.8); sleeve([-1, top + 10], [6, top + 11], 3.4, 0.9); on.box(6, top + 10, 3, 2, skin, 1);
  } else if (arms === "pockets") { sleeve(near, [-4, top + 10], 3.8, 0.8); sleeve([-4, top + 10], [0, top + 15], 3.4, 0.8); } else {
    sleeve(near, [-3, top + 11], 3.8, 0.8); sleeve([-3, top + 11], [-2, top + 16], 3.4, 0.8); on.box(-3, top + 17, 2, 3, skin, 0.95);
  }
  return on.done();
};
const as = (all) => (more) => folk({ ...all, ...more });
export const cast = {
  len: as({ coat: ["wood", 0.62], long: 9, legs: 0.5, hair: 1.4, glasses: true, pose: "phone", hat: "cap", hatted: ["stone", 0.75] }),
  kit: as({ tall: -2, coat: ["stone", 1.05], legs: 0.4, hair: 0.2, skin: "fair", hat: "knit", hatted: ["red", 0.95], pose: "phone", wide: 8 }),
  ray: as({ tall: 1, coat: ["stone", 0.6], long: 2, legs: 0.5, skin: "dark", hair: 0.6, hat: "trilby", hatted: ["stone", 0.85], pose: "phone", wide: 10 }),
  nell: as({ coat: ["red", 0.55], long: 6, legs: 0.7, hair: 1.5, hat: "bun", pose: "sit" }),
  sunny: as({ coat: ["stone", 1.25], legs: 0.3, skin: "dark", hair: 0.15, glasses: true, pose: "sit" }),
  mags: as({ coat: ["red", 0.8], hair: 1.0, hat: "bun", glasses: true, arms: "crossed", wide: 11 }),
  dolores: as({ coat: ["paint", 0.75], hair: 0.3, hat: "scarf", hatted: ["wood", 0.8], arms: "down", wide: 10 }),
  vera: as({ coat: ["red", 0.7], hair: 1.6, hat: "bun", pose: "phone" }),
  gil: as({ tall: 2, coat: ["paint", 0.7], legs: 0.9, skin: "dark", hair: 0.2, arms: "pockets", wide: 10 }),
  martin: as({ coat: ["stone", 0.5], long: 1, legs: 0.6, hair: 0.35, pose: "phone", tall: 1 }),
  nurse: as({ tall: -3, coat: ["stone", 1.7], legs: 1.3, hair: 0.3, hat: "bun", arms: "crossed", skin: "dark" }),
  strapped: as({ tall: 3, coat: ["wood", 0.4], legs: 0.35, hair: 0.2, arms: "crossed", wide: 11 }),
  anorak: as({ tall: -1, coat: ["stone", 0.95], long: 3, legs: 0.4, hat: "hood", hatted: ["stone", 1.05], arms: "pockets" }),
  granny: as({ tall: -5, coat: ["red", 0.45], long: 8, legs: 0.8, hair: 1.6, hat: "scarf", hatted: ["stone", 1.1], bag: false, arms: "pockets" }),
  suit: as({ tall: 2, coat: ["stone", 0.35], long: 7, legs: 0.3, hair: 0.8, arms: "crossed" }),
  first: as({ tall: 2, coat: ["stone", 0.16], long: 4, legs: 0.12, hair: 0.1, hat: "knit", hatted: ["stone", 0.14], arms: "pockets", wide: 11 }),
  second: as({ tall: -1, coat: ["stone", 0.2], legs: 0.12, hair: 0.1, hat: "hood", hatted: ["stone", 0.2], arms: "pockets" }),
  third: as({ tall: 4, coat: ["stone", 0.14], long: 7, legs: 0.12, hair: 0.3, arms: "pockets", wide: 11 }),
};

/** A silver cab, facing left, with its light on or off. */
export const cab = (isLit) => {
  const on = cut();
  on.box(-26, -13, 52, 9, "stone", (_, y) => (y === 0 ? 1.6 : y === 5 ? 0.5 : 1.05)); on.box(-24, -4, 48, 2, "stone", 0.3);
  for (let row = 0; row < 9; row += 1) on.box(-15 + Math.round((9 - row) * 0.9), -22 + row, 33 - Math.round((9 - row) * 1.5), 1, "stone", (x) => (row < 2 ? 1.2 : x === 14 || x < 2 ? 0.95 : 0.1));
  on.box(-3, -26, 9, 4, "wood", isLit ? 2.4 : 0.3); on.box(-26, -11, 3, 3, "wood", isLit ? 2.6 : 0.4); on.box(24, -11, 2, 3, "red", 1.1);
  for (const hub of [-16, 15]) for (let y = -5; y <= 5; y += 1) for (let x = -5; x <= 5; x += 1) { const away = Math.hypot(x, y); if (away < 5.3) on.dot(hub + x, -4 + y, "stone", away < 1.5 ? 1.2 : away < 3 ? 0.6 : 0.06); }
  return on.done();
};
/** Her tools, put down. */
export const tools = () => { const on = cut(); on.box(-7, -7, 15, 7, "stone", (_, y) => (y === 0 ? 1.25 : y === 3 ? 0.2 : 0.6)); on.box(-7, -12, 15, 4, "stone", (_, y) => (y === 0 ? 0.9 : 0.25)); on.box(0, -11, 1, 4, "stone", 1.6); on.box(3, -10, 1, 3, "stone", 1.2); on.box(-1, -4, 2, 2, "stone", 1.6); return on.done(); };
