import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../shared/loop.js";
import { boxes } from "./people.js";
import { robot } from "./robot.js";
import { chord, key, players, score } from "./music.js";
import { HABITS, meetNumber } from "./number.js";
import { SCENES } from "./scenes.js";
import { BAGS, DOOR, HALF, HITS, LANDINGS, LEAST, STAND, TOP, run } from "./sim.js";
import { meet } from "./solid.js";

const climb = ({ seed, floor = 1, isNew = true, watch, ...how }) => {
  // The building goes on past where the page stops, or everybody good would seem to be the same.
  const { w, step } = run({ dice: dice(seed), floor, isNew, top: 60 });
  const player = robot({ dice: dice(seed + 1000), ...how });
  for (let many = 0; many < 60 * 420 && w.phase !== "over" && w.phase !== "won"; many += 1) {
    step(player(w));
    watch?.(w);
    w.events.length = 0;
  }
  return w;
};
const middle = (all) => all.sort((a, b) => a - b)[all.length >> 1];
const seeds = (many) => Array.from({ length: many }, (_, at) => at + 1);

/** Whether the end of a gun is in plain view, worked out from the boxes that are drawn and not from the rules. */
const isPlain = (w, who) => {
  const { muzzle } = w.shape(who);
  if (!muzzle) return false;
  const across = w.cam[0] + ((muzzle[0] - w.cam[0]) * (DOOR - w.cam[2])) / (muzzle[2] - w.cam[2]);
  if (Math.abs(across) > w.gap * HALF * w.squeeze) return false;
  const way = muzzle.map((is, side) => is - w.cam[side]);
  const isHidden = (is) => meet(w.cam, way, is) < 0.94;
  return !w.props.some((prop) => !prop.isShow && prop.now.some(isHidden)) && !w.cast.some((one) => one !== who && w.shape(one).some(isHidden));
};

test("nobody fires until their gun has been in plain view for 700 ms, on any floor and in any scene", () => {
  let shots = 0;
  for (const name of Object.keys(SCENES)) {
    for (const floor of [SCENES[name].from, TOP - 1]) {
      for (const seed of [1, 2]) for (const squeeze of [1, 0.78]) {
        const { w, step } = run({ dice: dice(seed), floor, scene: { name, isTrue: true } });
        w.squeeze = squeeze;
        const plain = new Map();
        for (let many = 0; many < 400 && w.phase !== "over" && w.floor === floor && w.past.length < 2; many += 1) {
          step();
          for (const who of w.cast) if (who.holds === "pistol") plain.set(who, (plain.get(who) ?? 0) + isPlain(w, who));
          for (const { what, who } of w.events) if (what === "bang") {
            shots += 1;
            assert.ok(plain.get(who) >= LEAST, `${name} on ${floor}: fired after ${plain.get(who)} steps in view`);
            plain.set(who, 0);
          }
          w.events.length = 0;
        }
      }
    }
  }
  assert.ok(shots > 100, `${shots} shots`);
});

test("everybody with a gun gets to use it on somebody who does nothing, so that no gun is out of sight", () => {
  for (const name of Object.keys(SCENES)) {
    for (const floor of [Math.max(1, SCENES[name].from), TOP]) {
      for (const seed of [1, 2, 3, 4]) for (const squeeze of [1, 0.78]) {
        const { w, step } = run({ dice: dice(seed), floor, scene: { name, isTrue: true } });
        w.squeeze = squeeze;
        const fired = new Set();
        let armed;
        for (let many = 0; many < 200 && w.phase === "ride"; many += 1) step();
        armed = w.cast.filter((who) => who.holds === "pistol" || who.draws);
        for (let many = 0; many < 900 && w.phase !== "ride"; many += 1) {
          w.hits = 0;
          step();
          for (const { what, who } of w.events) if (what === "bang") fired.add(who);
          w.events.length = 0;
        }
        for (const who of armed) assert.ok(fired.has(who) || who.isHurt, `${name} on ${floor}, seed ${seed}, ${squeeze} wide: one of ${armed.length} never fired`);
      }
    }
  }
});

test("somebody quicker gets further, and so does somebody who can tell a gun from a hairdryer", () => {
  // How far, and how many hits for every ten floors: the best of them would go on past the top of any building.
  const goes = (how) => {
    let hits = 0, floors = 0;
    const far = middle(seeds(13).map((seed) => { const { floor } = climb({ seed, ...how, watch: (w) => { hits += w.events.filter((is) => is.what === "hit").length; } }); floors += floor; return floor; }));
    return { far, hits: (hits / floors) * 10 };
  };
  const [quick, usual, slow, waits] = [{ react: 250 }, { react: 400 }, { react: 600 }, { react: 400, reads: false }].map(goes);
  assert.ok(usual.hits >= quick.hits * 1.15 && slow.hits >= usual.hits * 1.15, `hits ${quick.hits}, ${usual.hits} and ${slow.hits}`);
  assert.ok(quick.far >= usual.far && usual.far >= slow.far + 6, `floors ${quick.far}, ${usual.far} and ${slow.far}`);
  assert.ok(usual.far >= waits.far + 6, "reading is worth nothing");
  assert.ok(slow.far >= 6, `a slow player sees only ${slow.far} floors`);
});

test("every scene can be cleared without a hit, on the highest floor too, by somebody who isn't quick", () => {
  for (const name of Object.keys(SCENES)) {
    for (const isTrue of [true, false]) {
      const clear = seeds(8).filter((seed) => {
        const { w, step } = run({ dice: dice(seed), floor: TOP - 1, scene: { name, isTrue } }), player = robot({ react: 400, lapses: 0, dice: dice(seed + 1000) });
        for (let many = 0; many < 900 && w.past.length < 2; many += 1) step(player(w));
        return w.floor === TOP && !w.hits;
      });
      assert.ok(clear.length >= 2, `${name}, ${isTrue}: ${clear.length} of 8 got through`);
    }
  }
});

test("the lift waits for somebody new to try the mirror, and goes once they have", () => {
  const long = (more, ctl) => { const { w, step } = run({ dice: dice(4), ...more }); let many = 0; for (; w.phase === "ride"; many += 1) step(ctl?.(w)); return many; };
  const hit = (w) => { const at = w.t === 90 && w.stow?.now[0].ends, to = at && [at[0] - w.cam[0], at[1] - w.cam[1], 2 * DOOR - at[2] - w.cam[2]], far = to && Math.hypot(...to); return to ? { shot: { from: [...w.cam], way: to.map((is) => is / far) } } : {}; };
  assert.ok(long({}) === 601 && long({}, hit) < 150 && long({ isNew: false }) < 110);
  // Whoever has done it once goes straight up, new or not.
  assert.ok(long({ isTaught: true }) < 70);
});

test("doing nothing gets nowhere, and hiding all the time gets no further", () => {
  assert.equal(climb({ seed: 1, react: 1e6 }).floor, 1);
  const { w, step } = run({ dice: dice(1) });
  for (let many = 0; many < 60 * 60; many += 1) step({ duck: true });
  assert.ok(w.floor === 1 && w.hits < HITS);
});

test("the same seed and the same hand are the same run", () => {
  const [a, b] = [0, 0].map(() => { const seen = []; climb({ seed: 9, react: 400, watch: (w) => seen.push(w.phase, w.hits, w.gap, w.cast.length) }); return seen; });
  assert.deepEqual(a, b);
});

test("a shut door sends a beanbag to whoever is behind you", () => {
  const { w, step } = run({ dice: dice(1) });
  for (let many = 0; many < 5; many += 1) step();
  const who = { x: 0.7, z: -0.8, face: Math.PI, pose: "aim", holds: "pistol", target: "you", at_: [0, 1.38, 0, 1], state: "out", eased: 1, isRider: true, home: [0.7, -0.8], stays: 3, wind: 0, t: 0, cool: 0 };
  w.riders.push(who);
  step();
  const [x, y, z] = boxes({ ...who, at: who.at_ }).find(({ zone }) => zone === "thing").is;
  const to = [x - w.cam[0], y - w.cam[1], 2 * DOOR - z - w.cam[2]], long = Math.hypot(...to);
  step({ shot: { from: [...w.cam], way: to.map((is) => is / long) } });
  assert.ok(w.did.guns === 1 && !who.holds);
});

test("nobody sees the same scene twice on the way up, but for the ones that are meant to come back", () => {
  for (const seed of seeds(6)) {
    const { past } = climb({ seed, react: 250, isNew: seed % 2 === 0 }), seen = new Map();
    for (const { n, name } of past) if (n < TOP) seen.set(name, (seen.get(name) ?? new Set()).add(n));
    const again = [...seen].filter(([name, floors]) => floors.size > 1 && name !== "hair").map(([name]) => name);
    assert.deepEqual(again, [], `seed ${seed}`);
  }
});

test("the number has three habits that nobody else has, and is met before the roof", () => {
  for (const seed of seeds(40)) {
    const number = meetNumber(dice(seed)), all = [...number.tells, ...number.others];
    assert.equal(number.tells.length, 3);
    assert.equal(new Set(all).size, Object.keys(HABITS.DO).length);
    assert.ok(number.floors.every((is) => is < TOP));
  }
});

test("the roof turns on which of them is hit", () => {
  const seen = new Set();
  for (const seed of seeds(12)) for (const which of ["danger", "other", "neither"]) {
    const { w, step } = run({ dice: dice(seed), floor: TOP });
    for (let many = 0; many < 1200 && w.phase !== "won"; many += 1) {
      const who = w.isDrawn && !w.ending && which !== "neither" && w.cast.find((is) => !is.isBystander && Boolean(is.isDanger) === (which === "danger"));
      const spot = who && w.shape(who).find((is) => is.zone === "thing")?.is;
      const way = spot && spot.slice(0, 3).map((is, side) => is - w.cam[side]), long = way && Math.hypot(...way);
      step(way ? { shot: { from: [...w.cam], way: way.map((is) => is / long) } } : {});
      w.events.length = 0;
    }
    assert.equal(w.phase, "won");
    assert.equal(w.ending, { danger: "right", other: "wrong", neither: "late" }[which], `seed ${seed}, ${which}`);
    seen.add(w.number.isDanger);
  }
  assert.equal(seen.size, 2);
});

test("the close button works about one time in three", () => {
  let shut = 0, dud = 0;
  for (const seed of seeds(60)) {
    const { w, step } = run({ dice: dice(seed), scene: { name: "hair", isTrue: false } });
    while (w.phase !== "open") step();
    w.events.length = 0;
    step({ close: true });
    if (w.phase === "closing") shut += 1; else dud += w.events.some((is) => is.what === "dud");
  }
  assert.equal(shut + dud, 60);
  assert.ok(shut > 10 && shut < 32, `${shut} of 60`);
});

test("somebody joins the band every ten floors, and everybody goes up a tone", () => {
  const eighths = Array.from({ length: 64 * 8 * 2 }, (_, at) => at);
  for (const [nth, floor] of [1, 11, 21, 31].entries()) {
    const heard = eighths.map((at) => score(at, floor)), who = new Set(heard.flat().map((is) => is.who));
    assert.deepEqual([...who].sort(), [...players(floor)].sort());
    assert.equal(who.size, nth + 2);
    assert.equal(key(floor), nth * 2);
    assert.deepEqual(heard, eighths.map((at) => score(at, floor)));
    for (const one of heard.flat()) assert.ok(one.kind || (one.note > 28 && one.note < 96), `${one.who} plays ${one.note}`);
  }
  assert.ok(eighths.every((at) => chord(at).length === 5));
});

test("a hit is followed by long enough to learn from it, and nobody is hit twice at once", () => {
  let hits = 0;
  for (const name of Object.keys(SCENES)) for (const seed of seeds(3)) {
    const { w, step } = run({ dice: dice(seed), floor: TOP - 1, scene: { name, isTrue: true } });
    let last = -Infinity;
    for (let many = 0; many < 900 && w.past.length < 3; many += 1) {
      w.hits = 0;
      step();
      for (const { what } of w.events) if (what === "hit") { assert.ok(w.steps - last >= 60, `${name}, seed ${seed}: ${w.steps - last} steps apart`); last = w.steps; hits += 1; }
      w.events.length = 0;
    }
  }
  assert.ok(hits > 100, `${hits} hits`);
});

test("there are never two quiet floors in a row from 31 up, nor three below, and the same floor again is the same room for three goes", () => {
  for (const seed of seeds(12)) {
    const { past } = climb({ seed, react: 250, isNew: seed % 2 === 0, floor: seed % 3 ? 1 : 21 });
    for (const [nth, { n, name, isQuiet }] of past.entries()) {
      if (n >= TOP) break;
      const before = past.slice(Math.max(0, nth - (n > 30 ? 1 : 2)), nth), { n: last, name: was, isQuiet: wasQuiet } = past[nth - 1] ?? {};
      assert.ok(!isQuiet || n < 12 || n === 39 || before.length < (n > 30 ? 1 : 2) || before.some((is) => !is.isQuiet), `seed ${seed}, floor ${n}`);
      if (last === n && past[nth - 3]?.n !== n) assert.ok(was === name && (wasQuiet || !isQuiet), `seed ${seed}, floor ${n}: ${was}, then ${name}`);
    }
  }
});

test("the first passenger to reach into a coat has a sandwich, and there are guns later", () => {
  let guns = 0;
  for (const seed of seeds(12)) {
    const brought = new Map();
    climb({ seed, react: 250, isNew: seed % 2 === 0, watch: (w) => { for (const who of w.riders) if (who.hasActed && who.holds && !brought.has(who)) brought.set(who, who.holds); } });
    const all = [...brought.values()];
    if (all.length) assert.equal(all[0], "sandwich", `seed ${seed}`);
    guns += all.filter((is) => is === "pistol").length;
  }
  assert.ok(guns > 6, `${guns} guns`);
});

/** The ray to the gun of somebody behind you, by way of the doors. */
const mirrored = (w, who) => { const [x, y, z] = w.shape(who).find((is) => is.zone === "thing").is, way = [x - w.cam[0], y - w.cam[1], 2 * DOOR - z - w.cam[2]], long = Math.hypot(...way); return { from: [...w.cam], way: way.map((is) => is / long) }; };
/** The ray to somebody's gun. */
const towards = (w, who) => { const way = w.shape(who).find((is) => is.zone === "thing").is.slice(0, 3).map((is, side) => is - w.cam[side]), long = Math.hypot(...way); return { from: [...w.cam], way: way.map((is) => is / long) }; };

test("somebody who gets behind the door at every ring still has a moment to shoot in", () => {
  for (const name of ["pair", "reception", "sofa"]) for (const floor of [6, 20, 35]) {
    const clear = seeds(8).filter((seed) => {
      const { w, step } = run({ dice: dice(seed), floor, isNew: false, scene: { name, isTrue: true } }), player = robot({ react: 600, hides: true, lapses: 0, dice: dice(seed + 1000) });
      for (let many = 0; many < 2400 && w.past.length < 2; many += 1) step(player(w));
      return w.floor > floor;
    });
    assert.ok(clear.length >= 7, `${name} on ${floor}: ${clear.length} of 8 got through`);
  }
});

test("one bag takes two guns that are side by side, and that is worth two", () => {
  for (const seed of seeds(6)) for (const hits of [0, 1]) {
    const { w, step } = run({ dice: dice(seed), floor: 8, isNew: false, scene: { name: "duel", isTrue: true } });
    while (w.phase !== "open") step();
    w.hits = hits;
    step({ shot: towards(w, w.cast.find((is) => is.holds === "pistol")) });
    assert.ok(w.did.guns === 2 && w.did.pairs === 1 && w.hits === 0, `seed ${seed}`);
    const { bags } = w;
    while (w.phase !== "ride") step();
    assert.equal(w.bags, bags + (hits ? 2 : 3), `seed ${seed}`);
  }
});

test("two guns with a bag each are worth one bag, and are not a pair at once", () => {
  const { w, step } = run({ dice: dice(1), floor: 20, isNew: false, scene: { name: "pair", isTrue: true } });
  for (let many = 0; many < 400 && !w.isPair; many += 1) { w.hits = 0; const who = w.phase === "open" && w.cast.find((is) => is.holds === "pistol" && !is.isDone); step(who ? { shot: towards(w, who) } : {}); }
  assert.ok(w.isPair && w.did.guns === 2 && w.did.pairs === 0 && /^Both guns!/.test(w.said), w.said);
});

test("what somebody leaves you as they get out is there on that floor, and on the next if you don't use it", () => {
  let many = 0, kept = 0;
  for (const seed of seeds(8)) {
    const { w, step } = run({ dice: dice(seed), floor: 10, isNew: true }), player = robot({ react: 250, dice: dice(seed + 1000) });
    let left;
    for (let steps = 0; steps < 60 * 60 && w.floor < 13 && w.phase !== "over"; steps += 1) {
      const { spare, phase } = w, isGift = w.phase === "ride" && w.riders.some((is) => is.isConga);
      step(left ? {} : player(w));
      if (isGift && w.phase === "opening") { many += 1; left = spare; assert.equal(w.bags, BAGS + Math.min(3, spare + 1), `seed ${seed}`); }
      if (left !== undefined && phase === "closing" && w.phase === "ride") { kept += 1; assert.ok(w.bags >= BAGS + Math.min(3, left + 1), `seed ${seed}: ${w.bags}`); break; }
    }
  }
  assert.ok(many >= 3 && kept === many, `${many} parties, ${kept} bags kept`);
});

test("somebody with a gun behind you on the way to the roof fires it, or is stopped, and the lift gets there", () => {
  for (const seed of seeds(6)) for (const bags of [0, BAGS]) {
    const { w, step } = run({ dice: dice(seed), floor: TOP, isNew: false });
    const who = { x: 0.7, z: -0.8, face: Math.PI, pose: "stand", isTrouble: true, brings: "pistol", isRider: true, home: [0.7, -0.8], stays: 3, state: "plain", eased: 1, stride: 0, wind: 0, t: 0, cool: 0 };
    w.riders.push(who);
    w.bags = bags;
    for (let many = 0; many < 1500 && w.phase === "ride"; many += 1) step(bags && who.wind > 5 ? { shot: mirrored(w, who) } : {});
    assert.equal(w.phase, bags ? "opening" : "over", `seed ${seed}, ${bags} bags`);
    if (bags) assert.ok(w.did.guns === 1 && w.hits === 0 && w.bags === 1, `seed ${seed}`);
  }
});

test("every run ends, from every landing, for somebody who wastes their bags in the lift", () => {
  let armed = 0;
  for (const floor of LANDINGS) for (const seed of seeds(floor === 31 ? 120 : 25)) {
    const { w, step } = run({ dice: dice(seed), floor, isNew: seed % 2 === 0 }), player = robot({ react: 250, dice: dice(seed + 1000) });
    let rides = 0, isLast = false;
    while (w.phase !== "over" && w.phase !== "won") {
      const ctl = player(w), isRide = w.phase === "ride";
      rides = isRide ? rides + 1 : 0;
      assert.ok(rides < 1200 && w.steps < 60 * 900, `from ${floor}, seed ${seed}: ${w.phase} on ${w.floor}`);
      isLast ||= isRide && Boolean(w.next?.isTop) && w.riders.some((is) => is.holds === "pistol");
      // At the wall, until there are none.
      step(isRide && w.t % 10 === 0 ? { ...ctl, shot: { from: [...w.cam], way: [0.55, 0.75, 1] } } : ctl);
      w.events.length = 0;
    }
    armed += isLast;
  }
  assert.ok(armed >= 2, `${armed} with a gun in the lift on the way to the roof`);
});

test("somebody wants the lift from floor 3 until one of them has had a ride, and it is your hat they talk about", () => {
  for (const seed of seeds(6)) {
    const { w, step } = run({ dice: dice(seed), isNew: true }), player = robot({ react: 400, dice: dice(seed + 1000), holds: false }), early = [];
    let said;
    for (let many = 0; many < 60 * 90 && !said && w.phase !== "over"; many += 1) {
      step({ ...player(w), hold: w.floor > 3 });
      if (w.phase === "open" && w.t === 1 && w.floor > 2 && w.floor < 5) early.push(w.runners.length);
      if (w.riders.length) { step(); said = w.said; while (w.phase !== "ride") step(); step(); said = w.said; }
    }
    assert.ok(early.length && early.every((is) => is === 1), `seed ${seed}: ${early}`);
    assert.equal(said, HABITS.hats.first, `seed ${seed}`);
  }
});

test("a party gets out on a floor with no guns, where everybody dances, and leaves you a hat", () => {
  let many = 0;
  for (const seed of seeds(8)) {
    let was;
    climb({ seed, react: 250, watch: (w) => {
      if (w.phase !== "opening" || w.t !== 1 || !w.cast.some((is) => is.isConga)) return;
      many += 1;
      was = w.hat;
      assert.ok(!w.hadGuns && was === "party" && w.cast.every((is) => is.isConga || is.isLeaving || is.does === "jig" || is.turns?.does === "jig"), `seed ${seed}`);
    } });
  }
  assert.ok(many >= 4, `${many} parties`);
});

test("a dog goes to whoever has a gun, sits if nobody has, and is gone after a few floors", () => {
  let points = 0, sits = 0;
  for (const seed of seeds(6)) {
    const with_ = new Map();
    climb({ seed, react: 400, watch: (w) => {
      const { dog } = w;
      if (!dog) return;
      if (!with_.has(dog)) with_.set(dog, new Set());
      with_.get(dog).add(w.floor);
      if (w.phase !== "open" || w.t !== 1) return;
      assert.ok(dog.isOut);
      if (w.hadGuns) { points += 1; assert.ok(!dog.scent || dog.scent.holds === "pistol" || dog.scent.draws || dog.scent.isDone, `seed ${seed}`); } else { sits += 1; assert.ok(!w.said.startsWith("The dog"), w.said); }
    } });
    for (const floors of with_.values()) assert.ok(floors.size < 11, `seed ${seed}: ${floors.size} floors`);
  }
  assert.ok(points > 6 && sits > 2, `${points} and ${sits}`);
});

test("somebody who can't do a room gets another with a gun in it, and then one without", () => {
  for (const seed of seeds(10)) {
    const { w, step } = run({ dice: dice(seed), floor: 12, isNew: false });
    for (let many = 0; many < 60 * 90 && w.past.length < 8 && w.floor === 12; many += 1) { w.hits = 0; step(); }
    const goes = w.past.filter((is) => is.n === 12);
    if (goes[0].isQuiet) continue;
    assert.equal(new Set(goes.slice(0, 3).map((is) => is.name)).size, 1);
    assert.ok(goes[3].name !== goes[0].name && !goes[3].isQuiet, `seed ${seed}`);
    if (goes[6]) assert.ok(goes[6].isQuiet || goes[6].name !== goes[3].name, `seed ${seed}`);
  }
});
