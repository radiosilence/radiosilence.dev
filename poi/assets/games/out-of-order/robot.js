// Players that aren't people. They act through the same few controls as a person does.

/** Listeners. Each is asked every step which wire it wants: "a", "b", or undefined to stay as it is. */
export const EARS = {
  /** Never moves. */
  stay: () => () => "a",
  /** Follows whoever is talking, once it has noticed: `late` is how long that takes, in steps. */
  chase: (late = 18) => {
    let seen = [];
    return ({ call, now }) => {
      const line = call.lines.findLast(({ from, to }) => from <= now && now <= to);
      seen.push(line?.side);
      if (seen.length > late) return seen.shift();
      return undefined;
    };
  },
  /** Looks along the wires at what is coming, and leaves one early for the start of the next. */
  ahead: () => ({ call, now }) => {
    const next = call.lines.find((line) => line.to > now + 12 && line.from < now + 60);
    return next?.side;
  },
  /** Knows the call, and lets only some of it through: what gives away one of `wants`, and none of what gives away `shuns`. */
  editor: (wants, shuns = []) => ({ call, now }) => {
    const next = call.lines.find((line) => line.to > now && line.from < now + 50 && line.tags.some((tag) => wants.includes(tag) || shuns.includes(tag)));
    if (!next) return null;
    return next.tags.some((tag) => shuns.includes(tag)) ? null : next.side;
  },
};

/** Presses for a wire until the clip has been told to go there. */
const reach = (wire, want) => (want === undefined || want === wire.want ? {} : want === null ? { off: true } : want === "a" ? { up: true } : { down: true });

/** Goes about at random, taking whatever two phones it comes to, and tries every kind of thing. `dice` is its whim. */
export const wanderer = ({ dice, ear = EARS.ahead(), rings = 0.5, takes = 0.4 }) => {
  let goal = null, plan = null, call = null, until = 0, wait = 0;
  return (game) => {
    const { s } = game;
    if (wait > 0) { wait -= 1; return {}; }
    if (s.mode === "card" || s.mode === "say") { wait = 2; return { pressed: { use: true } }; }
    if (["cabinet", "van", "ring"].includes(s.mode)) {
      const live = s.menu.filter(({ isLive }) => isLive);
      const some = live.length ? live : s.menu.filter(({ isOff }) => !isOff);
      const home = s.menu.find(({ id }) => id === "home");
      wait = 1;
      if (home && dice() < 0.6) return { pick: "home" };
      return { pick: some[dice.below(some.length)].id };
    }
    if (s.mode === "wire") {
      if (s.wire.isOver) { wait = 2; return { pressed: { use: true } }; }
      if (call !== s.wire) { call = s.wire; until = dice() < rings ? 60 + dice.below(900) : Infinity; }
      if (!s.wire.guest && s.wire.now > until) { until = s.wire.now + 500; return { pressed: { ring: true } }; }
      return { pressed: reach(s.wire, ear(s.wire)) };
    }
    if (goal === null) {
      const all = game.spots().filter(({ kind }) => !["bolts", "thing"].includes(kind) || dice() < 0.2);
      const isDone = s.tonight.length === 2;
      const cabinet = all.find(({ kind }) => kind === "cabinet");
      const spot = isDone || (cabinet && !game.calls().length) || dice() < 0.3 ? all[dice.below(all.length)] : cabinet ?? all[dice.below(all.length)];
      goal = spot.x;
      plan = spot.kind === "phone" ? { left: dice() < takes ? 400 : 60 + dice.below(120) } : { left: spot.kind === "van" || spot.kind === "cabinet" ? 1 : 20 };
    }
    if (Math.abs(goal - s.x) > 2) return { goto: goal };
    plan.left -= 1;
    if (plan.left < 0) { goal = null; wait = 2; return {}; }
    return { use: true, pressed: { use: true } };
  };
};
