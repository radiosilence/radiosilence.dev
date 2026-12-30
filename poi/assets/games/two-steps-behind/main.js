import { atDoor, begin, enemy, near, onLine, step } from "./room.js";
import { floors, rooms } from "./market.js";
import { replay, runs } from "./runner.js";
import { auction } from "./auction.js";
import { person } from "./people.js";

const gold = "#ffda5f", white = "#f2faf6", red = "#ff7958", blue = "#9cecff", green = "#8cf7c5";
const ink = "#091725", dim = "#a4bac6";
const pad = n => String(n).padStart(2, "0");

function hint(s) {
  if (s.lost) return s.lost;
  if (s.won) return s.room.quip;
  if (s.time < s.until) return s.notice;
  if (s.closes) return atDoor(s, s.player) ? "Hold the lift for the porter." : "Get both of you inside before the lift shuts.";
  if (s.index < 2 && s.sweep) return "Hold on to the cake.";
  if (s.ice) {
    if (s.index === 1 && onLine(s, s.room.grip)) return "Space pulls the ice. Can you take the guard too?";
    return "Pull the blue ring before the porter steps on the ice.";
  }
  if (s.tray) return "Pull the trolley to the porter while he’s on the pad.";
  if (s.room.linked && s.guards.some(g => g.age >= 0 && !g.gone)) return "Linked guards. Get both white rings on one line.";
  if (s.bell) return "Lead the porter over the bell. Only his boots ring it.";
  if (s.tickets) return "Collect the slips in one pull. Walk from the highest to 1.";
  if (s.room.linked) return "Linked guards. Get both white rings on one line.";
  if (s.index > 1) return "Draw the guards onto your line.";
  const g = s.guards[0];
  if (g.age < 0) return "Cross the red ring. Keep moving to protect the cake.";
  return onLine(s, enemy(g)) ? "Space    Sweep back through the guard." : "Keep going. Watch for the white ring.";
}

function draw(c, s, background, calm, menu, best, unlocked) {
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
  if (menu !== null) {
    rect(0, 0, 640, 360, "#091725ec");
    label("Choose a room", 26, 27, 19, white);
    label("Best pulls", 610, 27, 13, dim, "right");
    for (let i = 0; i < rooms.length; i++) {
      const x = 26 + (i % 4) * 149, y = 67 + 41 * Math.floor(i / 4);
      if (i === menu) rect(x - 6, y - 16, 144, 34, gold);
      const colour = i === menu ? ink : i <= unlocked ? white : "#80909c";
      label(pad(i + 1), x, y, 11, i === menu ? ink : dim);
      label(i <= unlocked ? rooms[i].name : "Locked", x + 20, y, 11, colour, "left", 98);
      if (best[i]) label(best[i], x + 134, y, 12, i === menu ? ink : gold, "right");
    }
    label("Arrows    Choose       Enter    Play       M    Back", 320, 335, 14, white, "center");
    return;
  }
  rect(13, 10, 28, 22, gold);
  label(pad(s.index + 1), 27, 21, 14, ink, "center");
  label(s.room.name, 50, 21, 16, white, "left", 212);
  if (s.won) {
    const par = s.room.route.split("S15").length - 1;
    label(s.returns > par ? "Try " + par + (par > 1 ? " pulls" : " pull") : s.returns + (s.returns === 1 ? " pull" : " pulls"), 260, 21, 13, gold);
    label(s.index === rooms.length - 1 ? "Enter   Again" : "Enter   Next", 624, 21, 14, green, "right");
    label("R   Replay", 445, 21, 13, dim, "right");
  } else if (s.lost) {
    label("R   Try again", 624, 21, 15, red, "right");
  } else {
    label(floors[Math.floor(s.index / 4)], 280, 21, 13, dim);
    label("M   Rooms", 475, 21, 12, dim, "center");
    label((s.time / 60).toFixed(1) + " s", 624, 21, 13, white, "right");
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
    label("PAD", b.x + b.w / 2, b.y + b.h - 16, 11, white, "center");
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
    person(c, "guard", {x:foe.x, y: Math.max(73, foe.y)});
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
        } else circle(hit, 22 + age / 2, gold);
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
  label(hint(s), 320, 339, 15, s.lost ? red : s.won ? gold : white, "center");
}

function foley(sound, s) {
  const pan = s.player.x / 340 - 0.9;
  if (s.sweep && s.lastPull === s.time) sound.noise({ filter: "bandpass", from: 430, to: 4100, length: 0.24, loud: 0.31, pan });
  if (s.moving && !s.sweep && s.time % 13 === 0) sound.noise({from: 540, to: 150, length: 0.08, loud: 0.24, pan});
  if (s.tailMoving && s.time % 13 === 6) sound.tone({from: 720, to: 330, length: 0.048, loud: 0.025, pan});
  for (const g of s.guards) if (!g.gone && g.age === 0) sound.tone({from: 185, to: 130, shape: "triangle", length: 0.24});
  for (const hit of s.hits) {
    if (hit.time !== s.time) continue;
    if (hit.guard) {
      sound.tone({from: 157, to: 38, length: 0.24, loud: 0.52, pan});
      sound.noise({from: 2800, to: 350, length: 0.17, loud: 0.38, pan});
      sound.noise({from: 900, to: 120, length: 0.31, loud: 0.45, at: 0.46, pan});
    } else if (hit.kind === "bell") {
      sound.tone({from: 1060, length: 0.55, loud: 0.115});
      sound.tone({from: 2166, length: 0.2, loud: 0.035});
    } else if (hit.kind === "tray") {
      for (let i = 0; i < 4; i++) sound.noise({from: 700, to: 280, at: i * 0.047, length: 0.06, loud: 0.28});
    } else sound.noise({filter: "highpass", from: 5300, to: 1200, length: 0.17, loud: 0.087, pan});
  }
  if (s.closes === s.time + s.room.shutter) sound.tone({from: 615, length: 0.52, loud: 0.085});
  if (s.lost) sound.tone({from: 224, to: 65, length: 0.38, shape: "triangle"});
}

export const mount = ({ stage, asked, input, sound, settings, save, say }) => {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  Object.assign(canvas.style, { width: "100%", height: "100%", objectFit: "contain" });
  stage.append(canvas);
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.imageSmoothingEnabled = false;
  c.lineJoin = "round";
  input.bind({
    left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"],
    up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"],
    menu: ["KeyM"], pull: ["Space"], retry: ["KeyR"], next: ["Enter"], back: ["BracketLeft"], ahead: ["BracketRight"],
  });
  const robot = asked.get("robot") === "1";
  const record = robot || asked.has("level") ? {} : save.read(1) ?? {};
  save.joins((was, now) => {
    const furthest = was.unlocked > now.unlocked && rooms[was.unlocked] ? was.unlocked : now.unlocked;
    const fewest = rooms.map((_, i) => Math.min(was.best?.[i] || Infinity, now.best[i] || Infinity));
    return { level: furthest + 1, unlocked: furthest, best: fewest.map((pulls) => (pulls < Infinity ? pulls : null)) };
  });
  const level = Number(asked.get("level") ?? record.level) - 1;
  const best = Array.isArray(record.best) ? record.best : [];
  let s, moves, last, background, hold, menu = null;
  let unlocked = Math.max(rooms[level] ? level : 0, rooms[record.unlocked] ? record.unlocked : 0);
  function start(index) {
    menu = null;
    s = begin(index);
    s.after = 0;
    hold = 0;
    background = auction(s);
    moves = robot && replay(runs[index]);
    last = "";
  }
  start(rooms[level] ? level : 0);
  return {
    step() {
      if (input.pressed("menu")) {
        menu = menu === null ? s.index : null;
        last = "";
      } else if (menu !== null) {
        const across = input.pressed("right") - input.pressed("left");
        const down = input.pressed("down") - input.pressed("up");
        menu = Math.min(unlocked, Math.max(0, menu + across + 4 * down));
        if (input.pressed("next")) start(menu);
      } else if (input.pressed("back") && s.index) start(s.index - 1);
      else if (input.pressed("ahead") && s.index < unlocked) start(s.index + 1);
      else if (input.pressed("retry")) start(s.index);
      else if (s.won && input.pressed("next")) start((s.index + 1) % rooms.length);
      else if (hold) hold--;
      else if (s.lost || s.won) s.after = Math.min(90, s.after + 1);
      else {
        const dx = input.held("right") - input.held("left");
        const dy = input.held("down") - input.held("up");
        const action = robot ? moves.next().value ?? {} : { dx, dy, pull: input.pressed("pull") };
        if (s.time || action.dx || action.dy || action.pull) {
          const { player, porter, returns } = s;
          step(s, action);
          s.moving = player.x !== s.player.x || player.y !== s.player.y;
          s.tailMoving = porter.x !== s.porter.x || porter.y !== s.porter.y;
          if (s.returns !== returns) s.lastPull = s.time;
          if (s.hits.some(h => h.time === s.time && h.guard)) hold = 5;
          foley(sound, s);
        }
        if (s.won) {
          unlocked = Math.max(unlocked, Math.min(rooms.length - 1, s.index + 1));
          best[s.index] = Math.min(best[s.index] || Infinity, s.returns);
          if (!robot && !asked.has("level")) {
            const joined = save.write(1, { level: unlocked + 1, unlocked, best });
            unlocked = joined.unlocked;
            Object.assign(best, joined.best);
          }
        }
      }
      const advice = menu === null ? hint(s) : "Room " + (menu + 1) + ". " + rooms[menu].name + ". Enter to play.";
      if (last !== advice) {
        say(advice);
        last = advice;
      }
    },
    draw() { draw(c, s, background, settings.calm, menu, best, unlocked); },
  };
};
