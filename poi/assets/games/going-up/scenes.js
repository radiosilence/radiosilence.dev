// The floors. Each is a function of the dice, the floor's number and whether the odd one out is what it looks like, and
// gives who stands where. `x` is across, `z` is how far away. A gun has a target: "you", or the place of somebody in the cast.
//
// The same scene has more than one truth, so knowing it from the last run is a warning and not an answer.

const TAU = Math.PI * 2;
const some = (d, from, to) => from + (to - from) * d();
const pick = (d, of) => of[d.below(of.length)];
const tones = (d) => ({ cloth: some(d, 0.36, 0.62), legs: some(d, 0.2, 0.34), skin: d() < 0.5 ? some(d, 0.34, 0.5) : some(d, 0.84, 0.95) });
const who = (d, x, z, more = {}) => ({ x, z, face: 0, pose: "stand", ...tones(d), ...more });
/** Somebody with a gun out. */
const gun = (d, x, z, target = "you", more = {}) => who(d, x, z, { pose: "aim", holds: "pistol", target, ...more });
/** Somebody whose gun isn't out yet. */
const later = (d, x, z, pose, more = {}) => who(d, x, z, { pose, draws: "pistol", target: "you", ...more });
const slab = (x, z, wide, high, deep, tone = 0.55, y = 0) => ({ is: [x, y + high / 2, z, wide / 2, 0, 0, 0, high / 2, 0, 0, 0, deep / 2], tone });
const facing = (a, b) => Math.atan2(b.x - a.x, -(b.z - a.z));

export const SCENES = {
  reception: { from: 1, make: (d) => ({
    name: "Reception",
    cast: [gun(d, 0.2, 4.2, "you", { at: 40 }), who(d, -2, 5, { pose: "scared", face: 0.3 })],
    props: [slab(-2.3, 4.4, 1.8, 0.95, 0.5)],
  }) },
  service: { from: 1, make: (d) => {
    const waiter = who(d, 1.3, 4.3, { pose: "carry", holds: "tray", face: -1.1 });
    return { name: "Room service", cast: [waiter, gun(d, -0.5, 4.6, 0, { at: 32 })], props: [slab(3, 5.5, 1.2, 2.1, 0.2, 0.42), slab(-3, 5.5, 1.2, 2.1, 0.2, 0.42)] };
  } },
  hair: { from: 2, make: (d, n, isTrue) => {
    const odd = d.below(3), cast = [], props = [];
    for (let at = 0; at < 3; at += 1) {
      const x = -2.3 + at * 2.3, z = 4.4 + (at % 2) * 0.5, sitter = cast.length;
      cast.push(who(d, x + 0.6, z + 0.15, { pose: "sit", face: -0.2 }));
      props.push(slab(x + 0.6, z + 0.2, 0.5, 0.48, 0.45));
      cast.push(who(d, x - 0.65, z - 0.15, isTrue && at === odd
        ? { pose: "aim", holds: "pistol", target: sitter, at: 30 }
        : { pose: "aim", holds: "dryer", looks: sitter }));
    }
    return { name: "Hair and beauty", cast, props };
  } },
  returns: { from: 3, make: (d, n, isTrue) => {
    const a = who(d, -1.45, 4.2, { pose: "aim", holds: isTrue ? "dryer" : "pistol" }), b = who(d, 1.45, 4.2, { pose: "aim", holds: isTrue ? "pistol" : "dryer" });
    [a.looks, b.looks] = [1, 0];
    const armed = isTrue ? b : a;
    Object.assign(armed, { target: isTrue ? 0 : 1, at: 34 });
    return { name: "Returns and exchanges", cast: [a, b, who(d, 0, 5.4, { pose: "scared" })], props: [slab(0, 4.9, 2, 1, 0.4)] };
  } },
  lost: { from: 3, make: (d) => ({
    name: "Lost property",
    cast: [
      who(d, 0.1, 3.9, { pose: "aim", holds: pick(d, ["umbrella", "fish", "banana"]), looks: "you" }),
      gun(d, -2.9, 4.6, "you", { at: 26 }), who(d, 1.8, 4.8, { pose: "carry" }),
    ],
    props: [slab(1.8, 5.8, 2.6, 2, 0.5, 0.42), slab(-1.2, 6, 1.6, 2, 0.5, 0.42)],
  }) },
  auction: { from: 5, make: (d, n, isTrue) => {
    const cast = [], odd = 1 + d.below(3);
    for (let at = 0; at < 5; at += 1) {
      const x = -2.7 + at * 1.35, z = 4.1 + (at % 2) * 0.8;
      cast.push(isTrue && at === odd
        ? later(d, x, z, "raise", { at: 45, holds: "paddle" })
        : who(d, x, z, { pose: at % 2 ? "raise" : "stand", holds: at % 2 ? "paddle" : undefined, turns: at % 2 ? undefined : { at: some(d, 30, 90), pose: "raise", holds: "paddle" } }));
    }
    return { name: "Silent auction", cast, props: [] };
  } },
  camera: { from: 4, make: (d, n, isTrue) => {
    const cast = [], odd = d.below(4);
    for (let at = 0; at < 4; at += 1) {
      const x = -2.5 + at * 1.65, z = 3.9 + ((at * 2) % 3) * 0.6;
      cast.push(isTrue && at === odd ? gun(d, x, z, "you", { at: 30 }) : who(d, x, z, { pose: "aim", holds: at % 2 ? "phone" : "camera", looks: "you" }));
    }
    return { name: "Camera club", cast, props: [] };
  } },
  yoga: { from: 6, make: (d, n, isTrue) => {
    const cast = [], odd = d.below(4);
    for (let at = 0; at < 4; at += 1) {
      const x = -2.4 + at * 1.6, z = 4 + (at % 2) * 0.7;
      cast.push(at === odd && isTrue
        ? later(d, x, z, "up", { at: 40, through: "back" })
        : who(d, x, z, { pose: "up", turns: { at: some(d, 50, 100), pose: pick(d, ["stand", "crouch"]) } }));
    }
    return { name: "Wellness hour", cast, props: [] };
  } },
  surrender: { from: 6, make: (d) => {
    const side = d.below(2) ? 1 : -1;
    return {
      name: "Complaints", cast: [
        who(d, side * -1.5, 4.4, { pose: "up", walks: { at: 30, to: [side * -1.3, 3.4], pace: 0.014 } }),
        later(d, side * 0.7, 4.2, "up", { at: 44, through: "back" }), who(d, side * 2.4, 5.2, { pose: "up" }),
      ], props: [slab(0, 6, 5, 0.9, 0.4)],
    };
  } },
  bank: { from: 5, make: (d) => {
    const x = some(d, -0.8, 0.8);
    return {
      name: "Personal loans",
      cast: [who(d, x + 1.35, 5.1, { pose: "up", face: -0.6 }), gun(d, x - 0.5, 5.2, d.below(2) ? 0 : "you", { at: 32 }), who(d, x - 2.3, 5.1, { pose: "up" })],
      props: [slab(0, 4.6, 7, 1.12, 0.35)],
    };
  } },
  sofa: { from: 5, make: (d, n) => {
    const way = d.below(2) ? 1 : -1, walks = { at: 0, to: [way * 5.5, 3.5], pace: 0.034 };
    return {
      name: "Moving day",
      cast: [
        who(d, way * -2.4, 3.5, { pose: "carry", face: (way * TAU) / 4, walks }), who(d, way * -0.2, 3.5, { pose: "carry", face: (way * TAU) / 4, walks: { ...walks, to: [way * 7.7, 3.5] } }),
        gun(d, way * -1, 5.2, "you", { at: 30 }), ...(n > 9 ? [gun(d, way * 1.4, 5.4, "you", { at: 70 })] : []),
      ],
      props: [{ ...slab(way * -1.3, 3.5, 1.9, 0.75, 0.7, 0.6, 0.85), with: 0 }],
    };
  } },
  pair: { from: 4, make: (d, n) => ({
    name: "Legal",
    cast: [gun(d, -1.7, 4.4, "you", { at: 20 }), gun(d, 1.8, 4.7, "you", { at: Math.max(50, 90 - n * 2) }), who(d, 0.1, 5.6, { pose: "scared" })],
    props: [slab(0.1, 5, 1.8, 0.8, 0.7)],
  }) },
  standoff: { from: 8, make: (d) => {
    const cast = [gun(d, -1.6, 4.5, 1, { at: 34 }), gun(d, 1.5, 4.5, 0, { at: 72 }), who(d, 0, 5.4, { pose: "carry", holds: "tray" })];
    return { name: "Mediation", cast, props: [slab(0, 6.2, 2, 0.8, 0.6)] };
  } },
  dentist: { from: 7, make: (d, n, isTrue) => {
    const cast = [
      who(d, 0.8, 4.4, { pose: "sit", face: -0.6 }), who(d, -0.75, 4.1, isTrue ? { pose: "aim", holds: "pistol", target: 0, at: 34 } : { pose: "aim", holds: "drill", looks: 0 }),
      who(d, 2.6, 5, { pose: "aim", holds: "drill", looks: "you" }), ...(isTrue ? [] : [gun(d, -2.9, 4.9, "you", { at: 30 })]),
    ];
    return { name: "Dentists' conference", cast, props: [slab(0.85, 4.45, 0.6, 0.48, 0.6)] };
  } },
  dark: { from: 9, isDark: true, make: (d, n) => ({
    name: "Fuse box",
    cast: [gun(d, some(d, -2.6, -0.8), 4.4, "you", { at: 30 }), ...(n > 14 ? [gun(d, some(d, 1.9, 2.8), 4.9, "you", { at: 78 })] : []), who(d, 0.9, 4.1, { pose: "aim", holds: "phone", looks: "you" })],
    props: [{ ...slab(2.4, 6.5, 0.9, 0.34, 0.06, 1, 2.1), glows: true }],
  }) },
  party: { from: 8, isDark: true, make: (d, n, isTrue) => {
    const cast = [], odd = d.below(5);
    for (let at = 0; at < 5; at += 1) {
      const x = -2.6 + at * 1.3, z = 4 + (at % 2) * 0.7;
      cast.push(isTrue && at === odd
        ? later(d, x, z, "crouch", { at: 74, need: 1.2 })
        : who(d, x, z, { pose: "crouch", hat: true, turns: { at: 60, pose: "aim", holds: "popper", looks: "you" } }));
    }
    return { name: "Nothing on this floor", cast, props: [], lights: 20 };
  } },
  office: { from: 13, make: (d) => {
    const cast = [who(d, 0, 4.6, { pose: "aim", holds: "banana", looks: 1 }), who(d, 1.2, 4.6, { pose: "scared", face: -1 }), gun(d, -2.7, 4.3, 0, { at: 46 }), gun(d, 3, 5.2, "you", { at: 150 })];
    return { name: "Fancy dress", cast, props: [slab(-1.2, 5.8, 1.6, 0.8, 0.6), slab(1.9, 6, 1.6, 0.8, 0.6)] };
  } },
};

/** What comes on the way up the first time, so that each new trouble is met by itself. */
const FIRST = [
  ["reception"], ["service"], ["hair", false], ["lost"], ["pair"], ["returns", true, "joins"], ["surrender"], ["camera", true, "runs"], ["dark"], ["hair", true],
];

/** The scene for a floor. `past` is what this run has seen, and `isNew` is somebody who hasn't been up here before. */
export const choose = (d, n, past, isNew) => {
  const isAgain = past.at(-1)?.n === n;
  let [name, isTrue, someone] = isNew && FIRST[n - 1] ? FIRST[n - 1] : [];
  if (!name || (isAgain && name !== "service" && name !== "reception")) {
    const seen = past.slice(-7).map((one) => one.name);
    const may = Object.keys(SCENES).filter((is) => SCENES[is].from <= n + 1 && (n < 5 || is !== "reception") && !seen.includes(is));
    name = pick(d, may.length ? may : ["service", "pair"]);
  }
  isTrue ??= d() < 0.55;
  if (!isNew) someone = undefined;
  if (n > 5 && !someone && d() < 0.45) someone = d() < 0.6 ? "runs" : "joins";
  return build(d, name, n, isTrue, someone);
};

/** What the higher floors add to any scene: somebody late with a gun, and somebody who only wants to get past. */
const crowd = (d, cast, n) => {
  const side = d.below(2) ? 1 : -1, guns = cast.filter((is) => is.holds === "pistol" || is.draws).length;
  if (guns < (n > 14 ? 3 : 2) && d() < 0.35 + n * 0.02) cast.push(gun(d, side * 5.4, 3.7, "you", { pose: "low", at: 58, walks: { at: 14, to: [side * 2.75, 3.7], pace: 0.055 } }));
  if (d() < 0.3) cast.push(who(d, side * -5.2, 3.2, { pose: "carry", holds: pick(d, ["tray", "fish", "umbrella"]), walks: { at: 10, to: [side * 7, 3.2], pace: 0.042 } }));
};

export const build = (d, name, n, isTrue, someone) => {
  const scene = SCENES[name], made = scene.make(d, n, isTrue);
  if (n > 10 && !["office", "pair", "standoff"].includes(name)) crowd(d, made.cast, n);
  const flip = d.below(2) ? -1 : 1;
  for (const one of made.cast) {
    one.x *= flip;
    one.face *= flip;
    if (one.walks) one.walks = { ...one.walks, to: [one.walks.to[0] * flip, one.walks.to[1]] };
  }
  for (const one of made.props) one.is[0] *= flip;
  for (const one of made.cast) {
    const at = one.looks ?? (one.holds || one.draws ? one.target : undefined);
    if (typeof at === "number") one.face = facing(one, made.cast[at]);
    else if (at === "you") one.face = facing(one, { x: 0, z: 0 });
  }
  return { ...made, key: name, isTrue, isDark: Boolean(scene.isDark), someone };
};
