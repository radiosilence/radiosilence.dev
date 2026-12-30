// Who rides with you: what they do while they wait, what they bring, and which of them is tonight's number.
//
// The number is told by what they do and never by what they look like: they come in other clothes each time. From the
// second time on somebody else comes with them, and one of the two watches the other. That one is the danger.

import { dress, pick } from "./floor.js";
import { put, turned } from "./solid.js";
import { B, T } from "./solid.js";

const DO = {
  watch: { say: "checks the time", pose: "watch" }, tap: { say: "taps one foot", pose: "stand", does: "tap" }, ceiling: { say: "looks at the ceiling", pose: "ceiling" },
  collar: { say: "straightens their collar", pose: "tie" }, back: { say: "faces the back of the lift", pose: "behind", faces: 0 }, sway: { say: "sways, as if there were a tune", pose: "stand", does: "sway" },
  button: { say: "presses a button that isn't there", pose: "button", does: "press" }, yawn: { say: "yawns", pose: "yawn" },
};
export const HABITS = {
  DO,
  /** What passengers say, for want of anything better. */
  lines: [
    "“Is this going up?”", "“You're very good at that.”", "“Do you do weddings?”", "“I only wanted the third floor.”", "“Has it always been this slow?”", "“I'd have taken the stairs, but there's a man on them.”",
    "“Lovely evening for it.”", "“You missed one.”", "“Is that loaded? With what?”", "“I'm late for a thing about punctuality.”", "“My sister's on nine. Don't stop at nine.”", "“They said there'd be a barman.”", "“Is it always this tune?”",
    "“Would you press fourteen? Thank you. I know you can't.”", "“I'm nobody. Carry on.”", "“Every time I come here I say never again.”", "“Do you get a break?”", "“I think that was my dentist.”", "“Somebody should ring somebody.”",
  ],
  /** What whoever gets in first says, and what the next one says once a party has left you theirs. */
  hats: { first: "“That hat suits you.”", party: "“I preferred the other hat.”" },
};
const does = (name) => (one, w, pose) => {
  const { pose: to, does: busy, faces } = DO[name];
  if (one.acts || one.isHurt || one.isDone || one.walks) return;
  if (w.t > 12 && w.t < 100) { pose(one, to, 14); one.does = busy; one.faces = faces; } else if (w.t === 100 || one.faces !== undefined) { pose(one, "stand", 14); one.does = undefined; one.faces = undefined; }
};
/** Does one thing, and then turns to watch whoever they came with, who doesn't notice. */
const watches = (name) => { const first = does(name); return (one, w, pose) => { if (w.t < 78) first(one, w, pose); else { if (w.t === 78) { pose(one, "stand", 16); one.does = undefined; one.faces = undefined; } const to = w.riders.find((is) => is !== one && (is.isNumber || is.isOther)); if (to) one.turn = (one.turn ?? 0) + ((to.x > one.x ? -1.7 : 1.7) - (one.turn ?? 0)) * 0.1; } }; };

/** Anybody else who wants the lift. They may do one of the things that the number does, but it isn't what they are told by. */
export const passenger = (d, number, isTrouble, brings = pick(d, ["phone", "sandwich", "banana", "letter", "ring", "remote", "duster", "fish"])) => ({
  isTrouble, brings: isTrouble ? "pistol" : brings, wear: dress(d), habit: does(pick(d, number.others)),
});

/** The first of them in any run. It is your hat that they have come about, and what is in their coat can wait for the next ride. */
export const admirer = (d) => { const wear = dress(d); return { isAdmirer: true, isTrouble: false, brings: "sandwich", wear, habit: (one, w, pose) => { if (one.rides || one.isHurt || one.walks) return; if (w.t > 16 && w.t < 92 && !one.looks) { one.looks = "you"; pose(one, "point", 14); } if (w.t === 92) { one.looks = undefined; pose(one, "stand", 14); } } }; };
/** A party on its way up one floor, round and round behind you. */
export const dancer = (d, nth, ink = ["wine", "deep", "rust", "slate"][nth]) => ({
  isConga: true, isTrouble: false, pose: "conga", does: "conga", stays: 1, wear: dress(d, { hat: "party", main: "rust", coat: undefined, shirt: undefined, tie: undefined, top: ink, legs: ink, sleeve: ink }),
  habit: (one, w) => { if (one.isHurt || one.walks) return; const turn = w.t * 0.045 + nth * 1.571; one.x += (Math.cos(turn) * 0.76 - one.x) * 0.12; one.z += (-1.24 + Math.sin(turn) * 0.34 - one.z) * 0.12; one.faces = Math.atan2(-Math.sin(turn), -Math.cos(turn) * 0.5); },
});

export const meetNumber = (d, from = 1) => {
  const names = Object.keys(DO), take = () => names.splice(d.below(names.length), 1)[0];
  const tells = [take(), take(), take()], others = names, isDanger = d() < 0.5, id = `${1 + d.below(9)}${d.below(10)}${d.below(10)}${d.below(10)}`;
  const known = (many) => tells.slice(0, many).map((is) => DO[is].say);
  const due = [8, 14, 23, 32, 36], floors = due.filter((is) => is >= from);
  let been = due.length - floors.length;
  const number = {
    id, tells, others, isDanger, floors,
    boarded() { been += 1; number.floors = number.floors.slice(1); number.met = been; },
    /** Whoever it is comes alone at first, and with company after that. */
    party(dice) {
      const it = { isNumber: true, wear: dress(dice), habit: (been && isDanger ? watches : does)(tells[been % 3]) };
      return been ? [it, { isOther: true, wear: dress(dice), habit: (isDanger ? does : watches)(pick(dice, others)) }] : [it];
    },
    /** What is said on the way to a floor, when there is something to say. */
    word(floor, from, isTaught) {
      if (floor === from && floor > 10) return `Number ${id}, somewhere in this building. So far: ${known(Math.floor(floor / 10)).join(", ")}.`;
      if (floor === 2) return isTaught ? `Tonight it's number ${id}.` : `Tonight's number is ${id}. They'll be in this lift sooner or later.`;
      if (floor === 7) return `About number ${id}. They're the one who ${known(1)[0]}.`;
      if (floor === 13 || floor === 22) return `Number ${id} also ${known(floor === 13 ? 2 : 3).at(-1)}.`;
      if (floor === 31) return "If two people ride together, see which of them is watching the other.";
      return "";
    },
  };
  const [first, second, third] = known(3);
  number.last = [`Number ${id} is on the roof with somebody. ${id} ${first}, ${second} and ${third}.`, "One of those two was always watching the other. Stop that one. You have one bag."];
  return number;
};

const INKS = { ink: [0.09, 0.08, 0.11], paper: [0.96, 0.94, 0.89], red: [0.88, 0.28, 0.18], grey: [0.55, 0.57, 0.62], bread: [0.79, 0.56, 0.33], tan: [0.76, 0.5, 0.27], rust: [0.85, 0.32, 0.17] };
const MODELS = {
  balloon: [T("red", 0, 1.62, 0, 0.14, 0, 1.7, 0, 0.17), T("red", 0, 1.45, 0, 0.03, 0, 1.48, 0, 0.01), T("paper", 0, 0.55, 0, 0.004, 0, 1.46, 0, 0.004)],
  parcel: [B("bread", 0, 0.62, 0, 0.17, 0.13, 0.13), B("paper", 0, 0.62, 0, 0.03, 0.133, 0.133), T("ink", 0, 0, 0, 0.17, 0, 0.49, 0, 0.15, 1, true)],
  pigeon: [T("grey", 0, 1.1, -0.1, 0.055, 0, 1.13, 0.06, 0.085), T("grey", 0, 1.2, 0.1, 0.04, 0, 1.25, 0.12, 0.045), T("ink", 0, 1.24, 0.16, 0.012, 0, 1.23, 0.2, 0.004), T("ink", 0, 1.1, -0.1, 0.04, 0, 1.06, -0.24, 0.03, 0.3), T("ink", 0, 1, 0.02, 0.008, 0, 1.08, 0.02, 0.008)],
  gun: [B("ink", 0, 0.05, 0, 0.27, 0.04, 0.05), B("ink", -0.2, 0.05, 0.11, 0.05, 0.035, 0.11), T("paper", 0.26, 0.05, 0, 0.05, 0.275, 0.05, 0, 0.05, 1, true)],
};
/** What got in by itself, where it is now. */
export const stowed = ({ kind, x, z, t, isCross }, inks, squeeze) => {
  const y = kind === "balloon" ? Math.sin(t * 0.04) * 0.05 : kind === "parcel" ? (t % 30 < 3 ? 0.012 : 0) : isCross ? Math.abs(Math.sin(t * 0.3)) * 0.35 : 0;
  const face = kind === "pigeon" ? Math.PI + Math.sin(Math.floor(t / 22) * 2.4) * 0.8 : kind === "gun" ? 2.8 : Math.PI + Math.sin(t * 0.02) * 0.2;
  return put(MODELS[kind], [x * squeeze, y, z], turned(face), (name) => INKS[name]);
};

/** A dog, which has a nose for guns. `wag` is how pleased it is. */
export const hound = ({ x, z, face, t, wag, pace }, squeeze) => {
  const step = (at) => (pace ? Math.sin(t * 0.55 + at) * 0.07 : 0), tail = Math.sin(t * 0.5) * 0.1 * wag;
  const leg = (side, along, at) => T("tan", side * 0.075, 0.32, along, 0.05, side * 0.08, 0.035, along + step(at), 0.034);
  return put([
    T("tan", 0, 0.42, -0.24, 0.115, 0, 0.45, 0.2, 0.135), T("paper", 0, 0.4, 0.24, 0.1, 0, 0.5, 0.29, 0.09), T("tan", 0, 0.5, 0.25, 0.085, 0, 0.68, 0.36, 0.08),
    T("tan", 0, 0.72, 0.36, 0.105, 0, 0.72, 0.42, 0.095), T("paper", 0, 0.68, 0.46, 0.06, 0, 0.67, 0.6, 0.045), T("ink", 0, 0.695, 0.635, 0.026, 0, 0.695, 0.645, 0.026),
    ...[-1, 1].flatMap((side) => [T("ink", side * 0.1, 0.77, 0.36, 0.045, side * 0.14, 0.6, 0.38, 0.035, 0.5), T("ink", side * 0.048, 0.755, 0.485, 0.014, side * 0.048, 0.755, 0.49, 0.014)]),
    T("rust", 0, 0.545, 0.27, 0.098, 0, 0.57, 0.28, 0.098, 1, true), leg(-1, -0.24, 0), leg(1, -0.24, 3.1), leg(-1, 0.2, 3.1), leg(1, 0.2, 0), T("tan", 0, 0.46, -0.32, 0.035, tail, 0.7, -0.5, 0.018),
  ], [x * squeeze, 0, z], turned(face), (name) => INKS[name]);
};
