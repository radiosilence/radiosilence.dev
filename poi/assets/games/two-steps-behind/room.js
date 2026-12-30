const delay = 90;
const speed = 3;
const turn = 15;
const contact = 24 + 10;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const near = (p, box, margin = 0) =>
  p.x >= box.x - margin && p.x <= box.x + box.w + margin &&
  p.y >= box.y - margin && p.y <= box.y + box.h + margin;
const box = (x, y, w, h) => ({ x, y, w, h });
const pin = (x, y, from, wait = 24) => ({ x, y, from, wait });
const tray = (x, y, pad) => ({ x, y, pad, home: { x, y } });

export const rooms = [
  {
    name: "The scales", start: { x: 58, y: 107 }, exit: 237,
    pins: [pin(298, 179, 64)],
    walls: [box(313, 52, 53, 138), box(160, 157, 75, 151)],
  },
  {
    name: "Thin ice", start: { x: 58, y: 234 }, exit: 115,
    ice: box(219, 186, 60, 95), grip: { x: 249, y: 234 },
    walls: [box(210, 52, 78, 134), box(210, 281, 78, 27), box(393, 156, 42, 152)],
    pins: [pin(320, 230, 66, 13)],
  },
  {
    name: "Counterweight", start: { x: 58, y: 127 }, exit: 235,
    tray: tray(308, 127, box(113, 90, 94, 74)),
    walls: [box(370, 52, 36, 137)],
    pins: [pin(323, 205, 67, 5)],
  },
  {
    name: "Hairpin", start: { x: 58, y: 144 }, exit: 217,
    pins: [pin(290, 144, 64), pin(290, 217, 296, 9)], linked: true,
    walls: [box(14, 164, 283, 32)],
  },
  {
    name: "The freight lift", start: { x: 58, y: 235 }, exit: 120,
    ice: box(180, 190, 64, 94), grip: { x: 212, y: 235 },
    walls: [box(170, 52, 84, 138), box(170, 284, 84, 24), box(353, 155, 36, 50)],
    pins: [pin(333, 226, 296), pin(390, 135, 64, 8)], shutter: 300,
  },
];

export const begin = (index) => {
  const room = rooms[index];
  return {
    room, index, time: 0, player: room.start, porter: room.start, path: [],
    guards: room.pins.map((at) => ({ ...at, age: -1, gone: false })),
    ice: room.ice, tray: room.tray && { ...room.tray }, sweep: 0, pulled: 0, hits: [],
    lost: "", won: false, returns: 0, notice: "", until: 0,
  };
};

export const open = (s) => !s.ice && !s.tray && s.guards.every((g) => g.gone);
export const atDoor = (s, p) => p.x >= 562 && Math.abs(p.y - s.room.exit) <= 35;
export const enemy = (g) => ({
  x: g.x, y: g.from + (g.y - g.from) * Math.min(1, Math.max(0, (g.age - g.wait) / 15)),
});
export const onLine = (s, p) => s.path.some((point) => distance(point, p) <= contact);

const tell = (s, message) => {
  s.notice = message;
  s.until = s.time + 72;
};
const walk = (s, dx, dy) => {
  const scale = speed / Math.max(1, Math.hypot(dx, dy));
  const free = (x, y) => x >= 25 && x <= 615 && y >= 63 && y <= 297 &&
    !s.room.walls.some((wall) => near({ x, y }, wall, 10));
  let { x, y } = s.player;
  if (free(x + dx * scale, y)) x += dx * scale;
  if (free(x, y + dy * scale)) y += dy * scale;
  s.player = { x, y };
  s.path.push(s.player);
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
  if (s.room.linked && s.contacts.length !== 2) {
    tell(s, "Those two are tied. Get both white rings on one line.");
    return;
  }
  if (s.ice) snag(s, s.room.grip, "ice");
  if (s.tray) snag(s, s.tray, "tray");
  s.sweep = turn;
  s.pulled = 0;
  s.returns += 1;
  s.until = 0;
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
    if (hit.kind === "ice") s.ice = null;
    if (hit.kind === "tray") s.dragging = true;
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
  if (!s.contacts.length) {
    tell(s, "Too soon. Wait for the white ring around the guard.");
  }
  if (open(s)) {
    if (!s.room.shutter) s.won = true;
    else s.closes ??= s.time + s.room.shutter;
  }
  for (const g of s.guards) if (!g.gone) g.age = -1;
};

export const step = (s, { dx = 0, dy = 0, pull = false }) => {
  if (s.won || s.lost) return;
  s.time += 1;
  if (pull && !s.sweep) pullLine(s);
  if (s.closes && s.time >= s.closes) s.lost = "The lift left. Give the porter time to catch up.";
  else if (s.sweep) sweep(s);
  else {
    walk(s, dx, dy);
    for (const g of s.guards) if (!g.gone && g.age >= 0) g.age += 1;
    for (const g of s.guards) {
      if (g.gone) continue;
      if (g.age < 0 && distance(g, s.player) <= contact) g.age = 0;
      if (g.age < 0) continue;
      const foe = enemy(g);
      if (distance(s.player, foe) < 19) s.lost = "You were in the charge. Cross the ring and keep going.";
      else if (distance(s.porter, foe) < 21) s.lost = "The porter hit the guard. Press Space before they meet.";
    }
    if (s.ice && near(s.porter, s.ice, 10)) s.lost = "The porter slipped. Pull the blue ring before he arrives.";
    if (s.closes && atDoor(s, s.player) && atDoor(s, s.porter)) s.won = true;
  }
};
