// The rules, with nothing in them of screens or sounds, so that a robot can play in a test as it does in a browser.
//
// The doors are at z = DOOR. You stand at 0, the floors are beyond the doors, and whoever rides with you stands behind you,
// where z is below 0. Shut doors are a mirror, for light and for beanbags.

import { THINGS, box, boxes, meet, unit } from "./people.js";
import { build, choose } from "./scenes.js";

export const [DOOR, HALF, HIGH, EYE] = [1.3, 1.2, 2.25, 1.5];
export const [HITS, BAGS, TOP] = [3, 4, 20];
/** Nobody fires sooner than this after they could be seen to mean it: 700 thousandths of a second. */
export const LEAST = 42;
export const LANDINGS = [1, 6, 11, 16];
const [OPENS, SHUTS, DRAWS, DOWN] = [50, 26, 24, 80];
const PLACES = [[-0.72, -0.75], [0.74, -0.8], [-0.58, -1.25], [0.6, -1.3]];

/** How long somebody on a floor aims before they fire. */
export const needs = (n) => Math.max(LEAST, Math.round(96 - 3.6 * (n - 1)));
/** How much of a scene's own delay is left on a higher floor: enough to read a gun before it is raised, and less each time. Getting
 * behind the door saves nobody else, so somebody else is always given longer. */
const patience = (n, who) => (who.target === "you" ? Math.max(0.3, 1.25 - n * 0.045) : Math.max(1, 1.25 - n * 0.012));

export const run = ({ dice, floor = 1, isNew = true, scene, top = TOP }) => {
  const w = {
    phase: "ride", t: 0, floor, from: floor, hits: 0, bags: BAGS, gap: 0, duck: 0, behind: 0, squeeze: 1, cam: [0, EYE, 0],
    cast: [], props: [], riders: [], flying: [], loose: [], marks: [], events: [], past: [],
    name: "", said: "", light: 1, next: undefined, waits: 0, steps: 0, shots: 0,
    did: { guns: 0, early: 0, knees: 0, sorry: 0, rides: 0 },
  };
  let riders = 0, cooling = 0, moment = 0;

  const tell = (what, more = {}) => w.events.push({ what, ...more });
  const say = (text) => { w.said = text; };
  const pose = (who, to, slow = 14) => {
    if (who.pose === to) return;
    Object.assign(who, { was: who.pose, pose: to, eased: 0, ease: 1 / slow });
  };
  const target = (who) => {
    if (who.target === "you" || who.looks === "you") return [w.cam[0] * 0.4, 1.38, 0, 1];
    const at = w.cast[who.target ?? who.looks];
    return at && [at.x, at.pose === "sit" ? 1.2 : 1.35, at.z];
  };
  const isArmed = (who) => (who.holds === "pistol" || who.draws === "pistol") && !who.isDone;

  const mind = (who) => ({ eased: 1, wind: 0, t: 0, cool: 0, stride: 0, state: who.holds === "pistol" ? "out" : who.draws ? "hides" : "plain", ...who });

  const plan = () => {
    const d = dice;
    w.next = scene ? build(d, scene.name, w.floor, scene.isTrue, scene.someone) : choose(d, w.floor, w.past, isNew);
    w.past.push({ n: w.floor, name: w.next.key });
    w.name = w.next.name;
  };
  const arrive = () => {
    const { cast, props, isDark, lights, someone } = w.next;
    say("");
    Object.assign(w, { cast: cast.map(mind), props, isDark, lights, someone, loose: [], marks: [], void: false, waits: 0, t: 0, phase: "opening", bags: BAGS, clear: 0 });
    w.hadGuns = w.cast.some(isArmed);
    // Long enough for the last of them to have fired, and for you to have something left to do about it.
    const armed = w.cast.filter(isArmed), slow = needs(w.floor);
    const last = armed.map((is) => is.at * patience(w.floor, is) + (is.draws ? 40 : 0) + slow * (is.need ?? 1));
    w.lasts = Math.round(Math.max(90, 112 - w.floor, ...last) + (armed.length ? 24 + armed.length * 16 : 0));
    // Whose floor it is gets out, past you and into whatever is going on.
    for (const one of w.riders.filter((is) => is.stays <= 0)) {
      w.cast.push({ ...one, z: 1.7, x: one.x * 1.3, state: "plain", pose: "stand", gaze: 0, looks: undefined, isLeaving: true, face: Math.PI, walks: { at: 0, to: [Math.sign(one.x) * 5.5, 5], pace: 0.034 } });
      w.did.rides += 1;
      if (w.hits && !one.isDone) { w.hits -= 1; tell("mend"); say("They left you a plaster. One hit mended."); }
    }
    w.riders = w.riders.filter((is) => is.stays > 0);
    if (someone && w.riders.length < 4) {
      const side = dice.below(2) ? 1 : -1;
      const first = riders === 0;
      const isTrouble = riders === 1 || (!first && dice() < 0.4);
      riders += 1;
      w.runner = mind({
        x: side * 3.6, z: 5.2, face: 0, pose: "stand", cloth: 0.3 + dice() * 0.35, legs: 0.25, skin: 0.5 + dice() * 0.35,
        isRunner: true, isTrouble, brings: isTrouble ? "pistol" : ["phone", "sandwich", "banana"][dice.below(3)],
        gaze: isTrouble ? 0 : 0.45, starts: someone === "joins" ? 34 : undefined, stays: 2 + dice.below(2),
      });
      w.runner.place = PLACES.find(([x, z]) => !w.riders.some((is) => is.home[0] === x && is.home[1] === z));
    } else w.runner = undefined;
    tell("ding");
  };

  /** Whether somebody's gun can be seen: between the doors, and past the furniture and everybody else. */
  const isSeen = (who) => {
    const { muzzle } = w.shape(who), hand = [who.x * w.squeeze, 1.3, who.z], [x, , z] = muzzle ?? hand;
    const across = w.cam[0] + ((x - w.cam[0]) * (DOOR - w.cam[2])) / (z - w.cam[2]);
    if (Math.abs(across) > w.gap * HALF * w.squeeze - 0.04) return false;
    const way = (muzzle ?? hand).map((is, side) => is - w.cam[side]);
    const isInTheWay = (is) => meet(w.cam, way, is) < 0.97;
    if (w.props.some((prop) => isInTheWay(prop.now ?? prop.is))) return false;
    return !w.cast.some((one) => one !== who && one.z < z && isInTheWay(box([one.x * w.squeeze, 0.85, one.z], [0.24, 0.85, 0.16])));
  };

  const hurt = () => {
    w.hits += 1;
    tell("hit");
    if (w.hits < HITS) return;
    w.phase = "over";
    w.t = 0;
    tell("over");
  };
  const fires = (who) => {
    const isYou = who.target === "you", isMissed = isYou && w.duck > 0.5 && !who.isRider;
    tell("bang", { x: who.x, who });
    who.shown = w.steps - who.since;
    w.shots += 1;
    Object.assign(who, { wind: 0, cool: 30, flash: 4, since: undefined });
    if (isMissed) {
      // Somebody who has just missed has to start again, and the doors wait for it.
      who.cool = 66;
      if (w.waits < 2) w.lasts += 60;
      w.waits += 1;
      tell("miss");
      say("They hit the door.");
    } else if (isYou) {
      hurt();
      say(who.isRider ? "They were behind you. The doors are a mirror." : `That's ${w.hits}. You get ${HITS}.`);
    } else {
      const at = w.cast[who.target];
      pose(at, "hurt", 8);
      Object.assign(at, { isHurt: true, state: "plain", holds: undefined, turns: undefined });
      who.target = "you";
      who.turnsTo = Math.atan2(-who.x, who.z);
      hurt();
      say("They hit somebody. It counts the same as you.");
    }
  };

  /** What somebody with a gun does, from hiding it to firing it. The wind only goes up while you can see it. */
  const threaten = (who) => {
    if (who.isDone) return;
    // Getting behind the door doesn't stop somebody who has begun: they fire at the door.
    const canSee = who.isRider ? w.gap < 0.5 : w.duck >= 0.5 ? who.wind > 0 : isSeen(who);
    if (who.state === "down") {
      who.t += 1;
      if (who.t > DOWN) { who.state = "out"; who.t = who.at ?? 0; }
      return;
    }
    if (canSee || who.t > 0) who.t += 1;
    if (who.cool > 0) { who.cool -= 1; return; }
    if (who.state === "hides") {
      if (who.t < who.at) return;
      if (who.through) pose(who, who.through, 12);
      if (who.t < who.at + (who.through ? 18 : 0)) return;
      Object.assign(who, { state: "draws", holds: "pistol", t: 0 });
      pose(who, "aim", DRAWS - 4);
      return;
    }
    if (who.state === "draws") {
      if (who.t >= DRAWS) Object.assign(who, { state: "out", at: 0 });
      return;
    }
    if (who.t < (who.at ?? 0) * patience(w.floor, who)) return;
    if (!canSee) return;
    who.since ??= w.steps;
    if (who.pose === "low") pose(who, "aim", 10);
    if (!who.wind) tell("tell", { x: who.x });
    who.wind += 1;
    if (who.wind >= Math.max(LEAST, who.need_ ?? needs(w.floor) * (who.need ?? 1))) fires(who);
  };

  const live = (who) => {
    if (who.eased < 1) who.eased = Math.min(1, who.eased + who.ease);
    if (who.flash) who.flash -= 1;
    who.at_ = target(who);
    who.age = (who.age ?? 0) + (w.gap > 0.1 ? 1 : 0);
    if (who.turnsTo !== undefined) {
      who.face += (who.turnsTo - who.face) * 0.12;
    }
    if (who.turns && who.age > who.turns.at) {
      const { pose: to, holds, looks } = who.turns;
      Object.assign(who, { holds: holds ?? who.holds, looks, turns: undefined });
      pose(who, to, 10);
    }
    const way = who.walks;
    if (way && who.age > way.at && !who.isHurt) {
      const [dx, dz] = [way.to[0] - who.x, way.to[1] - who.z], far = Math.hypot(dx, dz);
      who.pace = far > way.pace ? way.pace : 0;
      if (who.pace) {
        who.x += (dx / far) * way.pace;
        who.z += (dz / far) * way.pace;
        who.stride += way.pace * 5.5;
        if (who.pose !== "up") who.face = Math.atan2(dx, -dz);
      } else {
        who.walks = undefined;
        if (who.target === "you") who.turnsTo = Math.atan2(-who.x, who.z);
      }
    } else who.pace = 0;
    if (isArmed(who)) threaten(who);
  };

  const falls = (who, thing) => {
    w.loose.push({ thing, at: [who.x * w.squeeze + 0.2, 1.35, who.z - 0.4], v: [(dice() - 0.5) * 0.05, 0.075, 0.02], spin: dice() * 6, by: 0.3 });
  };
  const wrong = (who, thing) => {
    w.did.sorry += 1;
    if (who.isRider) { w.floor = Math.max(1, w.floor - 1); w.t = 0; } else w.void = true;
    pose(who, "hurt", 8);
    Object.assign(who, { isHurt: true, walks: undefined, turns: undefined, holds: undefined, state: "plain", isDone: true });
    tell("wrong");
    if (who.isRider) say(`${thing ? `That was ${thing}` : "They were only standing there"}. Down a floor.`);
    else say(thing ? `That was ${thing}. Same floor again.` : who.isLeaving ? "They were getting out. Same floor again." : "They were only standing there. Same floor again.");
  };

  /** Follows a beanbag, off the doors if they are in the way. */
  const shoot = ({ from, way, wider = 0 }) => {
    if (cooling || w.bags <= 0 || w.duck > 0.25) { if (!w.bags && !cooling) tell("empty"); return; }
    w.bags -= 1;
    cooling = 9;
    tell("thump");
    const at = (DOOR - from[2]) / way[2], cross = [from[0] + way[0] * at, from[1] + way[1] * at, DOOR];
    const open = w.gap * HALF * w.squeeze, isDoor = Math.abs(cross[0]) < HALF * w.squeeze && cross[1] < HIGH;
    const isThrough = isDoor && Math.abs(cross[0]) < open;
    const path = [from, cross];
    const [start, on, all] = isThrough ? [from, way, w.cast] : [cross, [way[0], way[1], -way[2]], w.riders];
    let best = { far: isThrough ? 14 : isDoor ? 3.2 : 0 };
    const thing = { far: Infinity };
    if (isThrough || isDoor) {
      if (isThrough) for (const prop of w.props) { const far = meet(start, on, prop.now ?? prop.is); if (far < best.far) best = { far }; }
      for (const who of all) {
        for (const { zone, is } of w.shape(who)) {
          if (zone === "cable") continue;
          const far = meet(start, on, is);
          if (far < best.far) best = { far, who, zone };
          // A gun is small, and a bag is as wide as a hand.
          if (zone === "thing" && isArmed(who)) { const near = meet(start, on, is, 0.055 + wider); if (near < thing.far) Object.assign(thing, { far: near, who, zone }); }
        }
      }
      if (thing.who && (thing.far <= best.far + 0.05 || best.who === thing.who || !best.who)) if (thing.far < best.far + 0.6) best = thing;
    }
    path.push(start.map((is, side) => is + on[side] * best.far));
    if (!isThrough) tell("clang");
    w.flying.push({ path: isThrough ? [from, path[2]] : path, t: 0 });
    const { who, zone } = best;
    if (!who) return;
    if (who.isDone && !who.isRider) { tell("thud"); return; }
    if (!isArmed(who) || who.state === "hides") {
      const had = who.holds;
      if (had) falls(who, had);
      wrong(who, THINGS[had]?.name);
    } else if (zone === "thing" || (zone === "arm" && who.holds === "pistol")) {
      w.did.guns += 1;
      if (!who.wind) w.did.early += 1;
      falls(who, "pistol");
      Object.assign(who, { holds: undefined, draws: undefined, isDone: true, state: "plain", wind: 0 });
      pose(who, "scared", 7);
      tell("clean", { early: !who.wind });
    } else if (zone === "leg" && who.state !== "down") {
      w.did.knees += 1;
      Object.assign(who, { state: "down", t: 0, wind: 0, since: undefined });
      pose(who, "knee", 9);
      tell("ow");
    } else {
      who.wind = Math.max(0, who.wind - 9);
      tell("thud");
    }
  };

  /** The boxes that somebody is made of at this step. */
  w.shape = (who) => {
    if (who.shaped !== moment) Object.assign(who, { shaped: moment, boxes: boxes({ ...who, at: who.at_ }, w.squeeze) });
    return who.boxes;
  };
  const settled = () => w.hadGuns && !w.cast.some(isArmed);

  const ride = (ctl) => {
    if (w.t === 1) { plan(); for (const one of w.riders) one.stays -= 1; }
    const acts = w.riders.find((is) => is.acts);
    if (w.t === 30 && !acts) {
      const one = w.riders.find((is) => !is.hasActed);
      if (one) Object.assign(one, { acts: true, hasActed: true, t: 0 });
    }
    if (acts) {
      acts.t += acts.state === "plain" ? 1 : 0;
      if (acts.t === 1) pose(acts, "coat", 16);
      if (acts.state === "plain" && acts.t === 44) {
        acts.holds = acts.brings;
        if (acts.isTrouble) { Object.assign(acts, { state: "draws", t: 1, target: "you" }); pose(acts, "aim", 18); } else pose(acts, "look", 16);
      }
      if (!acts.isTrouble && acts.t > 80) acts.acts = false;
      if (acts.isTrouble && acts.isDone) { acts.stays = 0; acts.isTrouble = false; acts.acts = false; w.t = Math.min(w.t, 90); }
    }
    if (w.riders.some((is) => is.isHurt)) for (const one of w.riders) if (one.isHurt) { one.acts = false; one.stays = Math.min(one.stays, 0); }
    if (w.t > (w.riders.length ? 108 : 78) && !w.riders.some((is) => is.acts)) arrive();
  };

  const runs = (ctl) => {
    const one = w.runner;
    if (!one) return;
    if (!one.isOut) {
      // They come when things are quiet, or as the doors start to shut.
      const isQuiet = settled() || !w.hadGuns, isLast = w.clear > 8 || w.t > w.lasts - 24;
      if (w.void || w.phase !== "open" || !isQuiet || !(one.starts === undefined ? isLast : w.t > one.starts)) return;
      one.isOut = true;
      one.walks = { at: 0, to: [one.place[0] * 0.5, DOOR + 0.25], pace: 0.055 };
      one.age = 1;
      w.cast.push(one);
      tell("wait");
      return;
    }
    if (one.isHurt) { w.runner = undefined; return; }
    if (one.z < DOOR + 0.35 && w.gap > 0.45) {
      w.cast = w.cast.filter((is) => is !== one);
      w.riders.push(Object.assign(one, { isRider: true, isRunner: false, home: one.place, walks: { at: 0, to: one.place, pace: 0.05 }, looks: undefined, boxes: undefined }));
      w.runner = undefined;
      tell("in");
    }
  };

  const settle = () => {
    const armed = w.cast.some(isArmed);
    const done = !w.void && !armed;
    if (armed && !w.void) say("Somebody up there still has a gun. Same floor again.");
    if (done) {
      if (w.floor === top) { w.phase = "won"; w.t = 0; tell("won"); return; }
      w.floor += 1;
    }
    Object.assign(w, { phase: "ride", t: 0, cast: [], props: [], gap: 0, isDark: false, light: 1, bags: BAGS, runner: undefined });
  };

  const step = (ctl = {}) => {
    w.t += 1;
    w.steps += 1;
    moment += 1;
    if (cooling) cooling -= 1;
    const isUp = w.phase === "opening" || w.phase === "open" || w.phase === "closing" || w.phase === "ride";
    w.duck = Math.max(0, Math.min(1, w.duck + (ctl.duck && isUp ? 0.14 : -0.14)));
    const slide = w.duck * w.duck * (3 - 2 * w.duck);
    w.cam = [slide * 0.2, EYE - slide * 0.08, 0];
    w.behind = slide;

    if (w.phase === "ride") ride(ctl);
    else if (w.phase === "opening") {
      const by = Math.min(1, w.t / OPENS);
      w.gap = by * by * (3 - 2 * by);
      if (by >= 1) { w.phase = "open"; w.t = 0; }
    } else if (w.phase === "open") {
      w.clear = settled() || w.void ? w.clear + 1 : 0;
      const isWaiting = w.runner?.starts !== undefined && !w.void && w.t < 200 && !w.cast.some(isArmed);
      if ((w.t > w.lasts || w.clear > 26) && !isWaiting) { w.phase = "closing"; w.t = 0; tell("shut"); }
    } else if (w.phase === "closing") {
      const isHeld = ctl.hold && w.runner && w.t < 150;
      if (isHeld && !w.wasHeld) tell("held");
      w.wasHeld = isHeld;
      w.gap = Math.max(0, Math.min(1, w.gap + (isHeld ? 0.06 : -1 / (w.runner?.isOut ? SHUTS * 1.7 : SHUTS))));
      if (w.gap <= 0) settle();
    }
    if (w.phase === "opening" || w.phase === "open" || w.phase === "closing") runs(ctl);
    if (w.lights && w.phase !== "ride" && w.t >= w.lights && w.phase === "open") w.lights = 0;
    // No quicker than this: a room that goes dark and comes straight back is a flash.
    w.light += ((w.isDark && (w.next.lights === undefined || w.lights) ? 0.16 : 1) - w.light) * 0.09;

    for (const prop of w.props) {
      if (prop.with !== undefined) prop.from ??= w.cast[prop.with].x - prop.is[0];
      const x = prop.with === undefined ? prop.is[0] : w.cast[prop.with].x - prop.from;
      prop.now = [x * w.squeeze, ...prop.is.slice(1, 3), prop.is[3] * w.squeeze, ...prop.is.slice(4)];
    }
    if (w.phase !== "over" && w.phase !== "won") for (const who of [...w.cast, ...w.riders]) { live(who); if (w.phase === "over") break; }
    for (const one of w.riders) if (!one.walks && one.isRider) one.face += (Math.PI - one.face) * 0.2;
    for (const one of w.loose) {
      one.v[1] -= 0.0045;
      one.at = one.at.map((is, at) => is + one.v[at]);
      one.spin += one.by;
      if (one.at[1] < 0.06) { one.at[1] = 0.06; one.v = [one.v[0] * 0.6, one.v[1] * -0.35, one.v[2] * 0.6]; one.by *= 0.5; }
    }
    for (const one of w.flying) one.t += 1;
    w.flying = w.flying.filter((is) => is.t < 9);
    moment += 1;
    if (ctl.shot && isUp) { shoot(ctl.shot); moment += 1; }
  };

  return { w, step };
};

// A stage that is taller than it is wide has a narrower door, and everybody closer together.
/** The ray from the eye through a place on the screen, both ways from -1 to 1. `lens` is the tangents of half its angles. */
export const LENS = (ratio) => { const wide = ratio > 1 ? 0.84 : 0.66; return { wide, high: wide / ratio, shift: 0.12, squeeze: ratio > 1 ? 1 : 0.78 }; };
export const ray = (cam, lens, x, y) => ({ from: [...cam], way: unit([x * lens.wide, y * lens.high - lens.shift, 1]) });
/** Where a point on a floor is on the screen. */
export const seen = (cam, lens, [x, y, z]) => { const far = z - cam[2]; return [(x - cam[0]) / far / lens.wide, ((y - cam[1]) / far + lens.shift) / lens.high]; };
