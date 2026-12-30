// The floors. Each is a function of the dice, the floor's number and whether the odd one out is what it looks like, and
// gives who stands where. `line` is said when nothing was wrong, and `after` once it no longer is.
//
// The same scene has more than one truth, so knowing it from the last run is a warning and not an answer.

import { doorOf, dress, COAT, GOWN, LOOKS, STONE, SUIT, WALL, WHITES, at, facing, gobo, gun, inksOf, later, pick, row, some, who } from "./floor.js";
import { HABITS } from "./number.js";
import * as P from "./props.js";

const BACK = WALL - 0.06, QUARTER = Math.PI / 2;
const wall = (parts, x, more) => at(parts, x, BACK, 0, more);
/** What nearly everybody on a floor does when its joke is over. */
const then = (when, pose, more = {}) => ({ at: when, pose, ...more });
const PLAIN = { hat: undefined, glasses: false, beard: false };
const UNIFORM = { ...SUIT, top: "rust", hat: "pillbox", hue: "rust", gloves: "paper", tie: undefined, shirt: undefined, cut: "short", ...{ glasses: false, beard: false } };

export const SCENES = {
  reception: { from: 1, isArmed: true, look: "mint", gobo: "window", after: "They did have an appointment.", make: (d) => ({
    name: "Reception",
    cast: [gun(d, 0.5, 4.3, "you", { at: 40, wear: COAT }), who(d, -2, 5.2, { pose: "scared", face: 0.3, wear: { top: "paper" } })],
    props: [at(P.counter(1.1, 0.98, 0.3), -2, 4.5), wall(P.panes(0.9, 0.7, 1.75), 1.9), at(P.plant(), 2.7, 6), at(P.hanging(2.35), -2, 4.9)],
  }) },
  service: { from: 1, isArmed: true, look: "cobalt", gobo: "none", after: "It was the club sandwich. It's always the club sandwich.", make: (d) => ({
    name: "Room service",
    cast: [who(d, 1.4, 4.3, { pose: "carry", holds: "tray", face: -1.1, wear: { ...WHITES, legs: "ink" } }), gun(d, -0.6, 4.5, 0, { at: 32, wear: { ...WHITES, top: "pale", coat: true, legs: "skin1" } })],
    props: [...[-3.6, -1.2, 1.2, 3.6].map((x) => wall(P.door("deep", "paper"), x)), at(P.rug(2.6, 1, "tomato"), 0, 4.6), at(P.chandelier(2.5), 0, 5.4)],
  }) },
  hair: { from: 2, look: "tomato", gobo: "window", line: "They do a lovely blow-dry.", after: "That one wasn't a hairdryer.", make: (d, n, isTrue) => {
    const odd = d.below(3), cast = [], props = [at(P.tiles("main", 0.8), 0, 3.2)];
    for (const [x, one] of [[-2.2, 0], [0, 1], [2.2, 2]]) {
      const z = 4.3 + (one % 2) * 0.55, sitter = cast.length;
      cast.push(who(d, x + 0.62, z + 0.15, { pose: "sit", face: -0.35, wear: { top: "paper", cut: pick(d, ["long", "bob", "hive"]), ...PLAIN }, turns: { at: 70, wear: { cut: "blown" }, pose: "sit" } }));
      props.push(at(P.swivel(), x + 0.62, z + 0.18, -0.35), wall(P.looking(), x + 0.75));
      cast.push(who(d, x - 0.6, z - 0.1, { ...(isTrue && one === odd ? { pose: "aim", holds: "pistol", target: sitter, at: 30 } : { pose: "aim", holds: "dryer", looks: sitter }), wear: { top: "ink", legs: "ink", skirt: undefined, coat: undefined } }));
    }
    return { name: "Hair and beauty", cast, props };
  } },
  returns: { from: 3, look: "sky", gobo: "none", line: "They'd both like a refund.", after: "No receipt, no refund.", make: (d, n, isTrue) => {
    const isBoth = isTrue && n > 8 && d() < 0.6, side = d.below(2), one = (x, nth) => who(d, x, 4.2, { pose: "aim", ...(isTrue && (isBoth || side === nth) ? { holds: "pistol", target: 2, at: side === nth ? 34 : 70 } : { holds: "dryer", looks: 2 }) });
    return { name: "Returns and exchanges", after: isBoth ? "They'd both lost the receipt." : undefined, cast: [one(-1.5, 0), one(1.5, 1), who(d, 0, 5.45, { pose: "scared", wear: { apron: "deep", top: "paper" }, turns: isTrue ? undefined : then(72, "fold") })], props: [at(P.counter(1, 1, 0.3), 0, 4.9), at(P.shelves(1, 2.1, 4), -2.6, 6.9), at(P.shelves(1, 2.1, 4), 2.6, 6.9), at(P.hanging(2.4, "paper"), 0, 5)] };
  } },
  lost: { from: 3, look: "olive", gobo: "none", line: "Nobody has claimed the fish.", make: (d, n, isTrue) => ({
    name: "Lost property",
    cast: [
      who(d, 0.2, 3.9, { pose: "aim", holds: isTrue ? pick(d, ["umbrella", "fish", "bread"]) : "fish", looks: "you", turns: isTrue ? undefined : then(74, "carry", { holds: "fish" }) }),
      isTrue ? gun(d, -2.5, 4.5, "you", { at: 26 }) : who(d, -2.4, 4.5, { pose: "aim", holds: "umbrella", looks: "you", turns: then(66, "read", { holds: "umbrella" }) }), who(d, 2, 4.8, { pose: "hug", holds: "dog", looks: "you" }),
    ],
    props: [at(P.shelves(1.1, 2.3, 4, ["rust", "ink", "paper", "bread", "sky"]), 1.6, 6.8), at(P.shelves(1.1, 2.3, 4, ["sky", "bread", "ink", "rust"]), -1.2, 6.8), at(P.boxes(5), -3.6, 6.3), at(P.boxes(3), 3.7, 6)],
  }) },
  auction: { from: 6, look: "wine", gobo: "none", line: "Sold, to the person in the lift.", make: (d, n, isTrue) => {
    const odd = 1 + d.below(3);
    return { name: "Silent auction", cast: [...row(5, -2.6, 2.6, (x, one) => (isTrue && one === odd
      ? later(d, x, 4 + (one % 2) * 0.8, "raise", { at: 45, holds: "paddle" })
      : who(d, x, 4 + (one % 2) * 0.8, { pose: one % 2 ? "raise" : "stand", holds: one % 2 ? "paddle" : undefined, turns: one % 2 ? undefined : { at: some(d, 40, 78), pose: "raise", holds: "paddle" }, wear: one % 2 ? { ...SUIT, tie: "paper" } : { ...GOWN } }))),
    ...(isTrue ? [] : [who(d, 0, 6.2, { pose: "stand", wear: SUIT, turns: then(76, "point", { looks: "you" }) })])], props: [at(P.counter(0.5, 1.1, 0.25, "ink"), 0, 5.75), at(P.plinth(), 1.9, 6.4), at(P.vase(0.93), 1.9, 6.4), at(P.framed(0.6, 0.8, 1.9, "cream", "deep"), -2.2, BACK), at(P.curtain(5, 3.3, "deep", 20), 0, BACK)] };
  } },
  camera: { from: 5, look: "coral", gobo: "none", line: "That's one for the newsletter.", make: (d, n, isTrue) => {
    const odd = d.below(4);
    return { name: "Camera club", cast: row(4, -2.4, 2.4, (x, one) => (isTrue && one === odd ? gun(d, x, 3.9 + ((one * 2) % 3) * 0.6, "you", { at: 30 }) : who(d, x, 3.9 + ((one * 2) % 3) * 0.6, one % 2 ? { pose: "show", holds: "phone", looks: "you", turns: then(76, "tada") } : { pose: "snap", holds: "camera", looks: "you", turns: then(82, "look", { holds: "camera" }) }))), props: [at(P.lampstand(2.2), -3.1, 5.7, 0.3), at(P.lampstand(2.2), 3.1, 5.7, -0.3), at(P.curtain(1.9, 3, "paper", 9), 0, 7.1)] };
  } },
  yoga: { from: 7, look: "lilac", gobo: "leaves", line: "And breathe out.", make: (d, n, isTrue) => {
    const odd = d.below(4);
    return { name: "Wellness hour", cast: row(4, -2.4, 2.4, (x, one) => (one === odd && isTrue
      ? later(d, x, 4 + (one % 2) * 0.7, "tree", { at: 40, through: "back" })
      : who(d, x, 4 + (one % 2) * 0.7, { pose: "tree", wear: { ...WHITES, top: pick(d, ["paper", "pale", "deep"]), legs: "ink", bare: true, cut: pick(d, ["bun", "tail", "bald"]) }, turns: { at: some(d, 58, 76), pose: isTrue ? pick(d, ["stand", "crouch"]) : "pray" } }))), props: [...row(4, -2.4, 2.4, (x, one) => at(P.rug(0.42, 0.75, one % 2 ? "rust" : "deep"), x, 4 + (one % 2) * 0.7)), at(P.plant("leaf", 1.3), -3.4, 6.2), at(P.plant("leaf", 1.3), 3.4, 6.2), wall(P.panes(1.3, 0.9, 1.8, "paper", "cream", 2, 0), 0)] };
  } },
  surrender: { from: 7, isArmed: true, look: "orange", gobo: "blinds", after: "Your call is important to them.", make: (d) => {
    const side = d.below(2) ? 1 : -1;
    return { name: "Complaints", cast: [
      who(d, side * -1.5, 4.4, { pose: "up", walks: { at: 30, to: [side * -1.3, 3.4], pace: 0.014 } }), later(d, side * 0.7, 4.2, "up", { at: 44, through: "back" }), who(d, side * 2.4, 5.2, { pose: "up" }),
    ], props: [at(P.counter(3.6, 1, 0.3, "ink"), 0, 6.3), ...[-2.2, 0, 2.2].map((x) => at(P.hanging(2.3, "paper", 0.25), x, 6.2))] };
  } },
  bank: { from: 6, isArmed: true, look: "green", gobo: "bars", after: "They can still offer you a savings account.", make: (d) => {
    const x = some(d, -0.6, 0.6);
    return { name: "Personal loans", cast: [who(d, x + 1.35, 5.1, { pose: "up", face: -0.6, wear: SUIT }), gun(d, x - 0.5, 5.2, d.below(2) ? 0 : "you", { at: 32, wear: { mask: "ink", top: "ink" } }), who(d, x - 2.3, 5.1, { pose: "up", wear: SUIT })], props: [at(P.counter(4, 1.1, 0.25), 0, 4.55), ...[-3.6, 3.6].map((is) => at(P.column(), is, 6.4)), wall([P.framed(0.75, 0.75, 1.6, "ink", "pale"), P.target(1.6).slice(1, 3)].flat(), 0)] };
  } },
  sofa: { from: 6, look: "pink", gobo: "window", line: "It won't go round the corner. It never goes round the corner.", make: (d, n, isTrue) => {
    const way = d.below(2) ? 1 : -1, walks = { at: 0, to: [way * 5.5, 3.5], pace: 0.034 };
    return { name: "Moving day", cast: [
      who(d, way * -2.4, 3.5, { pose: "carry", face: way * QUARTER, walks, wear: { top: "deep", legs: "deep", skirt: undefined } }), who(d, way * -0.2, 3.5, { pose: "carry", face: way * QUARTER, walks: { ...walks, to: [way * 7.7, 3.5] }, wear: { top: "deep", legs: "deep", skirt: undefined } }),
      ...(isTrue ? [gun(d, way * -1, 5.2, "you", { at: 30 }), ...(n > 18 ? [gun(d, way * 1.4, 5.4, "you", { at: 70 })] : [])] : [who(d, way * -1, 5.2, { pose: "point", looks: "you", turns: then(66, "tada") })]),
    ], props: [{ ...at(P.sofa(1, "rust"), way * -1.3, 3.5), y: 0.62, with: 0 }, at(P.boxes(6), way * 3, 6.4), at(P.boxes(4), way * -3.2, 6.5), at(P.standing(), way * 1.4, 6.6)] };
  } },
  pair: { from: 4, isArmed: true, look: "stone", gobo: "blinds", after: "They'll settle.", make: (d, n) => ({
    name: "Legal",
    cast: [gun(d, -1.7, 4.4, "you", { at: 20, wear: SUIT }), gun(d, 1.8, 4.7, "you", { at: 90 + n * 1.6, wear: SUIT }), who(d, 0.1, 5.7, { pose: "scared", wear: SUIT })],
    props: [at(P.table(0.95, 0.4, 0.76, "ink"), 0.1, 5.1), at(P.shelves(1.2, 2.5, 5, ["rust", "deep", "ink", "wine"]), -2.4, 7), at(P.shelves(1.2, 2.5, 5, ["deep", "rust", "ink"]), 2.4, 7)],
  }) },
  duel: { from: 7, isArmed: true, look: "sand", gobo: "leaves", after: "Honour is satisfied.", make: (d) => {
    // Their guns are side by side, so that one bag is enough for both.
    const wear = { ...SUIT, top: "ink", hat: "top", coat: true, glasses: false }, second = (x, more) => who(d, x, 5.4, { pose: "scared", wear: SUIT, ...more });
    return { name: "Pistols at one pace", cast: [gun(d, -0.88, 4.3, 1, { at: 62, wear }), gun(d, 0.88, 4.3, 0, { at: 100, wear: { ...wear, top: "wine" } }), second(-2.4, { face: 0.8 }), second(2.4, { pose: "read", holds: "book", face: -0.8 })], props: [at(P.fir(2.7), -3.3, 6.6), at(P.fir(2.4), 3.4, 6.5), at(P.fir(2), 1.9, 7), at(P.bench(0.8), 0, 6.6)] };
  } },
  conga: { from: 9, to: 35, not: [14, 23, 32], isArmed: true, look: "coral", gobo: "none", after: "Mind your backs.", someone: "conga", make: (d) => {
    const side = d.below(2) ? 1 : -1, wear = { hat: "party", main: "rust" };
    return { name: "Year-end party", cast: [gun(d, side * 1.9, 4.4, 1, { at: 40, wear: SUIT }), who(d, side * -0.7, 4.9, { pose: "scared", face: side * 0.7, wear }), who(d, side * -2.4, 4.4, { pose: "aim", holds: "popper", looks: "you", wear })], props: [at(P.bunting(4, 2.85), 0, 6.8), at(P.balloons(), -3.1, 6), at(P.balloons(["paper", "rust"]), 3, 6.2), at(P.cloth(0.5, 0.74), 0.3, 6.1), at(P.cake(3), 0.3, 6.1), at(P.glitter(2.75), -1.2, 5.6)] };
  } },
  hats: { from: 99, look: "teal", gobo: "window", line: "They all saw yours, and wanted one.", after: "It didn't suit them.", make: (d, n, isTrue, { hat = "pillbox", fan } = {}) => {
    const own = { hat, hue: "rust", main: "rust" }, odd = pick(d, [0, 1, 3, 4]);
    return { name: "Hats", cast: row(5, -2.4, 2.4, (x, one) => (one === 2 ? { ...who(d, x, 4.1, { pose: "tada", turns: then(60, "salute") }), wear: { ...dress(d), ...fan, ...own } }
      : isTrue && one === odd ? gun(d, x, 4.6 + (one % 2) * 0.5, "you", { at: 40, wear: own })
      : who(d, x, 4.6 + (one % 2) * 0.5, { pose: pick(d, ["hip", "stand", "fold"]), wear: own, turns: then(44 + one * 6, "salute") }))), props: [at(P.looking(0.4, 0.6, 1.5), -2, 7.3), at(P.looking(0.4, 0.6, 1.5), 2, 7.3), at(P.counter(1.3, 0.95, 0.3, "ink"), 0, 6.5), ...[-0.8, 0, 0.8].map((x) => at([P.T("rust", 0, 0.98, 0, 0.11, 0, 1.1, 0, 0.11, 1, true), P.T("paper", 0, 0.98, 0, 0.114, 0, 1, 0, 0.114, 1, true)], x, 6.4))] };
  } },
  standoff: { from: 12, isArmed: true, look: "teal", gobo: "blinds", after: "They've agreed to disagree.", make: (d) => ({
    name: "Mediation", cast: [gun(d, -1.7, 4.5, 1, { at: 34, wear: SUIT }), gun(d, 1.6, 4.5, 0, { at: 72, wear: SUIT }), who(d, 0, 5.5, { pose: "carry", holds: "pot", wear: { top: "paper" } })], props: [at(P.table(1, 0.4, 0.74), 0, 6.3), at(P.plant(), -3, 6.5), at(P.plant(), 3, 6.5)],
  }) },
  dentist: { from: 9, look: "mint", gobo: "none", line: "They're comparing drills.", after: "You may feel a slight scratch.", make: (d, n, isTrue) => ({
    name: "Dentists' conference",
    cast: [
      who(d, 0.8, 4.4, { pose: "sit", face: -0.5, turns: isTrue ? undefined : then(72, "raise") }), who(d, -0.7, 4.1, { ...(isTrue ? { pose: "aim", holds: "pistol", target: 0, at: 34 } : { pose: "aim", holds: "drill", looks: 0 }), wear: { ...WHITES, mask: "sky", coat: true } }),
      who(d, 2.5, 5, { pose: "aim", holds: isTrue ? "drill" : "brushes", looks: "you", wear: { ...WHITES, mask: "sky", coat: true } }), who(d, -2.6, 4.9, { pose: "aim", holds: "drill", looks: "you", wear: { ...WHITES, coat: true } }),
    ], props: [at(P.swivel("ink", "deep"), 0.8, 4.43, -0.5), at(P.lampstand(1.95), 1.7, 5.6, -0.4), at([P.B("paper", 0, 1.5, 0, 0.5, 0.4, 0.02)].concat(P.tooth()), -1.6, BACK - 0.1), at(P.tiles("main", 0.8), 0, 3.2)],
  }) },
  dark: { from: 12, isDark: true, look: "slate", gobo: "none", line: "It was the toaster.", make: (d, n, isTrue) => ({
    name: "Fuse box",
    cast: [...(isTrue ? [gun(d, some(d, -2.4, -0.8), 4.4, "you", { at: 30 }), ...(n > 25 ? [gun(d, some(d, 1.9, 2.6), 4.9, "you", { at: 78 + n * 2 })] : [])] : [who(d, -1.6, 4.5, { pose: "show", holds: "torch", looks: "you", turns: then(70, "read", { holds: "bread" }) })]), who(d, 0.9, 4.1, { pose: "show", holds: "phone", looks: "you" })],
    props: [at([{ ...P.B("leaf", 0, 2.35, 0, 0.42, 0.13, 0.03), glows: true }, { ...P.B("paper", 0.05, 2.35, 0.035, 0.2, 0.03, 0.002), glows: true }], 2.2, BACK), at(P.ladder(), -3, 5.6, 0.3), wall([P.B("paper", 0, 1.6, 0, 0.3, 0.4, 0.03), P.B("ink", 0, 1.6, 0.03, 0.24, 0.3, 0.005)], -0.6)],
  }) },
  party: { from: 11, isDark: true, look: "rose", gobo: "none", line: "It isn't your birthday. They're very sorry.", make: (d, n, isTrue) => {
    const odd = d.below(5);
    return { name: "Nothing on this floor", lights: 20, cast: row(5, -2.6, 2.6, (x, one) => (isTrue && one === odd
      ? later(d, x, 4 + (one % 2) * 0.7, "crouch", { at: 74, need: 1.2 })
      : who(d, x, 4 + (one % 2) * 0.7, { pose: "crouch", wear: { hat: "party", hue: "rust" }, turns: { at: 64, pose: "aim", holds: "popper", looks: "you", then: isTrue ? undefined : then(104, "slouch", { looks: "you" }) } }))), props: [at(P.bunting(4, 2.85), 0, 6.8), at(P.balloons(), -3.1, 6), at(P.balloons(["paper", "rust"]), 3, 6.2), at(P.cloth(0.5, 0.74), 0, 6.1), at(P.cake(3), 0, 6.1)] };
  } },
  office: { from: 20, isArmed: true, look: "lilac", gobo: "none", after: "The banana wins second prize.", make: (d) => ({
    name: "Fancy dress",
    cast: [who(d, 0, 4.6, { pose: "aim", holds: "banana", looks: 1, wear: { hat: "cowboy", hue: "bread" } }), who(d, 1.2, 4.6, { pose: "scared", face: -1, wear: { hat: "crown", cape: "rust" } }), gun(d, -2.7, 4.3, 0, { at: 46, wear: { hat: "ears", hue: "paper", ...WHITES } }), gun(d, 2.9, 5.2, "you", { at: 150, wear: { hat: "fedora", ...COAT } })],
    props: [at(P.desk(), -1.2, 6), at(P.desk(), 1.9, 6.1), at(P.bunting(4, 2.8), 0, 6.9)],
  }) },

  wedding: { from: 5, look: "coral", gobo: "leaves", line: "They had the ring all along.", after: "Speak now, or sit down.", make: (d, n, isTrue) => ({
    name: "Wedding",
    cast: [
      who(d, -0.42, 5, { pose: "stand", face: 1.1, wear: { ...SUIT, tie: "paper", hat: "top" } }), who(d, 0.42, 5, { pose: "stand", face: -1.1, holds: "flowers", wear: { ...GOWN, top: "paper", skirt: "paper", hat: "veil", ...{ glasses: false, beard: false } } }), who(d, 0, 6, { pose: "read", holds: "book", wear: { top: "ink", skirt: "ink", gown: true, beard: "long" } }),
      isTrue ? later(d, -1.8, 4.3, "coat", { at: 46, target: "you", wear: SUIT }) : who(d, -1.8, 4.3, { pose: "stand", face: 0.8, wear: SUIT, turns: { at: 40, pose: "coat", then: then(66, "show", { holds: "ring", looks: 0 }) } }), who(d, 2, 4.4, { pose: "fold", face: -0.7, wear: { ...GOWN, top: "deep", skirt: "deep", hat: "fedora", hue: "paper" } }),
    ], props: [at(P.arch(1.15, 2.5), 0, 6.2), at(P.rug(0.6, 2, "deep"), 0, 4.8), ...[-3, 3].map((x) => at(P.bench(0.7, "paper"), x, 5.6))],
  }) },
  proposal: { from: 4, look: "plum", gobo: "none", line: "They'll think about it.", after: "That's a maybe.", make: (d, n, isTrue) => ({
    name: "Table for two",
    cast: [who(d, -0.4, 4.2, { pose: "propose", holds: "ring", face: 1.45, wear: SUIT }), who(d, 0.85, 4.3, { pose: isTrue ? "scared" : "stand", face: -1.4, wear: { ...GOWN, top: "rust", skirt: "rust" }, turns: isTrue ? undefined : then(72, "fold", { facing: 0.2 }) }), ...(isTrue ? [gun(d, -2.4, 5.2, "you", { at: 40, wear: { ...WHITES, apron: "ink" } })] : [who(d, -2.4, 5, { pose: "fiddle", holds: "bow", does: "bow", face: 0.6, wear: SUIT })])],
    props: [at(P.cloth(0.5), 1.9, 5.1), at(P.candles(0.76), 1.9, 5.1), at(P.chair(), 2.6, 5.2, 1.2), at(P.cloth(0.45), -1.2, 6.4), at(P.candles(0.76), -1.2, 6.4), at(P.chandelier(2.45), 0.4, 5.8), wall(P.panes(1, 1, 1.7, "ink", "deep"), 2.2)],
  }) },
  orchestra: { from: 8, look: "brick", gobo: "none", line: "From the top. The other top.", after: "The rest is silence, and then more Brahms.", make: (d, n, isTrue) => {
    const odd = pick(d, [0, 1, 3, 4]);
    return { name: "Rehearsal", cast: [who(d, 0, 3.7, { pose: "conduct", does: "beat", holds: "baton", face: Math.PI, wear: { ...SUIT, tie: "paper", coat: true, cut: "afro", hair: "hair3" }, turns: isTrue ? undefined : then(74, "hip", { facing: 0.15 }) }),
      ...row(5, -2.7, 2.7, (x, one) => (isTrue && one === odd ? gun(d, x, 4.9 + Math.abs(one - 2) * -0.15, "you", { at: 32, wear: SUIT }) : one === 2 ? who(d, x, 5.4, { pose: "sit", does: "type", face: 0, wear: { ...SUIT, tie: "paper" } }) : who(d, x, 4.9 + Math.abs(one - 2) * -0.15, { pose: "fiddle", does: "bow", holds: "bow", face: -x * 0.2, wear: { ...SUIT, tie: "paper" } })))], props: [at(P.drums(), 0, 5.15), at(P.curtain(5.4, 3.3, "deep", 22), 0, BACK), ...[-2.4, 2.4].map((x) => at(P.hanging(2.6, "paper", 0.25), x, 5.6))] };
  } },
  murder: { from: 6, look: "wine", gobo: "window", line: "The victim would like a cup of tea.", after: "It was the butler. It usually is.", make: (d, n, isTrue) => ({
    name: "Murder mystery weekend",
    cast: [
      who(d, 0.1, 4, { pose: "lie", y: -0.42, face: 1.4, wear: SUIT, turns: isTrue ? undefined : { at: 70, pose: "sit", facing: 0.3 } }), who(d, -1.5, 4.7, { pose: "point", holds: "candle", looks: 3, wear: { ...GOWN, top: "rust", skirt: "rust" } }),
      isTrue ? gun(d, 1.6, 4.9, "you", { at: 38, wear: { ...SUIT, tie: "ink" } }) : who(d, 1.6, 4.9, { pose: "carry", holds: "pot", face: -0.4, wear: { ...SUIT, tie: "ink" } }), who(d, 2.7, 4.5, { pose: "scared", face: -0.6, wear: { ...COAT, hat: "bowler", tash: true } }), who(d, -2.7, 5, { pose: "read", holds: "book", face: 0.5, wear: { hat: "fedora", hue: "deep", ...COAT } }),
    ], props: [at(P.rug(1.5, 0.8, "rust"), 0, 4.1), at(P.shelves(1.3, 2.6, 5, ["rust", "deep", "ink", "bread"]), -1.6, 7.1), wall(P.framed(0.5, 0.65, 1.9, "cream", "pale"), 1.8), at(P.hanging(2.5, "leaf", 0.35), 0, 5.4)],
  }) },
  water: { from: 7, look: "sky", gobo: "leaves", line: "That was cold.", after: "Somebody wasn't playing.", make: (d, n, isTrue) => {
    const odd = d.below(4);
    return { name: "Team building", cast: row(4, -2.5, 2.5, (x, one) => (isTrue && one === odd ? gun(d, x, 4 + (one % 2) * 0.8, "you", { at: 34, wear: { ...WHITES, top: "paper", legs: "deep" } }) : who(d, x, 4 + (one % 2) * 0.8, { pose: "both", holds: "squirter", looks: one % 2 ? one - 1 : one + 1, wear: { ...WHITES, legs: "deep", hat: pick(d, ["cap", "ears", undefined]), hue: "rust" }, turns: isTrue ? undefined : then(64 + one * 4, "both", { looks: "you" }) }))), props: [at(P.palm(2.2), -3.2, 6), at(P.palm(2.4), 3.1, 6.3), at(P.bath(), 0.2, 6.2)] };
  } },
  drawing: { from: 8, look: "sand", gobo: "window", line: "They're all rather good.", make: (d, n, isTrue) => {
    const odd = d.below(3);
    return { name: "Life drawing", cast: [who(d, 0, 5.7, { pose: "tada", y: 0.32, wear: { ...STONE("skin2"), waist: "paper", hair: "hair1", cut: "side" }, turns: isTrue ? undefined : then(72, "hip") }), ...[-2.05, -0.8, 2].map((x, one) => (isTrue && one === odd ? gun(d, x, 4.1 + (one % 2) * 0.3, one === 2 ? 0 : "you", { at: 40, wear: { apron: "ink", hat: "beret", hue: "rust" } }) : who(d, x, 4.1 + (one % 2) * 0.3, { pose: "aim", holds: "brush", looks: 0, wear: { apron: "ink", hat: one === 2 ? "beret" : undefined, hue: "rust" } })))], props: [at([P.B("deep", 0, 0.16, 0, 0.7, 0.16, 0.45)], 0, 5.7), at(P.easel("rust"), -3.1, 5.4, 0.9), at(P.easel("deep"), 2.9, 5.2, -0.9), at(P.curtain(1.7, 2.8, "pale", 8), 0, 7.1)] };
  } },
  fencing: { from: 9, look: "slate", gobo: "bars", line: "Touché. They wrote in to say so.", make: (d, n, isTrue) => ({
    name: "Fencing",
    cast: [who(d, -1.5, 4.2, { pose: "lunge", holds: "sword", face: QUARTER, looks: 1, wear: { ...WHITES, hat: "helmet", hue: "ink" }, turns: isTrue ? undefined : then(70, "bow", { holds: "sword" }) }), who(d, 1.4, 4.2, { pose: "lunge", holds: "sword", face: -QUARTER, looks: 0, wear: { ...WHITES, hat: "helmet", hue: "ink" }, turns: isTrue ? undefined : then(70, "bow", { holds: "sword" }) }), isTrue ? gun(d, 0, 5.4, d.below(2) ? "you" : 0, { at: 36, wear: SUIT }) : who(d, 0, 5.4, { pose: "raise", holds: "paddle", wear: SUIT }), who(d, 2.9, 5.5, { pose: "fold", face: -0.8 })],
    props: [at(P.rug(2.8, 0.45, "ink"), 0, 4.2), wall(P.panes(1.1, 0.8, 1.9, "ink", "sky", 3, 1), -1.9), wall(P.panes(1.1, 0.8, 1.9, "ink", "sky", 3, 1), 1.9), at(P.bench(0.9), -3, 6.4)],
  }) },
  bones: { from: 5, look: "teal", gobo: "window", line: "Please don't feed the diplodocus.", after: "Everything in here was alive once. Mind the exhibits.", make: (d, n, isTrue) => ({
    name: "Natural history",
    cast: [isTrue ? gun(d, -2.1, 4, "you", { at: 34, wear: { ...COAT, hat: "fedora", hue: "deep" } }) : who(d, -2.1, 4, { pose: "show", holds: "torch", looks: "you", wear: { ...SUIT, hat: "cap", hue: "ink" }, turns: then(70, "salute") }), who(d, 0.7, 4, { pose: "show", holds: "sandwich", face: 2.6, looks: undefined, wear: { hat: "cap", hue: "rust" } }), who(d, 2.3, 4.4, { pose: "read", holds: "book", face: 2.4, wear: { cut: "bun" } })],
    props: [at(P.bones(), 0.1, 5.9), at(P.column(), -3.9, 6.6), at(P.column(), 3.9, 6.6)],
  }) },
  fish: { from: 4, look: "cobalt", gobo: "none", line: "The big one's called Alan.", after: "Alan saw everything.", make: (d, n, isTrue) => ({
    name: "Aquarium shop",
    cast: [isTrue ? gun(d, 1, 4.3, 1, { at: 34 }) : who(d, 1, 4.3, { pose: "aim", holds: "fish", looks: 1 }), who(d, -0.8, 4.6, { pose: isTrue ? "scared" : "stand", face: 1, wear: { apron: "ink", top: "paper" }, turns: isTrue ? undefined : then(70, "hug", { looks: 0 }) }), who(d, -2.6, 4.2, { pose: "lean", face: 2.6 })],
    props: [at(P.tank(1.1, 0.42, 1.3), -2.3, 6.4), at(P.tank(1.1, 0.42, 1.3), 0.3, 6.6), at(P.tank(1, 0.42, 1.3), 2.8, 6.3), at(P.tiles("deep", 0.7), 0, 3.2)],
  }) },
  magic: { from: 9, look: "plum", gobo: "none", line: "There was a bunch of flowers up there the whole time.", after: "For the next trick, a solicitor.", make: (d, n, isTrue) => ({
    name: "Magic circle",
    cast: [isTrue ? later(d, 0, 4.2, "coat", { at: 50, wear: { ...SUIT, hat: "top", cape: "rust" } }) : who(d, 0, 4.2, { pose: "stand", wear: { ...SUIT, hat: "top", cape: "rust" }, turns: { at: 36, pose: "coat", then: then(62, "aim", { holds: "flowers", looks: "you" }) } }), who(d, 1.9, 4.6, { pose: "tada", face: -0.2, wear: { ...GOWN, top: "rust", skirt: "rust", gown: false } }), who(d, -2, 4.6, { pose: "carry", holds: "dog", face: 0.4, wear: { ...SUIT, hat: "top" } })],
    props: [at(P.curtain(5.4, 3.3, "deep", 22), 0, BACK), at([P.B("rust", 0, 0.8, 0, 0.45, 0.8, 0.35), P.B("cream", 0, 0.8, 0.36, 0.3, 0.6, 0.01), P.B("ink", 0, 1.62, 0, 0.49, 0.03, 0.39)], 3.1, 5.8, -0.3), at(P.stool(0.8), -0.9, 5), at(P.hanging(2.6, "ink", 0.35), 0, 4.6)],
  }) },
  date: { from: 5, look: "rose", gobo: "blinds", line: "There were flowers. It still isn't going well.", after: "They won't be seeing each other again.", make: (d, n, isTrue) => ({
    name: "Blind date",
    cast: [isTrue ? later(d, -0.9, 4.2, "behind", { at: 48, target: 1, through: "back", wear: SUIT }) : who(d, -0.9, 4.2, { pose: "behind", looks: 1, wear: SUIT, turns: then(62, "show", { holds: "flowers", looks: 1 }) }), who(d, 1, 4.3, { pose: "fold", face: -1.1, wear: { ...GOWN, gown: false, top: "ink", skirt: "ink" }, turns: isTrue ? undefined : then(86, "call", { holds: "phone", facing: 0.6 }) }), who(d, 2.8, 5, { pose: "carry", holds: "drinks", face: -0.6, wear: { ...WHITES, legs: "ink", apron: "ink" } })],
    props: [at(P.disc(0.4), 0.1, 4.9), at(P.candles(0.74), 0.1, 4.9), at(P.sofa(1, "deep"), -2.6, 6.4), at(P.hanging(2.2, "ink", 0.35), 0.1, 4.9), wall(P.framed(0.5, 0.65, 1.8, "ink", "pale"), 2)],
  }) },
  parade: { from: 7, look: "stone", gobo: "blinds", line: "It was none of them. It was the height chart.", after: "Number whatever that was, step forward.", make: (d, n, isTrue) => {
    const odd = d.below(5), wear = { ...COAT, top: "ink", hat: "bowler", tash: true, glasses: false, beard: false };
    return { name: "Identity parade", cast: row(5, -2.4, 2.4, (x, one) => (isTrue && one === odd ? later(d, x, 4.9, "behind", { at: 52, through: "back", wear }) : who(d, x, 4.9, { pose: ["stand", "behind", "stand", "behind", "stand"][one], wear, size: 0.95 + (one % 3) * 0.04, turns: isTrue ? undefined : then(66 + one * 3, one === 2 ? "point" : "fold", one === 2 ? { looks: "you" } : {}) }))), props: [...row(6, 0.9, 2.4, (y) => y).map((y) => wall([P.B("ink", 0, y, 0, 3.4, 0.008, 0.004)], 0)), at(P.hanging(2.6, "ink", 0.3), -1.2, 5.2), at(P.hanging(2.6, "ink", 0.3), 1.2, 5.2)] };
  } },
  quiz: { from: 8, look: "cobalt", gobo: "none", line: "The answer was Belgium.", after: "Wrong anyway. It was Belgium.", make: (d, n, isTrue) => ({
    name: "Quick-fire round",
    cast: [who(d, -2, 4.3, { pose: "point", holds: "mic", looks: 2, wear: { ...SUIT, top: "rust", legs: "rust" }, turns: isTrue ? undefined : then(72, "point", { holds: "mic", looks: "you" }) }), who(d, 0.2, 5.2, { pose: "lean" }), isTrue ? gun(d, 1.6, 5.1, d.below(2) ? 0 : "you", { at: 36 }) : who(d, 1.6, 5.2, { pose: "lean", turns: then(56, "star") }), who(d, 2.9, 5.2, { pose: "lean", turns: isTrue ? undefined : then(80, "hurt") })],
    props: [...[0.2, 1.6, 2.9].map((x) => at(P.counter(0.42, 0.95, 0.2, "deep"), x, 4.7)), ...[0.2, 1.6, 2.9].map((x) => at([P.T("rust", 0, 0.98, 0, 0.09, 0, 1.02, 0, 0.08)], x, 4.7)), wall(P.stars(), 0), at(P.lampstand(2.2), -3.3, 6, 0.4)],
  }) },
  karaoke: { from: 5, look: "night", gobo: "none", line: "It's the long version.", after: "Everyone's a critic.", make: (d, n, isTrue) => ({
    name: "Karaoke",
    cast: [who(d, 0.2, 4.9, { pose: "sip", holds: "mic", does: "jig", wear: { ...GOWN, top: "rust", skirt: "rust", gown: false }, turns: isTrue ? undefined : then(74, "star", { holds: "mic" }) }), isTrue ? gun(d, -2, 4.3, 0, { at: 38 }) : who(d, -2, 4.3, { pose: "aim", holds: "phone", looks: 0 }), who(d, 2.2, 4.3, { pose: isTrue ? "scared" : "dance", does: isTrue ? undefined : "sway", face: 2.4 })],
    props: [at([P.B("deep", 0, 0.05, 0, 1.4, 0.05, 0.8)], 0.2, 5.1), at(P.mic(1.35), 1, 5), wall([P.B("ink", 0, 1.9, 0, 0.9, 0.55, 0.03), { ...P.B("sky", 0, 1.9, 0.03, 0.84, 0.49, 0.004), glows: true }, ...[0, 1, 2].map((one) => ({ ...P.B("paper", -0.1 * one, 2.1 - one * 0.2, 0.04, 0.55 - one * 0.12, 0.035, 0.002), glows: true }))], 0.2), at(P.glitter(2.75), -1.4, 5.6), at(P.disc(0.4), -3, 5.7)],
  }) },
  film: { from: 16, look: "brick", gobo: "none", line: "Cut. Who's that in the lift?", after: "That one didn't have an orange end.", make: (d, n, isTrue) => ({
    name: "Quiet on set",
    cast: [who(d, -0.4, 4.7, { pose: "aim", ...(isTrue ? { holds: "pistol", target: 1, at: 40 } : { holds: "replica", looks: 1 }), wear: { ...COAT, hat: "fedora", hue: "deep" }, turns: isTrue ? undefined : then(78, "slouch", { looks: "you", holds: "replica" }) }), who(d, 1.4, 4.8, { pose: "up", face: -1.2, wear: SUIT, turns: isTrue ? undefined : then(78, "hip", { facing: 0 }) }), who(d, -2.4, 4, { pose: "show", holds: "horn", looks: 0, wear: { hat: "cap", hue: "rust" }, turns: isTrue ? undefined : then(66, "aim", { holds: "horn", looks: "you" }) }), who(d, 2.8, 4.4, { pose: "raise", holds: "rod", face: -1 })],
    props: [at(P.film(), -1.5, 3.7, 2.6), at(P.lampstand(2.3), 3.2, 5.6, -0.6), at(P.lampstand(2.3), -3.2, 5.7, 0.6), at(P.door("rust", "paper"), 0.6, 6.6), at(P.panes(0.5, 0.6, 1.7), -1, 6.7)],
  }) },
  paint: { from: 3, look: "pink", gobo: "window", line: "It says wet paint. It's wet paint.", make: (d, n, isTrue) => ({
    name: "Being done up",
    cast: [who(d, 1.4, 6.2, { pose: "raise", holds: "brush", does: "wave", face: Math.PI, y: 0.75, wear: { ...WHITES, hat: "cap", hue: "paper" } }), isTrue ? gun(d, -1.2, 4.4, "you", { at: 32, wear: { ...WHITES } }) : who(d, -1.2, 4.4, { pose: "aim", holds: "brush", looks: "you", wear: { ...WHITES, hat: "cap", hue: "paper" }, turns: then(70, "hip") }), who(d, 2.6, 4.4, { pose: "sip", holds: "sandwich", wear: { ...WHITES } })],
    props: [at(P.ladder(2.1), 1.4, 6.5), wall([P.B("sky", 0, 1.7, 0, 1.6, 1.75, 0.006)], -3.2), at(P.pots(), -0.1, 4.7), at(P.boxes(3, "paper"), -3.1, 6.2)],
  }) },
  wash: { from: 4, look: "mint", gobo: "none", line: "One sock. It's always one sock.", after: "That'll come out in the wash.", make: (d, n, isTrue) => ({
    name: "Launderette",
    cast: [who(d, 1.8, 4.5, { pose: "aim", holds: "iron", looks: "you", wear: { hat: "towel" }, turns: isTrue ? undefined : then(72, "hip", { holds: "iron" }) }), isTrue ? gun(d, -1.7, 4.4, 2, { at: 36 }) : who(d, -1.7, 4.4, { pose: "aim", holds: "scanner", looks: 2, wear: { ...WHITES } }), who(d, -0.1, 4.9, { pose: isTrue ? "scared" : "carry", face: -0.8 })],
    props: [...row(6, -3, 3, (x) => at(P.washer(), x, 6.7)), at(P.bench(1), 2.4, 5.6), at(P.tiles("deep", 0.7), 0, 3.2), wall([P.B("paper", 0, 1.9, 0, 1.2, 0.3, 0.02), P.T("rust", -0.8, 1.9, 0.03, 0.18, -0.8, 1.9, 0.035, 0.18, 1, true), P.T("rust", 0, 1.9, 0.03, 0.18, 0, 1.9, 0.035, 0.18, 1, true), P.T("rust", 0.8, 1.9, 0.03, 0.18, 0.8, 1.9, 0.035, 0.18, 1, true)], 0)],
  }) },
  leaving: { from: 6, look: "orange", gobo: "blinds", line: "Forty years, and there's a cake.", after: "It was meant to be a clock.", make: (d, n, isTrue) => ({
    name: "Leaving do",
    cast: [isTrue ? later(d, 0.1, 4.7, "tada", { at: 52, wear: { ...SUIT, cut: "rest", hair: "hair3", hat: "party" } }) : who(d, 0.1, 4.7, { pose: "scared", wear: { ...SUIT, cut: "rest", hair: "hair3", hat: "party" }, turns: then(66, "slouch") }), who(d, 1.5, 4.5, { pose: "hug", holds: "cake", looks: 0, turns: isTrue ? undefined : then(72, "hug", { holds: "cake", looks: "you" }) }), who(d, -1.7, 4.4, { pose: "aim", holds: "popper", looks: 0, wear: { hat: "party", hue: "rust" } }), who(d, 2.8, 5.2, { pose: "raise", face: -0.5 }), who(d, -2.8, 5.1, { pose: "sip", face: 0.5 })],
    props: [at(P.desk(), -1.6, 6.1), at(P.desk(), 1.8, 6.2), at(P.bunting(4, 2.8), 0, 6.9), at(P.balloons(), 3.4, 6)],
  }) },
  board: { from: 9, look: "green", gobo: "window", line: "Carried. Nobody knows what.", after: "Meeting adjourned.", make: (d, n, isTrue) => ({
    name: "Any other business",
    cast: [isTrue ? gun(d, 0, 5.7, "you", { at: 44, wear: SUIT }) : who(d, 0, 5.7, { pose: "lean", wear: SUIT, turns: then(74, "point", { looks: "you" }) }), ...[-2.2, -1.2, 1.2, 2.2].map((x, one) => who(d, x, 5.3 - (one % 3 ? 0 : 0.3), { pose: "sit", face: x > 0 ? -1.2 : 1.2, wear: one % 2 ? SUIT : { top: "paper" }, turns: { at: 56 + one * 5, pose: "sit", ...(isTrue ? {} : { then: undefined }) } }))],
    props: [at(P.table(1.75, 0.42, 0.72, "ink"), 0, 4.8), wall([P.B("paper", 0, 1.8, 0, 0.9, 0.6, 0.02), ...[0, 1, 2, 3, 4].map((one) => P.B(one === 4 ? "rust" : "deep", -0.6 + one * 0.3, 1.35 + (5 - one) * 0.07, 0.025, 0.09, (5 - one) * 0.07, 0.004))], 0), at(P.hanging(2.2, "ink", 0.4), 0, 4.9), at(P.plant(), 3.3, 6.4)],
  }) },
  interview: { from: 3, look: "sand", gobo: "blinds", line: "In five years' time: this chair.", after: "They'll keep the details on file.", make: (d, n, isTrue) => ({
    name: "Interviews",
    cast: [isTrue ? gun(d, -1.4, 4.4, 1, { at: 34, wear: SUIT }) : who(d, -1.4, 4.4, { pose: "sit", face: 1.35, wear: SUIT, turns: then(70, "scared") }), ...[1, 1.9, 2.8].map((x, one) => who(d, x, 5 - one * 0.1, { pose: isTrue ? "scared" : "sit", face: -1.1, holds: undefined, wear: { ...SUIT, tie: one ? "paper" : "rust" }, turns: isTrue ? undefined : then(56 + one * 6, one === 1 ? "raise" : "fold", one === 1 ? { holds: "paddle" } : {}) }))],
    props: [at(P.table(1.4, 0.3, 0.74, "ink"), 1.6, 4.5, 0.05), ...(isTrue ? [at(P.chair(), -2.4, 4.6, 1)] : [at(P.chair(), -1.45, 4.4, 1.35)]), wall(P.panes(1, 0.8, 1.7), -1.8), at(P.plant(), 3.5, 6.3)],
  }) },
  library: { from: 2, look: "brick", gobo: "window", line: "Shh.", after: "That's coming out of somebody's deposit.", make: (d, n, isTrue) => ({
    name: "Library",
    cast: [who(d, 0.2, 5.1, { pose: "read", holds: "book", wear: { cut: "bun", glasses: true, hair: "hair3", skirt: "ink" }, turns: isTrue ? undefined : then(62, "sip", { looks: "you" }) }), isTrue ? gun(d, -1.8, 4.2, "you", { at: 36, wear: COAT }) : who(d, -1.8, 4.2, { pose: "read", holds: "book", face: 0.5, turns: then(70, "sip", { looks: "you" }) }), who(d, 2, 4.3, { pose: "read", holds: "book", face: -0.5, turns: isTrue ? undefined : then(78, "sip", { looks: "you" }) })],
    props: [at(P.counter(0.8, 0.95, 0.28, "deep"), 0.2, 4.6), ...[-3, -1, 1.2, 3.2].map((x) => at(P.shelves(0.95, 2.8, 6, ["deep", "ink", "paper", "bread", "rust"]), x, 7)), at(P.hanging(2.3, "leaf", 0.25), 0.2, 4.8)],
  }) },
  choir: { from: 8, look: "green", gobo: "none", line: "There are eleven more verses.", after: "Flat, too.", make: (d, n, isTrue) => {
    const odd = 1 + d.below(3);
    return { name: "Carols", cast: row(5, -2, 2, (x, one) => (isTrue && one === odd ? later(d, x, 4.6 + (one % 2) * 0.5, "read", { at: 50, holds: "book", wear: { ...WHITES, top: "rust", skirt: "rust", gown: true } }) : who(d, x, 4.6 + (one % 2) * 0.5, { pose: "read", holds: "book", does: "nod", gaze: 0.35, wear: { ...WHITES, top: "rust", skirt: "rust", gown: true }, turns: isTrue ? undefined : then(74, one === 2 ? "tada" : "read", { holds: "book" }) }))), props: [at(P.fir(2.4), 3, 6), at(P.baubles("rust"), 3, 6.05), at(P.fir(2), -3.1, 6.3), at(P.baubles("rust"), -3.1, 6.35), wall(P.panes(0.9, 1.1, 1.7, "ink", "night", 1, 2), 0)] };
  } },
  mime: { from: 10, look: "stone", gobo: "none", line: "There was nothing in their hands. They're very good.", after: "That one wasn't pretending.", make: (d, n, isTrue) => {
    const wear = { top: "paper", legs: "ink", waist: "ink", hat: "beret", hue: "rust", skin: "paper", gloves: "paper", skirt: undefined, coat: undefined, sleeve: "paper", glasses: false, beard: false };
    return { name: "Mime workshop", cast: [who(d, -1.6, 4.1, { pose: "both", looks: "you", wear, turns: isTrue ? undefined : then(70, "bow") }), isTrue ? gun(d, 0.3, 4.8, "you", { at: 40, wear }) : who(d, 0.3, 4.8, { pose: "both", looks: 0, wear, turns: then(76, "hurt") }), who(d, 2, 4.2, { pose: "up", wear, does: "wave", turns: isTrue ? undefined : then(82, "tada") })], props: [at(P.curtain(5.4, 3.3, "deep", 22), 0, BACK), at(P.stool(0.6), -2.9, 5.6), at(P.lampstand(2.2), 3.3, 5.8, -0.5)] };
  } },
  statues: { from: 13, look: "sky", gobo: "window", line: "The one on the end is new.", after: "The others are marble.", make: (d, n, isTrue) => {
    const odd = d.below(3), stone = (x, more) => who(d, x, 5.3, { y: 0.42, ...more, wrong: "That was marble.", wear: { ...STONE("paper"), cut: pick(d, ["short", "bun", "side"]) } });
    return { name: "Sculpture", cast: [[-2.1, { pose: "both", holds: "marble", looks: "you" }], [0, { pose: "tada" }], [2.1, { pose: "lunge", holds: "marble", face: -0.8 }]].map(([x, more], one) => (isTrue && one === odd ? gun(d, x, 5.3, "you", { at: 46, y: 0.42, wear: STONE("paper") }) : stone(x, more))).concat([who(d, -0.9, 4, { pose: "behind", face: 2.8, turns: isTrue ? undefined : then(72, "tada") }), who(d, 1.1, 4.1, { pose: "read", holds: "book", face: 3.3 })]), props: [...[-2.1, 0, 2.1].map((x) => at(P.plinth(0.42, "deep"), x, 5.3)), at(P.column(), -3.9, 6.6), at(P.column(), 3.9, 6.6)] };
  } },
  dummies: { from: 14, look: "lilac", gobo: "none", line: "Even the assistant isn't sure.", after: "That one had been stood there since lunch.", make: (d, n, isTrue) => {
    const odd = d.below(4), wear = (one) => ({ ...STONE("bread"), ...[SUIT, COAT, { ...SUIT, top: "rust" }, { ...SUIT, top: "paper", tie: "ink" }][one], cut: "bald" });
    return { name: "Menswear", cast: [...row(4, -2.5, 2.5, (x, one) => (isTrue && one === odd ? later(d, x, 4.7, ["hip", "slouch", "stand", "hip"][one], { at: 58, wear: wear(one) }) : who(d, x, 4.7, { pose: ["hip", "slouch", "stand", "hip"][one], wear: wear(one), wrong: "That was a shop dummy." }))), who(d, 0, 3.9, { pose: "tie", face: 0.6, wear: { ...SUIT, top: "paper", glasses: true }, turns: isTrue ? undefined : then(70, "hip", { facing: -0.7 }) })], props: [at(P.rail(), -2.2, 6.4), at(P.rail(["paper", "rust", "ink", "pale", "deep", "ink"]), 2.2, 6.5), wall(P.framed(0.4, 0.9, 1.4, "ink", "pale"), 0)] };
  } },
  twins: { from: 10, isArmed: true, look: "coral", gobo: "window", after: "That was the other one.", make: (d, n) => {
    const wear = { ...GOWN, top: "sky", skirt: "sky", gown: false, cut: "bob", hair: "hair2", skin: "skin4", glasses: false, beard: false }, side = d.below(2) ? 1 : -1, isBoth = n > 13 && d() < 0.6, x = isBoth ? 0.36 : 0.75;
    return { name: "Twins", after: isBoth ? "They do everything together." : undefined, cast: [gun(d, side * x, 4.4, "you", { at: 40, pose: "aim", wear }), isBoth ? gun(d, side * -x, 4.4, "you", { at: 80, pose: "aim", wear }) : who(d, side * -x, 4.4, { pose: "aim", holds: pick(d, ["phone", "remote", "banana"]), looks: "you", wear }), who(d, side * 2.4, 5.2, { pose: "scared", face: -side * 0.6 })], props: [wall(P.framed(0.45, 0.6, 1.8, "ink", "pale"), -1), wall(P.framed(0.45, 0.6, 1.8, "ink", "pale"), 1), at(P.sofa(0.8, "deep"), 0, 6.3), at(P.standing(), -2.1, 6.4), at(P.standing(), 2.1, 6.4), at(P.rug(1.8, 0.8, "deep"), 0, 4.6)] };
  } },
  cookery: { from: 6, look: "tomato", gobo: "none", line: "It hasn't risen. Nobody is to say anything.", after: "Now it'll never rise.", make: (d, n, isTrue) => ({
    name: "Soufflé",
    cast: [who(d, 0, 4.9, { pose: "crouch", face: Math.PI, wear: { ...WHITES, hat: "chef", apron: "paper" }, turns: isTrue ? undefined : then(74, "hurt", { facing: 0.5 }) }), isTrue ? gun(d, -1.8, 4.3, 0, { at: 36, wear: { ...WHITES, hat: "chef" } }) : who(d, -1.8, 4.3, { pose: "aim", holds: "whisk", looks: 0, wear: { ...WHITES, hat: "chef" }, turns: then(80, "sip", { looks: "you" }) }), who(d, 1.9, 4.4, { pose: "pray", face: -0.7, wear: { ...WHITES, hat: "chef" } })],
    props: [...[-2.2, -0.0, 2.2].map((x) => at(P.cooker(), x, 6)), at(P.table(0.7, 0.35, 0.86), -3.1, 5.2), at(P.table(0.7, 0.35, 0.86), 3.1, 5.2), at(P.hanging(2.3, "paper", 0.25), 0, 5.4), at(P.tiles("main", 0.8), 0, 3.2)],
  }) },
  health: { from: 5, look: "ice", gobo: "none", line: "Everybody's fine. They're checking again.", after: "A little warm, that one.", make: (d, n, isTrue) => {
    const odd = d.below(3), cast = [];
    for (const [one, x] of [-2, 0.1, 2.2].entries()) {
      const to = cast.length;
      cast.push(who(d, x + 0.55, 4.6 + (one % 2) * 0.4, { pose: "stand", face: -1 }), who(d, x - 0.6, 4.5 + (one % 2) * 0.4, { pose: "aim", ...(isTrue && one === odd ? { holds: "pistol", target: to, at: 32 } : { holds: "gauge", looks: to }), wear: { ...WHITES, coat: true, mask: "sky" }, turns: isTrue ? undefined : then(72 + one * 4, "aim", { holds: "gauge", looks: "you" }) }));
    }
    return { name: "Health check", cast, props: [at(P.screen_(), -1.9, 6.5), at(P.screen_(), 1.9, 6.6), at(P.bed("paper", "sky"), 0, 6.5), at(P.skeleton(), 3.4, 5.8)] };
  } },
  goods: { from: 4, look: "slate", gobo: "window", line: "You're two for one until Friday.", after: "Unexpected item in the lifting area.", make: (d, n, isTrue) => ({
    name: "Goods in",
    cast: [who(d, 1.5, 4.3, { pose: "aim", holds: "scanner", looks: "you", wear: { top: "rust", hat: "hard", hue: "paper" } }), isTrue ? gun(d, -1.4, 4.5, "you", { at: 30, wear: { hat: "hard", hue: "paper" } }) : who(d, -1.4, 4.5, { pose: "aim", holds: "scanner", looks: "you", wear: { top: "rust", hat: "hard", hue: "paper" }, turns: then(72, "read", { holds: "letter" }) }), who(d, 2.8, 5.2, { pose: "carry", face: -0.8, wear: { hat: "hard", hue: "paper" } })],
    props: [at(P.boxes(6), -3, 5.8), at(P.boxes(5), 0.2, 6.2), at(P.boxes(6), 2.6, 6.6), at(P.crate(), -1.4, 6.3), at(P.hanging(2.5, "ink", 0.4), 0, 5)],
  }) },
  escape: { from: 7, look: "olive", gobo: "bars", line: "They've been in there since Tuesday.", after: "The key was in the plant.", someone: "joins", make: (d, n, isTrue) => ({
    name: "Escape room",
    cast: [who(d, 0.3, 4.4, { pose: "up", turns: isTrue ? undefined : then(60, "tada") }), isTrue ? later(d, -1.7, 4.5, "read", { at: 46, holds: "book" }) : who(d, -1.7, 4.5, { pose: "read", holds: "book", turns: then(66, "hurt") }), who(d, 2.2, 4.8, { pose: "aim", holds: "plunger", face: 1.2 })],
    props: [wall(P.door("rust", "ink"), 0.9), at(P.shelves(0.9, 2, 4), -2.4, 6.8), at(P.plant(), 3, 6.2), at([P.B("ink", 0, 0.35, 0, 0.4, 0.35, 0.3), P.T("cream", 0, 0.42, 0.3, 0.1, 0, 0.42, 0.33, 0.1, 1, true)], -0.6, 6.4), wall([P.T("paper", 0, 2.1, 0, 0.3, 0, 2.1, 0.03, 0.3, 1, true), P.T("ink", 0, 2.1, 0.035, 0.015, 0, 2.32, 0.035, 0.012), P.T("ink", 0, 2.1, 0.035, 0.015, 0.14, 2.05, 0.035, 0.015)], 2.5)],
  }) },
  sauna: { from: 9, look: "bread", gobo: "blinds", line: "It's the lift that's letting the draught in.", after: "Nobody asks where they'd kept it.", make: (d, n, isTrue) => {
    const wear = () => ({ ...STONE(`skin${d.below(5)}`), waist: "paper", skirt: "paper", hair: "hair1", hat: "towel" }), odd = d.below(3);
    return { name: "Sauna", cast: [-1.9, 0.1, 2].map((x, one) => (isTrue && one === odd ? later(d, x, 4.6 + (one % 2) * 0.4, "behind", { at: 48, through: "back", wear: wear() }) : who(d, x, 4.6 + (one % 2) * 0.4, { pose: ["fold", "slouch", "hip"][one], wear: wear(), turns: isTrue ? undefined : then(64 + one * 6, "hug") }))), props: [at([P.B("rust", 0, 0.24, 0, 3.4, 0.24, 0.35), P.B("rust", 0, 0.48, -0.65, 3.4, 0.48, 0.3)], 0, 6), at([P.B("ink", 0, 0.4, 0, 0.35, 0.4, 0.3), P.T("paper", -0.15, 0.84, 0, 0.12, 0.1, 0.86, 0.05, 0.13), P.T("deep", 0.1, 0.92, 0, 0.1, 0.12, 0.93, 0, 0.1)], -3, 5), ...row(9, 0.3, 3.1, (y) => wall([P.B("deep", 0, y, 0, 5.8, 0.012, 0.004)], 0))] };
  } },
  relay: { from: 9, look: "green", gobo: "none", line: "Still waiting for the baton.", after: "The starter always was keen.", make: (d, n, isTrue) => {
    const way = d.below(2) ? 1 : -1, vest = (ink) => ({ ...WHITES, top: ink, legs: "skin2", skin: "skin2", bare: true, hat: undefined });
    return { name: "Relay", cast: [who(d, way * -3.6, 3.8, { pose: "show", holds: "baton", face: way * QUARTER, walks: { at: 20, to: [way * 7, 3.8], pace: 0.05 }, wear: vest("rust") }), who(d, way * -4.6, 4.6, { pose: "stand", face: way * QUARTER, walks: { at: 20, to: [way * 7, 4.6], pace: 0.047 }, wear: vest("paper") }), isTrue ? gun(d, way * 1.7, 5.4, "you", { at: 44, wear: SUIT }) : who(d, way * 1.7, 5.4, { pose: "raise", holds: "replica", wear: SUIT, turns: then(74, "hip", { holds: "replica" }) }), who(d, way * -0.6, 5.6, { pose: isTrue ? "scared" : "behind", face: way * -0.5, wear: vest("sky") })], props: [...[3.5, 4.2, 4.9].map((z) => at([{ ...P.B("paper", 0, 0.003, 0, 5.7, 0.003, 0.03), isRoom: true }], 0, z)), at(P.bunting(4.4, 2.6), 0, 7), at(P.bench(1.3), -1.4, 6.6), at(P.bench(1.3), 1.9, 6.6)] };
  } },
  puppets: { from: 8, look: "rose", gobo: "none", line: "That's the way to do it.", after: "No strings on that one.", make: (d, n, isTrue) => ({
    name: "Puppet theatre",
    cast: [isTrue ? gun(d, 0, 5.05, "you", { at: 40, wear: { top: "ink" } }) : who(d, 0, 5.05, { pose: "raise", holds: "puppet", does: "shake", wear: { top: "ink" }, turns: then(70, "aim", { holds: "puppet", looks: "you" }) }), who(d, -2, 4.1, { pose: "sit", face: 2.4 }), who(d, 2, 4.1, { pose: "sit", face: -2.4 })],
    props: [at(P.booth("rust"), 0, 4.75), at(P.chair(), -2, 4.1, 2.4), at(P.chair(), 2, 4.1, -2.4), at(P.curtain(5.4, 3.3, "deep", 20), 0, BACK), at(P.balloons(["paper", "sky"]), 3.2, 6)],
  }) },
  fishing: { from: 7, look: "ice", gobo: "none", line: "It was this big.", after: "One got away.", make: (d, n, isTrue) => ({
    name: "Angling society",
    cast: [who(d, -1.9, 4.4, { pose: "sit", face: 0.9, wear: { hat: "bubble", ...COAT }, holds: "rod", turns: isTrue ? undefined : then(66, "tada") }), isTrue ? gun(d, 0.4, 4.8, "you", { at: 36, wear: { ...COAT, hat: "cap" } }) : who(d, 0.4, 4.8, { pose: "aim", holds: "rod", looks: "you", wear: { ...COAT, hat: "cap" }, turns: then(78, "tada") }), who(d, 2.3, 4.5, { pose: "hug", holds: "fish", face: -0.5, wear: { ...COAT, hat: "cap", hue: "rust" }, turns: isTrue ? undefined : then(84, "tada") })],
    props: [at(P.stool(0.46), -1.9, 4.45), at([{ ...P.T("deep", 0, 0.004, 0, 0.45, 0, 0.006, 0, 0.45, 1, true), isRoom: true }], -1, 4), at(P.tent("rust"), -3, 6.2), at(P.fir(2.6), 1.6, 6.7), at(P.fir(2.2), 3, 6.3), at(P.fir(2.9), 0.3, 6.9)],
  }) },
  seance: { from: 14, isDark: true, look: "plum", gobo: "none", line: "Is there anybody there? There was. You.", after: "They'll be back. They always say they'll be back.", make: (d, n, isTrue) => ({
    name: "Is anybody there?", lights: undefined,
    cast: [isTrue ? later(d, 0, 5.6, "tada", { at: 56, wear: { ...GOWN, top: "rust", skirt: "rust", hat: "towel" } }) : who(d, 0, 5.6, { pose: "tada", wear: { ...GOWN, top: "rust", skirt: "rust", hat: "towel" }, turns: then(74, "point", { looks: "you" }) }), who(d, -1.4, 5, { pose: "sit", face: 1.1 }), who(d, 1.4, 5, { pose: "sit", face: -1.1 }), who(d, 2.7, 5.8, { pose: "float", does: "drift", face: -0.4, wear: { ...STONE("paper"), skirt: "paper", gown: true, hat: "hood", top: "paper" }, wrong: "It went straight through." })],
    props: [at(P.cloth(0.75, 0.74, "deep"), 0, 4.75), at(P.candles(0.76, 3), 0, 4.75), at(P.moon(-2.4, 2.4, 0.4), 0, BACK - 0.1)],
  }) },
  grotto: { from: 10, look: "green", gobo: "none", line: "They're from the same agency.", after: "Nothing for that one this year.", make: (d, n, isTrue) => {
    const wear = { ...WHITES, top: "rust", legs: "rust", waist: "ink", hat: "party", hue: "rust", hair: "paper", beard: "long", stout: 1.4, glasses: false, coat: true, shoes: "ink" }, side = d.below(2) ? 1 : -1, isBoth = isTrue && d() < 0.5, x = isBoth ? 0.95 : 1.4;
    return { name: "Grotto", after: isBoth ? "They were from rival agencies." : undefined, cast: [isTrue ? gun(d, side * x, 4.4, isBoth ? 1 : "you", { at: 40, wear }) : who(d, side * 1.4, 4.4, { pose: "aim", holds: "crook", looks: 1, wear, turns: then(72, "tada") }), isBoth ? gun(d, side * -x, 4.4, 0, { at: 76, wear }) : who(d, side * -1.3, 4.4, { pose: isTrue ? "up" : "aim", holds: isTrue ? undefined : "crook", ...(isTrue ? {} : { looks: 0 }), wear, turns: isTrue ? undefined : then(72, "tada") }), who(d, 0, 5.6, { pose: "scared", wear: { top: "leaf", legs: "leaf", hat: "party", hue: "leaf", skirt: undefined }, turns: isTrue ? undefined : then(80, "fold") })], props: [at(P.fir(2.5), -2.9, 6), at(P.baubles("rust"), -2.9, 6.05), at(P.fir(2.5), 2.9, 6), at(P.baubles("cream"), 2.9, 6.05), at(P.present("rust", 0.22), -1.8, 5.6), at(P.present("sky", 0.17), -2.4, 5), at(P.present("paper", 0.2), 2, 5.5), at(P.snowman(), 0.9, 6.7)] };
  } },
  chess: { from: 6, look: "sand", gobo: "blinds", line: "Mate in nine. They'll get there.", after: "That isn't in the rules.", make: (d, n, isTrue) => ({
    name: "Chess final",
    cast: [who(d, -1.1, 4.7, { pose: "type", face: 1.4, wear: SUIT, does: "nod" }), isTrue ? gun(d, 1.1, 4.7, 0, { at: 46, pose: "aim", wear: SUIT }) : who(d, 1.1, 4.7, { pose: "type", face: -1.4, wear: SUIT, turns: then(72, "sit", { facing: -0.2 }) }), who(d, 2.7, 5.4, { pose: "behind", face: -0.6 }), who(d, -2.8, 5.4, { pose: "yawn", face: 0.6 })],
    props: [at([...P.table(0.5, 0.4, 0.72, "paper"), ...Array.from({ length: 9 }, (_, one) => P.T(one % 2 ? "ink" : "rust", -0.32 + (one % 5) * 0.16, 0.75, -0.2 + ((one * 3) % 5) * 0.1, 0.035, -0.32 + (one % 5) * 0.16, 0.86, -0.2 + ((one * 3) % 5) * 0.1, 0.02))], 0, 4.7), at(P.chair(), -1.15, 4.7, 1.4), at(P.chair(), 1.6, 4.9, -1.2), at(P.hanging(2.15, "ink", 0.4), 0, 4.7), wall([P.T("paper", 0, 2.1, 0, 0.32, 0, 2.1, 0.03, 0.32, 1, true), P.T("ink", 0, 2.1, 0.035, 0.015, 0, 2.34, 0.035, 0.012), P.T("ink", 0, 2.1, 0.035, 0.015, 0.16, 2.1, 0.035, 0.015)], 0)],
  }) },
  other: { from: 17, look: "tomato", gobo: "none", line: "That was the other lift.", after: "The other lift has the same trouble.", make: (d, n, isTrue) => ({
    name: "Mezzanine",
    cast: [who(d, 0, 5.6, { pose: "aim", holds: "beanbag", looks: "you", wear: UNIFORM, turns: isTrue ? undefined : then(72, "salute") }), ...(isTrue ? [gun(d, d.below(2) ? 1.1 : -1.1, 4.7, 0, { at: 40, wear: COAT })] : [who(d, 0.8, 5.95, { pose: "watch" })])],
    props: [at([P.B("ink", 0, 1.2, -0.02, 1.35, 1.25, 0.01)], 0, 6.8), ...[-1, 1].map((x) => at([P.B("slate", 0, 1.7, 0, 1.6, 1.75, 0.05), P.B("paper", x * -1.62, 1.2, 0, 0.03, 1.25, 0.06)], x * 3, 5.1)), at([P.B("slate", 0, 2.95, 0, 1.42, 0.5, 0.05), P.T("cream", 0, 2.65, 0.05, 0.1, 0, 2.65, 0.06, 0.1, 1, true)], 0, 5.1), at(P.plant(), -2.5, 4.6), at(P.plant(), 2.5, 4.6)],
  }) },
  weather: { from: 6, look: "sky", gobo: "none", line: "Rain later, from the left.", after: "Scattered showers. One arrest.", make: (d, n, isTrue) => ({
    name: "The forecast",
    cast: [who(d, 0.9, 5.2, { pose: "point", face: 2.2, wear: { ...SUIT, tie: "rust" }, turns: isTrue ? undefined : then(70, "aim", { holds: "brolly", facing: 0 }) }), isTrue ? gun(d, -2.1, 4.2, 0, { at: 38, wear: SUIT }) : who(d, -2.1, 4.2, { pose: "aim", holds: "blower", looks: 0 }), who(d, 2.6, 4.2, { pose: "both", holds: "camera", looks: 0 })],
    props: [wall([P.B("deep", 0, 1.75, 0, 2.2, 1.1, 0.02), P.T("leaf", -0.9, 1.4, 0.03, 0.42, -0.35, 1.95, 0.03, 0.28, -0.05), P.T("leaf", 0.5, 1.2, 0.03, 0.3, 1.2, 1.5, 0.03, 0.22, -0.05), ...[[-1, 2.3], [0.3, 1.8], [1.3, 2.2]].flatMap(([x, y]) => [P.T("paper", x - 0.18, y, 0.06, 0.1, x + 0.18, y, 0.06, 0.12, -0.1), P.T("paper", x - 0.03, y + 0.09, 0.06, 0.15, x + 0.03, y + 0.09, 0.06, 0.15, -0.1)])], 0), at(P.film(), 2.9, 3.6, 2.7), at(P.lampstand(2.3), -3.3, 5.6, 0.5)],
  }) },
  moon: { from: 12, look: "night", gobo: "none", line: "They'll do another take in 1969.", after: "One small step back.", make: (d, n, isTrue) => {
    const wear = { ...WHITES, hat: "bubble", gloves: "paper", shoes: "paper", stout: 1.25, waist: undefined, beard: false, glasses: false };
    return { name: "Moon landing", cast: [who(d, -0.6, 4.7, { pose: "salute", face: 0.5, wear }), isTrue ? gun(d, 1.4, 4.8, "you", { at: 40, wear }) : who(d, 1.4, 4.8, { pose: "float", does: "hop", wear, turns: then(76, "star") }), who(d, -2.5, 4, { pose: "show", holds: "horn", looks: 0, wear: { hat: "cap", hue: "rust" } })], props: [at(P.lander(), 2.6, 6), at([P.T("paper", 0, 0, 0, 0.015, 0, 1.7, 0, 0.015), P.B("rust", 0.3, 1.5, 0, 0.3, 0.2, 0.01)], -1.6, 5.4), at(P.moon(-2.2, 2.5, 0.42), 0, BACK - 0.05), at(P.film(), -2.7, 5.2, 2.2), wall(P.stars(), 0), at([{ ...P.T("deep", -0.8, 0.004, 0, 0.4, -0.8, 0.006, 0, 0.4, 1, true), isRoom: true }, { ...P.T("deep", 1.2, 0.004, -0.8, 0.6, 1.2, 0.006, -0.8, 0.6, 1, true), isRoom: true }], 0, 4.4)] };
  } },
  jazz: { from: 9, look: "cobalt", gobo: "none", line: "They stopped. That was the tune.", after: "It's all about the notes they didn't play.", make: (d, n, isTrue) => ({
    name: "Jazz, probably",
    cast: [isTrue ? gun(d, -0.8, 4.4, "you", { at: 42, wear: { ...SUIT, hat: "fedora", hue: "ink" } }) : who(d, -0.8, 4.4, { pose: "play", holds: "sax", does: "sway", wear: { ...SUIT, hat: "fedora", hue: "ink" }, turns: then(74, "bow", { holds: "sax" }) }), who(d, 1.2, 4.6, { pose: "play", holds: "sax", does: "sway", wear: { ...SUIT, glasses: true }, turns: isTrue ? undefined : then(78, "bow", { holds: "sax" }) }), who(d, 2.6, 5.5, { pose: "sit", does: "type", face: -0.3, wear: SUIT }), who(d, -2.6, 5.4, { pose: "type", does: "type", face: 2.4, wear: SUIT })],
    props: [at(P.drums(), 2.6, 5.2), at(P.piano(), -2.7, 5.9, 0.4), at(P.mic(1.4), 0.2, 4.1), at(P.curtain(5.4, 3.3, "deep", 20), 0, BACK), at(P.hanging(2.5, "ink", 0.35), 0, 4.8)],
  }) },
  court: { from: 11, look: "wine", gobo: "window", line: "You've been served.", after: "Objection sustained.", make: (d, n, isTrue) => ({
    name: "Court three",
    cast: [who(d, 0.2, 6.1, { pose: "lean", y: 0.35, wear: { ...SUIT, hat: "wig", cape: "rust", top: "rust" }, turns: isTrue ? undefined : then(80, "raise") }), isTrue ? later(d, -1.4, 4.3, "stand", { at: 44, through: "coat", wear: SUIT }) : who(d, -1.4, 4.3, { pose: "stand", wear: SUIT, turns: { at: 38, pose: "coat", then: then(62, "aim", { holds: "letter", looks: "you" }) } }), who(d, 2.2, 4.7, { pose: "read", holds: "book", face: -0.8, wear: { ...SUIT, hat: "wig" } })],
    props: [at(P.counter(1.3, 1.35, 0.3, "bread", "bread"), 0.2, 5.6), at(P.counter(0.6, 1, 0.25, "bread", "bread"), -3, 5.4), ...[-3.9, 3.9].map((x) => at(P.column(), x, 6.8)), wall(P.scales(), 0.2)],
  }) },
  dogs: { from: 4, look: "olive", gobo: "none", line: "Best in show. Nobody else brought a dog.", after: "The dog is unhurt, and unimpressed.", make: (d, n, isTrue) => ({
    name: "Best in show",
    cast: [who(d, 0.3, 4.2, { pose: "hug", holds: "dog", looks: "you", turns: isTrue ? undefined : then(68, "raise", { holds: "dog" }) }), isTrue ? gun(d, -1.7, 4.6, 0, { at: 36, wear: { ...SUIT, hat: "bowler" } }) : who(d, -1.7, 4.6, { pose: "read", holds: "book", looks: 0, wear: { ...SUIT, hat: "bowler" }, turns: then(74, "raise", { holds: "paddle" }) }), who(d, 2.4, 5, { pose: isTrue ? "scared" : "aim", ...(isTrue ? {} : { holds: "duster", looks: 0 }) })],
    props: [at(P.podium(), 0.3, 6.3), at(P.bunting(4.2, 2.7), 0, 7), at(P.plant(), -3.2, 6.2), at(P.plant(), 3.2, 6.2)],
  }) },
  cowboys: { from: 13, look: "orange", gobo: "none", line: "And do-si-do.", after: "This floor was big enough for both of them.", make: (d, n, isTrue) => {
    const odd = d.below(4);
    return { name: "Line dancing", cast: row(4, -2.4, 2.4, (x, one) => { const wear = { hat: "cowboy", hue: pick(d, ["bread", "paper", "ink"]), top: pick(d, ["sky", "paper", "deep"]), legs: "ink", skirt: undefined, coat: undefined, waist: "rust" }; return isTrue && one === odd ? later(d, x, 4.4 + (one % 2) * 0.5, "hip", { at: 48, wear, does: "bob" }) : who(d, x, 4.4 + (one % 2) * 0.5, { pose: "hip", does: "jig", wear, turns: isTrue ? undefined : then(66, "dance", { does: "jig" }) }); }), props: [at([P.T("leaf", 0, 0, 0, 0.16, 0, 1.9, 0, 0.16), P.T("leaf", 0, 0.9, 0, 0.11, -0.5, 0.95, 0, 0.11), P.T("leaf", -0.5, 0.95, 0, 0.11, -0.5, 1.5, 0, 0.11), P.T("leaf", 0, 1.1, 0, 0.1, 0.45, 1.15, 0, 0.1), P.T("leaf", 0.45, 1.15, 0, 0.1, 0.45, 1.6, 0, 0.1)], 3.1, 6.2), at(P.crate("bread", 0.35), -3, 6), at(P.crate("bread", 0.35), -2, 6.4), at(P.moon(-0.6, 1.9, 0.8), 0, BACK - 0.05), at(P.bunting(4.4, 2.9), 0, 6.9)] };
  } },
  theatre: { from: 11, look: "teal", gobo: "none", line: "It's only tonsils.", after: "The surgeon will see you now.", make: (d, n, isTrue) => {
    const wear = { ...WHITES, top: "sky", legs: "sky", mask: "paper", hat: "cap", hue: "sky", gloves: "paper" };
    return { name: "Operating theatre", cast: [who(d, 0, 4.7, { pose: "lie", y: 0.42, face: QUARTER, wear: { ...WHITES }, turns: isTrue ? undefined : { at: 72, pose: "salute", y: 0 } }), who(d, 0.4, 5.5, { pose: "up", wear, turns: isTrue ? undefined : then(76, "tada") }), isTrue ? later(d, -1.7, 5, "carry", { at: 46, wear }) : who(d, -1.7, 5, { pose: "aim", holds: "drill", looks: 0, wear }), who(d, 2.2, 5.1, { pose: "read", holds: "book", face: -0.6, wear })], props: [at(P.bed("paper", "sky"), 0, 4.75), at([P.T("ink", 0, 2.6, 0, 0.02, 0, 3.4, 0, 0.02), P.T("paper", 0, 2.45, 0, 0.6, 0, 2.6, 0, 0.45, 1, true), ...[-0.25, 0, 0.25].map((x) => ({ ...P.T("cream", x, 2.43, 0.1, 0.1, x, 2.44, 0.1, 0.1, 1, true), glows: true }))], 0, 4.9), at(P.screen_(), -3, 6.4), at(P.skeleton(), 3.1, 6.2)] };
  } },
  knitting: { from: 8, look: "pink", gobo: "window", line: "It's cold, where they're going.", after: "Dropped a stitch.", make: (d, n, isTrue) => {
    const odd = d.below(4), wear = { hat: "hood", glasses: false, beard: false };
    return { name: "Knitting circle", cast: row(4, -2.3, 2.3, (x, one) => (isTrue && one === odd ? later(d, x, 4.5 + (one % 3 ? 0.5 : 0), "carry", { at: 50, holds: "fiddler", wear: { ...wear, top: "ink", legs: "ink" } }) : who(d, x, 4.5 + (one % 3 ? 0.5 : 0), { pose: "sit", holds: "fiddler", does: "type", face: x * -0.2, wear: { ...wear, top: pick(d, ["ink", "deep", "rust"]) }, turns: isTrue ? undefined : then(64 + one * 5, "sit", { holds: "fiddler", looks: "you" }) }))), props: [...row(4, -2.3, 2.3, (x, one) => at(P.chair("ink", "rust"), x, 4.55 + (one % 3 ? 0.5 : 0), x * -0.2)), at(P.standing("paper"), 3.4, 6), wall(P.framed(0.5, 0.4, 1.8, "ink", "paper"), 0), at(P.rug(1.7, 0.9, "deep"), 0, 4.7)].filter((_, one) => !(isTrue && one === odd)) };
  } },
  spies: { from: 15, look: "slate", gobo: "blinds", line: "They swapped cards.", after: "Not on the list. That was the list.", make: (d, n, isTrue) => {
    const odd = d.below(5), too = d() < 0.6 ? (odd + 2) % 5 : odd, wear = { ...COAT, top: "ink", hat: "fedora", hue: "ink", glasses: true, beard: false };
    return { name: "Trade fair", cast: row(5, -2.6, 2.6, (x, one) => (isTrue && (one === odd || one === too) ? later(d, x, 4.2 + (one % 2) * 0.8, "read", { at: one === odd ? 46 : 84, through: "coat", holds: "book", wear }) : who(d, x, 4.2 + (one % 2) * 0.8, { pose: "read", holds: "book", wear, turns: { at: 44 + one * 2, pose: "coat", holds: "", then: then(66 + one * 2, "show", { holds: one % 2 ? "letter" : "phone", looks: "you" }) } }))), props: [at(P.plant("leaf", 1.4), -3.2, 6), at(P.plant("leaf", 1.4), 3.2, 6), at(P.standing("ink"), 0, 6.6), wall(P.panes(1.2, 0.9, 1.8, "ink", "pale", 2, 1), 0)] };
  } },
  seek: { from: 10, look: "mint", gobo: "window", line: "Found you.", after: "That's not how you play it.", make: (d, n, isTrue) => ({
    name: "Hide and seek",
    cast: [isTrue ? later(d, 1.2, 5.6, "crouch", { at: 64, wear: { top: "rust" } }) : who(d, 1.2, 5.6, { pose: "crouch", wear: { top: "rust" }, turns: then(64, "tada") }), who(d, -1.7, 4.4, { pose: "scared", face: Math.PI, turns: { at: 50, pose: "aim", holds: "", looks: 0, facing: undefined } }), who(d, -3, 6.6, { pose: "tree", wear: { ...STONE("ink") } })],
    props: [at(P.sofa(0.95, "deep"), 1.2, 4.9), at(P.curtain(0.6, 2.7, "rust", 4), 3, 6.9), at(P.plant("leaf", 1.2), -2.6, 5.9), at(P.standing(), -0.6, 6.6), at(P.rug(1.4, 0.7, "deep"), -0.6, 4.4)],
  }) },
  trust: { from: 7, look: "sand", gobo: "leaves", line: "That's the most anyone's said all year.", after: "Somebody is working through some things.", make: (d, n, isTrue) => ({
    name: "Circle of trust",
    cast: [who(d, -0.5, 4.3, { pose: isTrue ? "scared" : "stand", face: 0.9, turns: isTrue ? undefined : then(66, "hug") }), isTrue ? gun(d, 1.3, 4.5, 0, { at: 40 }) : who(d, 0.55, 4.3, { pose: "stand", face: -0.9, turns: then(66, "hug") }), who(d, -2.2, 5, { pose: "sit", face: 0.9 }), who(d, 2.6, 5.2, { pose: "sit", face: -0.9, turns: isTrue ? undefined : then(74, "pray") }), who(d, 0, 5.9, { pose: "sit", turns: isTrue ? undefined : then(78, "tada") })],
    props: [at(P.chair(), -2.2, 5.05, 0.9), at(P.chair(), 2.6, 5.25, -0.9), at(P.chair(), 0, 5.95), at(P.plant(), 3.4, 6.5), wall(P.panes(1.3, 0.9, 1.7), -1.7), at(P.rug(1.5, 0.9, "rust"), 0, 4.8)],
  }) },
  ballet: { from: 5, look: "ice", gobo: "window", line: "And again, but as if you meant it.", after: "Lovely extension.", make: (d, n, isTrue) => {
    const odd = 1 + d.below(3), wear = { ...GOWN, gown: false, top: "ink", skirt: "paper", cut: "bun", glasses: false, beard: false };
    return { name: "Barre", cast: [who(d, -2.6, 4.2, { pose: "raise", holds: "baton", face: 0.8, wear: { top: "ink", skirt: "ink" } }), ...row(4, -1.3, 2.7, (x, one) => (isTrue && one === odd ? gun(d, x, 5, "you", { at: 40, wear }) : who(d, x, 5, { pose: "tree", wear, face: 0.2, turns: isTrue ? undefined : then(60 + one * 5, one === 3 ? "hurt" : "lunge") })))], props: [wall([P.T("bread", -4, 1, 0.15, 0.03, 4, 1, 0.15, 0.03), P.B("pale", 0, 1.6, 0, 4, 1.1, 0.005)], 0), at(P.piano("ink"), -3.2, 6.2, 0.6)] };
  } },
  snooker: { from: 6, look: "brick", gobo: "none", line: "It went in off the lift.", after: "They were behind anyway.", make: (d, n, isTrue) => ({
    name: "Snooker",
    cast: [who(d, 0.3, 5.7, { pose: "aim", holds: "scope", face: 0, looks: "you", wear: { ...SUIT, top: "deep", sleeve: "paper", glasses: true }, turns: isTrue ? undefined : then(70, "hip") }), isTrue ? gun(d, -2.4, 4.8, "you", { at: 38, wear: { ...SUIT, top: "deep", sleeve: "paper" } }) : who(d, -2.4, 4.8, { pose: "behind", wear: { ...SUIT, top: "deep", sleeve: "paper" }, face: 0.7 }), who(d, 2.6, 5.4, { pose: "fold", face: -0.6, wear: SUIT })],
    props: [at(P.billiards(), 0.3, 4.75), at([P.B("leaf", 0, 2.35, 0, 0.9, 0.1, 0.2), P.T("ink", -0.7, 2.45, 0, 0.01, -0.7, 3.4, 0, 0.01), P.T("ink", 0.7, 2.45, 0, 0.01, 0.7, 3.4, 0, 0.01)], 0.3, 4.9), wall(P.framed(0.6, 0.45, 1.8, "ink", "paper"), -1.8), at(P.bench(0.9), 2.8, 6.6)],
  }) },
  bees: { from: 7, look: "leaf", gobo: "leaves", line: "They're nicer than they look. The bees aren't.", after: "The bees would like a word.", make: (d, n, isTrue) => {
    const wear = { ...WHITES, hat: "bubble", gloves: "paper", glasses: false, beard: false };
    return { name: "Roof garden", cast: [who(d, -1.8, 4.3, { pose: "aim", holds: "blower", looks: "you", wear }), isTrue ? gun(d, 0.4, 4.7, "you", { at: 34, wear }) : who(d, 0.4, 4.7, { pose: "aim", holds: "hose", looks: "you", wear, turns: then(72, "star") }), who(d, 2.3, 4.6, { pose: "carry", face: -0.5, wear: { hat: "fedora", hue: "bread", apron: "rust" }, turns: isTrue ? undefined : then(78, "scared") })], props: [...[-2.8, -0.9, 1.3].map((x) => at(P.hive_(), x, 6.2)), at(P.plant("leaf", 1.4), 3.1, 5.9), at(P.fir(1.8), -3.7, 6.7), at(P.skyline(3), 0, 7.25)] };
  } },
  rocket: { from: 12, look: "coral", gobo: "none", line: "It goes to four and then it stops.", after: "Houston has been told.", make: (d, n, isTrue) => ({
    name: "Rocket society",
    cast: [who(d, -1.6, 4.4, { pose: "scared", face: 2, wear: { ...WHITES, coat: true, glasses: true }, turns: isTrue ? undefined : then(74, "fold") }), isTrue ? gun(d, 1.8, 4.5, 0, { at: 38, wear: { ...WHITES, coat: true } }) : who(d, 1.8, 4.5, { pose: "aim", holds: "remote", looks: 2, wear: { ...WHITES, coat: true, glasses: true } }), who(d, 0.2, 5.6, { pose: "salute", wear: { ...WHITES, hat: "bubble", stout: 1.2 }, turns: isTrue ? undefined : then(80, "slouch") })],
    props: [at(P.rocket(), 0.9, 6.3), at(P.desk(), -2.7, 5.9, 0.3), at(P.desk(), 2.9, 6, -0.3), wall(P.stars(), 0)],
  }) },
  gym: { from: 5, look: "rose", gobo: "bars", line: "That's one.", after: "And rest.", make: (d, n, isTrue) => ({
    name: "Personal training",
    cast: [who(d, 0.4, 4.7, { pose: "up", does: "bob", wear: { ...WHITES, top: "deep", legs: "ink", bare: true, stout: 1.2 }, turns: isTrue ? undefined : then(72, "hurt") }), isTrue ? gun(d, -1.6, 4.3, 0, { at: 34, wear: { ...WHITES, top: "paper", legs: "ink" } }) : who(d, -1.6, 4.3, { pose: "aim", holds: "horn", looks: 0, wear: { ...WHITES, top: "paper", legs: "ink" }, turns: then(78, "tada") }), who(d, 2.5, 5, { pose: "star", does: "hop", wear: { ...WHITES, top: "sky", legs: "ink", bare: true } })],
    props: [{ ...at([P.T("ink", -0.75, 2, 0.05, 0.02, 0.75, 2, 0.05, 0.02), ...[-0.7, -0.58, 0.58, 0.7].map((x) => P.T("ink", x - 0.03, 2, 0.05, 0.25, x + 0.03, 2, 0.05, 0.25, 1, true))], 0.4, 4.7), with: 0, falls: isTrue ? undefined : 58 }, at(P.bench(0.8, "ink"), -2.9, 6.1), wall(P.framed(1.6, 1, 1.5, "paper", "pale"), 0.4), at(P.target(1.4), 3.4, 6.5, -0.3)],
  }) },
  estate: { from: 3, look: "orange", gobo: "window", line: "It's what they call bijou.", after: "They'd have put in an offer.", make: (d, n, isTrue) => ({
    name: "Viewings by appointment",
    cast: [who(d, 0.2, 4.4, { pose: "tada", wear: { ...SUIT, tie: "rust" }, turns: isTrue ? undefined : then(68, "point", { looks: "you" }) }), isTrue ? gun(d, -1.9, 4.5, 0, { at: 36 }) : who(d, -1.9, 4.5, { pose: "fold", face: 0.7, turns: then(74, "ceiling") }), who(d, 2.1, 4.7, { pose: "look", holds: "phone", face: -0.8 })],
    props: [wall(P.panes(1.1, 1, 1.6), -1.6), wall(P.door("paper", "ink"), 2.2), at(P.boxes(1), 3.2, 6), at(P.hanging(2.5, "paper", 0.12), 0.2, 5.2)],
  }) },
  museum: { from: 16, look: "stone", gobo: "window", line: "It's the frame they're here for.", after: "It was a copy anyway.", make: (d, n, isTrue) => ({
    name: "Late opening",
    cast: [isTrue ? gun(d, -0.8, 4.4, "you", { at: 32, wear: { ...WHITES, top: "ink", legs: "ink", hat: "hood" } }) : who(d, -0.8, 4.6, { pose: "carry", face: 2.8, wear: { ...WHITES, top: "ink", legs: "ink", hat: "hood" }, turns: then(64, "sip", { looks: "you" }) }), who(d, 0.9, 5, { pose: "carry", face: 2.8, wear: { ...WHITES, top: "ink", legs: "ink", hat: "hood" }, turns: isTrue ? undefined : then(70, "sip", { looks: "you" }) }), who(d, 2.7, 4.6, { pose: "lounge", face: -0.6, wear: { ...SUIT, hat: "cap", hue: "ink" } })],
    props: [wall([...P.framed(0.8, 1, 1.75, "cream", "rust"), P.T("paper", 0, 2.1, 0.03, 0.24, 0, 2.14, 0.03, 0.24, 0.05), P.T("ink", 0, 1.2, 0.03, 0.42, 0, 1.6, 0.03, 0.2, 0.05)], 0), wall(P.framed(0.5, 0.6, 1.8, "ink", "sky"), -2.4), wall(P.framed(0.5, 0.6, 1.8, "ink", "leaf"), 2.4), at(P.chair(), 2.7, 4.7, -0.6), at(P.plinth(), -2.9, 5.6), at(P.vase(0.93), -2.9, 5.6)],
  }) },
  thanks: { from: 99, look: "tomato", gobo: "window", line: "They've come to say thank you. They were in the area.", make: (d, n, isTrue, { sorry = 0 } = {}) => ({
    name: "Personnel",
    cast: row(6, -2.8, 2.8, (x, one) => who(d, x, 4.4 + (one % 2) * 0.7, { pose: "stand", turns: then(54 + one * 4, one < sorry ? "fold" : pick(d, ["tada", "raise", "pray", "salute"])) })), props: [at(P.bunting(4.2, 2.8), 0, 6.9), at(P.plant(), -3.4, 6.4), at(P.plant(), 3.4, 6.4)], line: sorry ? `${sorry} of them ${sorry === 1 ? "is" : "are"} still waiting for an apology.` : undefined,
  }) },
};

/** What comes on the way up the first time, so that each new trouble is met by itself. */
const FIRST = [
  ["reception"], ["service"], ["hair", false], ["library", true], ["fish", false], ["pair"], ["duel"], ["surrender"], ["hair", true, "joins"], ["conga"], ["party", false], ["dark", true],
];
/** One floor in three has nothing wrong with it. The salon comes back, which is the joke. */
const AGAIN = { 3: "hair", 10: "hair", 24: "hair", 38: "hair", 39: "thanks" };

/** The scene for a floor. `past` is what this run has seen, and `isNew` is somebody who hasn't been up here before. `seen` is
 * what a floor may know of the run: `hasMet` once somebody has had a ride, `isConga` with a party in the lift, how many are `sorry`,
 * the `hat` you have on, and the `fan` of it who has been delivered, with the floor they got out at. */
export const choose = (d, n, past, isNew, seen = {}) => {
  // The same floor again is the same room, and a gun that was left there is still somewhere in it. After three goes it is
  // another room with a gun in it, and after six one with none, or what somebody can't do would be the end of the building.
  // The first two floors are for learning on.
  const last = past.at(-1), isAgain = last?.n === n, isStuck = isAgain && n > 2 && [-2, -3].every((is) => past.at(is)?.n === n && past.at(is).name === last.name);
  const isHatted = seen.fan && n > seen.fan.at + 6 && n < 37 && !past.some((is) => is.name === "hats");
  let [name, isTrue, someone] = isStuck ? [undefined, past.at(-6)?.n !== n] : isAgain ? [last.name, last.isQuiet ? undefined : true] : (isNew && FIRST[n - 1]) || [AGAIN[n] ?? (isHatted ? "hats" : undefined)];
  if (seen.isConga && !isStuck) isTrue = false;
  if (!name) {
    const been = new Set(past.map((one) => one.name)), all = Object.keys(SCENES).filter((is) => { const { from, to = 99, not = [], isArmed } = SCENES[is]; return is !== "hair" && !(isArmed && isTrue === false) && from <= n + 1 && n <= to && !not.includes(n) && (n < 12 || from > 3); });
    const may = all.filter((is) => !been.has(is));
    name = pick(d, may.length ? may : all);
  }
  // Quiet floors are a rest, and two in a row are plenty. Higher up there is never more than one, and floor 39 is one.
  const quiet = past.length - 1 - past.findLastIndex((is) => !is.isQuiet), isHigh = n > 30;
  if (name === "hats" && !isAgain && !seen.isConga) isTrue = quiet >= (isHigh ? 1 : 2);
  isTrue ??= quiet >= (isHigh ? 1 : 2) || n === 38 || d() < (isHigh ? 0.8 : 0.68);
  if (!isNew) someone = undefined;
  // Somebody wants the lift early on, and again on the next floor if the doors shut on them.
  if (!seen.hasMet && n > 2 && (isNew || d() < 0.6)) someone = "runs";
  if (n > 5 && !someone && d() < 0.4) someone = d() < 0.6 ? "runs" : "joins";
  return build(d, name, n, isTrue, seen.isConga ? undefined : SCENES[name].someone ?? someone, seen);
};

/** What the higher floors add to any scene: somebody late, who may have a gun, and somebody who only wants to get past. */
const crowd = (d, cast, n, isOdd) => {
  const guns = cast.filter((is) => is.holds === "pistol" || is.draws), first = d.below(2) ? 1 : -1, across = (is) => is.x / (is.z + 0.4);
  const isLate = d() < (isOdd ? 0.3 + n * 0.02 : 0.35) && guns.length < (n > 21 ? 3 : 2), isArmed = isOdd && d() < 0.7;
  for (let tries = 0; isLate && tries < 8; tries += 1) {
    // Anywhere between the doors, but not in front of somebody else's gun, nor behind anybody.
    const z = some(d, 3.3, 4.4), x = (d.below(2) ? 1 : -1) * some(d, 0.24, 0.56) * (z + 0.4), to = { x, z };
    if (guns.some((is) => Math.abs(across(is) - across(to)) < 0.25) || cast.some((is) => Math.abs(across(is) - across(to)) < (is.z < z + 0.3 ? 0.2 : 0))) continue;
    const from = Math.sign(x) * 5.2, walks = { at: d.below(44), to: [x, z], pace: some(d, 0.045, 0.062) }, more = { pose: "low", wear: COAT, walks };
    if (isArmed) cast.push(gun(d, from, z, "you", { ...more, at: 44 + d.below(24) }));
    else cast.push(who(d, from, z, { ...more, holds: pick(d, ["dryer", "umbrella", "banana", "drill", "fish", "phone"]), turns: { at: Math.round(walks.at + Math.abs(from - x) / walks.pace) + 4, pose: "both", looks: "you", facing: facing(to, { x: 0, z: -0.4 }) } }));
    break;
  }
  if (d() < 0.3) cast.push(who(d, first * -5, 3.1, { pose: "carry", holds: pick(d, ["tray", "fish", "cake", "drinks"]), walks: { at: 10, to: [first * 7, 3.1], pace: 0.042 } }));
};

const finish = (d, scene, made, more) => {
  const look = { ...LOOKS[scene.look], gobo: scene.gobo, door: doorOf(scene.look) }, flip = d.below(2) ? -1 : 1;
  for (const one of made.cast) {
    one.x *= flip;
    one.face *= flip;
    for (let turn = one.turns; turn; turn = turn.then) if (turn.facing) turn.facing *= flip;
    if (one.walks) one.walks = { ...one.walks, to: [one.walks.to[0] * flip, one.walks.to[1]] };
  }
  for (const one of made.props) { one.x *= flip; one.turn *= flip; }
  for (const one of made.cast) {
    const to = one.looks ?? (one.holds || one.draws ? one.target : undefined);
    if (typeof to === "number") one.face = facing(one, made.cast[to]);
    else if (to === "you") one.face = facing(one, { x: 0, z: -0.4 });
  }
  return { ...more, ...made, line: made.line ?? scene.line, after: made.after ?? scene.after, props: [...made.props, ...gobo(look)], isDark: Boolean(scene.isDark), look, inks: inksOf(look) };
};
export const build = (d, name, n, isTrue, someone, seen) => {
  const scene = SCENES[name], isOdd = scene.isArmed || (isTrue && name !== "thanks"), made = scene.make(d, n, isOdd, seen);
  if (n > 11 && !["office", "pair", "duel", "standoff", "other", "thanks", "conga", "hats"].includes(name) && !seen?.isConga) crowd(d, made.cast, n, isOdd);
  return finish(d, scene, made, { key: name, isTrue: isOdd, someone: someone ?? scene.someone });
};

/** Floor 40, which is the roof: the number, whoever they came with, and what they do when they're nervous. */
export const finale = (d, number) => {
  const side = d.below(2) ? 1 : -1, act = (name) => ({ pose: HABITS.DO[name].pose, does: HABITS.DO[name].does });
  const [one, other] = d.below(2) ? ["paper", "rust"] : ["rust", "paper"], [a, b, c] = number.tells, [e, f] = [number.others[0], number.others[1]];
  const body = (x, acts, more) => who(d, x, 4.5, { face: 0, ...acts[0], turns: { at: 62, ...acts[1], then: { at: 116, ...acts[2] } }, ...more });
  const plain = (acts) => acts.map((is) => act(is === "back" ? "collar" : is));
  const made = {
    name: "The roof", isTop: true, line: undefined,
    cast: [body(side * 1.7, plain([a, b, c]), { isNumber: true, isDanger: number.isDanger, wear: { ...COAT, top: one } }), body(side * -1.7, plain([e, f, e]), { isOther: true, isDanger: !number.isDanger, wear: { ...COAT, top: other } })],
    props: [at(P.skyline(3), 0, 7.2), at(P.skyline(5).map((is) => ({ ...is })), 0.4, 6.9), at(P.moon(0, 2.05, 1.1), 0, 7.35), at([P.B("ink", 0, 0.45, 0, 5.8, 0.03, 0.03), ...row(14, -5.6, 5.6, (x) => P.T("ink", x, 0, 0, 0.012, x, 0.45, 0, 0.012))], 0, 6.2)],
  };
  return finish(d, { look: "night", gobo: "none" }, made, { key: "roof", isTrue: true });
};
