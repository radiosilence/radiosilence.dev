// A player made of a delay. It sees what is on the screen as it was `react` milliseconds ago, moves its hand no faster than
// a hand moves, and misses a little. Now and then it is looking somewhere else, which is `lapses`. `reads` is whether it can tell a gun from a hairdryer, or only waits for the yellow.
// One that `hides` gets behind the door whenever somebody is about to fire, and does its shooting in between.

import { DOOR, HALF, LENS, needs, ray, seen } from "./sim.js";

const steps = (ms) => Math.round((ms * 60) / 1000);

export const robot = ({ react, reads = true, ducks = true, holds = true, hides = false, lapses = 0.08, dice }) => {
  const lens = LENS(16 / 9);
  const known = new Map();
  let aim = [0, 0], now = 0, busy = 0, plan, hiding = 0;

  const look = (w) => {
    const inMirror = w.gap < 0.05;
    const all = inMirror ? w.riders : w.cast;
    const facts = [];
    // What got in by itself is worth a bag: it is behind you, where the doors show it.
    if (inMirror && w.stow && w.stow.kind !== "pigeon" && w.stow.t > 20 && w.stow.now.length) {
      const [first] = w.stow.now, [x, y, z] = first.is ?? first.ends;
      facts.push({ who: w.stow, at: seen(w.cam, lens, [x, y, 2 * DOOR - z]), wide: 0.03, wind: 0, isRider: true });
    }
    // On the roof there are two of them, and whoever has been watching their passengers knows which.
    const pair = w.next?.isTop && !inMirror && all.filter((is) => is.holds === "pistol");
    for (const who of pair ? pair.filter((is) => (reads ? is.isDanger : is === pair[0])) : all) {
      if (who.holds !== "pistol" || who.isDone) continue;
      const gun = w.shape(who).filter((is) => is.zone === "thing");
      const [x, y, z] = gun[0].is, at = seen(w.cam, lens, inMirror ? [x, y, 2 * DOOR - z] : [x, y, z]);
      const across = w.cam[0] + ((x - w.cam[0]) * (DOOR - w.cam[2])) / (z - w.cam[2]);
      if (!inMirror && Math.abs(across) > w.gap * HALF) continue;
      if (Math.abs(at[0]) > 1 || (w.light < 0.5 && !who.wind && !known.has(who))) continue;
      const wide = (who.holds === "pistol" ? 0.12 : 0.1) / (((inMirror ? 2 * DOOR - z : z) - w.cam[2]) * lens.wide);
      facts.push({ who, at, wide, wind: who.wind, isMine: who.target === "you", isRider: inMirror });
    }
    return facts;
  };

  return (w) => {
    now += 1;
    const facts = look(w), here = new Set(facts.map(({ who }) => who));
    // Behind the door it remembers who it saw.
    if (w.duck < 0.2) for (const who of known.keys()) if (!here.has(who)) known.delete(who);
    for (const fact of facts) {
      const was = known.get(fact.who) ?? { sees: now + (dice() < lapses ? 36 : 0) };
      // Telling one thing from another takes longer than noticing something yellow.
      if (fact.wind && !was.glints) was.glints = Math.max(now, was.sees);
      if (!fact.wind) was.glints = undefined;
      const readAt = reads ? was.sees + steps(react * 1.5 + 60) : Infinity, glintAt = was.glints ? was.glints + steps(react) : Infinity;
      known.set(fact.who, { ...was, ...fact, isKnown: now >= Math.min(readAt, glintAt) });
    }
    const out = { duck: false, hold: false };
    if (holds && w.phase === "closing" && w.runners.some((is) => is.isOut) && w.hits < 3) out.hold = true;
    const due = [...known.values()].filter((is) => is.isKnown).sort((a, b) => b.wind - a.wind);
    if (hides && w.phase !== "ride" && (w.duck > 0.5 ? w.cast.some((is) => is.wind > 0) : due.some((is) => is.isMine && is.glints))) hiding = Math.max(hiding, 2);
    // Behind the door the hand goes to where the next one was.
    if (hiding > 0) {
      hiding -= 1;
      if (!hiding && due[0]) aim = due[0].at.map((is) => is + (dice() - 0.5) * 0.24);
      return Object.assign(out, { duck: true, shot: (plan = undefined) });
    }
    // Two at once, both nearly there: get behind the door.
    if (ducks && w.phase !== "ride" && w.duck < 0.2) {
      const close = due.filter((is) => is.isMine && is.glints);
      const long = needs(w.floor);
      if (close.length && close[0].wind + 10 > long - (plan ? busy : 14) && close[0].wind < long - 5) { hiding = Math.max(22, long - close.at(-1).wind + 8); out.duck = true; return out; }
    }
    // Somebody is about to fire, and it isn't who the hand was going to.
    if (plan && due[0] && due[0].who !== plan.who && due[0].glints && !known.get(plan.who)?.glints) plan = undefined;
    if (plan && busy > 0) {
      busy -= 1;
      if (busy > 0) return out;
      const one = known.get(plan.who);
      plan = undefined;
      if (!one) return out;
      const off = () => (dice() + dice() + dice() - 1.5) * 0.8;
      aim = [one.at[0] + off() * one.wide, one.at[1] + off() * one.wide];
      out.shot = ray(w.cam, lens, ...aim);
      busy = -10;
      return out;
    }
    if (busy < 0) { busy += 1; return out; }
    busy = 0;
    const next = due[0];
    if (!next || w.duck > 0.2) return out;
    const far = Math.hypot(next.at[0] - aim[0], (next.at[1] - aim[1]) / 1.78);
    plan = next;
    busy = steps(110 + 105 * Math.log2(1 + far / next.wide));
    return out;
  };
};
