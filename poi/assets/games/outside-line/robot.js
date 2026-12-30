// Players made of numbers. One sees the building late by its reaction, looks a few seconds ahead by trying things on a copy,
// and may or may not allow for the wire.

import { ask, beginHome, typistStep, youStep } from "./home.js";
import { begin, hold, order, step } from "./sim.js";

const EVERY = 12;
const HOME_STEP = { walks: youStep, types: typistStep };

const worth = (state, was) => {
  const { pia } = state;
  let score = 0;
  if (state.over === "caught" || state.over === "traced") score -= 2000;
  if (state.over === "out") score += 100;
  score -= (was.pia.excuses - pia.excuses) * 260 + (pia.cross - was.pia.cross) * 45;
  score -= state.trace.at / 60 + state.sent * 1.5;
  // The way that's left, with a floor as so many steps.
  let left = 0, { floor, x } = pia;
  for (const next of state.path.slice(pia.leg)) {
    left += next.floor === floor ? Math.abs(next.x - x) : 5;
    if (next.what === "work") left += 7;
    ({ floor, x } = next);
  }
  if (pia.does === "work") left += pia.left / 25;
  if (pia.does === "stairs") left += pia.left / 25;
  return score - left * 2.2;
};

/**
 * `reaction` is in milliseconds and `far` is how many seconds it thinks ahead beyond the wire. One that doesn't lead orders
 * a door when Pia is standing at it, and expects every order to work at once.
 */
export const robot = ({ reaction = 250, far = 6.5, leads = true, seed = 1 } = {}) => {
  const later = [];
  let dice = seed;
  return (state) => {
    while (later.length && later[0].at <= state.tick) later.shift().act();
    // A hand that's already on its way isn't given something else to do.
    if (later.length || state.tick % EVERY || state.over) return;
    const { pia } = state;
    const options = [["nothing"]];
    if (pia.held) options.push(["go"]); else if (pia.does === "walk") options.push(["hold", 60], ["hold", 150]);
    for (const [letter, all] of [["d", state.doors], ["p", state.phones], ["l", state.lights]]) {
      all.forEach((it, at) => {
        const name = `${letter}${at + 1}`;
        const isBusy = it.open > 60 || it.dark || it.ring || it.calls >= it.most || state.orders.some((one) => one.name === name);
        const isNear = it.floor === pia.floor || state.path[pia.leg + 1]?.floor === it.floor;
        const isLate = leads || letter !== "d" || (isNear && Math.abs(it.x - pia.x) < 1.5);
        if (!isBusy && isNear && isLate) options.push(["order", name]);
      });
    }
    const horizon = Math.round((far * 60) + state.lag);
    let best, most = -Infinity;
    for (const option of options) {
      let score = 0;
      for (let sample = 0; sample < 2; sample += 1) {
        const then = structuredClone(state);
        then.events.length = 0;
        dice += 1;
        then.dice = (dice * 2654435761) >>> 0;
        let until = pia.held && option[0] === "nothing" ? 45 : -1;
        if (option[0] === "go") hold(then, false);
        if (option[0] === "hold") { hold(then, true); [, until] = option; }
        if (option[0] === "order") {
          order(then, option[1]);
          // Somebody who doesn't think of the wire expects it at once.
          if (!leads) then.orders.at(-1).from -= then.lag - 1;
        }
        for (let many = 0; many < horizon && !then.over; many += 1) {
          if (many === until) hold(then, false);
          step(then);
        }
        score += worth(then, state);
      }
      if (option[0] !== "nothing") score -= 3;
      if (score > most) { most = score; best = option; }
    }
    const does = { go: () => hold(state, false), hold: () => hold(state, true), order: () => order(state, best[1]), nothing() {} }[best[0]];
    if (best[0] !== "nothing") later.push({ at: state.tick + Math.round(reaction * 0.06), act: does });
  };
};

/** Plays a job to its end. */
export const play = (job, hops, seed, player) => {
  const state = begin(job, hops, seed);
  while (!state.over && state.tick < 60 * 240) { player(state); step(state); state.events.length = 0; }
  return state;
};

/** Somebody on the last night, who knows that Pia is slow and looks ahead for whoever's coming. */
export const homeRobot = ({ seed = 1 } = {}) => {
  let dice = seed;
  const value = (state) => {
    if (state.over === "out") return 1000;
    if (state.over) return -1000;
    const { pia, path } = state;
    let left = 0, { floor, x } = pia;
    for (const next of path.slice(pia.leg)) { left += next.floor === floor ? Math.abs(next.x - x) : 5; ({ floor, x } = next); }
    return -left * 2 + pia.excuses * 45 - state.sent * 0.5 - (pia.does === "stairs" ? pia.left / 25 : 0);
  };
  return (state) => {
    if (state.over || state.tick % 15) return;
    let best, most = -Infinity;
    const legs = [1, 0, -1], shouts = [undefined, "d", "p", "l"];
    for (const wish of legs) {
      for (const kind of shouts) {
        if (kind && (state.typist.asked.length || state.typist.keys.length)) continue;
        for (const later of [0, 100, 220]) {
          if (wish === 1 && later) continue;
          dice += 1;
          const then = structuredClone(state);
          then.events.length = 0;
          then.dice = (dice * 2654435761) >>> 0;
          then.wish = wish;
          if (kind) ask(then, kind);
          for (let many = 0; many < 420 && !then.over; many += 1) {
            if (later && many === later) then.wish = 1;
            if (!then.wish && then.pia.does === "walk" && wish === 1) then.wish = 1;
            step(then, HOME_STEP);
          }
          const score = value(then) - (kind ? 2 : 0);
          if (score > most) { most = score; best = [wish, kind]; }
        }
      }
    }
    [state.wish] = best;
    if (best[1]) ask(state, best[1]);
  };
};
export const playHome = (job, hops, seed, player) => {
  const state = beginHome(job, hops, seed);
  while (!state.over && state.tick < 60 * 240) { player(state); step(state, HOME_STEP); state.events.length = 0; }
  return state;
};
