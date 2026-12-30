import { rooms } from "./market.js";

const delay = 90;
const speed = 3;
const turn = 15;
const contact = 24 + 10;
// A guard and the porter meet when they are nearer than this.
const clash = 21;
// A guard counts his lamps down, one every `beat` steps, and then charges for `charge` more.
const beat = 8, charge = 15;
// Nearly all the way round. The last few degrees can't be judged by eye.
const lap = Math.PI * 2 * 11 / 12;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const near = (p, box, margin = 0) =>
  p.x >= box.x - margin && p.x <= box.x + box.w + margin &&
  p.y >= box.y - margin && p.y <= box.y + box.h + margin;
/** The drum of a winch is in the way, like a crate. */
const drum = ({ x, y }) => ({ x: x - 10, y: y - 10, w: 20, h: 20 });
export const begin = (index) => {
  const room = rooms[index];
  return {
    room, index, time: 0, bell: room.bell, tickets: room.tickets, player: room.start, porter: room.start, path: [],
    guards: room.pins.map((at) => ({ ...at, age: -1, gone: false })),
    ice: room.ice, tray: room.tray && { ...room.tray }, winch: room.winch, gate: room.gate,
    solid: [...room.walls, ...(room.winch ? [drum(room.winch), room.gate] : [])], sweep: 0, pulled: 0, hits: [],
    lost: "", won: false, returns: 0, notice: "", until: 0, trod: [room.start],
  };
};

export const open = (s) => !s.bell && !s.tickets && !s.ice && !s.tray && !s.winch && s.guards.every((g) => g.gone);
/** Whether somebody is in the lift. Its floor ends 35 from the middle, and a body on the edge is drawn over it. */
export const atDoor = (s, p) => p.x >= 562 && Math.abs(p.y - s.room.exit) <= 45;
export const enemy = (g) => ({
  x: g.x, y: g.from + (g.y - g.from) * Math.min(1, Math.max(0, (g.age - g.lamps * beat) / charge)),
});
/** How many of a guard's lamps are still lit. */
export const lit = (g) => Math.max(0, g.lamps - Math.floor(Math.max(0, g.age) / beat));
/** How far a guard is through his countdown, from 0 to 1. */
export const ready = (g) => Math.min(1, Math.max(0, g.age) / (g.lamps * beat));
export const onLine = (s, p) => s.path.some((point) => distance(point, p) <= contact);

/** Whether the porter will come to harm at each point of `s.path`, if nothing is pulled before he gets there. */
export const doomed = (s) => {
  const wait = delay + 1 - s.path.length;
  return s.path.map((p, i) => Boolean(s.ice && near(p, s.ice, 10)) ||
    s.guards.some((g) => !g.gone && g.age >= 0 && distance(p, enemy({ ...g, age: g.age + wait + i })) < clash));
};

/** How far a line goes round the winch, from 0 to 1, and where on it the turn begins. */
export const wound = (line, winch) => {
  let angle = 0, least = 0, most = 0, atLeast = 0, atMost = 0, was;
  line.forEach((p, i) => {
    const now = Math.atan2(p.y - winch.y, p.x - winch.x);
    if (i) angle += Math.atan2(Math.sin(now - was), Math.cos(now - was));
    was = now;
    if (angle < least) [least, atLeast] = [angle, i];
    if (angle > most) [most, atMost] = [angle, i];
  });
  const start = Math.atan2(line[0].y - winch.y, line[0].x - winch.x);
  return { turn: Math.min(1, (most - least) / lap), at: Math.min(atLeast, atMost), from: start + least, to: start + most };
};

const tell = (s, message) => {
  s.notice = message;
  s.until = s.time + 72;
};
const walk = (s, dx, dy) => {
  const scale = speed / Math.max(1, Math.hypot(dx, dy));
  const free = (x, y) => x >= 25 && x <= 615 && y >= 63 && y <= 297 &&
    !s.solid.some((wall) => near({ x, y }, wall, 10));
  let { x, y } = s.player;
  if (free(x + dx * scale, y)) x += dx * scale;
  if (free(x, y + dy * scale)) y += dy * scale;
  s.player = { x, y };
  s.path.push(s.player);
  if (s.winch) s.trod.push(s.player);
  if (s.path.length > delay) s.porter = s.path.shift();
};

// Lock the contacts visible when Space goes down. A moving guard cannot escape a white ring.
const snag = (s, target, kind, guard) => {
  const at = s.trace.findLastIndex((p) => distance(p, target) <= contact);
  if (at >= 0) s.contacts.push({ at, kind, x: target.x, y: target.y, guard });
};

const pullLine = (s) => {
  if (!s.path.length || s.path.every((p) => !distance(p, s.porter))) {
    tell(s, "Move to lay a line first.");
    return;
  }
  s.trace = [s.porter, ...s.path];
  s.contacts = [];
  for (const guard of s.guards) {
    if (!guard.gone && guard.age >= 0) snag(s, enemy(guard), "guard", guard);
  }
  s.until = 0;
  if (s.room.linked && s.contacts.length === 1) {
    s.contacts.length = 0;
    tell(s, "Those two are tied. Get both white rings on one line.");
  }
  if (s.tickets) {
    const before = s.contacts.length;
    for (const ticket of s.tickets) snag(s, ticket, "slip");
    const found = s.contacts.slice(before);
    if (found.length && (found.length !== s.tickets.length || found.some((hit, i) => i && hit.at >= found[i - 1].at))) {
      s.contacts.length = before;
      tell(s, "All the slips in one pull. Walk from the highest to 1.");
    }
  }
  if (s.ice) snag(s, s.room.grip, "ice");
  if (s.tray) snag(s, s.tray, "tray");
  if (s.winch) {
    const { turn, at } = wound(s.trace, s.winch);
    if (turn === 1) s.contacts.push({ at, kind: "winch", ...s.winch });
    else if (turn > 0.4 && wound(s.trod, s.winch).turn === 1) {
      tell(s, "Go round closer. The porter had already walked off the start of your line.");
    } else if (turn > 0.65) tell(s, "Not quite. The line has to go all the way round the winch.");
  }
  s.sweep = turn;
  s.pulled = 0;
  s.returns += 1;
};

// Traverse the recorded corner rather than a straight line between the two people.
const sweep = (s) => {
  s.sweep -= 1;
  s.path.length = Math.floor((s.trace.length - 1) * s.sweep / turn);
  s.player = s.path.at(-1) ?? s.porter;
  for (const hit of s.contacts) {
    if (hit.time || hit.at < s.path.length) continue;
    hit.time = s.time;
    s.hits.push(hit);
    if (hit.guard) {
      hit.guard.gone = true;
      s.pulled += 1;
    }
    if (hit.kind === "slip") s.tickets = null;
    if (hit.kind === "ice") s.ice = null;
    if (hit.kind === "tray") s.dragging = true;
    if (hit.kind === "winch") {
      s.winch = s.gate = null;
      s.solid = [...s.room.walls, drum(s.room.winch)];
    }
  }
  if (s.dragging) Object.assign(s.tray, s.player);
  if (s.sweep) return;
  if (s.dragging) {
    if (near(s.porter, s.tray.pad)) {
      s.parked = s.porter;
      s.tray = null;
    } else {
      Object.assign(s.tray, s.tray.home);
      tell(s, "The trolley rolled back. Put gold on the marked pad.");
    }
    s.dragging = false;
  }
  if (!s.contacts.length && !s.until) {
    const early = s.guards.some((g) => !g.gone && g.age >= 0 && g.age < g.lamps * beat + charge);
    tell(s, early ? "Too soon. Wait for the white ring." : "Nothing caught on that line.");
  }
  if (open(s)) {
    if (!s.room.shutter) s.won = true;
    else s.closes ??= s.time + s.room.shutter;
  }
  for (const g of s.guards) if (!g.gone) g.age = -1;
  s.trod = [s.player];
};

export const step = (s, { dx = 0, dy = 0, pull = false }) => {
  if (s.won || s.lost) return;
  s.time += 1;
  if (pull && !s.sweep) pullLine(s);
  if (s.closes && s.time >= s.closes) {
    s.lost = atDoor(s, s.player) ? "The lift left. Give the porter time to catch up."
      : atDoor(s, s.porter) ? "The lift left. You have to be inside as well." : "The lift left. Both of you have to be inside.";
  }
  else if (s.sweep) sweep(s);
  else {
    walk(s, dx, dy);
    if (s.bell && distance(s.porter, s.bell) <= contact) {
      s.hits.push({ ...s.bell, time: s.time, kind: "bell" });
      s.bell = null;
      if (open(s)) {
        if (!s.room.shutter) s.won = true;
        else s.closes = s.time + s.room.shutter;
      }
    }
    for (const g of s.guards) if (!g.gone && g.age >= 0) g.age += 1;
    for (const g of s.guards) {
      if (g.gone) continue;
      if (g.age < 0 && distance(g, s.player) <= contact) g.age = 0;
      if (g.age < 0) continue;
      const foe = enemy(g);
      if (distance(s.player, foe) < 19) s.lost = "You were in the charge. Cross the ring and keep going.";
      else if (distance(s.porter, foe) < clash) s.lost = "The porter hit the guard. Pull before he gets to the red part of the line.";
    }
    if (s.ice && near(s.porter, s.ice, 10)) s.lost = "The porter slipped. Pull the blue ring before he gets there.";
    if (s.closes && atDoor(s, s.player) && atDoor(s, s.porter)) s.won = true;
  }
};
