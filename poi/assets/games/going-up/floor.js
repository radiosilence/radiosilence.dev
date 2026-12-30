// What the floors are made with: a colour, the people, what they wear, and where the furniture goes.
//
// `x` is across, `z` is how far away. A gun has a target: "you", or the place of somebody in the cast.

import { put, turned } from "./solid.js";
import { GOBOS } from "./props.js";

export const some = (d, from, to) => from + (to - from) * d();
export const pick = (d, of) => of[d.below(of.length)];
const hex = (text) => [0, 2, 4].map((at) => Number.parseInt(text.slice(at, at + 2), 16) / 255);
const blend = (a, b, by) => a.map((is, at) => is + (b[at] - is) * by);

const FIXED = Object.fromEntries(Object.entries({
  ink: "17151b", paper: "f6f0e2", cream: "f0dfae", bread: "c98f55", rust: "d9512c", leaf: "3f8f63", sky: "8fd0e0",
  slate: "4b5a6a", tomato: "c73a2a", wine: "6d1f33", night: "1b2550",
  skin0: "f3cba8", skin1: "dc9f71", skin2: "ab6a41", skin3: "704429", skin4: "f8dfc9", hair0: "1b1719", hair1: "4b2b1e", hair2: "a9481f", hair3: "d3ccc0", hair4: "bd9058",
}).map(([name, is]) => [name, hex(is)]));

// Each is the wall, the floor, and what shade does to every colour. Yellow is only ever a gun that is about to fire.
const hue = (wall, ground, dim, more = {}) => ({ wall: hex(wall), ground: hex(ground), dim, sun: [-0.62, 0.62, -0.8], ...more });
export const LOOKS = {
  tomato: hue("e2472f", "c23622", [0.56, 0.3, 0.42]), mint: hue("7fd1ae", "4fa88a", [0.36, 0.52, 0.56]), cobalt: hue("2f55d4", "2343ad", [0.42, 0.4, 0.62]),
  pink: hue("eba79c", "d58177", [0.62, 0.4, 0.5]), plum: hue("8a3d6d", "6b2c55", [0.48, 0.34, 0.5]), teal: hue("1f7f86", "17636b", [0.36, 0.42, 0.52]),
  coral: hue("f28a6a", "d96a4c", [0.6, 0.36, 0.44]), olive: hue("7f8a45", "656f33", [0.44, 0.44, 0.4]), sand: hue("e3c39a", "c99f6e", [0.6, 0.45, 0.48]),
  sky: hue("8cc7e6", "5f9fc6", [0.42, 0.48, 0.66]), brick: hue("a8432f", "863222", [0.5, 0.32, 0.42]), lilac: hue("b49ad6", "9077ba", [0.5, 0.42, 0.62]),
  green: hue("2f8f5b", "247348", [0.36, 0.44, 0.48]), rose: hue("d8476f", "b53257", [0.54, 0.32, 0.46]), slate: hue("5c7488", "475b6d", [0.42, 0.42, 0.52]),
  orange: hue("ee7a2e", "cf5f1b", [0.58, 0.34, 0.38]), night: hue("31428a", "243270", [0.36, 0.36, 0.52]), ice: hue("cfe4ea", "a9cbd6", [0.46, 0.54, 0.7]),
  bread: hue("c98f55", "a87040", [0.54, 0.4, 0.44]), leaf: hue("6fb07a", "4f9160", [0.4, 0.46, 0.5]),
  stone: hue("d9d2c4", "b9b0a0", [0.5, 0.46, 0.56]), wine: hue("8a2a42", "6a1e32", [0.46, 0.34, 0.44]),
};
/** How bright the whole picture is with a room of each of these in it, from 0 to 1 as light is. Measured from its scenes. */
const ROOMS = {
  tomato: 0.165, mint: 0.32, cobalt: 0.112, pink: 0.25, plum: 0.075, teal: 0.1, coral: 0.265, olive: 0.138, sand: 0.27, sky: 0.3, brick: 0.087,
  lilac: 0.25, green: 0.126, rose: 0.097, slate: 0.129, orange: 0.146, night: 0.087, ice: 0.46, bread: 0.139, leaf: 0.205, stone: 0.25, wine: 0.073,
};
/** The door that the player gets behind, as bright as the room it covers: darker or lighter would be a flash, there and back. It covers 0.87 of the picture. */
export const doorOf = (name) => {
  const mixed = LOOKS[name].wall.map((is) => 0.55 + is * 0.45), linear = (is) => ((is + 0.055) / 1.055) ** 2.4;
  const by = (ROOMS[name] / 0.87 / mixed.reduce((sum, is, at) => sum + linear(is) * [0.2126, 0.7152, 0.0722][at], 0)) ** (1 / 2.4);
  return mixed.map((is) => (is + 0.055) * by - 0.055);
};
export const inksOf = ({ wall, ground, dim }) => ({ ...FIXED, main: wall, ground, deep: wall.map((is, at) => is * (0.25 + dim[at] * 0.6)), pale: blend(wall, FIXED.paper, 0.62) });

const CUTS = ["short", "side", "bob", "long", "bun", "tail", "afro", "bald", "rest", "short", "side"];
const OUTFITS = [
  { top: "ink", legs: "ink", shirt: "paper", tie: "pale" }, { top: "deep", legs: "deep", shirt: "paper", tie: "ink" }, { top: "paper", legs: "ink" }, { top: "pale", legs: "deep" },
  { top: "ink", skirt: "ink", bare: true }, { top: "paper", skirt: "deep" }, { top: "pale", skirt: "pale", bare: true }, { top: "ink", legs: "deep", coat: true }, { top: "pale", legs: "ink", coat: true, shirt: "ink" },
  { top: "deep", skirt: "deep" }, { top: "ink", legs: "pale" }, { top: "paper", legs: "deep", waist: "ink", shirt: "paper", sleeve: "paper" },
];
/** What somebody wears, unless a floor says otherwise. */
export const dress = (d, more = {}) => ({ ...pick(d, OUTFITS), skin: `skin${d.below(5)}`, hair: `hair${pick(d, [0, 0, 1, 1, 2, 3, 4])}`, cut: pick(d, CUTS), shoes: "ink", hue: "deep", stout: some(d, 0.92, 1.18), beard: d() < 0.12, glasses: d() < 0.14, ...more });
export const SUIT = { top: "ink", legs: "ink", shirt: "paper", tie: "main", skirt: undefined, bare: undefined, coat: undefined, waist: undefined, sleeve: undefined };
export const COAT = { ...SUIT, top: "deep", coat: true };
export const WHITES = { top: "paper", legs: "paper", skirt: undefined, bare: undefined, shirt: undefined, tie: undefined, waist: undefined, coat: undefined };
export const GOWN = { top: "pale", skirt: "pale", gown: true, bare: true, shirt: undefined, tie: undefined, coat: undefined };

export const who = (d, x, z, { wear, ...more } = {}) => ({ x, z, face: 0, pose: "stand", ...more, wear: dress(d, wear) });
/** Somebody with a gun out. */
export const gun = (d, x, z, target = "you", more = {}) => who(d, x, z, { pose: target === "you" ? "both" : "aim", holds: "pistol", target, ...more });
/** Somebody whose gun isn't out yet. */
export const later = (d, x, z, pose, more = {}) => who(d, x, z, { pose, draws: "pistol", target: "you", ...more });
export const at = (parts, x = 0, z = 0, turn = 0, more = {}) => ({ parts, x, z, turn, ...more });
export const facing = (a, b) => Math.atan2(b.x - a.x, -(b.z - a.z));
/** Several people in a row, each made by `of`. */
export const row = (many, from, to, of) => Array.from({ length: many }, (_, one) => of(from + ((to - from) * one) / Math.max(1, many - 1), one));

export const [WALL, SIDES] = [7.4, 5.8];
/** The solids of a prop, with everything as close together as the stage needs. */
export const solids = (prop, inks, squeeze = 1, dx = 0) => {
  const axes = turned(prop.turn), by = prop.wide ? squeeze : 1;
  if (by !== 1) axes[0] = axes[0].map((is) => is * by);
  const out = put(prop.parts, [(prop.x + dx) * squeeze, prop.y ?? 0, prop.z], axes, (name) => inks[name] ?? inks.main);
  prop.parts.forEach((part, index) => { if (part.isRoom || part.isGobo) Object.assign(out[index], { isRoom: part.isRoom, isGobo: part.isGobo }); });
  return out;
};
export const gobo = (look) => (GOBOS[look.gobo] ? [at(GOBOS[look.gobo], -3.1, -0.5, 0, { isShow: true, y: 2.6 })] : []);

/** Somebody made of one thing: marble, or whatever shop dummies are. */
export const STONE = (ink = "paper") => Object.fromEntries(["top", "legs", "skin", "hair", "shoes", "skirt", "hue"].map((is) => [is, ink]).concat([["skirt", undefined], ["shirt", undefined], ["tie", undefined], ["coat", undefined], ["bare", undefined], ["glasses", false], ["beard", false], ["waist", undefined], ["sleeve", undefined]]));
