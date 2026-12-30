import { painter } from "./draw.js";
import { SIDES, WALL } from "./floor.js";
import { band } from "./music.js";
import { boxes, loose } from "./people.js";
import { robot } from "./robot.js";
import { BAGS, DOOR, HALF, HIGH, HITS, LANDINGS, LENS, SPARE, STAND, TOP, needs, ray, run, seen } from "./sim.js";
import { B, T, box, put } from "./solid.js";

const YELLOW = [0.933, 0.913, 0.235], INK = [0.09, 0.082, 0.106], PAPER = [0.965, 0.941, 0.886];
const make = (tag, name, into) => { const is = Object.assign(document.createElement(tag), { className: name }); into.append(is); return is; };
const round = (centre, r, ink) => ({ ends: [centre[0], centre[1], centre[2], r, centre[0], centre[1], centre[2] + 0.004, r, 1, 0, 0, 1], ink, cut: true, glows: true });
/** The yellow at the end of a gun that is about to fire: a ring that closes, and eight rays when it does. */
const star = (at, by, isFlash, cam) => {
  // Drawn a little nearer than it is, along the way that it is seen, so that nobody's head is in front of it.
  const [x, y, z] = at.map((is, side) => is + (cam[side] - is) * 0.14);
  const size = isFlash ? 0.3 : 0.09 + 0.04 * by, out = [round([x, y, z - 0.012], size, YELLOW), round([x, y, z - 0.02], isFlash ? 0 : size * 0.62 * (1 - by), INK)];
  if (isFlash) for (let at = 0; at < 8; at += 1) { const turn = at * 0.785, far = 0.62 + (at % 2) * -0.2; out.push({ ends: [x, y, z - 0.012, 0.09, x + Math.cos(turn) * far, y + Math.sin(turn) * far, z - 0.012, 0.004, 0, 0, 1, 0.1], ink: YELLOW, glows: true }); }
  return out;
};
const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

// The lift: steel in front, dark wood behind, one lamp above.
const STEEL = [0.2, 0.215, 0.265], EDGE = [0.1, 0.1, 0.13];
const LIFT = { wood: [0.45, 0.22, 0.15], panel: [0.56, 0.29, 0.19], floor: [0.16, 0.13, 0.16], brass: [0.8, 0.62, 0.36], lamp: [0.98, 0.93, 0.8], ink: INK, paper: PAPER, steel: STEEL };
const CAR = [
  B("floor", 0, -0.05, -0.4, 1.5, 0.05, 1.8), B("wood", 0, 1.4, -2.1, 1.5, 1.5, 0.05), B("wood", -1.5, 1.4, -0.4, 0.05, 1.5, 1.8), B("wood", 1.5, 1.4, -0.4, 0.05, 1.5, 1.8), B("paper", 0, 2.8, -0.4, 1.5, 0.05, 1.8),
  ...[-1, 0, 1].flatMap((x) => [B("panel", x * 0.94, 1.72, -2.04, 0.4, 0.62, 0.012), B("panel", x * 0.94, 0.5, -2.04, 0.4, 0.36, 0.012)]), T("brass", -1.4, 0.98, -1.96, 0.028, 1.4, 0.98, -1.96, 0.028),
  ...[-1.1, 0, 1.1].map((x) => T("brass", x, 0.98, -2.05, 0.02, x, 0.98, -1.96, 0.02)), { ...T("lamp", 0, 2.75, -0.8, 0.42, 0, 2.72, -0.8, 0.42, 1, true), glows: true },
];
const CLOTHES = { inks: { ...LIFT, red: [0.79, 0.2, 0.16], skin1: [0.86, 0.62, 0.44], hair0: INK, sky: [0.56, 0.82, 0.88], main: [0.79, 0.2, 0.16] }, wear: { top: "red", legs: "ink", hat: "pillbox", hue: "red", main: "red", skin: "skin1", hair: "hair0", cut: "short", gloves: "paper", shoes: "ink" } };

/** What happened on the roof, by what you did: first if the number was in danger, then if they were the danger. */
const ENDS = {
  right: [["The right one.", "NUMBER never noticed who was watching them. They'd like the ground floor, please."], ["The right one.", "NUMBER had come up here to do something, and now it's down the side of the building. The other one would like the ground floor, please."]],
  wrong: [["The wrong one.", "That was NUMBER, who was the one being watched. The other one said thank you."], ["The wrong one.", "They were frightened. NUMBER wasn't, and said thank you."]],
  late: [["Too late.", "You had one bag. You've still got it."], ["Too late.", "You had one bag. You've still got it."]],
};

export const mount = ({ stage, dice, input, sound, save, settings, asked, say }) => {
  const canvas = make("canvas", "", stage);
  const paint = painter(canvas, () => game.draw());
  const words = make("div", "up", stage);
  // Known before the first touch, since the first ride is when somebody needs to know which buttons they have.
  words.classList.toggle("touch", Boolean(globalThis.matchMedia?.("(pointer: coarse)").matches));
  const left = make("div", "left", words), right = make("div", "right", words), number = make("b", "", left), name = make("div", "name", words), said = make("div", "said", words), label = make("div", "label", words);
  label.textContent = "Balloon, behind you";
  const cross = make("div", "cross", words), hand = make("div", "hand", words), menu = make("div", "menu", words);
  const hits = Array.from({ length: HITS }, () => make("i", "", left)), bags = Array.from({ length: BAGS + SPARE }, () => make("i", "", right));
  const keys = Object.fromEntries([["Hide", "duck"], ["Close", "close"], ["Hold", "hold"]].map(([label, action]) => { const is = Object.assign(make("button", "", hand), { textContent: label }); input.button(is, action); return [action, is]; }));

  input.bind({
    fire: ["Pointer", "Space", "Enter"], duck: ["Pointer2", "ShiftLeft", "ShiftRight", "KeyS"], hold: ["KeyE", "KeyF"], close: ["KeyC", "KeyQ"],
    left: ["ArrowLeft"], right: ["ArrowRight"], up: ["ArrowUp"], down: ["ArrowDown"],
  });
  // One part at a time, so that a bad one is only itself. Version 1 had a building of twenty floors.
  const whole = (is, least, most, or) => (Number.isInteger(is) && is >= least && is <= most ? is : or);
  const known = (kept) => ({ best: whole(kept.best, 1, TOP, 1), wins: whole(kept.wins, 0, 1e6, 0) });
  const record = known(save.read(2) ?? save.read(1) ?? {});
  save.joins((was, now) => { const { best, wins } = known(was); return { best: Math.max(best, now.best), wins: Math.max(wins, now.wins) }; });
  const keep = () => Object.assign(record, save.write(2, record));
  const isRobot = asked.has("robot"), one = asked.get("scene");
  const at = whole(Number(asked.get("floor")), 1, TOP, undefined);
  // An address that starts higher up, or plays by itself, is for looking at and earns nothing.
  const isKept = !isRobot && !at && !one;
  const play = isRobot && robot({ react: Number(asked.get("robot")) || 400, dice, reads: !asked.has("waits") });
  const scene = one ? { name: one, isTrue: asked.get("odd") !== "no", someone: asked.get("someone") ?? undefined } : undefined;
  let going, w, wide = 1, high = 1, ratio = 1, lens = LENS(16 / 9), aim = [0, 0], pointed = [0, 0], shake = 0, told = "", shut = 0, start = 1, ending = 0, pushed = 0, byKeys = false, isFresh = true, isTaught = false, hint = "", raised = 1;
  const music = band(sound);

  const begin = (floor) => {
    start = floor;
    isFresh = record.best < 11;
    // Whoever has been past the lobby, or has hit the balloon since the page was opened, needn't wait for it again.
    isTaught ||= record.best > 1;
    going = run({ dice, floor, isNew: isFresh, isTaught, scene });
    w = going.w;
    w.squeeze = lens.squeeze;
    menu.hidden = true;
    told = said.textContent = hint = "";
  };
  const ask = (title, text) => {
    menu.replaceChildren();
    make("h2", "", menu).textContent = title;
    if (text) make("p", "", menu).textContent = text;
    const line = make("div", "", menu);
    for (const floor of LANDINGS.filter((is) => is <= record.best)) {
      const button = make("button", "", line);
      button.textContent = floor === 1 ? "Lobby" : `Floor ${floor}`;
      button.dataset.floor = floor;
      button.addEventListener("click", () => begin(floor));
    }
    menu.hidden = false;
  };
  const over = () => {
    if (isKept) {
      if (w.phase === "won") record.wins += 1;
      keep();
    }
    const { guns, early, sorry, rides, pairs } = w.did, end = w.phase === "won" && w.ending && ENDS[w.ending][w.number.isDanger ? 1 : 0];
    const line = [
      `${guns || "No"} ${guns === 1 ? "gun" : "guns"} out of hands${early ? `, ${early} of them early` : ""}.${pairs ? ` ${pairs} ${pairs === 1 ? "pair" : "pairs"} at once.` : ""}`,
      sorry ? `${sorry} ${sorry === 1 ? "person is" : "people are"} owed an apology.` : "Nobody is owed an apology.",
      rides ? `${rides} delivered to their floor.` : "",
    ];
    const title = end ? end[0] : `Floor ${w.floor}.`, text = `${end ? `${end[1].replaceAll("NUMBER", `Number ${w.number.id}`)} ` : ""}${line.join(" ").trim()}`;
    ask(title, text);
    say(`${title} ${text}`);
    shut = 36;
  };

  // What somebody new hasn't tried is told on two rides, and only on one with nothing else to look at or to read. On a floor
  // it would say something about who is there.
  const hinted = { duck: 0, close: 0 };
  const isTouch = () => words.classList.contains("touch");
  const remind = () => {
    if (!isFresh || play || w.past.length < 2 || w.next.isTop || w.isTold || w.riders.some((is) => is.isAdmirer || is.isConga || is.isNumber || is.isOther) || w.stow?.kind === "gun") return "";
    if (hinted.hit && hinted.duck < 2) { hinted.duck += 1; return `${isTouch() ? "Hide" : "Shift, or the other button,"} gets you behind the door, until they've fired.`; }
    if (w.floor > 4 && hinted.close < 2) { hinted.close += 1; return `${isTouch() ? "Close" : "C"} shuts the doors, about one time in three.`; }
    return "";
  };
  const isAsked = () => isFresh && !play && !hinted.hold && !w.void && w.runners.some((is) => is.isOut && is.starts === undefined);
  const holds = () => (isAsked() ? (isTouch() ? "Somebody wants the lift. Hold the doors?" : "Somebody wants the lift. E holds the doors.") : "");
  const pan = (x) => Math.max(-1, Math.min(1, x / 3));
  const heard = {
    ding: () => music.ding(w.floor),
    thump: () => { sound.tone({ from: 160, to: 50, length: 0.12, loud: 0.35 }); sound.noise({ filter: "lowpass", from: 900, to: 200, length: 0.09, loud: 0.2 }); },
    tell: ({ x }) => sound.tone({ from: 1900, to: 2400, shape: "triangle", length: 0.12, loud: 0.08, pan: pan(x) }),
    bang: ({ x }) => sound.noise({ filter: "lowpass", from: 5000, to: 200, length: 0.35, loud: 0.5, pan: pan(x) }),
    clean: () => { sound.tone({ from: 700, to: 1400, shape: "square", length: 0.08, loud: 0.06 }); sound.tone({ from: 2100, length: 0.25, loud: 0.05, at: 0.05 }); },
    ow: music.ow, wrong: music.sorry, mend: music.mend, hit: music.slip,
    clang: () => sound.tone({ from: 520, to: 480, shape: "square", length: 0.15, loud: 0.06 }),
    miss: () => sound.tone({ from: 480, to: 440, shape: "square", length: 0.2, loud: 0.05 }),
    thud: () => sound.tone({ from: 110, to: 70, length: 0.1, loud: 0.2 }),
    empty: () => sound.tone({ from: 900, length: 0.03, loud: 0.05 }), dud: () => sound.tone({ from: 700, length: 0.04, loud: 0.06 }),
    pop: () => { sound.noise({ filter: "highpass", from: 1800, length: 0.05, loud: 0.4 }); sound.tone({ from: 300, to: 1200, length: 0.09, loud: 0.12 }); },
    coo: () => [0, 0.16, 0.42].forEach((late, nth) => sound.tone({ from: 430 - nth * 30, to: 330, shape: "triangle", length: 0.2, loud: 0.12, attack: 0.05, at: late })),
    // It hits the sides on the way down, and it's forty floors.
    shaft: () => [0, 0.3, 0.75, 1.35].forEach((late, nth) => sound.tone({ from: 900 - nth * 170, to: 700 - nth * 150, shape: "square", length: 0.12, loud: 0.05 - nth * 0.011, at: late })),
    gift: () => sound.tone({ from: 990, to: 1320, length: 0.2, loud: 0.07, at: 0.12 }),
    won: () => { if (w.ending === "right") music.win(); },
    shut: () => sound.noise({ filter: "lowpass", from: 300, to: 500, length: 0.4, loud: 0.08, attack: 0.2 }),
    wait: () => sound.tone({ from: 520, to: 700, shape: "triangle", length: 0.2, loud: 0.1 }),
    both: ({ isOne }) => (isOne ? [0, 4, 7, 12] : [0, 4, 7]).forEach((up, nth) => sound.tone({ from: 660 * 2 ** (up / 12), shape: "triangle", length: 0.3, loud: 0.1, at: 0.08 + nth * 0.07 })),
    growl: ({ x }) => [0, 0.3].forEach((late) => sound.tone({ from: 92, to: 74, shape: "sawtooth", length: 0.26, loud: 0.12, attack: 0.05, at: late, pan: pan(x) })),
    woof: () => [0, 0.2].forEach((late) => { sound.tone({ from: 420, to: 190, shape: "square", length: 0.09, loud: 0.09, at: late }); sound.noise({ filter: "bandpass", from: 900, to: 500, length: 0.07, loud: 0.15, at: late }); }),
    // Somebody has had a ride, so holding the doors needs no more telling. A party gets in without it.
    in: ({ who }) => { if (who.starts === undefined) hinted.hold = true; },
  };

  // There is always a lift to look at, with the choice of floors over it for somebody who has one.
  begin(at ?? 1);
  if (record.best > 10 && isKept) ask("Going up", record.wins ? `${record.wins} ${record.wins === 1 ? "night" : "nights"} seen through to the roof.` : "");

  const people = (from) => from.flatMap((who) => w.shape(who));
  const lights = (from) => from.flatMap((who) => {
    const { muzzle } = w.shape(who);
    return muzzle && who.holds === "pistol" && (who.flash || who.wind) ? star(muzzle, Math.min(1, who.wind / needs(w.floor)), who.flash, from === w.riders ? [0, w.cam[1], 2 * DOOR - w.cam[2]] : w.cam) : [];
  });
  const room = () => {
    const { look: { wall, ground }, inks, squeeze } = w, side = SIDES * squeeze;
    const all = [
      { is: box([0, -0.05, 4.5], [side, 0.05, 3.4]), ink: ground, isRoom: true }, { is: box([0, 1.7, WALL + 0.1], [side, 1.8, 0.1]), ink: wall, isRoom: true }, { is: box([0, 3.5, 4.5], [side, 0.05, 3.4]), ink: wall, isRoom: true },
      { is: box([-side - 0.1, 1.7, 4.5], [0.1, 1.8, 3.4]), ink: wall, isRoom: true }, { is: box([side + 0.1, 1.7, 4.5], [0.1, 1.8, 3.4]), ink: wall, isRoom: true }, { is: box([0, 0.06, WALL - 0.01], [side, 0.06, 0.02]), ink: inks.paper, isRoom: true },
    ];
    // A roof has nothing over it.
    if (w.next?.isTop) all.splice(2, 1);
    for (const prop of w.props) all.push(...prop.now);
    all.push(...people(w.cast), ...lights(w.cast), ...(w.dog?.isOut ? w.dog.now : []));
    for (const one of w.loose) all.push(...loose(one));
    return all;
  };
  const bag = (all) => {
    for (const { path, t } of w.flying) {
      const by = Math.min(1, t / 5) * (path.length - 1), leg = Math.min(path.length - 2, Math.floor(by)), part = by - leg;
      const spot = path[leg].map((is, side) => is + (path[leg + 1][side] - is) * part);
      if (t === 0) { spot[1] -= 0.2; spot[2] += 0.3; }
      all.push({ ends: [spot[0] - 0.02, spot[1], spot[2], 0.055, spot[0] + 0.02, spot[1], spot[2], 0.05, 0, 1, 0, 0.8], ink: PAPER });
    }
    return all;
  };
  const car = put(CAR, [0, 0, 0], AXES, (is) => LIFT[is]);
  /** What is in the lift, for the doors to show: you are, too. */
  const inside = () => {
    const { way } = ray(w.cam, lens, ...aim), to = w.cam.map((is, side) => is + way[side] * 3);
    const me = boxes({ x: 0, z: -0.62, face: Math.PI, pose: "aim", was: "low", holds: "beanbag", at: [...to, 1], eased: raised, age: w.steps, inks: CLOTHES.inks, wear: { ...CLOTHES.wear, hat: w.hat } });
    return [...car, ...people(w.riders), ...lights(w.riders), ...(w.stow?.now ?? []), ...(w.dog && !w.dog.isOut ? w.dog.now : []), ...me];
  };
  const front = () => {
    const half = HALF * w.squeeze, lamp = w.squeeze < 1 ? 0.075 : 0.1, lit = w.gap > 0.02 && w.look ? w.look.wall : EDGE;
    return put([
      B("steel", -half - 1, 1.5, DOOR, 1, 2, 0.01), B("steel", half + 1, 1.5, DOOR, 1, 2, 0.01), B("steel", 0, HIGH + 1, DOOR, half, 1, 0.01),
      ...[-1, 1].flatMap((x) => [{ ...B("edge", x * (half + 0.02), 1.15, DOOR - 0.012, 0.02, 1.16, 0.004), glows: true }, { ...B("lit", x * (half + 0.004), 1.15, DOOR - 0.016, 0.005, 1.16, 0.004), glows: true }]),
      { ...B("edge", 0, HIGH + 0.02, DOOR - 0.012, half + 0.04, 0.02, 0.004), glows: true }, B("floor", 0, -0.05, 0.4, 2, 0.05, 0.9),
      ...Array.from({ length: TOP }, (_, at) => ({ ...T(at + 1 === w.floor ? "now" : at + 1 < w.floor ? "paper" : "edge", half + lamp + (at % 2) * lamp * 0.65, 1.02 + (at >> 1) * 0.05, DOOR - 0.02, 0.016, half + lamp + (at % 2) * lamp * 0.65, 1.02 + (at >> 1) * 0.05, DOOR - 0.021, 0.016, 1, true), glows: true })),
    ], [0, 0, 0], AXES, (is) => ({ ...LIFT, edge: EDGE, lit, now: [0.95, 0.42, 0.25] })[is]);
  };

  const game = {
    step() {
      if (paint.isLost) return;
      if (shut) shut -= 1;
      music.at(w, !menu.hidden);
      if (!menu.hidden) { if (!shut && input.pressed("fire")) begin(start); return; }
      const go = (less, more) => input.held(more) - input.held(less);
      const { pointer } = input, spot = [pointer.x, pointer.y];
      if (spot[0] !== pointed[0] || spot[1] !== pointed[1]) { pointed = spot; byKeys = false; aim = [(spot[0] / wide) * 2 - 1, 1 - (spot[1] / high) * 2]; words.classList.toggle("touch", pointer.kind === "touch"); }
      const [across, along] = [go("left", "right"), go("down", "up")];
      // Slow at first, to be exact with, and quick when it's held.
      pushed = across || along ? Math.min(1, pushed + 0.09) : 0;
      const pace = 0.008 + 0.047 * pushed * pushed;
      if (pushed) byKeys = true;
      aim = [aim[0] + across * pace, aim[1] + along * pace * 1.5].map((is) => Math.max(-1, Math.min(1, is)));
      const ctl = play ? play(w) : { duck: input.held("duck"), hold: input.held("hold"), close: input.pressed("close"), shot: input.pressed("fire") && { ...ray(w.cam, lens, ...aim), wider: byKeys || pointer.kind === "touch" ? 0.05 : 0 } };
      if (ctl.duck) hinted.duck = 2;
      if (ctl.close) hinted.close = 2;
      if (play && ctl.shot) { const { way } = ctl.shot; aim = [way[0] / way[2] / lens.wide, (way[1] / way[2] + lens.shift) / lens.high]; }
      going.step(ctl);
      if (isKept && w.floor > record.best) { record.best = w.floor; keep(); }
      if (w.phase !== "ride") hint = ""; else if (w.t === 1) hint = remind();
      // Your own arm would be in front of whoever you aim at, which is where their hands are.
      raised += ((w.riders.length ? 0 : 1) - raised) * 0.14;
      shake *= 0.86;
      for (const event of w.events) { heard[event.what]?.(event); if (event.what === "pop") isTaught = true; if (event.what === "hit") { shake = 1; hinted.hit ||= !event.isRider; } if (event.what === "bang") shake = Math.max(shake, 0.4); if (event.what === "over") ending = 50; if (event.what === "won") ending = 1; }
      w.events.length = 0;
      // Long enough to see who it was.
      if (ending && !(ending -= 1)) over();
    },
    draw() {
      // One knock and not a rattle, which would make every edge flicker.
      const jolt = settings.calm ? 0 : shake * 0.06;
      const cam = [w.cam[0], w.cam[1] + jolt, w.cam[2]];
      const [across, down] = [canvas.width, canvas.height];
      const flat = (x, y) => [((x - cam[0]) / (DOOR - cam[2]) / lens.wide + 1) / 2 * across, (((y - cam[1]) / (DOOR - cam[2]) + lens.shift) / lens.high + 1) / 2 * down];
      const half = HALF * w.squeeze, open = half * w.gap;
      const top = Math.min(down, Math.round(flat(0, HIGH)[1])), foot = Math.max(0, Math.round(flat(0, 0)[1]));
      const strip = (from, to) => { const [a, b] = [flat(from, 0)[0], flat(to, 0)[0]].map((is) => Math.max(0, Math.min(across, Math.round(is)))); return [a, foot, b - a, top - foot]; };
      const view = { cam, view: lens };
      paint.paint(front(), { ...view, within: [0, 0, across, down], back: STEEL, sun: [0.1, 0.6, -1], dim: [0.6, 0.6, 0.65] });
      if (open > 0) paint.paint(bag(room()), { ...view, within: strip(-open, open), back: w.look.wall.map((is) => is * w.light), lit: w.light, sun: w.look.sun, dim: w.look.dim, hasShade: true });
      if (open < half) {
        const lift = bag(inside()), spill = w.look && w.gap > 0 ? w.look.wall : [0, 0, 0];
        for (const [from, to] of [[-half, -open], [open, half]]) paint.paint(lift, { ...view, within: strip(from, to), back: STEEL, mirror: DOOR, gap: open, spill, sun: [0.35, 1, 0.75], dim: [0.42, 0.42, 0.56], wash: [0.36, 0.39, 0.46, 0.2], sheen: [flat(from, 0)[0], across * 0.7, 0.045] });
        for (const edge of [-open, open]) paint.paint([], { ...view, within: strip(edge - 0.012, edge + 0.012), back: EDGE });
      }
      // Getting behind the door brings the door across. Moving the view instead drags everybody past, there and back.
      if (w.behind > 0) {
        const edge = Math.round(across * (1 - 0.95 * w.behind)), jamb = Math.min(across - edge, flat(half, 0)[0] < across ? Math.round(across - flat(half, 0)[0]) : 0);
        const door = w.look && w.gap > 0 ? w.look.door.map((is) => is * w.light) : LIFT.panel;
        // On the back of it, a seam round the edge and a dent for everything that it has stopped, which move as it does.
        const shift = 1.9 * (1 - w.behind), on = (x, y, z = 1) => [cam[0] + (x + shift) * lens.wide * z, cam[1] + (y * lens.high - lens.shift) * z, cam[2] + z], [dark, light] = [door.map((is) => is * 0.8), door.map((is) => Math.min(1, is * 1.12))];
        const seam = (x, y, wide_, high_) => ({ is: box(on(x, y), [wide_ * lens.wide, high_ * lens.high, 0.0005]), ink: dark, glows: true });
        const back = [seam(-0.03, 0.86, 0.74, 0.005), seam(-0.03, -0.86, 0.74, 0.005), seam(-0.77, 0, 0.003, 0.865), seam(0.71, 0, 0.003, 0.865), ...w.dents.slice(-14).flatMap(([x, y]) => [round(on(x, y, 0.99), 0.034, dark), round(on(x - 0.008, y + 0.012, 0.98), 0.022, light)])];
        paint.paint(back, { ...view, within: [edge, 0, across - edge - jamb, down], back: door });
        paint.paint([], { ...view, within: [across - jamb, 0, jamb, down], back: STEEL });
        paint.paint([], { ...view, within: [edge, 0, Math.round(across * 0.008), down], back: EDGE });
      }
      number.textContent = w.floor;
      name.textContent = w.name;
      hits.forEach((is, index) => { is.classList.toggle("gone", index >= HITS - w.hits); is.hidden = index >= HITS; });
      bags.forEach((is, index) => { is.classList.toggle("gone", index >= w.bags); is.hidden = index >= Math.max(BAGS, w.bags); });
      const text = paint.isLost ? "The browser has taken the picture away. The lift is waiting for it. Start again is quicker." : holds() ? `${w.isPair ? `${w.said} ` : ""}${holds()}` : hint || w.said;
      if (text !== told) { told = said.textContent = text; say(text); }
      keys.hold.classList.toggle("now", isAsked());
      // On the balloon in the mirror, until somebody has hit one.
      const isNamed = w.phase === "ride" && w.stow?.kind === "balloon" && w.stow.now.length > 0 && isFresh && !isTaught && !play;
      label.hidden = !isNamed || !menu.hidden;
      if (isNamed) {
        const [x, y, z] = w.stow.now[0].ends, [across_, along_] = seen(w.cam, lens, [x, y, 2 * DOOR - z]);
        label.classList.toggle("over", across_ > 0);
        label.style.left = `${(across_ + 1) * 50}%`;
        label.style.top = `${(1 - along_) * 50}%`;
      }
      cross.style.left = `${(aim[0] + 1) * 50}%`;
      cross.style.top = `${(1 - aim[1]) * 50}%`;
      cross.hidden = !menu.hidden;
      words.style.setProperty("--jamb", `${(1 - half / (DOOR - STAND) / lens.wide) * 50}%`);
    },
    resize(width, height, pixels) {
      [wide, high, ratio] = [Math.max(1, width), Math.max(1, height), pixels];
      paint.size(Math.round(wide * ratio), Math.round(high * ratio));
      lens = LENS(wide / high);
      if (w) w.squeeze = lens.squeeze;
    },
    destroy() { paint.drop(); },
  };
  return game;
};
