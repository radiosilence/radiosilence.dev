// The people. Each is a few joints in space, posed for the moment and painted flat onto a sheet, one cell a person.

/** The side of a cell and the place of the feet in it, in the units of the floor. */
export const CELL = 84;
export const FOOT = [42, 66];
/** How high a gun is held, so that whatever is fired leaves it. */
export const CHEST = 22;

const TAU = Math.PI * 2;
// How much of the ground's depth is left, looking down on somebody from above and in front.
const DEPTH = 0.5;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const ease = (t) => t * t * (3 - 2 * t);
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const SKINS = [["#e3b48f", "#b27a5c"], ["#8f5b3e", "#633a27"], ["#c98f66", "#95603f"], ["#f0c8a8", "#c08a6e"], ["#6d4431", "#482a1e"]];
const HAIRS = ["#2a1d18", "#5a3521", "#8a8580", "#15141a", "#a5642e"];

const LOOKS = {
  ida: {
    skin: ["#d9a682", "#a06a50"], hair: "#1d1b26", shoulder: 8.4, torso: "#e9e4d6", shade: "#9fa9b8",
    legs: "#2b3140", boots: "#171a22", sleeve: "#ded8c9", glove: "#2b3140", hem: 6.5, flare: 3.6, scarf: "#1fa39a", gun: "#f3dc4b",
  },
  guard: {
    shoulder: 8.8, torso: "#2c3550", shade: "#171c2e", legs: "#1f2536", boots: "#0e1018", sleeve: "#333d5c", hem: 14.5, flare: 0.6,
    badge: "#e0483c", gun: "#7f8898",
  },
  enforcer: {
    shoulder: 12.2, torso: "#d9702c", shade: "#8c3f16", legs: "#2c2a2e", boots: "#121114", sleeve: "#3a3638", hem: 13.5, flare: 1.4, glove: "#1a181b",
    badge: "#ffd27a", gun: "#20242b",
  },
  tech: {
    shoulder: 7.6, torso: "#9fd3df", shade: "#4f8ba0", legs: "#3b4a5c", boots: "#1c222c", sleeve: "#aedde7", hem: 10.5, flare: 1.6, gun: "#7f8898",
  },
  pell: {
    skin: ["#e0ab88", "#a97355"], hair: "#6b4a30", shoulder: 7.4, torso: "#c79a3c", shade: "#8a6420", legs: "#4b4553", boots: "#2a211c", sleeve: "#d3a848", hem: 13, flare: 0.4,
  },
};

const hull = (points) => {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const out = [];
    for (const c of list) {
      while (out.length > 1) {
        const [a, b] = [out.at(-2), out.at(-1)];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(c);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half(p.reverse())];
};

/**
 * Paints somebody with their feet at the middle of the ground.
 * @param who { kind, face, facing, stride, moving, aim, recoil, dash, fell, swayX, swayY, clock, still, isSitting, isCalling }
 */
export function paint(ctx, who) {
  const look = LOOKS[who.kind];
  const [skin, skinShade] = look.skin ?? SKINS[(who.face * 2 + 1) % SKINS.length];
  const hair = look.hair ?? HAIRS[(who.face * 3 + 1) % HAIRS.length];
  const isIda = who.kind === "ida";
  const isBig = who.kind === "enforcer";

  // Somebody hit goes down in three parts: the knee goes, they drop, and they sit and hold it.
  const isSitting = Boolean(who.isSitting);
  const fell = isSitting ? 40 : who.fell ?? -1;
  const buckle = fell < 0 ? 0 : ease(clamp(fell / 7, 0, 1));
  const drop = fell < 0 ? 0 : ease(clamp((fell - 6) / 15, 0, 1));
  const rock = fell > 22 && !who.still && !isSitting ? Math.sin((fell - 22) * 0.075) : 0;
  let f = who.facing;
  if (drop > 0) {
    // They end up turned enough for their face to be seen.
    const rest = Math.cos(f) >= 0 ? 0.95 : Math.PI - 0.95;
    let turn = (rest - f) % TAU;
    if (turn > Math.PI) turn -= TAU;
    if (turn < -Math.PI) turn += TAU;
    f += turn * drop;
  }
  const fx = Math.cos(f);
  const fy = Math.sin(f);

  const dash = who.dash ?? 0;
  const aim = fell < 0 ? who.aim ?? 0 : 0;
  const moving = fell < 0 && dash === 0 ? who.moving ?? 0 : 0;
  const phase = who.stride ?? 0;
  const breath = who.still ? 0 : Math.sin((who.clock ?? 0) * 0.045 + who.face) * 0.35;
  const hop = buckle * (1 - drop) * 2.6;
  const bob = moving * Math.abs(Math.cos(phase)) * 1.5;
  const hipZ = mix(mix(17.5, 10.5, dash), 5, drop) + bob + hop;
  const lean = mix(moving * (isIda ? 2.6 : 1.4) + dash * 7 - aim * 0.6, mix(-2.4, 3.6, drop) + rock * 1.1, buckle);
  const chestZ = hipZ + 14.5 - dash * 3 - drop * 0.8 + breath;
  const headZ = chestZ + 8.8 - drop * 1.2 - dash;
  const hipD = -drop * 5 - dash * 2;
  const sx = who.swayX ?? 0;
  const sy = who.swayY ?? 0;

  // To the right of them, in front of them, and up.
  const at = (l, d, z) => [d * fx - l * fy, (d * fy + l * fx) * DEPTH - z];
  const near = (l, d) => d * fy + l * fx;

  const parts = [];
  const part = (depth, draw) => parts.push({ depth, draw });

  const limb = (joints, from, to, colour, ink = "#0b0d14") => {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const run = (extra, style) => {
      ctx.strokeStyle = style;
      for (let i = 1; i < joints.length; i += 1) {
        ctx.lineWidth = mix(from, to, (i - 1) / Math.max(1, joints.length - 2)) + extra;
        ctx.beginPath();
        ctx.moveTo(...joints[i - 1]);
        ctx.lineTo(...joints[i]);
        ctx.stroke();
      }
    };
    run(1.3, ink);
    run(0, colour);
  };
  const dot = (x, y, r, colour, ry = r, turn = 0) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, r, ry, turn, 0, TAU);
    ctx.fill();
  };
  const line = (points, width, colour) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.stroke();
  };
  /** A body through level rings: { z, l, d, wide, deep, x, y }. Lit from the left and dark on the right. */
  const loft = (rings, colour, shade, ink = 0.9) => {
    const path = new Path2D();
    let left = Infinity;
    let right = -Infinity;
    const loops = rings.map((ring) => {
      const points = [];
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * TAU;
        const [x, y] = at((ring.l ?? 0) + Math.cos(a) * ring.wide, (ring.d ?? 0) + Math.sin(a) * ring.deep, ring.z);
        points.push([x + (ring.x ?? 0), y + (ring.y ?? 0) * DEPTH]);
        left = Math.min(left, points[i][0]);
        right = Math.max(right, points[i][0]);
      }
      return points;
    });
    for (let i = 1; i < loops.length; i += 1) {
      const outline = hull([...loops[i - 1], ...loops[i]]);
      const one = new Path2D();
      outline.forEach((p, k) => (k ? one.lineTo(...p) : one.moveTo(...p)));
      one.closePath();
      path.addPath(one);
    }
    if (ink) {
      ctx.strokeStyle = "#0b0d14";
      ctx.lineWidth = ink * 2;
      ctx.lineJoin = "round";
      ctx.stroke(path);
    }
    ctx.fillStyle = colour;
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    const middle = mix(left, right, 0.56);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(middle + 1.5, -70);
    ctx.quadraticCurveTo(middle - 2.6, -18, middle + 0.5, 30);
    ctx.lineTo(60, 30);
    ctx.lineTo(60, -70);
    ctx.fill();
    ctx.restore();
    return path;
  };

  // Legs. The right knee is the one that is hit.
  const legs = [1, -1].map((side) => {
    const swing = phase + (side > 0 ? 0 : Math.PI);
    const reach = moving * (isIda ? 9.5 : 6.6);
    let foot = [side * (isBig ? 5 : 3.7), Math.sin(swing) * reach, Math.max(0, Math.cos(swing)) * moving * 4.2];
    let hip = [side * (isBig ? 4.6 : 3.4), hipD + lean * 0.1, hipZ];
    if (aim) foot = [side * 4.8, foot[1] + side * -3 * aim, foot[2]];
    if (dash) foot = mix3(foot, side > 0 ? [2.5, 15, 1] : [-4, -9, 2], dash);
    let knee = [(foot[0] + hip[0]) / 2, (foot[1] + hip[1]) / 2 + 2.2 + moving * Math.max(0, Math.cos(swing)) * 4, (foot[2] + hip[2]) / 2 + 0.6];
    if (dash) knee = mix3(knee, side > 0 ? [2.8, 7, 7.5] : [-4.4, 3, 4], dash);
    if (side > 0 && buckle) {
      foot = mix3(foot, [3.5, 9, 1.5], buckle);
      knee = mix3(knee, [4, 5, 11 + hop], buckle);
    }
    if (drop) {
      hip = [side * 3.8, hipD, hipZ - 1];
      foot = mix3(foot, side > 0 ? [4.6, 11, 0.6] : [-7, 13.5, 0.8], drop);
      knee = mix3(knee, side > 0 ? [5, 4.5, 14] : [-6.4, 5, 5.4], drop);
    }
    return { side, hip, knee, foot };
  });
  for (const leg of legs) {
    part(near(leg.knee[0], leg.knee[1]) + (drop ? 7 : -9), () => {
      limb([at(...leg.hip), at(...leg.knee), at(...leg.foot)], isBig ? 7 : 5.6, isBig ? 6 : 4.6, look.legs);
      const [x, y] = at(leg.foot[0], leg.foot[1] + 1.8, leg.foot[2] - 0.4);
      const turn = Math.atan2(fy * DEPTH, fx);
      dot(x, y, 4.9, "#0b0d14", 3.1, turn);
      dot(x, y - 0.3, 4.2, look.boots, 2.4, turn);
    });
  }

  // The coat, or jacket, over the hips.
  const s = look.shoulder;
  const open = moving * 0.5 + dash;
  const hemZ = Math.max(1.5, look.hem - (17.5 - hipZ) * (isIda ? 0.5 : 0.75));
  const body = () => {
    if (isIda) {
      loft([
        { z: hemZ, wide: s + look.flare + open, deep: 6.4 + open, d: hipD * 0.6 - dash * 3, x: -sx * 1.5, y: -sy * 1.5 },
        { z: (hemZ + hipZ) / 2, wide: s + look.flare * 0.4, deep: 5.8, d: hipD * 0.7 - dash * 2, x: -sx * 0.8, y: -sy * 0.8 },
        { z: hipZ + 3, wide: s - 1.8, deep: 5, d: hipD + lean * 0.3 },
        { z: chestZ - 1.5, wide: s, deep: 5.1, d: hipD + lean },
        { z: chestZ + 1.8, wide: s - 3.2, deep: 3.7, d: hipD + lean },
      ], look.torso, look.shade);
    } else {
      loft([
        { z: Math.min(hemZ, hipZ), wide: s - 0.6 + look.flare, deep: 5.4 + look.flare * 0.4, d: hipD + lean * 0.1, x: -sx * 0.4, y: -sy * 0.4 },
        { z: hipZ + 3, wide: s - (isBig ? 0.8 : 1.7), deep: isBig ? 6.6 : 5, d: hipD + lean * 0.3 },
        { z: chestZ - 1.5, wide: s, deep: isBig ? 6.8 : 5.2, d: hipD + lean },
        { z: chestZ + 1.8, wide: s - 3, deep: 3.9, d: hipD + lean },
      ], look.torso, look.shade);
    }
    const front = (l, z, out = 5.2) => {
      const t = clamp((z - hipZ) / 14, -0.6, 1);
      const p = at(l, hipD + lean * Math.max(0, t) + out, z);
      const loose = clamp((hipZ + 3 - z) / 14, 0, 1) * (isIda ? 1.5 : 0.4);
      return [p[0] - sx * loose, p[1] - sy * loose * DEPTH];
    };
    if (fy > -0.15) {
      if (isIda) {
        // The coat falls open below the belt.
        ctx.fillStyle = "#262b38";
        ctx.beginPath();
        ctx.moveTo(...front(0, hipZ + 2.4));
        ctx.lineTo(...front(-1.8 - open * 1.6, hemZ, 6.2));
        ctx.lineTo(...front(1.8 + open * 1.6, hemZ, 6.2));
        ctx.fill();
        line([front(-5.8, hipZ + 3.4), front(0, hipZ + 3), front(5.8, hipZ + 3.4)], 1.7, "#8d7a5c");
        dot(...front(0, hipZ + 3), 1.4, "#d9c27a");
        line([front(-4.4, chestZ + 0.6), front(-0.4, chestZ - 6.5)], 1.1, "#8f98a6");
        line([front(4.4, chestZ + 0.6), front(0.4, chestZ - 6.5)], 1.1, "#8f98a6");
      } else if (isBig) {
        line([front(0, chestZ), front(0, hipZ - 1)], 1, "#6d3010");
        for (const z of [chestZ - 4, chestZ - 8.4]) {
          line([front(-6.6, z, 6), front(-1.6, z, 6.8)], 3.1, "#7b3714");
          line([front(1.6, z, 6.8), front(6.6, z, 6)], 3.1, "#7b3714");
        }
        line([front(-9.5, hipZ + 1.4), front(0, hipZ + 0.6, 6.6), front(9.5, hipZ + 1.4)], 2, "#1a181b");
      } else if (who.kind === "guard") {
        // A white collar, a red tie, a badge and a belt.
        ctx.fillStyle = "#e8e4da";
        ctx.beginPath();
        ctx.moveTo(...front(-3, chestZ + 1.6, 4));
        ctx.lineTo(...front(0, chestZ - 5));
        ctx.lineTo(...front(3, chestZ + 1.6, 4));
        ctx.fill();
        line([front(0, chestZ + 0.6), front(0, chestZ - 4.4)], 1.7, look.badge);
        dot(...front(-4.7, chestZ - 3.8, 4.4), 1.4, "#f2cf63");
        line([front(-7, hipZ + 1), front(0, hipZ + 0.4, 5.6), front(7, hipZ + 1)], 1.8, "#0d0f16");
        dot(...front(0, hipZ + 0.4, 5.8), 1.2, "#d9c27a");
      } else if (who.kind === "pell") {
        ctx.fillStyle = "#efe9dc";
        ctx.beginPath();
        ctx.moveTo(...front(-3.4, chestZ + 1.6, 4));
        ctx.lineTo(...front(0, chestZ - 8));
        ctx.lineTo(...front(3.4, chestZ + 1.6, 4));
        ctx.fill();
        line([front(0, chestZ + 0.4), front(0.6, chestZ - 6.4)], 1.7, "#5b2a30");
        for (const z of [chestZ - 9.4, chestZ - 12.4]) dot(...front(0, z), 0.8, "#5f4417");
      } else {
        line([front(0, chestZ - 1), front(0, hemZ)], 0.9, "#3f7688");
        line([front(-3, chestZ + 1.4), front(0, chestZ - 4), front(3, chestZ + 1.4)], 1.5, "#f3f8f7");
        line([front(3, chestZ - 5), front(5.6, chestZ - 5.2)], 2.6, "#f3f8f7");
        dot(...front(4.3, chestZ - 5.6), 0.9, "#e0483c");
      }
    }
    if (fy < 0.35 && isIda) {
      const back = (z) => front(0, z, -5.6);
      line([back(hipZ - 1), back(hemZ)], 1, "#7f8998");
      line([front(-5, hipZ + 3.2, -4), front(5, hipZ + 3.2, -4)], 1.6, "#8d7a5c");
    }
    if (look.badge) {
      // Shoulder boards, seen from every side.
      for (const side of [1, -1]) {
        const a = at(side * (s - 3.6), hipD + lean, chestZ + 1.6);
        const b = at(side * (s + 0.5), hipD + lean, chestZ - 1);
        line([a, b], isBig ? 4 : 3, look.badge);
      }
    }
  };
  part(0, body);

  if (who.kind === "tech") {
    part(near(0, -8) * 1.4, () => {
      loft([
        { z: hipZ + 2, wide: 6, deep: 2.8, d: hipD + lean * 0.4 - 7 },
        { z: chestZ + 1, wide: 6, deep: 2.8, d: hipD + lean - 7 },
      ], "#e8a531", "#a5661b");
      for (const side of [1, -1]) {
        const foot = at(side * 4, hipD + lean - 7.5, chestZ + 1);
        const tip = at(side * 5, hipD + lean - 9 - moving, chestZ + 13);
        line([foot, tip], 0.9, "#dfe9ee");
        dot(...tip, 1.3, "#5fe3ff");
      }
      if (fy < 0.2) dot(...at(0, hipD + lean - 10, chestZ - 5), 1.7, "#5fe3ff");
    });
  }

  // Arms and whatever is in them.
  const recoil = (who.recoil ?? 0) * 0.55;
  const isLong = isBig;
  const kneeAt = legs[0].knee;
  const hands = [1, -1].map((side) => {
    const swing = Math.sin(phase + (side > 0 ? Math.PI : 0)) * moving;
    let hand = [side * (s + 1), hipD + lean * 0.5 + swing * 7, hipZ + 1.6 + Math.abs(swing) * 2];
    if (isLong) hand = side > 0 ? [5.5, 6 + lean * 0.4, hipZ + 5] : [-3.5, 11 + lean * 0.4, hipZ + 8];
    if (who.kind === "tech" && fell < 0) hand = side > 0 ? hand : [-2.4, 8 + lean, hipZ + 7];
    if (dash) hand = mix3(hand, side > 0 ? [4, 14, chestZ - 1] : [-s - 5, -8, chestZ - 3], dash);
    if (aim) {
      const out = isLong ? (side > 0 ? 6 : 14) : side > 0 ? 15.5 : 13.5;
      hand = mix3(hand, [side > 0 ? 1.8 : 0.2, out + lean - recoil, chestZ - 1.2 + recoil * 0.4], aim);
    }
    if (buckle) hand = mix3(hand, [kneeAt[0] + side * 2.6, kneeAt[1] + 1.4, kneeAt[2] - 0.6], clamp(buckle * 0.5 + drop, 0, 1));
    if (who.isCalling && side < 0) hand = [-6.6, hipD + lean * 1.2 + 3, headZ - 2];
    const shoulder = [side * (s - 0.8), hipD + lean, chestZ - 1.2];
    const elbow = [
      (shoulder[0] + hand[0]) / 2 + side * (aim ? 1.2 : 2),
      (shoulder[1] + hand[1]) / 2 - 1.6 * (1 - aim),
      (shoulder[2] + hand[2]) / 2 - 2.2 * (0.3 + aim),
    ];
    return { side, shoulder, elbow, hand };
  });
  for (const arm of hands) {
    const depth = near((arm.shoulder[0] + arm.hand[0]) / 2, (arm.elbow[1] + arm.hand[1]) / 2);
    part(drop > 0.5 ? 20 : depth * 1.3 + (aim > 0.5 && fy > 0 ? 6 : 0), () => {
      limb([at(...arm.shoulder), at(...arm.elbow), at(...arm.hand)], isBig ? 6 : 4.8, isBig ? 5.4 : 4, look.sleeve);
      if (who.kind === "guard") line([at(arm.elbow[0], arm.elbow[1], arm.elbow[2] + 1.6), at(arm.elbow[0], arm.elbow[1], arm.elbow[2] - 0.2)], 4.4, look.badge);
      dot(...at(...arm.hand), 2.5, "#0b0d14");
      dot(...at(...arm.hand), 1.95, look.glove ?? skin);
    });
  }
  if (who.isCalling) {
    part(30, () => {
      const [x, y] = at(...hands[1].hand);
      line([[x - 0.4, y - 4.4], [x + 0.6, y + 3.6]], 4.2, "#0b0d14");
      line([[x - 0.4, y - 4.4], [x + 0.6, y + 3.6]], 2.6, "#2f7fbd");
    });
  }
  if (fell < 5 && who.kind !== "pell") {
    const [right, left] = hands;
    const rise = Math.max(aim, dash);
    let muzzle;
    let grip = [right.hand[0], right.hand[1], right.hand[2]];
    if (isLong) {
      const way = [left.hand[0] - right.hand[0], left.hand[1] - right.hand[1], left.hand[2] - right.hand[2]];
      const l = Math.hypot(...way) || 1;
      muzzle = [grip[0] + (way[0] / l) * 19, grip[1] + (way[1] / l) * 19, grip[2] + (way[2] / l) * 19];
      grip = [grip[0] - (way[0] / l) * 5, grip[1] - (way[1] / l) * 5, grip[2] - (way[2] / l) * 5];
    } else {
      const length = isIda ? 11.5 : 6.2;
      muzzle = [grip[0], grip[1] + length * mix(0.35, 1, rise), grip[2] - length * mix(0.85, -0.05, rise)];
    }
    if (who.kind !== "tech" || aim > 0.05) {
      part(near(right.hand[0], (right.hand[1] + muzzle[1]) / 2) * 1.3 + (aim > 0.5 && fy > 0 ? 8 : 0.5), () => {
        const butt = [grip[0], grip[1] - 0.5 - rise, grip[2] - 2.6];
        if (!isLong) line([at(...grip), at(...butt)], 3.2, "#0b0d14");
        line([at(...grip), at(...muzzle)], isLong ? 4.4 : 3.8, "#0b0d14");
        line([at(...grip), at(...muzzle)], isLong ? 2.8 : 2.2, isIda ? "#565c6b" : look.gun);
        // Hers has a long yellow silencer, the colour of the light that it needs.
        if (isIda) line([at(...mix3(grip, muzzle, 0.42)), at(...muzzle)], 2.5, look.gun);
        if (isLong) line([at(...mix3(grip, muzzle, 0.02)), at(...mix3(grip, muzzle, 0.26))], 3, "#8a5a33");
      });
    }
  }
  if (who.kind === "tech" && fell < 0 && aim < 0.05) {
    const left = hands[1].hand;
    part(near(left[0], left[1]) * 1.3 + 1, () => {
      const corners = [[-4, 0, -1.5], [4, 0, -1.5], [4, 3.6, 4], [-4, 3.6, 4]].map(([l, d, z]) => at(left[0] + l + 2.4, left[1] + d, left[2] + z));
      ctx.fillStyle = "#101a26";
      ctx.beginPath();
      corners.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.fill();
      line([corners[0], corners[1], corners[2], corners[3], corners[0]], 0.8, "#dfe9ee");
      if (fy < 0.5) line([mix3([...corners[0], 0], [...corners[2], 0], 0.3).slice(0, 2), mix3([...corners[0], 0], [...corners[2], 0], 0.7).slice(0, 2)], 1.6, "#5fe3ff");
    });
  }

  // Head.
  const r = isBig ? 6.3 : 6;
  const nod = drop * 2 + dash * 1.5 - buckle * (1 - drop) * 3;
  const [hx, hy] = at(0, hipD + lean * 1.25 + nod * 0.6, headZ - Math.max(0, nod) * 0.5);
  const on = (azimuth, z, out = 1) => {
    // A place on the head, and how squarely it is seen.
    const ring = Math.sqrt(Math.max(0, 1 - z * z)) * r * out;
    const l = Math.sin(azimuth) * ring;
    const d = Math.cos(azimuth) * ring;
    const g = d * fy + l * fx;
    return { x: hx + d * fx - l * fy, y: hy + g * 0.32 - z * r * 0.95, seen: (g * 0.9 + z * r * 0.3) / r };
  };
  part(isIda || fell >= 0 ? 12 : 11, () => {
    const isAway = fy < -0.42;
    // Neck, then the skull in hair, then a face over the front of it.
    limb([at(0, hipD + lean, chestZ + 0.5), [hx, hy + 3]], 4, 4, skinShade);
    if (isIda && fy > -0.2) dot(hx - fx * 1.5, hy + 1.6, r + 1.5, hair, r + 0.9);
    dot(hx, hy, r + 0.9, "#0b0d14", r + 1.5);
    dot(hx, hy, r + 0.1, hair, r + 0.7);
    if (isIda) {
      // A bob, cut straight at the jaw, that swings as she turns.
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.roundRect(hx - r - 0.7 - sx * 0.12, hy - 1, (r + 0.7) * 2, isAway ? 8.4 : 6.6, 2.4);
      if (isAway || Math.abs(fx) > 0.4) ctx.fill();
    }
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(hx, hy, r, r + 0.6, 0, 0, TAU);
    ctx.clip();
    if (!isAway) {
      const out = clamp((fy + 0.42) / 0.5, 0, 1);
      const cx = hx + fx * r * 0.52;
      const cy = hy + 1.7 + fy * 0.6;
      dot(cx, cy, r * mix(0.55, 0.88, out), skin, r * mix(0.7, 0.93, out));
      ctx.globalAlpha = 0.55;
      dot(cx + r * 0.78, cy + 1.2, r * 0.62, skinShade, r * 0.95);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    for (const side of [1, -1]) {
      const ear = on(side * 1.62, -0.12, 1.02);
      if (ear.seen > 0.05 && !isBig && !isIda) {
        dot(ear.x, ear.y, 1.5, skinShade, 1.9);
        dot(ear.x, ear.y, 1.0, skin, 1.4);
      }
    }
    if (!isAway) {
      const isHurt = fell >= 0 && !isSitting;
      for (const side of [1, -1]) {
        const eye = on(side * 0.44, -0.02, 0.98);
        if (eye.seen < 0.22) continue;
        const squeeze = clamp(eye.seen * 1.3, 0.45, 1);
        if (isHurt) {
          line([[eye.x - 1.2 * squeeze, eye.y - 0.7 * side], [eye.x + 1.2 * squeeze, eye.y + 0.7 * side]], 0.8, "#1a1012");
        } else {
          dot(eye.x, eye.y, 1.35 * squeeze, "#f7f1e6", 1.25);
          dot(eye.x + fx * 0.3, eye.y + 0.1, 0.85 * squeeze, isIda ? "#0f6b66" : "#17121a", 1.1);
        }
        const brow = on(side * 0.5, 0.26, 1);
        const cross = aim * 0.7 + (isHurt ? -1 : 0.2);
        line([[brow.x - 1.6 * squeeze, brow.y - cross * side * 0.7], [brow.x + 1.5 * squeeze, brow.y + cross * side * 0.7]], isIda ? 0.8 : 1.1, isIda ? "#1d1b26" : hair);
      }
      const nose = on(0, -0.24, 1.12);
      if (nose.seen > -0.1) {
        line([[nose.x - fx * 0.6, nose.y - 1.3], [nose.x, nose.y]], 1.5, skinShade);
        dot(nose.x, nose.y - 0.2, 0.9, skin);
      }
      const mouth = on(0, -0.62, 1);
      if (mouth.seen > 0.1) {
        if (isHurt) dot(mouth.x, mouth.y, 1.5, "#4a1518", fell < 26 ? 1.8 : 0.9);
        else line([[mouth.x - 1.3 * Math.max(0.4, fy), mouth.y], [mouth.x + 1.3 * Math.max(0.4, fy), mouth.y]], 0.8, isIda ? "#a8433f" : "#5c2c24");
        const hasHair = !isIda && who.kind !== "tech" && who.kind !== "pell" && who.face % 3 !== 1;
        if (hasHair && !isHurt) {
          const lip = on(0, -0.44, 1.05);
          line([[lip.x - 2.4 * Math.max(0.5, fy), lip.y + 0.5], [lip.x, lip.y - 0.2], [lip.x + 2.4 * Math.max(0.5, fy), lip.y + 0.5]], 1.5, hair);
        }
      }
    }
    if (isIda) {
      // A fringe, and a pale streak to know her by.
      if (!isAway) {
        ctx.fillStyle = hair;
        ctx.beginPath();
        const cx = hx + fx * r * 0.5;
        ctx.ellipse(hx + fx * 1.2, hy - 4, r - 0.2, 3.7, fx * 0.18, 0, TAU);
        ctx.fill();
        line([[cx - 3.4, hy - 6], [cx - 4.1 + fx, hy - 1.4]], 1.3, "#e8e6ef");
      } else line([[hx + 1.8, hy - 6.4], [hx + 3, hy + 3]], 1.3, "#e8e6ef");
    } else if (who.kind === "guard" && drop < 0.6) {
      cap(ctx, { on, hx, hy: hy - buckle * 2.4, r, fx, fy, line, dot });
    } else if (isBig) {
      // A helmet with its visor up.
      const path = new Path2D();
      path.ellipse(hx, hy - 1.8, r + 2.2, r + 1.6, 0, Math.PI * 0.96, TAU + Math.PI * 0.04);
      path.closePath();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#0b0d14";
      ctx.stroke(path);
      ctx.fillStyle = "#3b4048";
      ctx.fill(path);
      ctx.save();
      ctx.clip(path);
      dot(hx + 6, hy - 3, 6, "#23262c", 9);
      ctx.restore();
      if (isAway) line([[hx - 4, hy - 4], [hx + 4, hy - 4]], 1.5, "#23262c");
      else {
        const l = on(-0.95, 0.62, 1.42);
        const m = on(0, 0.62, 1.5);
        const e = on(0.95, 0.62, 1.42);
        line([[l.x, l.y], [m.x, m.y - 0.4], [e.x, e.y]], 4, "#0b0d14");
        line([[l.x, l.y], [m.x, m.y - 0.4], [e.x, e.y]], 2.7, "#ffc24a");
        line([[l.x, l.y - 0.7], [m.x, m.y - 1.1]], 0.8, "#fff0bf");
      }
    } else if (who.kind === "pell") {
      // Four days of hair, and round glasses.
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(hx, hy - 4.2, r + 0.4, 3.7, 0, 0, TAU);
      ctx.fill();
      for (const [x, y] of [[-4.4, -7], [-1, -8.6], [2.4, -8.2], [5.2, -6]]) line([[hx + x * 0.7, hy - 5], [hx + x, hy + y]], 2, hair);
      if (!isAway) for (const side of [1, -1]) {
        const eye = on(side * 0.44, -0.02, 1.03);
        if (eye.seen < 0.2) continue;
        ctx.strokeStyle = "#2a211c";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(eye.x, eye.y, 2.2 * clamp(eye.seen * 1.2, 0.5, 1), 2.1, 0, 0, TAU);
        ctx.stroke();
      }
    } else if (who.kind === "tech") {
      // Hair tied up, glasses and a headset.
      const knot = on(Math.PI, 0.72, 1.25);
      dot(knot.x, knot.y - 1.6, 3, "#0b0d14");
      dot(knot.x, knot.y - 1.6, 2.4, hair);
      if (!isAway) {
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.ellipse(hx + fx, hy - 4.3, r - 0.4, 2.8, 0, 0, TAU);
        ctx.fill();
        for (const side of [1, -1]) {
          const eye = on(side * 0.44, -0.02, 1.03);
          if (eye.seen < 0.2) continue;
          ctx.strokeStyle = "#16202c";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.ellipse(eye.x, eye.y, 2 * clamp(eye.seen * 1.2, 0.5, 1), 1.9, 0, 0, TAU);
          ctx.stroke();
        }
      }
      const cups = [on(1.57, 0, 1.12), on(-1.57, 0, 1.12)];
      ctx.strokeStyle = "#e8a531";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cups[0].x, cups[0].y);
      ctx.quadraticCurveTo(hx, hy - r * 2.55, cups[1].x, cups[1].y);
      ctx.stroke();
      for (const cup of cups) if (cup.seen > -0.15) { dot(cup.x, cup.y, 2.2, "#0b0d14", 2.7); dot(cup.x, cup.y, 1.6, "#e8a531", 2.1); }
    }
    if (isIda) scarf(ctx, { at, chestZ, d: hipD + lean, fx, fy, sx, sy, line, dot, colour: look.scarf, clock: who.still ? 0 : who.clock ?? 0, moving, dash });
  });

  if (who.kind === "guard" && drop >= 0.6) {
    // The cap comes off and lies beside them.
    part(-20, () => {
      const [x, y] = [-17 * Math.sign(fx || 1), 5];
      dot(x, y, 6, "#0b0d14", 3.6);
      dot(x, y - 0.8, 5.2, "#2c3550", 2.7);
      dot(x + 2.4, y + 1.2, 3.2, "#10131f", 1.4);
      dot(x, y - 0.6, 1.1, "#f2cf63", 0.9);
    });
  }

  parts.sort((a, b) => a.depth - b.depth);
  for (const one of parts) one.draw();

  if (fell > 24 && !who.still && !isSitting) {
    // It hurts, a little at a time.
    const beat = (fell % 74) / 74;
    if (beat < 0.5) {
      ctx.globalAlpha = Math.sin(beat * TAU) * 0.9;
      for (const a of [-0.9, -0.2, 0.5]) {
        const from = [hx + Math.sin(a) * 9.5, hy - 2 - Math.cos(a) * 9.5];
        line([from, [from[0] + Math.sin(a) * 3.4, from[1] - Math.cos(a) * 3.4]], 1.2, "#fff2c9");
      }
      ctx.globalAlpha = 1;
    }
  }
}

function cap(ctx, { on, hx, hy, r, fx, fy, line, dot }) {
  const shift = hy;
  const crown = new Path2D();
  crown.ellipse(hx + fx * 0.9, shift - 6.3, r + 2.5, 3.7, 0, 0, TAU);
  const band = new Path2D();
  band.ellipse(hx, shift - 3.6, r + 0.7, 3, 0, 0, TAU);
  ctx.strokeStyle = "#0b0d14";
  ctx.lineWidth = 1.8;
  ctx.stroke(band);
  ctx.stroke(crown);
  ctx.fillStyle = "#11141f";
  ctx.fill(band);
  ctx.fillStyle = "#36415f";
  ctx.fill(crown);
  ctx.save();
  ctx.clip(crown);
  dot(hx + 6.5, shift - 5, 6, "#1b2136", 5);
  ctx.restore();
  if (fy > -0.35) {
    // The peak, and a brass badge over it.
    const from = on(-0.9, 0.42, 1.18);
    const tip = on(0, 0.3, 1.62);
    const to = on(0.9, 0.42, 1.18);
    ctx.fillStyle = "#090b11";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(tip.x, tip.y + 1.8, to.x, to.y);
    ctx.quadraticCurveTo(tip.x - fx * 2, tip.y - 2.6, from.x, from.y);
    ctx.fill();
    line([[from.x, from.y], [(from.x + to.x) / 2 + (tip.x - (from.x + to.x) / 2) * 0.62, tip.y + 0.5], [to.x, to.y]], 0.7, "#aab3c8");
    const badge = on(0, 0.72, 1.32);
    dot(badge.x, badge.y, 1.5, "#f2cf63", 1.7);
  } else line([[hx - r, shift - 3], [hx + r, shift - 3]], 1, "#e0483c");
}

function scarf(ctx, { at, chestZ, d, fx, fy, sx, sy, line, dot, colour, clock, moving, dash }) {
  // The ends trail behind her, further the faster she goes.
  const [nx, ny] = at(0, d - 2.5, chestZ + 2.4);
  const pull = Math.min(1, Math.hypot(sx, sy) / 4);
  const way = pull > 0.05 ? [-sx, -sy * DEPTH] : [-fx, -fy * DEPTH];
  const l = Math.hypot(...way) || 1;
  const [wx, wy] = [way[0] / l, way[1] / l];
  const isBehind = wy > -0.2 || fy < 0;
  const tail = (length, spread, phase) => {
    const points = [];
    for (let i = 0; i <= 6; i += 1) {
      const t = i / 6;
      const wave = Math.sin(clock * (0.09 + pull * 0.22) - t * 4 + phase) * t * (0.8 + pull * 2.4);
      points.push([
        nx + wx * t * length * (0.25 + pull) - wy * (wave + spread * t),
        ny + wy * t * length * (0.25 + pull) + wx * wave + t * length * (0.62 - pull * 0.56),
      ]);
    }
    line(points, 4.6, "#0b0d14");
    line(points, 3.3, colour);
    line(points.slice(3).map(([x, y]) => [x + 0.8, y + 0.4]), 1, "#0f6f6a");
  };
  if (isBehind || pull > 0.3) {
    tail(15 + dash * 9 + moving * 2, 2.4, 0);
    tail(11 + dash * 8, -3, 1.4);
  }
  const [cx, cy] = at(0, d, chestZ + 3);
  dot(cx, cy, 6.6, "#0b0d14", 3.6);
  dot(cx, cy - 0.2, 5.8, colour, 2.9);
  dot(cx - 1.4, cy - 1, 3.2, "#57d3c6", 0.9);
}
