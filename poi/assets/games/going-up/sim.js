// The rules, with nothing in them of screens or sounds, so that a robot can play in a test as it does in a browser.
//
// The doors are at z = DOOR. You stand at STAND, the floors are beyond the doors, and whoever rides with you stands behind
// you. Shut doors are a mirror, for light and for beanbags.

import { THINGS, boxes } from "./people.js";
import { HABITS, meetNumber, passenger, stowed } from "./number.js";
import { solids } from "./floor.js";
import { build, choose, finale } from "./scenes.js";
import { meet, tube, unit } from "./solid.js";

export const [DOOR, HALF, HIGH, EYE, STAND] = [1.3, 1.2, 2.3, 1.5, -0.4];
export const [HITS, BAGS, TOP, SPARE] = [3, 4, 40, 3];
/** Nobody fires sooner than this after they could be seen to mean it: 700 thousandths of a second. */
export const LEAST = 42;
/** How long nobody begins to aim after a hit, so that there is something to learn from it before the next. */
const REST = 40;
export const LANDINGS = [1, 11, 21, 31];
const [OPENS, SHUTS, DRAWS, DOWN] = [50, 26, 24, 80];
const PLACES = [[-0.74, -0.95], [0.76, -1], [-0.62, -1.45], [0.62, -1.5]];

/** How long somebody on a floor aims before they fire. */
export const needs = (n) => Math.max(LEAST, Math.round(94 - 2.2 * (n - 1)));
/** How much of a scene's own delay is left on a higher floor: enough to read a gun before it is raised, and less each time. Getting
 * behind the door saves nobody else, so somebody else is always given longer. */
const patience = (n, who) => (who.target === "you" ? Math.max(0.25, 1.25 - n * 0.031) : Math.max(1, 1.25 - n * 0.006));

export const run = ({ dice, floor = 1, isNew = true, scene, top = TOP }) => {
  const w = {
    phase: "ride", t: 0, floor, from: floor, hits: 0, bags: BAGS, spare: 0, gap: 0, duck: 0, behind: 0, squeeze: 1, cam: [0, EYE, STAND],
    cast: [], props: [], riders: [], flying: [], loose: [], marks: [], events: [], past: [], stow: undefined, runners: [],
    name: "", said: "", light: 1, next: undefined, waits: 0, dents: [], steps: 0, shots: 0, number: meetNumber(dice, floor),
    did: { guns: 0, early: 0, knees: 0, sorry: 0, rides: 0 },
  };
  let troubles = 0, rest = 0, cooling = 0, moment = 0, pressed = 0, lines = [];

  const tell = (what, more = {}) => w.events.push({ what, ...more });
  const say = (text) => { w.said = text; };
  const pose = (who, to, slow = 14) => {
    if (who.pose === to) return;
    Object.assign(who, { was: who.pose, pose: to, eased: 0, ease: 1 / slow });
  };
  const target = (who) => {
    if (who.target === "you" || who.looks === "you") return [w.cam[0] * 0.4, 1.38, STAND, 1];
    const at = w.cast[who.target ?? who.looks];
    return at && [at.x, at.pose === "sit" ? 1.22 : at.pose === "lie" ? 0.8 : 1.4, at.z];
  };
  const isArmed = (who) => (who.holds === "pistol" || who.draws === "pistol") && !who.isDone;
  const mind = (who) => ({ eased: 1, wind: 0, t: 0, cool: 0, stride: 0, state: who.holds === "pistol" ? "out" : who.draws ? "hides" : "plain", ...who });
  const line = (all) => { if (!lines.length) lines = [...all]; return lines.splice(dice.below(lines.length), 1)[0]; };

  const plan = () => {
    w.next = scene ? build(dice, scene.name, w.floor, scene.isTrue, scene.someone) : w.floor === TOP && top === TOP ? finale(dice, w.number) : choose(dice, w.floor, w.past, isNew, w.did.sorry);
    w.past.push({ n: w.floor, name: w.next.key, isQuiet: !w.next.isTrue });
    w.name = w.next.name;
  };
  /** Who will want the lift on this floor: whoever comes, or the number tonight, whose floors are known. */
  const comers = (someone) => {
    const { number } = w, isDue = !scene && number.floors[0] <= w.floor && w.floor < TOP;
    if (w.riders.length > 2 || (!someone && !isDue)) return [];
    const side = dice.below(2) ? 1 : -1;
    const come = (more, nth) => {
      const one = mind({ x: side * (3.4 + nth * 0.9), z: 5 + nth * 0.3, face: 0, pose: "stand", age: 0, isRunner: true, stays: 2 + dice.below(2), starts: someone === "joins" ? 34 + nth * 8 : undefined, ...more });
      one.place = PLACES.filter(([x, z]) => !w.riders.some((is) => is.home[0] === x && is.home[1] === z))[nth];
      return one;
    };
    if (isDue) return number.party(dice).map((one, nth) => come({ stays: 1, ...one }, nth));
    // Somebody has reached into a coat behind you once, for nothing worse than a sandwich, before anybody does it for a gun.
    const isTrouble = Boolean(w.isWarned) && (!troubles || dice() < 0.2);
    if (isTrouble) troubles += 1;
    return [come(passenger(dice, number, isTrouble, w.isWarned ? undefined : "sandwich"), 0)];
  };
  const arrive = () => {
    const { cast, props, isDark, lights, someone, inks, look } = w.next;
    if (w.stow?.kind === "gun") w.stow.stays -= 1;
    if (w.stow && (w.stow.kind !== "gun" || w.stow.stays < 0)) w.stow = undefined;
    say("");
    Object.assign(w, { cast: cast.map((one) => mind({ ...one, inks })), props: props.map((is) => ({ ...is })), inks, look, isDark, lights, loose: [], marks: [], void: false, waits: 0, t: 0, phase: "opening", bags: w.next.isTop ? 1 : BAGS + w.spare, clear: 0, fired: 0, ending: undefined });
    w.hadGuns = w.cast.some(isArmed);
    // A dark floor is dark before the doors open. Going dark in front of you and then light again would be a flash.
    w.light = isDark ? 0.34 : 1;
    // Long enough for the last of them to have fired, and for you to have something left to do about it. A floor with
    // nothing wrong with it lasts for as long as its joke.
    const armed = w.cast.filter(isArmed), slow = needs(w.floor), beat = Math.max(0, ...w.cast.map((is) => (is.turns?.at ?? 0)));
    const last = armed.map((is) => is.at * patience(w.floor, is) + (is.draws ? 40 : 0) + (is.walks?.at ?? 0) + slow * (is.need ?? 1));
    w.lasts = armed.length ? Math.round(Math.max(90, 112 - w.floor / 2, ...last) + 24 + armed.length * 16) : Math.max(64, beat - 50 + 58);
    // Whose floor it is gets out, past you and into whatever is going on.
    for (const one of w.riders.filter((is) => is.stays <= 0)) {
      w.cast.push({ ...one, z: 1.9, x: one.x * 1.2, state: "plain", pose: "stand", does: undefined, holds: undefined, gaze: 0, turn: 0, looks: undefined, isLeaving: true, face: Math.PI, walks: { at: 6, to: [Math.sign(one.x) * 5.5, 4.4], pace: 0.03 } });
      w.did.rides += 1;
      if (one.isDone) continue;
      if (w.hits > 0) { w.hits -= 1; tell("mend"); say("They left you a plaster and a bag. One hit mended."); }
      w.spare = Math.min(SPARE, w.spare + 1);
    }
    w.riders = w.riders.filter((is) => is.stays > 0);
    w.runners = w.next.isTop ? [] : comers(someone);
    tell("ding");
  };

  /** Whether somebody's gun can be seen: between the doors, and past the furniture and everybody else. */
  const isSeen = (who) => {
    const { muzzle } = w.shape(who), hand = [who.x * w.squeeze, 1.3, who.z], [x, , z] = muzzle ?? hand;
    const across = w.cam[0] + ((x - w.cam[0]) * (DOOR - w.cam[2])) / (z - w.cam[2]);
    if (Math.abs(across) > w.gap * HALF * w.squeeze - 0.04) return false;
    const way = (muzzle ?? hand).map((is, side) => is - w.cam[side]);
    const isInTheWay = (is) => meet(w.cam, way, is) < 0.96;
    if (w.props.some((prop) => !prop.isShow && prop.now.some(isInTheWay))) return false;
    return !w.cast.some((one) => one !== who && one.z < z && isInTheWay(tube([one.x * w.squeeze, 0.3, one.z], [one.x * w.squeeze, 1.55, one.z], 0.24, 0.24, [1, 0, 0], 0.8)));
  };

  const hurt = (isRider) => {
    w.hits += 1;
    tell("hit", { isRider });
    rest = REST;
    w.lasts += REST;
    for (const one of [...w.cast, ...w.riders]) Object.assign(one, { wind: 0, since: undefined });
    if (w.hits < HITS) return;
    w.phase = "over";
    w.t = 0;
    tell("over");
  };
  const fires = (who) => {
    const isYou = who.target === "you", isMissed = isYou && w.duck > 0.5 && !who.isRider;
    tell("bang", { x: who.x, who });
    w.shots += 1;
    // Whoever has fired goes to the back of the queue, or nobody else would ever get to.
    Object.assign(who, { wind: 0, cool: REST + 2, flash: 4, since: undefined });
    if (isMissed) {
      // Somebody who has just missed has to start again, and the doors wait for it.
      who.cool = Math.max(20, 66 - w.floor * 1.3);
      if (w.waits < 2) w.lasts += 60;
      w.waits += 1;
      w.dents.push([dice() * 1.4 - 0.75, dice() * 1.2 - 0.45]);
      tell("miss");
      say("They hit the door.");
    } else if (isYou) {
      hurt(who.isRider);
      say(who.isRider ? "They were behind you. The doors are a mirror." : `That's ${w.hits}. You get ${HITS}.`);
    } else {
      const at = w.cast[who.target];
      pose(at, "hurt", 8);
      Object.assign(at, { isHurt: true, state: "plain", holds: undefined, turns: undefined, does: undefined });
      if (w.next.isTop) return;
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
      Object.assign(who, { state: "draws", holds: "pistol", t: 0, does: undefined });
      pose(who, who.target === "you" ? "both" : "aim", DRAWS - 4);
      return;
    }
    if (who.state === "draws") {
      if (who.t >= DRAWS) Object.assign(who, { state: "out", at: 0 });
      return;
    }
    if (who.t < (who.at ?? 0) * patience(w.floor, who)) return;
    if (!canSee || rest) return;
    // They don't all start at once. Two in the same moment would be one more than anybody has hands for.
    if (!who.wind && w.cast.some((is) => is !== who && isArmed(is) && is.wind > 0 && is.wind < Math.max(20, 44 - w.floor * 0.6))) return;
    who.since ??= w.steps;
    if (who.pose === "low") pose(who, "both", 10);
    if (!who.wind) tell("tell", { x: who.x, isRider: who.isRider });
    who.wind += 1;
    if (who.wind >= Math.max(LEAST, needs(w.floor) * (who.need ?? 1))) fires(who);
  };

  const live = (who) => {
    if (who.eased < 1) who.eased = Math.min(1, who.eased + who.ease);
    if (who.flash) who.flash -= 1;
    who.at_ = target(who);
    who.age = (who.age ?? 0) + (who.isRider || w.gap > 0.1 ? 1 : 0);
    if (who.turnsTo !== undefined) who.face += (who.turnsTo - who.face) * 0.12;
    if (who.turns && who.age > who.turns.at) {
      const { at, pose: to, then, wear, facing: turnsTo, slow, ...more } = who.turns;
      Object.assign(who, { looks: undefined, does: undefined, ...more, turns: then, turnsTo: turnsTo ?? who.turnsTo });
      if (wear) who.wear = { ...who.wear, ...wear };
      if (to) pose(who, to, slow ?? 10);
    }
    const way = who.walks;
    if (way && who.age > way.at && !who.isHurt) {
      const [dx, dz] = [way.to[0] - who.x, way.to[1] - who.z], far = Math.hypot(dx, dz);
      who.pace = far > way.pace ? way.pace : 0;
      if (who.pace) {
        who.x += (dx / far) * way.pace;
        who.z += (dz / far) * way.pace;
        who.stride += way.pace * 5.2;
        if (who.pose !== "up" && !way.isBack) who.face = Math.atan2(dx, -dz);
      } else {
        who.walks = undefined;
        if (who.target === "you") who.turnsTo = Math.atan2(-who.x, who.z);
      }
    } else who.pace = 0;
    if (isArmed(who) && !w.next?.isTop) threaten(who);
  };

  const falls = (who, thing) => {
    w.loose.push({ thing, inks: w.inks, at: [who.x * w.squeeze + 0.2, 1.35, who.z - 0.4], v: [(dice() - 0.5) * 0.05, 0.075, 0.02], spin: dice() * 6, by: 0.3 });
  };
  const wrong = (who, thing) => {
    w.did.sorry += 1;
    if (who.isRider) { w.floor = Math.max(1, w.floor - 1); w.t = 0; } else w.void = true;
    pose(who, "hurt", 8);
    Object.assign(who, { isHurt: true, walks: undefined, turns: undefined, holds: undefined, does: undefined, state: "plain", isDone: true });
    tell("wrong");
    if (who.isRider) say(`${thing ? `That was ${thing}` : "They were only standing there"}. Down a floor.`);
    else say(thing ? `That was ${thing}. Same floor again.` : who.isLeaving ? "They were getting out. Same floor again." : who.wrong ? `${who.wrong} Same floor again.` : "They were only standing there. Same floor again.");
  };

  /** On the last floor there is one bag, and any hit with it settles things. */
  const settleTop = (who) => {
    if (w.ending || !who || who.isBystander) return;
    if (who.isDanger) {
      falls(who, "pistol");
      Object.assign(who, { holds: undefined, isDone: true, wind: 0 });
      pose(who, "scared", 7);
      tell("clean", { early: true });
      w.ending = "right";
    } else {
      falls(who, "pistol");
      Object.assign(who, { holds: undefined, isDone: true, wind: 0 });
      pose(who, "hurt", 8);
      tell("wrong");
      w.ending = "wrong";
    }
    w.t = 0;
  };

  /** Follows a beanbag, off the doors if they are in the way. */
  const shoot = ({ from, way, wider = 0 }) => {
    if (cooling || w.bags <= 0 || w.duck > 0.25) { if (!w.bags && !cooling) tell("empty"); return; }
    if (w.next?.isTop && w.phase !== "ride" && !w.isDrawn) return;
    w.bags -= 1;
    w.fired += 1;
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
      if (isThrough) for (const prop of w.props) { if (prop.isShow) continue; for (const part of prop.now) { const far = meet(start, on, part); if (far < best.far) best = { far }; } }
      else if (w.stow) for (const part of w.stow.now) if (meet(start, on, part, 0.07 + wider) < best.far) best = { far: meet(start, on, part, 0.07 + wider), isStow: true };
      for (const who of all) {
        for (const part of w.shape(who)) {
          if (part.zone === "cable") continue;
          const far = meet(start, on, part);
          if (far < best.far) best = { far, who, zone: part.zone };
          // A gun is small, and a bag is as wide as a hand.
          if (part.zone === "thing" && isArmed(who)) { const near = meet(start, on, part, 0.055 + wider); if (near < thing.far) Object.assign(thing, { far: near, who, zone: part.zone }); }
        }
      }
      if (thing.who && (thing.far <= best.far + 0.05 || best.who === thing.who || !best.who)) if (thing.far < best.far + 0.6) best = thing;
    }
    path.push(start.map((is, side) => is + on[side] * best.far));
    if (!isThrough) tell("clang");
    w.flying.push({ path: isThrough ? [from, path[2]] : path, t: 0 });
    if (best.isStow) { knock(); return; }
    const { who, zone } = best;
    if (w.next?.isTop && isThrough) { settleTop(who); return; }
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
      Object.assign(who, { holds: undefined, draws: undefined, isDone: true, state: "plain", wind: 0, does: undefined });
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

  /** The solids that somebody is made of at this step. */
  w.shape = (who) => {
    if (who.shaped !== moment) Object.assign(who, { shaped: moment, boxes: boxes({ ...who, at: who.at_ }, w.squeeze) });
    return who.boxes;
  };
  const settled = () => w.hadGuns && !w.cast.some(isArmed);

  // What got in by itself. On a ride with nobody else there is always something behind you, and the doors show it.
  const STOWS = {
    balloon: { say: "Something got in behind you. Hit it, off the doors.", hit: "One bag to spare.", sound: "pop", isGift: true },
    parcel: { say: "Somebody has left a parcel. It's ticking.", hit: "It was a clock. There was a bag in with it.", sound: "clean", isGift: true },
    pigeon: { say: "There's a pigeon. It hasn't said which floor.", hit: "It's fine. It's furious.", sound: "coo" },
    gun: { say: "That gun has slid in behind you. Somebody will want it.", hit: "Down the gap, and down the shaft.", sound: "shaft", isGift: true },
  };
  const board = (kind) => {
    const side = dice.below(2) ? 1 : -1;
    w.stow = { kind, x: side * (0.5 + dice() * 0.3), z: -1.1 - dice() * 0.3, t: 0, stays: 3, now: [] };
    say(STOWS[kind].say);
  };
  const knock = () => {
    const { hit, sound, isGift } = STOWS[w.stow.kind];
    say(hit);
    tell(sound);
    if (isGift) w.spare = Math.min(SPARE, w.spare + 1);
    if (w.stow.kind === "pigeon") Object.assign(w.stow, { isCross: true, t: 0 }); else { tell("gift"); w.stow = undefined; }
  };

  const ride = () => {
    if (w.t === 1) {
      plan();
      w.isTold = false;
      for (const one of w.riders) one.stays -= 1;
      if (w.next.isTop) say(w.number.last[0]);
      else if (!w.riders.length) {
        const word = w.number.word(w.floor, w.from);
        if (word) say(word);
        w.isTold = Boolean(word);
        if (w.stow) { if (!word) say(STOWS.gun.say); } else if (w.floor === 1 || !word) board(w.did.rides + w.past.length < 3 ? "balloon" : ["balloon", "parcel", "pigeon"][dice.below(3)]);
      } else say(w.riders.some((is) => is.isNumber || is.isOther) ? "" : line(HABITS.lines));
      if (w.isStuck && !w.isTold && w.stow?.kind !== "gun") say("Somebody up there still has a gun. Same floor again.");
    }
    if (w.t === 210 && w.next.isTop) say(w.number.last[1]);
    for (const one of w.riders) one.habit?.(one, w, pose);
    const acts = w.riders.find((is) => is.acts);
    if (w.t === 26 && !acts) {
      const one = w.riders.find((is) => !is.hasActed && is.brings);
      if (one) {
        Object.assign(one, { acts: true, hasActed: true, t: 0, does: undefined });
        // A gun on the floor is a gun in somebody's hand.
        if (w.stow?.kind === "gun" && w.isWarned) Object.assign(one, { isTrouble: true, isFound: true });
      }
    }
    if (acts) {
      acts.t += acts.state === "plain" ? 1 : 0;
      if (acts.t === 1) pose(acts, acts.isFound ? "crouch" : "coat", 16);
      if (acts.state === "plain" && acts.t === 44) {
        if (acts.isFound && w.stow?.kind !== "gun") Object.assign(acts, { isTrouble: false, brings: "sandwich" });
        if (acts.isFound) w.stow = undefined;
        acts.holds = acts.isTrouble ? "pistol" : acts.brings;
        // Longer than on a floor: there is no door to get behind.
        if (acts.isTrouble) { Object.assign(acts, { state: "draws", t: 1, target: "you", need: 1.4 }); pose(acts, "aim", 18); } else {
          pose(acts, "look", 16);
          if (!w.isWarned) { acts.isLesson = w.isWarned = true; if (isNew) say(`It's ${THINGS[acts.holds].name}. It won't always be.`); }
        }
      }
      if (!acts.isTrouble && acts.t > (acts.isLesson ? 160 : 80)) acts.acts = false;
      if (acts.isTrouble && acts.isDone) { Object.assign(acts, { stays: 0, isTrouble: false, acts: false }); w.t = Math.min(w.t, 90); }
    }
    for (const one of w.riders) if (one.isHurt) { one.acts = false; one.stays = Math.min(one.stays, 0); }
    // Somebody new gets as long as they need with the first thing in the mirror. Anybody else gets long enough to read.
    const isFirst = isNew && !scene && w.floor === 1 && w.past.length === 1;
    if (isFirst && w.t > 60 && !w.stow && !w.taught) w.taught = w.t;
    const long = w.next.isTop ? 400 : isFirst ? (w.taught ? w.taught + 45 : 600) : w.riders.some((is) => is.isNumber) ? 150 : w.riders.length ? 108 : w.isTold ? 210 : 100;
    if (w.t > long && !w.riders.some((is) => is.acts)) arrive();
  };

  const runs = () => {
    for (const one of [...w.runners]) {
      if (!one.isOut) {
        // They come when things are quiet, or as the doors start to shut.
        const isQuiet = settled() || !w.hadGuns, isLast = w.clear > 8 || w.t > w.lasts - 24;
        if (w.void || w.phase !== "open" || !isQuiet || !(one.starts === undefined ? isLast : w.t > one.starts)) continue;
        Object.assign(one, { isOut: true, walks: { at: 0, to: [one.place[0] * 0.5, DOOR + 0.25], pace: 0.055 }, age: 1, inks: { ...w.inks } });
        w.cast.push(one);
        tell("wait");
      } else if (one.isHurt) w.runners = w.runners.filter((is) => is !== one);
      else if (one.z < DOOR + 0.35 && w.gap > 0.45) {
        w.cast = w.cast.filter((is) => is !== one);
        w.runners = w.runners.filter((is) => is !== one);
        w.riders.push(Object.assign(one, { isRider: true, isRunner: false, home: one.place, walks: { at: 0, to: one.place, pace: 0.05 }, looks: undefined, boxes: undefined, shaped: undefined }));
        if (one.isNumber) w.number.boarded();
        tell("in");
      }
    }
  };

  const settle = () => {
    const armed = w.cast.some(isArmed);
    const done = !w.void && !armed;
    w.spare = Math.max(0, Math.min(SPARE, w.bags - BAGS));
    w.isStuck = armed && !w.void;
    if (done) {
      if (!w.hadGuns && !w.fired && w.next.line) w.spare = Math.min(SPARE, w.spare + 1);
      if (w.floor === top) { w.phase = "won"; w.t = 0; tell("won"); return; }
      const isLeft = w.hadGuns && !w.riders.length && !w.stow && w.floor > 6 && w.loose.some((is) => is.thing === "pistol") && dice() < 0.3;
      w.floor += 1;
      if (isLeft) board("gun");
    }
    for (const one of w.riders) one.inks = { ...w.inks };
    Object.assign(w, { phase: "ride", t: 0, cast: [], props: [], gap: 0, isDark: false, light: 1, bags: BAGS + w.spare, runners: [] });
  };

  /** Floor 40: the number, whoever they came with, and one bag. */
  const last = () => {
    if (w.phase !== "open") return;
    const pair = w.cast.filter((is) => !is.isBystander), danger = pair.find((is) => is.isDanger), other = pair.find((is) => !is.isDanger);
    if (!w.isDrawn && w.t > 130) {
      w.isDrawn = true;
      for (const one of pair) { Object.assign(one, { holds: "pistol", does: undefined, habit: undefined, turn: 0, gaze: 0, state: "out", target: w.cast.indexOf(one === danger ? other : danger) }); one.turnsTo = Math.atan2(w.cast[one.target].x - one.x, -(w.cast[one.target].z - one.z)); pose(one, "aim", 18); }
      w.t = 131;
    }
    if (w.isDrawn && !w.ending) {
      if (w.t > 155) { for (const one of pair) one.wind += 1; if (w.t === 156) tell("tell", { x: 0 }); }
      if (danger.wind >= 120) { fires(danger); w.ending = "late"; w.t = 0; }
    }
    if (w.ending) {
      if (w.ending === "wrong" && w.t === 40) fires(danger);
      if (w.ending === "right" && w.t === 40) { pose(other, "low", 20); other.wind = 0; }
      if (w.t > 110) { w.phase = "won"; w.t = 0; tell("won"); }
    }
  };

  const step = (ctl = {}) => {
    w.t += 1;
    w.steps += 1;
    moment += 1;
    if (cooling) cooling -= 1;
    if (rest) rest -= 1;
    if (pressed) pressed -= 1;
    const isUp = w.phase === "opening" || w.phase === "open" || w.phase === "closing" || w.phase === "ride";
    w.duck = Math.max(0, Math.min(1, w.duck + (ctl.duck && isUp ? 0.14 : -0.14)));
    const slide = w.duck * w.duck * (3 - 2 * w.duck);
    w.cam = [slide * 0.2, EYE - slide * 0.08, STAND];
    w.behind = slide;

    if (w.phase === "ride") ride();
    else if (w.phase === "opening") {
      const by = Math.min(1, w.t / OPENS);
      w.gap = by * by * (3 - 2 * by);
      if (by >= 1) { w.phase = "open"; w.t = 0; }
    } else if (w.phase === "open" && !w.next.isTop) {
      w.clear = settled() || w.void ? w.clear + 1 : 0;
      // What the floor has to say for itself comes with the end of its joke, or once nobody there can shoot.
      if (!w.void && !w.said && (w.hadGuns ? w.clear === 6 && w.next.after : w.t === Math.max(20, w.lasts - 52) && w.next.line)) say(w.hadGuns ? w.next.after : w.next.line);
      const isWaiting = w.runners.some((is) => is.starts !== undefined) && !w.void && w.t < 210 && !w.cast.some(isArmed);
      if ((w.t > w.lasts || w.clear > 26) && !isWaiting) { w.phase = "closing"; w.t = 0; tell("shut"); }
      else if (ctl.close && !pressed) {
        // It is connected about one time in three.
        pressed = 24;
        if (dice() < 0.34) { w.phase = "closing"; w.t = 0; tell("shut"); } else tell("dud");
      }
    } else if (w.phase === "closing") {
      const isHeld = ctl.hold && w.runners.length && w.t < 170;
      if (isHeld && !w.wasHeld) tell("held");
      w.wasHeld = isHeld;
      w.gap = Math.max(0, Math.min(1, w.gap + (isHeld ? 0.06 : -1 / (w.runners.some((is) => is.isOut) ? SHUTS * 1.7 : SHUTS))));
      if (w.gap <= 0) settle();
    }
    if (w.next?.isTop) last();
    if (w.phase === "opening" || w.phase === "open" || w.phase === "closing") runs();
    if (w.lights && w.phase === "open" && w.t >= w.lights) w.lights = 0;
    // No quicker than this: a room that goes dark and comes straight back is a flash.
    w.light += ((w.isDark && w.phase !== "ride" && (w.next.lights === undefined || w.lights) ? 0.34 : 1) - w.light) * 0.09;

    for (const prop of w.props) {
      if (prop.with !== undefined) prop.from ??= w.cast[prop.with].x;
      const dx = prop.with === undefined ? 0 : w.cast[prop.with].x - prop.from;
      const falls = prop.falls && w.phase === "open" && w.t > prop.falls && (prop.y ?? 0) > -1.15;
      if (falls) prop.y = Math.max(-1.15, (prop.y ?? 0) - 0.006 * (w.t - prop.falls));
      if (!prop.now || falls || prop.was !== dx || prop.tight !== w.squeeze) Object.assign(prop, { now: solids(prop, w.inks, w.squeeze, dx), was: dx, tight: w.squeeze });
    }
    if (w.phase !== "over" && w.phase !== "won") for (const who of [...w.cast, ...w.riders]) { live(who); if (w.phase === "over") break; }
    for (const one of w.riders) if (!one.walks && one.isRider) one.face += ((one.faces ?? Math.PI) - one.face) * 0.2;
    if (w.stow) { w.stow.t += 1; w.stow.now = stowed(w.stow, w.inks ?? {}, w.squeeze); }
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
