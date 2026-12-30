import { begin, doomed, enemy, lit, near, onLine, ready, step, wound } from "./room.js";
import { floors, rooms } from "./market.js";
import { replay, runs, targets } from "./runner.js";
import { join, kept, recall } from "./progress.js";
import { ALONE, hint, verdict } from "./words.js";
import { auction } from "./auction.js";
import { person } from "./people.js";
import { chain, lap, shutter, winch } from "./winch.js";

const gold = "#ffda5f", white = "#f2faf6", red = "#ff7958", blue = "#9cecff", green = "#8cf7c5";
const ink = "#091725", dim = "#a4bac6";
// How far the shutter is up before the winch is turned, when the loop is whole.
const GIVE = 16;
/** How near a loop round the winch is to being whole, from 0 when it is half done. */
const taut = (turn) => Math.max(0, turn * 2 - 1);
const pad = n => String(n).padStart(2, "0");

function draw(c, s, background, calm, view) {
  const rect = (x, y, w, h, colour) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  const label = (str, x, y, size, colour, align = "left", max = 602) => {
    c.fillStyle = colour;
    c.font = "bold " + size + "px B612, sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(str, x, y, max);
  };
  const line = (points, colour, width) => {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    for (const p of points) c.lineTo(p.x, p.y);
    c.stroke();
  };
  const circle = (p, r, colour, width = 2) => {
    c.beginPath();
    c.arc(p.x, p.y, r, 0, Math.PI * 2);
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  };
  const clock = s.time + s.after;
  c.drawImage(background, 0, 0);
  rect(13, 10, 28, 22, gold);
  label(pad(s.index + 1), 27, 21, 14, ink, "center");
  label(s.room.name, 50, 21, 16, white, "left", 212);
  if (s.won && !(view.isTall && view.touch)) label(verdict(s.returns, targets[s.index]), 276, 21, 13, gold);
  if (!view.touch) {
    const [does, colour] = s.won ? [s.index === rooms.length - 1 ? "Enter   Again" : "Enter   Next", green]
      : s.lost ? ["R   Try again", red] : [(s.time / 60).toFixed(1) + " s", white];
    label(does, 624, 21, s.won || s.lost ? 14 : 13, colour, "right");
    if (s.won) label("R   Replay", 520, 21, 13, dim, "right");
    else if (view.canSkip) label("]   Skip this room", 494, 21, 13, s.lost ? white : dim, "right");
    else label("M   Rooms", 505, 21, 12, dim, "center");
  }
  if (!s.won) {
    const tally = `${s.returns} / ${targets[s.index]} ${targets[s.index] === 1 ? "pull" : "pulls"}`, colour = s.returns > targets[s.index] ? dim : gold;
    if (view.touch) label(tally, 624, 21, view.isTall ? 20 : 15, colour, "right");
    else label(tally, 270, 21, 13, colour);
    if (!view.touch && !view.canSkip) label(floors[Math.floor(s.index / 4)], 355, 21, 13, dim);
  }

  c.save();
  c.beginPath();
  c.rect(0, 40, 640, 280);
  c.clip();
  if (s.room.shutter) {
    const y = s.room.exit, width = s.closes ? Math.round(68 * Math.min(1, (s.closes - s.time) / 45)) : 0;
    rect(557, y - 42, 83, 84, ink);
    rect(562, y - 35, 78, 70, "#193436");
    for (let i = 0; i < 10; i++) rect(565 + i * 7, y - 34, 3, 68, "#285651");
    for (let side of [-1, 1]) {
      const edge = y + side * 36;
      rect(560, edge - 2, 80, 5, s.closes ? green : dim);
      for (let k = width / 2; k < 34; k += 6) {
        rect(561, y + side * k - 3, 79, 5, "#4c6370");
        rect(563, y + side * k - 3, 77, 1, "#8ba0aa");
      }
    }
    rect(567, y - 55, 58, 19, ink);
    label(s.closes ? ((s.closes - s.time) / 60).toFixed(1) : "LIFT", 596, y - 45, 13, s.closes ? green : dim, "center");
    if (s.closes) {
      for (const x of [576, 590, 604]) line([{x, y:y-7},{x:x+6, y},{x, y:y+7}], green, 3);
    }
  }
  if (s.ice) {
    const b = s.ice, p = s.room.grip;
    rect(b.x, b.y, b.w, b.h, "#69c9ec77");
    for (let i = 0; i < 31; i++) {
      const x = b.x + i * 11 % 58, y = b.y + i * 17 % 74;
      rect(x, y, 7, 4, "#4b99ba");
      rect(x + 2, y - 1, 7, 3, "#9cdbed");
      rect(x + 3, y - 1, 4, 1, white);
    }
    circle(p, 24, ink, 6);
    circle(p, 24, onLine(s, p) ? white : blue, 3);
    for (let i = 0; i < 3; i++) {
      const x = Math.sin(i * Math.PI / 3) * 16, y = Math.cos(i * Math.PI / 3) * 16;
      line([{x:p.x-x,y:p.y-y}, {x:p.x+x,y:p.y+y}], white, 3);
    }
  }
  if (s.tray || s.parked) {
    const p = s.tray ?? s.parked, { x, y } = calm && s.dragging ? p.home : p;
    const b = s.room.tray.pad, active = s.parked || near(s.porter, b);
    rect(b.x, b.y, b.w, b.h, ink);
    rect(b.x + 3, b.y + 3, b.w - 6, b.h - 6, active ? "#ad7727" : "#326277");
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < b.w - 8; i += 9) rect(b.x + i + 3, b.y + 2 + j * (b.h - 8), 5, 6, active ? gold : blue);
    }
    label("PAD", b.x + 9, b.y + b.h - 16, 11, white);
    if (s.tray) {
      circle(p, 24, ink, 6);
      circle(p, 24, onLine(s, p) ? white : blue, 3);
    }
    for (const a of [-12, 7]) {
      rect(x + a, y + 7, 6, 9, ink);
      rect(x + a + 1, y + 10, 4, 3, dim);
    }
    rect(x - 17, y - 13, 34, 23, ink);
    rect(x - 15, y - 11, 30, 17, "#488099");
    rect(x - 13, y - 9, 26, 5, "#193d53");
    rect(x - 15, y - 2, 30, 3, blue);
    rect(x - 18, y - 16, 37, 3, white);
    for (let i = -10; i <= 10; i += 5) rect(x + i, y + 1, 2, 5, ink);
  }
  if (s.room.winch) {
    const at = s.room.winch, turned = s.hits.find((hit) => hit.kind === "winch");
    const since = turned ? (calm ? 60 : clock - turned.time) : 0, line = !turned && wound([s.porter, ...s.path], at);
    const pulled = line ? taut(line.turn) : 1, shake = line && !calm && pulled > 0.4 ? s.time % 4 < 2 : 0;
    chain(c, at, s.room.gate, turned, pulled);
    shutter(c, s.room.gate, line ? (pulled * GIVE + shake) / s.room.gate.h : Math.max(GIVE / s.room.gate.h, Math.min(1, since / 24)));
    if (line) lap(c, at, line);
    winch(c, at, line ? line.turn : 1, 0.4 + pulled * 0.5 + Math.PI * (1 - (1 - Math.min(1, since / 40)) ** 2), turned);
  }
  if (s.bell) {
    const { x, y } = s.bell;
    circle(s.bell, 24, ink, 7);
    circle(s.bell, 24, gold, 3);
    rect(x - 17, y + 5, 34, 8, ink);
    rect(x - 14, y + 6, 28, 3, "#ba7b38");
    rect(x - 4, y - 15, 8, 6, gold);
    for (let j = 0; j < 15; j++) {
      const w = Math.round(Math.sqrt(196 - (14 - j) ** 2));
      rect(x - w, y + j - 10, w * 2, 1, "#dd8d32");
      rect(x - w, y + j - 10, w * 1.5, 1, gold);
    }
    rect(x - 7, y - 5, 4, 6, white);
  }
  s.tickets?.forEach((p) => {
    const lit = onLine(s, p);
    circle(p, 24, ink, 5);
    circle(p, 24, lit ? gold : white);
    rect(p.x - 12, p.y - 16, 25, 34, ink);
    rect(p.x - 10, p.y - 15, 21, 30, lit ? gold : "#e5daba");
    rect(p.x - 10, p.y - 12, 21, 3, "#ae3f32");

  });
  if (s.room.linked && s.guards.every(g => !g.gone)) {
    c.setLineDash([4, 5]);
    line(s.guards, red, 3);
    c.setLineDash([]);
  }
  for (const g of s.guards) {
    if (g.gone) continue;
    const foe = enemy(g);
    c.setLineDash([5, 4]);
    line([foe, g], "#561a28", 5);
    line([foe, g], red, 2);
    c.setLineDash([]);
    circle(g, 24, "#742837", 6);
    circle(g, 24, red, 3);
    // It fills while his lamps go out, and all of it is lit while he charges.
    if (g.age >= 0) {
      c.beginPath();
      c.arc(g.x, g.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ready(g));
      c.strokeStyle = gold;
      c.lineWidth = ready(g) === 1 ? 6 : 5;
      c.stroke();
    }
    const way = g.y > g.from ? 1 : -1;
    for (const shift of [-6, 1]) {
      line([{ x:g.x - 7, y:g.y + shift * way }, {x:g.x, y:g.y + (shift + 5) * way}, {x:g.x + 7, y:g.y + shift * way}], red, 3);
    }
  }
  const path = [s.porter, ...s.path];
  if (s.sweep || (s.trace && clock - s.lastPull < 36)) line(s.trace, "#e5fafa88", 2);
  line(path, "#3a2a1c", 6);
  line(path, gold, 3);
  for (let i = 14; i < path.length; i += 15) {
    rect(path[i].x - 3, path[i].y - 3, 6, 6, "#513628");
    rect(path[i].x - 2, path[i].y - 2, 4, 4, "#fff5b6");
  }

  for (const g of s.guards) {
    if (g.gone) continue;
    const foe = enemy(g);
    if (g.age >= 0 && onLine(s, foe)) {
      circle(foe, 25, ink, 7);
      circle(foe, 25, white, 4);
    }
    const stands = Math.max(73, foe.y);
    person(c, "guard", {x:foe.x, y: stands});
    // His lamps go out one at a time, from the top. He charges when the last one does.
    const left = lit(g);
    if (left || g.age < 0) {
      // Upright, a phone shows the room at little over half its size.
      const size = view.isTall ? 11 : 6, top = stands - 21 - size / 2;
      rect(foe.x + 19, top - 2, size + 4, g.lamps * (size + 2) + 2, ink);
      for (let i = 0; i < g.lamps; i++) {
        const isLit = i >= g.lamps - left, y = top + i * (size + 2);
        rect(foe.x + 21, y, size, size, isLit ? (g.age < 0 ? red : gold) : "#4a2a33");
        if (isLit) rect(foe.x + 22, y + 1, size / 3, size / 3, white);
      }
    }
  }
  // Where he will come to harm, with a cross where that begins.
  const harm = s.sweep || s.won || s.lost ? [] : doomed(s), first = harm.indexOf(true);
  for (const [colour, width] of [[ink, 8], [red, 4]]) {
    harm.forEach((is, i) => { if (is) line([s.path[Math.max(0, i - 1)], s.path[i]], colour, width); });
  }
  if (first >= 0) {
    const { x, y } = s.path[first];
    for (const [colour, width] of [[ink, 8], [white, 3]]) for (const side of [-6, 6]) line([{ x: x - 6, y: y - side }, { x: x + 6, y: y + side }], colour, width);
  }
  s.tickets?.forEach((p, i) => {
    rect(p.x - 8, p.y - 8, 16, 20, onLine(s,p) ? gold : "#e5daba");
    label(i + 1, p.x, p.y + 3, 18, ink, "center");
  });
  let wobble = 0;
  for (const hit of s.hits) {
    const age = clock - hit.time;
    if (age > 60) continue;
    if (!hit.guard) {
      if (age < 22 && !calm) {
        if (hit.kind === "ice" || hit.kind === "slip") {
          for (let i = 0; i < 8; i++) {
            const t = i * Math.PI / 4;
            const x = hit.x + Math.cos(t) * (12 + age), y = hit.y + Math.sin(t) * (12 + age) - Math.sin(age / 7) * 9;
            rect(Math.round(x), Math.round(y), 5, 3, hit.kind === "ice" ? blue : white);
          }
        } else circle(hit, (hit.kind === "winch" ? 30 : 22) + age / 2, gold);
      }
      continue;
    }
    const t = calm ? 1 : Math.min(1, age / 26);
    const side = hit.x > 475 ? -1 : 1;
    const victim = {x: hit.x + side * t * 91, y: hit.y + (hit.y > 200 ? -27 : 28) * t};
    person(c, "guard", victim, { lift: 58 * Math.sin(t * Math.PI), angle: side * t * 4.8 });
    wobble = calm ? 0 : 16 * Math.sin(age / 6) * Math.max(0, 1 - age / 26);
    if (age < 19 && !calm) {
      for (let i = 0; i < 9; i++) {
        const theta = i * Math.PI * 2 / 9;
        const p = d => ({ x: hit.x + Math.cos(theta) * d, y: hit.y + Math.sin(theta) * d });
        line([p(16 + age), p(32 + age * 0.4)], i % 2 ? white : gold, 2);
      }
    }
  }
  const hero = calm && s.sweep ? s.porter : s.player;
  const gap = Math.hypot(hero.x - s.porter.x, hero.y - s.porter.y);
  const apart = Math.max(0, 1 - gap / 36);
  const side = s.porter.x < 72 || (s.porter.x < 550 && hero.x < s.porter.x) ? 1 : -1;
  const porter = { x: s.porter.x + apart * side * 36, y: Math.max(73, s.porter.y) };
  const stride = calm || s.won || s.lost ? 0 : Math.round(3 * Math.sin(s.time / 3));
  const ring = (p, colour) => {
    circle(p, 12, ink, 5);
    circle(p, 12, colour, 2);
    rect(p.x - 3, p.y + 13, 6, 3, colour);
  };
  ring(hero, white);
  ring(s.porter, gold);
  person(c, "porter", porter, { stride: s.tailMoving ? -stride : 0, wobble, drop: s.lost ? (calm ? 16 : Math.min(22, s.after)) : 0 });
  person(c, "runner", {x: hero.x, y: Math.max(73, hero.y)}, { stride: s.moving ? stride : 0 });
  if (!s.time && !s.index) {
    label("You", hero.x, hero.y + 28, 12, white, "center");
    label("Porter", porter.x + 12, porter.y + 25, 12, gold, "center");
  }
  if (s.won && s.index === rooms.length - 1) {
    c.save();
    c.translate(320, 179);
    c.scale(2, 2);
    rect(-167, -69, 334, 138, "#091725e8");
    rect(-119, -47, 238, 96, ink);
    rect(-117, -45, 234, 92, "#633948");
    rect(-115, -43, 230, 88, "#3d3042");
    const side = calm || s.after > 52;
    person(c, "runner", {x:-61, y:3});
    person(c, "porter", {x:-13, y:3}, {party: side});
    person(c, "guard", {x:68, y:3});
    label(side ? "There. It fits." : "The lift is a little narrow.", 0, 29, 9, gold, "center", 218);
    c.restore();
  }
  c.restore();
  if (view.isTall && view.touch) return;
  if (view.line) label(view.line, 320, 339, 15, s.lost ? red : s.won ? gold : white, "center");
  else if (!view.touch) label("H    Hint", 320, 339, 14, dim, "center");
}

/** The chain takes the strain, a step higher each time, and rings when the loop is whole. */
function clank(sound, { x }, turn) {
  const pan = x / 340 - 0.9;
  sound.noise({ filter: "bandpass", from: 900 + turn * 220, to: 500, length: 0.05, loud: 0.26, pan });
  if (turn === 5) sound.tone({ from: 880, length: 0.16, loud: 0.07, pan });
}

function foley(sound, s) {
  const pan = s.player.x / 340 - 0.9;
  if (s.sweep && s.lastPull === s.time) sound.noise({ filter: "bandpass", from: 430, to: 4100, length: 0.24, loud: 0.31, pan });
  if (s.moving && !s.sweep && s.time % 13 === 0) sound.noise({from: 540, to: 150, length: 0.08, loud: 0.24, pan});
  if (s.tailMoving && s.time % 13 === 6) sound.tone({from: 720, to: 330, length: 0.048, loud: 0.025, pan});
  for (const g of s.guards) {
    if (g.gone || g.age < 0 || s.sweep) continue;
    if (!g.age) sound.tone({from: 185, to: 130, shape: "triangle", length: 0.24});
    else if (g.age % 8 === 0 && g.age <= g.lamps * 8) sound.tone({from: lit(g) ? 520 : 780, length: 0.05, loud: 0.07, pan: g.x / 340 - 0.9});
  }
  for (const hit of s.hits) {
    if (hit.time !== s.time) continue;
    if (hit.guard) {
      sound.tone({from: 157, to: 38, length: 0.24, loud: 0.52, pan});
      sound.noise({from: 2800, to: 350, length: 0.17, loud: 0.38, pan});
      sound.noise({from: 900, to: 120, length: 0.31, loud: 0.45, at: 0.46, pan});
    } else if (hit.kind === "bell") {
      sound.tone({from: 1060, length: 0.55, loud: 0.115});
      sound.tone({from: 2166, length: 0.2, loud: 0.035});
    } else if (hit.kind === "winch") {
      for (let i = 0; i < 7; i++) sound.noise({filter: "bandpass", from: 1500 + i * 90, to: 700, at: i * 0.055, length: 0.04, loud: 0.3, pan});
      sound.noise({from: 260, to: 90, at: 0.06, length: 0.42, loud: 0.4});
    } else if (hit.kind === "tray") {
      for (let i = 0; i < 4; i++) sound.noise({from: 700, to: 280, at: i * 0.047, length: 0.06, loud: 0.28});
    } else sound.noise({filter: "highpass", from: 5300, to: 1200, length: 0.17, loud: 0.087, pan});
  }
  if (s.closes === s.time + s.room.shutter) sound.tone({from: 615, length: 0.52, loud: 0.085});
  if (s.lost) sound.tone({from: 224, to: 65, length: 0.38, shape: "triangle"});
}

// A finger steers from where it went down, in the eight directions that the arrow keys give.
const STILL = 8, FAR = 28;
// On a button it has to go this far before it's walking and not a press.
const PRESS = 12;
const steer = (from, at) => {
  const x = at.x - from.x, y = at.y - from.y, length = Math.hypot(x, y);
  if (length < STILL) return { dx: 0, dy: 0 };
  // The middle follows a finger that goes too far, so that turning back is quick.
  if (length > FAR) Object.assign(from, { x: at.x - x * FAR / length, y: at.y - y * FAR / length });
  const angle = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4;
  return { dx: Math.round(Math.cos(angle)), dy: Math.round(Math.sin(angle)) };
};

// How long somebody may stand about, and how often they may fail, before they are helped.
const LOST = 1500, STUCK = 3;

export const mount = ({ stage, asked, input, sound, settings, save, say }) => {
  const make = (tag, name, parent, text = "") => {
    const element = Object.assign(document.createElement(tag), { className: name, textContent: text });
    parent.append(element);
    return element;
  };
  const game = make("div", "game", stage), canvas = make("canvas", "", game);
  canvas.width = 1280;
  canvas.height = 720;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.imageSmoothingEnabled = false;
  c.lineJoin = "round";
  input.bind({
    left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"],
    up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"], drag: ["Pointer"],
    menu: ["KeyM"], pull: ["Space"], retry: ["KeyR"], next: ["Enter"], help: ["KeyH"], back: ["BracketLeft"], ahead: ["BracketRight"],
  });

  const words = make("p", "words", game), hand = make("div", "hand", game), keys = {}, tapped = new Set();
  const pressed = (action) => input.pressed(action) || tapped.has(action);
  for (const [action, text] of [["help", "Hint"], ["ahead", "Skip"], ["menu", "Rooms"], ["retry", "Again"], ["next", "Next"], ["pull", "Pull"]]) {
    const key = keys[action] = make("button", action, hand, text);
    if (action === "pull") input.button(key, action);
    else {
      // These act when the finger lifts, since what they bring up would otherwise be under it. Until then it may turn out
      // to be a finger that walks.
      input.button(key, "grip");
      key.addEventListener("pointerdown", (event) => { if (event.isPrimary) [walker, isWalking] = [event.pointerId, false]; });
      key.addEventListener("pointercancel", (event) => { if (event.pointerId === walker) walker = null; });
      // A second finger gets no click while the first is down.
      key.addEventListener("pointerup", (event) => {
        const box = key.getBoundingClientRect(), { clientX: x, clientY: y } = event, isWalker = event.pointerId === walker;
        if (isWalker) walker = null;
        if (!(isWalker && isWalking) && x >= box.left - PRESS && x <= box.right + PRESS && y >= box.top - PRESS && y <= box.bottom + PRESS) tapped.add(action);
      });
      key.addEventListener("click", (event) => { if (!event.detail) tapped.add(action); });
    }
  }
  const list = make("div", "rooms", game);
  make("h2", "", list, "Choose a room");
  make("p", "", list, "Your pulls / fewest");
  let touched;
  const doors = rooms.map((room, i) => {
    const door = make("button", "", list);
    make("span", "number", door, pad(i + 1));
    make("span", "name", door);
    make("span", "pulls", door);
    // The click of a tap that opened the list can land here.
    door.addEventListener("pointerdown", () => { touched = door; });
    door.addEventListener("click", (event) => { if (!event.detail || touched === door) start(i); });
    return door;
  });
  const foot = make("p", "foot", list);
  // The keys stay with the game when a button is pressed.
  game.addEventListener("mousedown", (event) => event.preventDefault());

  const robot = Number(asked.get("robot")), isKept = !robot && !asked.has("level");
  const { level, unlocked: reached, best } = recall(isKept ? save.read(1) : null, rooms.length);
  save.joins(join);
  const wanted = Number(asked.get("level")) - 1, first = rooms[wanted] ? wanted : level;
  let unlocked = Math.max(first, reached);
  let touch = matchMedia("(pointer: coarse)").matches;
  let s, moves, last, background, hold, menu = null, isTold, idle, tries = 0, caught, isTall = false;
  // The finger that went down on a button before any other, and whether it has gone on to walk.
  let walker = null, isWalking = false;
  let wide = 640, high = 360;
  const thumb = { x: 0, y: 0 };
  const write = () => {
    if (!isKept) return;
    const joined = save.write(1, kept({ unlocked, best }));
    unlocked = joined.unlocked;
    Object.assign(best, joined.best);
  };
  const canSkip = () => tries >= STUCK && s.index === unlocked && unlocked < rooms.length - 1 && !s.won;
  function start(index) {
    if (index !== s?.index) [tries, isTold] = [0, false];
    menu = null;
    s = begin(index);
    s.after = hold = idle = caught = 0;
    background = auction(s);
    moves = robot && replay(robot === 2 ? rooms[index].fewest ?? runs[index] : runs[index]);
    last = "";
  }
  start(first);

  const view = () => {
    const help = isTold || tries > 0 || s.index < ALONE || Boolean(s.room.teaches);
    const line = hint(s, { help, press: touch ? "Pull" : "Space" });
    return { touch, isTall, line, isAsking: !line, canSkip: canSkip() };
  };
  // Only what changes is touched, since this is asked at every step.
  const show = (element, is) => { if (element.hidden === is) element.hidden = !is; };
  const put = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  function arrange(now) {
    const isPicking = menu !== null;
    game.classList.toggle("touch", touch);
    game.classList.toggle("picking", isPicking);
    show(list, isPicking);
    show(hand, touch);
    show(words, touch);
    put(words, isPicking ? "" : s.won ? `${verdict(s.returns, targets[s.index])}. ${now.line}` : now.line);
    words.classList.toggle("bad", Boolean(s.lost));
    show(keys.help, now.isAsking && !isPicking);
    show(keys.ahead, now.canSkip && !isPicking);
    show(keys.retry, !isPicking);
    show(keys.next, s.won && !isPicking);
    show(keys.pull, !s.won && !s.lost && !isPicking);
    put(keys.menu, isPicking ? "Back" : "Rooms");
    put(keys.next, s.index === rooms.length - 1 ? "From the start" : "Next");
    if (!isPicking) return;
    put(foot, touch ? "" : "Arrows  Choose      Enter  Play      M  Back");
    doors.forEach((door, i) => {
      const isOpen = i <= unlocked, pulls = best[i] ? `${best[i]} / ${targets[i]}` : isOpen ? `– / ${targets[i]}` : "";
      door.disabled = !isOpen;
      door.classList.toggle("chosen", i === menu);
      door.classList.toggle("best", Boolean(best[i]) && best[i] <= targets[i]);
      put(door.children[1], isOpen ? rooms[i].name : "Locked");
      put(door.children[2], pulls);
    });
  }

  function walk() {
    let dx = input.held("right") - input.held("left"), dy = input.held("down") - input.held("up");
    if (!dx && !dy && (input.held("drag") || (input.held("grip") && walker !== null && isWalking))) ({ dx, dy } = steer(thumb, input.pointer));
    const action = robot ? moves.next().value ?? {} : { dx, dy, pull: input.pressed("pull") };
    if (!s.time && !action.dx && !action.dy && !action.pull) return;
    const { player, porter, returns } = s;
    step(s, action);
    const turn = s.winch && !s.sweep ? Math.floor(taut(wound([s.porter, ...s.path], s.winch).turn) * 5) : 0;
    if (turn > (s.turn ?? 0)) clank(sound, s.winch, turn);
    s.turn = turn;
    s.moving = player.x !== s.player.x || player.y !== s.player.y;
    s.tailMoving = porter.x !== s.porter.x || porter.y !== s.porter.y;
    if (s.returns !== returns) s.lastPull = s.time;
    if (s.hits.some(h => h.time === s.time && h.guard)) hold = 5;
    if (s.hits.length > caught) [caught, idle] = [s.hits.length, 0];
    foley(sound, s);
    if (s.lost) tries++;
    if (s.won) {
      tries = 0;
      unlocked = Math.max(unlocked, Math.min(rooms.length - 1, s.index + 1));
      best[s.index] = Math.min(best[s.index] ?? Infinity, s.returns);
      write();
    }
  }

  function lay() {
    // On a phone held upright there is room for the hand under the picture. On its side the hand has a column of its own.
    isTall = high - 360 * wide / 640 > 150;
    const side = touch && !isTall ? Math.max(92, wide * 0.13) : 0;
    const scale = Math.min((wide - side) / 640, high / 360), left = side ? 0 : (wide - 640 * scale) / 2;
    game.classList.toggle("tall", isTall);
    Object.assign(canvas.style, { width: 640 * scale + "px", height: 360 * scale + "px", left: left + "px", top: (isTall ? 0 : (high - 360 * scale) / 2) + "px" });
    game.style.setProperty("--picture", 360 * scale + "px");
    game.style.setProperty("--side", (side && wide - 640 * scale) + "px");
    game.style.setProperty("--unit", scale + "px");
    arrange(view());
  }

  return {
    resize(width, height) {
      [wide, high] = [width, height];
      lay();
    },
    step() {
      const was = menu;
      if (!touch && input.pressed("drag") && input.pointer.kind === "touch") {
        touch = true;
        lay();
      }
      if (!input.held("grip")) walker = null;
      // Only the first finger down is followed, so a second one on a button leaves it to walk.
      if (input.pressed("drag") || (input.pressed("grip") && walker !== null)) Object.assign(thumb, { x: input.pointer.x, y: input.pointer.y });
      if (walker !== null && Math.hypot(input.pointer.x - thumb.x, input.pointer.y - thumb.y) >= PRESS) isWalking = true;
      if (pressed("menu")) {
        menu = menu === null ? s.index : null;
        touched = undefined;
        last = "";
      } else if (menu !== null) {
        const across = input.pressed("right") - input.pressed("left");
        const down = input.pressed("down") - input.pressed("up");
        menu = Math.min(unlocked, Math.max(0, menu + across + (isTall ? 2 : 4) * down));
        if (pressed("next")) start(menu);
      } else if (input.pressed("back") && s.index) start(s.index - 1);
      else if (pressed("ahead") && (s.index < unlocked || canSkip())) {
        unlocked = Math.max(unlocked, s.index + 1);
        write();
        start(s.index + 1);
      } else if (pressed("retry")) {
        // Giving up on a try that had got somewhere is a failure too, but one that was lost has been counted.
        if (!s.won && !s.lost && s.time > 60) tries++;
        start(s.index);
      } else if (s.won && pressed("next")) start((s.index + 1) % rooms.length);
      else {
        if (pressed("help") || ++idle > LOST) isTold = true;
        if (hold) hold--;
        else if (s.lost || s.won) s.after = Math.min(90, s.after + 1);
        else walk();
      }
      tapped.clear();
      const now = view();
      arrange(now);
      if (menu !== null && menu !== was) list.scrollTop = doors[menu].offsetTop - (list.clientHeight - doors[menu].offsetHeight) / 2;
      const advice = menu !== null ? `Room ${menu + 1}. ${rooms[menu].name}. Enter to play.`
        : now.isAsking ? `Room ${s.index + 1}. ${s.room.name}. ${touch ? "There is a hint" : "H for a hint"}.` : now.line;
      if (last !== advice) {
        say(advice);
        last = advice;
      }
    },
    draw() { draw(c, s, background, settings.calm, view()); },
  };
};
