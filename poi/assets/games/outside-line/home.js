// The last job, the other way round: the player walks, and Pia types. She looks for each key, sometimes finds the one
// beside it, and then the order still has to come down the wire.

import { RATE, RULES, begin, order, roll } from "./sim.js";

const seconds = (many) => Math.round(many * RATE);

export const beginHome = (job, hops, seed) => {
  const state = begin(job, hops, seed);
  // Somebody who owes the player a jar of jam has the man in the hall in conversation.
  if (job.friends?.widow) Object.assign(state.guards[2], { does: "talk", left: seconds(600), way: -1, x: 18 });
  return Object.assign(state, {
    isHome: true, wish: 0, friends: job.friends, isBand: false, hold: seconds(job.bus), typist: { asked: [], text: "", keys: [], left: 0 },
  });
};

/** Which way is on, where the player stands: 1 is to the right. */
export const onward = ({ path, pia }) => {
  for (let leg = Math.min(pia.leg, path.length - 1); leg > 0; leg -= 1) {
    if (path[leg].floor === path[leg - 1].floor) return Math.sign(path[leg].x - path[leg - 1].x);
  }
  return 1;
};
/** Walks to the right or the left, or stands still. */
export const go = (state, way) => { state.wish = way && way * onward(state); };
/** Does what the arrows say when that changes, since a landing or a button may have said something else meanwhile. `was` is what
 * they said a step ago, and the answer is what they say now. */
export const steer = (state, { held, pressed }, was) => {
  const isNew = pressed("left") || pressed("right");
  const way = isNew ? (pressed("left") ? -1 : 1) : held("left") && held("right") ? was : held("right") - held("left");
  if (isNew || way !== was) go(state, way);
  return way;
};

/** What somebody would mean by "door!", standing here. */
const meant = (state, kind) => {
  const { pia } = state, on = (all, letter) => all.map((it, at) => ({ ...it, name: `${letter}${at + 1}` })).filter((it) => it.floor === pia.floor);
  const near = (all) => all.sort((a, b) => Math.abs(a.x - pia.x) - Math.abs(b.x - pia.x))[0]?.name;
  if (kind === "d") {
    const doors = on(state.doors, "d");
    return near(doors.filter((door) => (door.x - pia.x) * pia.way > 0)) ?? near(doors);
  }
  if (kind === "p") return near(on(state.phones, "p").filter((phone) => phone.calls < phone.most));
  return near(on(state.lights, "l").map((light) => ({ ...light, x: (light.from + light.to) / 2 })));
};

/** Shouts for a door, a phone or the lights. She can remember one thing while she's typing another. */
export const ask = (state, kind) => {
  const name = meant(state, kind), { typist } = state;
  if (state.over || !name) { state.events.push(["nothing"]); return false; }
  if (typist.asked.length + (typist.keys.length ? 1 : 0) >= 2) { state.events.push(["busy"]); return false; }
  typist.asked.push(name);
  state.events.push(["asked", name]);
  return true;
};

const hunt = (state, name) => {
  const [letter, number] = name, wrong = String(Number(number) + 1);
  if (roll(state) < 0.25) return [letter, wrong, "<", number, "!"];
  if (roll(state) < 0.15) return [letter, letter, "<", number, "!"];
  return [letter, number, "!"];
};
const look = (state) => Math.round((0.28 + roll(state) * 0.42) * RATE);

export const typistStep = (state) => {
  const { typist } = state;
  if (!typist.keys.length) {
    if (!typist.asked.length) return;
    typist.text = "";
    typist.keys = hunt(state, typist.asked.shift());
    typist.left = look(state);
    return;
  }
  typist.left -= 1;
  if (typist.left > 0) return;
  const key = typist.keys.shift();
  if (key === "<") { typist.text = typist.text.slice(0, -1); state.events.push(["slip"]); } else if (key === "!") {
    order(state, typist.text);
    typist.text = "";
  } else typist.text += key;
  state.events.push(["key", key]);
  typist.left = look(state);
};

/** The player's own legs, along the way out and back again. No picks: a shut door is a shut door. */
export const youStep = (state) => {
  const { pia, path, wish } = state;
  if (pia.does === "talk") { pia.left -= 1; if (pia.left <= 0) pia.does = "walk"; return; }
  if (pia.does === "stairs") {
    pia.left -= 1;
    if (pia.left > 0) return;
    Object.assign(pia, { floor: pia.to, leg: pia.next, does: "walk" });
    // The next flight starts the other way, so whoever holds a key down stops on the landing.
    state.wish = 0;
    if (state.friends?.band && pia.floor === 1 && !state.isBand) {
      state.isBand = true;
      state.events.push(["band"]);
      // The whole school is under the window, and nobody can look at anything else.
      for (const guard of state.guards) if (guard.floor === 1) Object.assign(guard, { does: "talk", left: seconds(11) });
    }
    return;
  }
  pia.held = !wish;
  pia.does = "walk";
  if (!wish) return;
  if (pia.leg >= path.length) { state.over = "out"; state.events.push(["out"]); return; }
  const next = path[wish > 0 ? pia.leg : pia.leg - 1];
  if (!next) return;
  if (next.floor !== pia.floor) {
    state.events.push(["stairs"]);
    Object.assign(pia, { does: "stairs", left: RULES.stairs, to: next.floor, next: pia.leg + wish });
    return;
  }
  const way = Math.sign(next.x - pia.x) || pia.way;
  pia.way = way;
  if (state.doors.some((door) => door.floor === pia.floor && !door.open && (door.x - pia.x) * way > 0 && Math.abs(door.x - pia.x) < 0.7)) {
    pia.does = "wait";
    return;
  }
  pia.x += way * Math.min(RULES.walk / RATE, Math.abs(next.x - pia.x));
  if (Math.abs(pia.x - next.x) < 0.001 && !(wish < 0 && pia.leg === 1)) pia.leg += wish;
};
