// A job, as numbers. Nothing here draws or listens, so that it can be played by a program and copied to look ahead.
//
// Pia walks a route that she was given beforehand. Orders reach the building late, by as much as the wire is long. The
// trace comes the other way along the same wire, and gains on every order that it meets. An order leaves the player's name
// on each machine that it goes through, and one kind of order goes only as far as a machine, to wipe it.

export const RATE = 60;
const seconds = (many) => Math.round(many * RATE);

export const RULES = {
  walk: 2.4, laden: 1.55, stroll: 1.5, hurry: 2.7, stairs: seconds(2), work: seconds(3),
  open: seconds(3), dark: seconds(5), ring: seconds(8), talk: seconds(4.5), calls: 2,
  sight: 13, close: 1.4, notice: seconds(0.55), excuse: seconds(2.6), fooled: seconds(5),
  wait: seconds(0.9), pick: seconds(5), heard: 16, gain: seconds(2), nook: 1.1,
  // How long she'll stand still in the open, what each lock that she picks takes off that, and how slowly it comes back.
  patience: seconds(2.5), sour: seconds(0.5), rest: 4,
};

/** The end of the wire that's always there: from the last machine to the building. */
export const LAST = { id: "line", lag: 0.2, hold: 18 };

export const roll = (state) => {
  state.dice = (state.dice + 0x6d2b79f5) >>> 0;
  let mixed = Math.imul(state.dice ^ (state.dice >>> 15), state.dice | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
};
const between = (state, low, high) => low + roll(state) * (high - low);

export const begin = (job, hops, seed, { head = 0 } = {}) => {
  const wire = [...hops, LAST].map(({ id, lag, hold, isStubborn = false }) => ({ id, lag: seconds(lag), hold: seconds(hold), isStubborn }));
  const [[floor, x]] = job.path;
  return {
    tick: 0, dice: seed >>> 0, over: null, events: [],
    wire, lag: wire.reduce((sum, hop) => sum + hop.lag, 0), hold: wire.reduce((sum, hop) => sum + hop.hold, 0),
    trace: { is: false, at: 0, head }, orders: [], sent: 0, last: 0, names: wire.map(() => false),
    doors: job.doors.map(([on, at]) => ({ floor: on, x: at, open: 0 })),
    phones: job.phones.map(([on, at, pocket = -1, most = RULES.calls]) => ({ floor: on, x: at, ring: 0, calls: 0, by: -1, pocket, most })),
    lights: job.lights.map(([on, from, to]) => ({ floor: on, from, to, dark: 0 })),
    nooks: job.nooks.map(([on, at]) => ({ floor: on, x: at })),
    guards: job.guards.map(([on, from, to, at, way = 1]) => ({
      floor: on, from, to, x: at, way, does: "walk", left: 0, phone: -1, sees: 0, fooled: 0,
    })),
    path: job.path.map(([on, at, what]) => ({ floor: on, x: at, what })),
    // What she carries away can be too big to hurry with, or to get into a cupboard.
    isBig: Boolean(job.isBig),
    pia: { floor, x, way: 1, leg: 1, does: "walk", left: 0, held: false, excuses: 1, cross: 0, got: false, patience: RULES.patience },
  };
};

/** How far along the wire something is, counted in stretches from the player's end. */
export const orderAt = (state, order) => {
  let left = state.tick - order.from;
  for (const [at, hop] of state.wire.entries()) {
    if (left < hop.lag) return at + left / hop.lag;
    left -= hop.lag;
  }
  return state.wire.length;
};
export const traceAt = ({ wire, trace }) => {
  let left = trace.at;
  for (let at = wire.length - 1; at >= 0; at -= 1) {
    if (left < wire[at].hold) return at + 1 - left / wire[at].hold;
    left -= wire[at].hold;
  }
  return 0;
};

const lists = { d: "doors", p: "phones", l: "lights" };
export const find = (state, name) => state[lists[name[0]]]?.[Number(name.slice(1)) - 1];

const isMachine = (state, many) => many >= 1 && many < state.wire.length;
/** Whether the trace has read what a machine knows. */
export const isRead = (state, many) => state.trace.is && traceAt(state) <= many;

/** `d3`, `p1`, `l2`, `w1`: a door to open, a phone to ring, lights to put out, and a machine to wipe. */
export const order = (state, name) => {
  if (state.over || !(name[0] === "w" ? isMachine(state, Number(name.slice(1))) : find(state, name))) return false;
  state.last += 1;
  state.sent += 1;
  state.orders.push({ id: state.last, name, from: state.tick, met: false, past: 0 });
  state.events.push(["sent", name]);
  return true;
};
export const pull = (state, id = state.orders.at(-1)?.id) => {
  const at = state.orders.findIndex((one) => one.id === id);
  if (at < 0) return false;
  const [{ name }] = state.orders.splice(at, 1);
  state.events.push(["pulled", name]);
  return true;
};
export const hold = (state, is = !state.pia.held) => {
  if (state.over) return;
  if (is && !state.pia.held && state.pia.patience < seconds(0.4)) { state.events.push(["refused"]); return; }
  if (is !== state.pia.held) state.events.push([is ? "held" : "went"]);
  state.pia.held = is;
};

const land = (state, name) => {
  const it = find(state, name);
  state.trace.is = true;
  state.events.push(["landed", name]);
  if (name[0] === "d") it.open = RULES.open;
  if (name[0] === "l") it.dark = RULES.dark;
  if (name[0] !== "p") return;
  if (it.calls >= it.most) { state.events.push(["dead", name]); return; }
  it.calls += 1;
  // Whoever is on it already has more to say.
  const on = state.guards.find((guard) => guard.does === "talk" && state.phones[guard.phone] === it);
  if (on) on.left = RULES.talk; else it.ring = RULES.ring;
};

const shut = (state, floor, a, b) => state.doors.some((door) => (
  door.floor === floor && !door.open && door.x > Math.min(a, b) && door.x < Math.max(a, b)
));
export const isDark = (state, floor, x) => state.lights.some((light) => (
  light.dark > 0 && light.floor === floor && x >= light.from && x <= light.to
));
export const isLaden = ({ pia, isBig }) => isBig && pia.got;
const isBy = ({ pia, nooks, isBig }) => pia.does === "walk" && !(isBig && pia.got) && nooks.some((nook) => (
  nook.floor === pia.floor && Math.abs(nook.x - pia.x) <= RULES.nook
));
export const isHidden = (state) => state.pia.held && isBy(state);

/** How far a guard can see from where he's looking. */
export const reach = (state, guard) => {
  if (["talk", "idle"].includes(guard.does) || guard.fooled) return 0;
  const doors = state.doors.filter((door) => door.floor === guard.floor && !door.open && (door.x - guard.x) * guard.way > 0);
  return Math.min(RULES.sight, ...doors.map((door) => Math.abs(door.x - guard.x)));
};
const sees = (state, guard) => {
  const { pia } = state;
  if (pia.floor !== guard.floor || pia.does === "stairs" || pia.does === "talk" || isHidden(state)) return false;
  const away = (pia.x - guard.x) * guard.way;
  const far = isDark(state, pia.floor, pia.x) ? Math.min(RULES.close, reach(state, guard)) : reach(state, guard);
  return away > 0 && away <= far;
};

/** Walks towards `x`, through doors that he has a card for. Answers whether he's there. */
const guardTo = (state, guard, x, speed) => {
  const way = Math.sign(x - guard.x) || guard.way;
  guard.way = way;
  const next = guard.x + way * Math.min(speed / RATE, Math.abs(x - guard.x));
  for (const door of state.doors) {
    if (door.floor === guard.floor && (door.x - guard.x) * way >= 0 && Math.abs(door.x - guard.x) < 0.9) door.open = Math.max(door.open, 30);
  }
  guard.x = next;
  return Math.abs(guard.x - x) < 0.01;
};

const guardStep = (state, guard, index) => {
  if (guard.fooled) guard.fooled -= 1;
  if (guard.does === "excuse") {
    guard.left -= 1;
    if (guard.left > 0) return;
    // He believed her, so he turns his back.
    Object.assign(guard, { does: "walk", way: -guard.way, fooled: RULES.fooled });
    guard.aim = guard.way > 0 ? guard.to : guard.from;
    return;
  }
  const ringing = state.phones.findIndex((phone) => phone.ring > 0 && phone.by === index);
  if (ringing >= 0 && !["answer", "talk"].includes(guard.does)) Object.assign(guard, { does: "answer", phone: ringing, left: 24 });
  if (guard.does === "answer") {
    if (guard.left > 0) { guard.left -= 1; return; }
    const phone = state.phones[guard.phone];
    if (!phone.ring) { guard.does = "walk"; guard.aim = undefined; } else if (guardTo(state, guard, phone.x, RULES.hurry)) {
      phone.ring = 0;
      phone.by = -1;
      Object.assign(guard, { does: "talk", left: RULES.talk });
      state.events.push(["answered", index]);
    }
    return;
  }
  if (guard.does === "heard") {
    if (guard.left > 0) { guard.left -= 1; return; }
    if (guardTo(state, guard, guard.aim, RULES.stroll)) Object.assign(guard, { does: "wait", left: seconds(1.5) });
    return;
  }
  if (["talk", "wait", "idle"].includes(guard.does)) {
    guard.left -= 1;
    if (guard.left > 0) return;
    const was = guard.does;
    guard.does = "walk";
    if (was !== "wait") return;
    guard.aim = Math.abs(guard.x - guard.from) < Math.abs(guard.x - guard.to) ? guard.to : guard.from;
    return;
  }
  guard.aim ??= guard.way > 0 ? guard.to : guard.from;
  // Now and then he stops to look at something on the wall.
  if (roll(state) < 1 / seconds(14)) { Object.assign(guard, { does: "idle", left: seconds(between(state, 1.2, 2.4)) }); return; }
  if (guardTo(state, guard, guard.aim, RULES.stroll)) Object.assign(guard, { does: "wait", left: seconds(between(state, 0.8, 2.2)) });
};

const piaStep = (state) => {
  const { pia } = state;
  if (!pia.held) {
    const most = Math.max(seconds(0.8), RULES.patience - pia.cross * RULES.sour);
    if (state.tick % RULES.rest === 0) pia.patience = Math.min(most, pia.patience + 1);
  } else if (!isBy(state)) {
    pia.patience -= 1;
    if (pia.patience <= 0) { pia.held = false; state.events.push(["enough"]); }
  }
  if (pia.does === "talk") {
    pia.left -= 1;
    if (pia.left <= 0) pia.does = "walk";
    return;
  }
  if (pia.does === "stairs") {
    pia.left -= 1;
    if (pia.left > 0) return;
    pia.floor = state.path[pia.leg].floor;
    pia.leg += 1;
    pia.does = "walk";
  }
  if (pia.does === "work") {
    pia.left -= 1;
    if (pia.left > 0) return;
    Object.assign(pia, { does: "walk", got: true });
    state.events.push(["got"]);
  }
  if (pia.leg >= state.path.length) { state.over = "out"; state.events.push(["out"]); return; }
  if (pia.held) return;
  const next = state.path[pia.leg];
  if (next.floor !== pia.floor) {
    state.events.push(["stairs"]);
    Object.assign(pia, { does: "stairs", left: RULES.stairs });
    return;
  }
  const way = Math.sign(next.x - pia.x) || pia.way;
  pia.way = way;
  // Once she has her picks out she finishes, whatever the door does.
  const door = state.doors.find((one) => one.floor === pia.floor && (!one.open || pia.does === "pick") && (one.x - pia.x) * way > 0 && Math.abs(one.x - pia.x) < 0.7
    && (next.x - one.x) * way > 0);
  if (door) {
    if (pia.does !== "wait" && pia.does !== "pick") {
      Object.assign(pia, { does: "wait", left: RULES.wait });
      state.events.push(["waits"]);
    }
    pia.left -= 1;
    if (pia.left > 0) return;
    if (pia.does === "wait") {
      Object.assign(pia, { does: "pick", left: RULES.pick });
      state.events.push(["picks"]);
      for (const guard of state.guards) {
        if (guard.floor === pia.floor && Math.abs(guard.x - pia.x) < RULES.heard && ["walk", "wait", "idle"].includes(guard.does)) {
          Object.assign(guard, { does: "heard", aim: door.x - way * 0.8, left: seconds(0.8) });
        }
      }
      return;
    }
    pia.cross += 1;
    door.open = RULES.open;
    state.events.push(["picked"]);
  }
  pia.does = "walk";
  pia.x += way * Math.min((isLaden(state) ? RULES.laden : RULES.walk) / RATE, Math.abs(next.x - pia.x));
  if (Math.abs(pia.x - next.x) > 0.001) return;
  pia.leg += 1;
  if (next.what === "work") {
    Object.assign(pia, { does: "work", left: RULES.work });
    state.events.push(["works"]);
  }
};

const look = (state) => {
  const { pia } = state;
  for (const [index, guard] of state.guards.entries()) {
    guard.sees = sees(state, guard) ? guard.sees + 1 : Math.max(0, guard.sees - 2);
    if (guard.sees < RULES.notice) continue;
    guard.sees = 0;
    if (!pia.excuses) { state.over = "caught"; state.events.push(["caught", index]); return; }
    pia.excuses -= 1;
    Object.assign(pia, { does: "talk", left: RULES.excuse });
    Object.assign(guard, { does: "excuse", left: RULES.excuse });
    state.events.push(["excuse", index]);
    return;
  }
};

const wireStep = (state) => {
  const { trace } = state;
  // They already know where home is, so what runs out there is the time until the bus.
  if (state.isHome) trace.at += 1;
  else if (trace.is) {
    if (!trace.at) trace.at = trace.head * state.hold;
    trace.at += 1;
  }
  const from = traceAt(state);
  const landing = [], going = [];
  for (const one of state.orders) {
    const at = orderAt(state, one), end = one.name[0] === "w" ? Number(one.name.slice(1)) : state.wire.length;
    for (; one.past < Math.min(Math.floor(at), state.wire.length - 1); state.names[one.past] = true) one.past += 1;
    (at >= end ? landing : going).push(one);
    if (trace.is && !state.isHome && !one.met && at >= from) {
      one.met = true;
      trace.at += RULES.gain;
      state.events.push(["met", one.name]);
    }
  }
  state.orders = going;
  for (const { name } of landing) {
    const many = Number(name.slice(1));
    if (name[0] !== "w") land(state, name);
    else if (isRead(state, many)) state.events.push(["read", name]);
    else if (state.wire[many - 1].isStubborn) state.events.push(["stubborn", name]);
    else { state.names[many] = false; state.events.push(["wiped", name]); }
  }
  if (trace.at >= state.hold) { state.over = state.isHome ? "missed" : "traced"; state.events.push([state.over]); }
};

/** `walks` and `types` are there for the job in which somebody else does each of those. */
export const step = (state, { walks = piaStep, types } = {}) => {
  if (state.over) return;
  state.tick += 1;
  types?.(state);
  wireStep(state);
  for (const door of state.doors) {
    const isIn = Math.abs(state.pia.x - door.x) < 0.7 && state.pia.floor === door.floor;
    if (door.open && !(isIn && door.open === 1)) door.open -= 1;
  }
  for (const light of state.lights) if (light.dark) light.dark -= 1;
  for (const phone of state.phones) {
    if (phone.pocket >= 0) phone.x = state.guards[phone.pocket].x;
    if (!phone.ring) continue;
    // It rings for as long as somebody is on his way to it.
    if (phone.by >= 0) continue;
    phone.ring -= 1;
    if (!phone.ring) continue;
    // Whoever on that floor is nearest, and isn't busy.
    const near = state.guards.map((guard, index) => [Math.abs(guard.x - phone.x), index, guard])
      .filter(([, index, guard]) => guard.floor === phone.floor && (phone.pocket < 0 || phone.pocket === index) && !["talk", "answer", "excuse"].includes(guard.does));
    near.sort((a, b) => a[0] - b[0]);
    if (near.length) phone.by = near[0][1];
  }
  state.guards.forEach((guard, index) => guardStep(state, guard, index));
  walks(state);
  if (!state.over) look(state);
};

/** How many steps the rest of the way takes, when nothing is in it. */
export const wayLeft = (state) => {
  const { path, pia } = state;
  let left = 0, { floor, x } = pia;
  for (const next of path.slice(pia.leg)) {
    left += next.floor === floor ? (Math.abs(next.x - x) / (state.isBig && (pia.got || next.what !== "work") ? RULES.laden : RULES.walk)) * RATE : RULES.stairs;
    if (next.what === "work") left += RULES.work;
    ({ floor, x } = next);
  }
  return left;
};

/** Where Pia is in each of the next steps, if nothing more is said to her. */
export const ahead = (state, steps) => {
  const then = structuredClone(state), at = [];
  for (let many = 0; many < steps && !then.over; many += 1) {
    step(then);
    then.events.length = 0;
    at.push({ floor: then.pia.floor, x: then.pia.x, does: then.pia.does, left: then.pia.left });
  }
  return at;
};
