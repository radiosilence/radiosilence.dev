import { painter } from "./draw.js";
import { box, loose } from "./people.js";
import { robot } from "./robot.js";
import { BAGS, DOOR, HALF, HIGH, HITS, LANDINGS, LENS, TOP, needs, ray, run } from "./sim.js";

const YELLOW = [0.93, 0.91, 0.24];
const make = (tag, name, into) => { const is = Object.assign(document.createElement(tag), { className: name }); into.append(is); return is; };
const star = ([x, y, z], size) => [
  { is: box([x, y, z], [size, size * 0.22, 0.006]), ink: YELLOW, glows: true }, { is: box([x, y, z], [size * 0.22, size, 0.006]), ink: YELLOW, glows: true },
];

export const mount = ({ stage, dice, input, sound, save, settings, asked, say }) => {
  const canvas = make("canvas", "", stage);
  const paint = painter(canvas);
  const words = make("div", "up", stage);
  const sign = make("div", "sign", words), number = make("b", "", sign), name = make("span", "", sign);
  const left = make("div", "left", words), right = make("div", "right", words), said = make("div", "said", words);
  const cross = make("div", "cross", words), hand = make("div", "hand", words), menu = make("div", "menu", words);
  const hits = Array.from({ length: HITS }, () => make("i", "", left)), bags = Array.from({ length: BAGS }, () => make("i", "", right));
  for (const [label, action] of [["Hide", "duck"], ["Hold doors", "hold"]]) input.button(Object.assign(make("button", "", hand), { textContent: label }), action);

  input.bind({
    fire: ["Pointer", "Space", "Enter"], duck: ["Pointer2", "ShiftLeft", "ShiftRight", "KeyS"], hold: ["KeyE", "KeyF"],
    left: ["ArrowLeft"], right: ["ArrowRight"], up: ["ArrowUp"], down: ["ArrowDown"],
  });
  const record = save.read(1) ?? { best: 1 };
  save.joins((was, now) => (was.best > now.best ? was : now));
  const isRobot = asked.has("robot"), one = asked.get("scene");
  const at = Number(asked.get("floor")) || undefined;
  const play = isRobot && robot({ react: Number(asked.get("robot")) || 400, dice, reads: !asked.has("waits") });
  const scene = one ? { name: one, isTrue: asked.get("odd") !== "no", someone: asked.get("someone") ?? undefined } : undefined;
  let game, w, wide = 1, high = 1, ratio = 1, lens = LENS(16 / 9), aim = [0, 0], pointed = [0, 0], shake = 0, told = "", shut = 0, start = 1, ending = 0, pushed = 0, byKeys = false;

  const begin = (floor) => {
    start = floor;
    game = run({ dice, floor, isNew: record.best < 11, scene });
    w = game.w;
    w.squeeze = lens.squeeze;
    menu.hidden = true;
    told = "";
  };
  const ask = (title, text) => {
    menu.replaceChildren();
    make("h2", "", menu).textContent = title;
    if (text) make("p", "", menu).textContent = text;
    const row = make("div", "", menu);
    for (const floor of LANDINGS.filter((is) => is <= record.best)) {
      const button = make("button", "", row);
      button.textContent = floor === 1 ? "Lobby" : `Floor ${floor}`;
      button.dataset.floor = floor;
      button.addEventListener("click", () => begin(floor));
    }
    menu.hidden = false;
  };
  const over = () => {
    record.best = Math.max(record.best, w.floor);
    record.best = save.write(1, record).best;
    const { guns, early, sorry, rides } = w.did;
    const line = [
      `${guns || "No"} ${guns === 1 ? "gun" : "guns"} out of hands${early ? `, ${early} of them early` : ""}.`,
      sorry ? `${sorry} ${sorry === 1 ? "person is" : "people are"} owed an apology.` : "Nobody is owed an apology.",
      rides ? `${rides} delivered to their floor.` : "",
    ];
    ask(w.phase === "won" ? `Floor ${TOP}. That's as far as it goes, for now.` : `Floor ${w.floor}.`, line.join(" "));
    say(`Floor ${w.floor}. ${line.join(" ")}`);
    shut = 36;
  };

  // Said once to somebody new, when it is of use and not before.
  const hint = () => {
    if (record.best > 5 || play) return "";
    const isTouch = words.classList.contains("touch");
    if (w.runner?.isOut && w.runner.starts === undefined && !hinted.hold) return isTouch ? "Hold the doors?" : "E holds the doors.";
    if (w.phase === "ride") return w.floor === 1 ? "Hit the gun. Or a knee, if you must." : w.floor === 5 ? (isTouch ? "Hide gets you behind the door." : "The right button, or Shift, gets you behind the door.") : "";
    return "";
  };
  const hinted = {};
  const heard = {
    ding: () => { sound.tone({ from: 1319, length: 0.5, loud: 0.12 }); sound.tone({ from: 1047, length: 0.7, loud: 0.12, at: 0.16 }); },
    thump: () => { sound.tone({ from: 160, to: 50, length: 0.12, loud: 0.35 }); sound.noise({ filter: "lowpass", from: 900, to: 200, length: 0.09, loud: 0.2 }); },
    tell: ({ x }) => sound.tone({ from: 1900, to: 2400, shape: "triangle", length: 0.12, loud: 0.08, pan: Math.max(-1, Math.min(1, x / 3)) }),
    bang: ({ x }) => sound.noise({ filter: "lowpass", from: 5000, to: 200, length: 0.35, loud: 0.5, pan: Math.max(-1, Math.min(1, x / 3)) }),
    clean: () => { sound.tone({ from: 700, to: 1400, shape: "square", length: 0.08, loud: 0.06 }); sound.tone({ from: 2100, length: 0.25, loud: 0.05, at: 0.05 }); },
    ow: () => sound.tone({ from: 330, to: 190, shape: "sawtooth", length: 0.25, loud: 0.1 }),
    wrong: () => { sound.tone({ from: 260, to: 120, shape: "sawtooth", length: 0.4, loud: 0.12 }); },
    clang: () => sound.tone({ from: 520, to: 480, shape: "square", length: 0.15, loud: 0.06 }),
    miss: () => sound.tone({ from: 480, to: 440, shape: "square", length: 0.2, loud: 0.05 }),
    thud: () => sound.tone({ from: 110, to: 70, length: 0.1, loud: 0.2 }),
    empty: () => sound.tone({ from: 900, length: 0.03, loud: 0.05 }),
    wait: () => sound.tone({ from: 520, to: 700, shape: "triangle", length: 0.2, loud: 0.1 }),
    held: () => { hinted.hold = true; },
    mend: () => sound.tone({ from: 660, to: 990, length: 0.3, loud: 0.1 }),
  };

  // There is always a lift to draw, and whoever has a choice of floors sees it behind the menu.
  begin(at ?? 1);
  if (record.best > 5 && !isRobot && !at && !scene) ask("Going up", "");

  const people = (from) => from.flatMap((who) => w.shape(who).map(({ is, tone }) => ({ is, tone })));
  const lights = (from) => from.flatMap((who) => {
    const { muzzle } = w.shape(who);
    if (!muzzle || !(who.flash || who.wind)) return [];
    return star(muzzle, who.flash ? 0.3 : 0.06 + 0.1 * Math.min(1, who.wind / needs(w.floor)));
  });
  const room = () => {
    const { floor } = w, tone = 0.62 + ((floor * 7) % 5) * 0.03;
    const all = [
      { is: box([0, -0.05, 6], [8, 0.05, 5]), tone: tone * 0.72 }, { is: box([0, 1.7, 8], [8, 1.8, 0.1]), tone }, { is: box([0, 3.5, 6], [8, 0.05, 5]), tone: tone * 1.1 },
      { is: box([-6 * w.squeeze, 1.7, 5], [0.1, 1.8, 4]), tone: tone * 0.95 }, { is: box([6 * w.squeeze, 1.7, 5], [0.1, 1.8, 4]), tone: tone * 0.95 },
    ];
    for (const { is, now, tone: its, glows } of w.props) all.push({ is: now ?? is, tone: its, ...(glows ? { ink: [0.35, 0.95, 0.55], glows: true } : {}) });
    all.push(...people(w.cast), ...lights(w.cast));
    for (const one of w.loose) all.push(...loose(one));
    return all;
  };
  const bag = (all) => {
    for (const { path, t } of w.flying) {
      const by = Math.min(1, t / 5) * (path.length - 1), leg = Math.min(path.length - 2, Math.floor(by)), part = by - leg;
      const spot = path[leg].map((is, side) => is + (path[leg + 1][side] - is) * part);
      if (t === 0) { spot[1] -= 0.2; spot[2] += 0.3; }
      all.push({ is: box(spot, [0.045, 0.045, 0.045]), tone: 0.9 });
    }
    return all;
  };
  /** What is in the lift, for the doors to show. */
  const inside = () => {
    const half = 1.5 * w.squeeze;
    const all = [
      { is: box([0, -0.05, -0.2], [half, 0.05, 1.6]), tone: 0.3 }, { is: box([0, 1.4, -1.85], [half, 1.5, 0.05]), tone: 0.42 },
      { is: box([-half, 1.4, -0.2], [0.05, 1.5, 1.6]), tone: 0.36 }, { is: box([half, 1.4, -0.2], [0.05, 1.5, 1.6]), tone: 0.36 }, { is: box([0, 2.75, -0.2], [half, 0.05, 1.6]), tone: 0.7 },
      { is: box([0, 1, -1.78], [half, 0.03, 0.03]), tone: 0.6 },
    ];
    all.push(...people(w.riders), ...lights(w.riders), ...me);
    return all;
  };
  // You, seen from the front: a dark shape and a gun.
  const me = [[[0, 1.55, -0.25], [0.12, 0.15, 0.12]], [[0, 1.12, -0.25], [0.24, 0.3, 0.13]], [[0, 0.42, -0.25], [0.18, 0.42, 0.11]], [[0.08, 1.2, 0.05], [0.05, 0.06, 0.2]]].map(([c, h]) => ({ is: box(c, h), tone: 0.12 }));

  return {
    step() {
      if (shut) shut -= 1;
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
      const ctl = play ? play(w) : { duck: input.held("duck"), hold: input.held("hold"), shot: input.pressed("fire") && { ...ray(w.cam, lens, ...aim), wider: byKeys || pointer.kind === "touch" ? 0.05 : 0 } };
      if (play && ctl.shot) { const { way } = ctl.shot; aim = [way[0] / way[2] / lens.wide, (way[1] / way[2] + lens.shift) / lens.high]; }
      game.step(ctl);
      shake *= 0.86;
      for (const event of w.events) { heard[event.what]?.(event); if (event.what === "hit") shake = 1; if (event.what === "bang") shake = Math.max(shake, 0.4); if (event.what === "over" || event.what === "won") ending = 50; }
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
      const top = Math.min(down, Math.round(flat(0, HIGH)[1]));
      const strip = (from, to) => { const [a, b] = [flat(from, 0)[0], flat(to, 0)[0]].map((is) => Math.max(0, Math.min(across, Math.round(is)))); return [a, 0, b - a, top]; };
      const view = { cam, view: lens };
      // The wall beside the door is about as light as the floor is, so that getting behind it and back isn't a flash.
      const wall = 0.2 + 0.36 * w.light * (w.phase === "ride" ? 0.6 : 1);
      paint.paint([], { ...view, within: [0, 0, across, down], back: [wall, wall, wall] });
      if (open > 0) paint.paint(bag(room()), { ...view, within: strip(-open, open), back: [0.6, 0.6, 0.6].map((is) => is * w.light), lit: w.light });
      if (open < half) {
        const lift = bag(inside());
        for (const [from, to] of [[-half, -open], [open, half]]) paint.paint(lift, { ...view, within: strip(from, to), back: [0.3, 0.3, 0.32], isMirror: DOOR, lit: 0.8, wash: [0.46, 0.48, 0.5, 0.3] });
        for (const edge of [-open, open]) paint.paint([], { ...view, within: strip(edge - 0.012, edge + 0.012), back: [0.08, 0.08, 0.08] });
      }
      // Getting behind the door brings the door across. Moving the view instead drags everybody past, there and back.
      const edge = Math.round(across * (1 - 0.95 * w.behind));
      paint.paint([], { ...view, within: [edge, 0, across - edge, down], back: [wall, wall, wall] });
      paint.paint([], { ...view, within: [edge, 0, w.behind ? Math.round(across * 0.008) : 0, down], back: [0.08, 0.08, 0.08] });
      number.textContent = w.floor;
      name.textContent = w.name;
      hits.forEach((is, index) => is.classList.toggle("gone", index >= HITS - w.hits));
      bags.forEach((is, index) => is.classList.toggle("gone", index >= w.bags));
      const text = w.said || hint();
      if (said.textContent !== text) said.textContent = text;
      if (w.said !== told) { told = w.said; say(told); }
      cross.style.left = `${(aim[0] + 1) * 50}%`;
      cross.style.top = `${(1 - aim[1]) * 50}%`;
      cross.hidden = !menu.hidden;
    },
    resize(width, height, pixels) {
      [wide, high, ratio] = [Math.max(1, width), Math.max(1, height), pixels];
      paint.size(Math.round(wide * ratio), Math.round(high * ratio));
      lens = LENS(wide / high);
      if (w) w.squeeze = lens.squeeze;
    },
    destroy() { paint.drop(); },
  };
};
