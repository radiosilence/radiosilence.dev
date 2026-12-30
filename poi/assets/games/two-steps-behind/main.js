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
  if (s.bell) return "Lead the porter over the bell. Only his boots ring it.";
  if (s.tickets) return "Collect the slips in one pull. Walk from the highest to 1.";
  if (s.room.linked) return "Linked guards. Get both white rings on one line.";
  if (s.index > 1) return "Draw the guards onto your line.";
  const g = s.guards[0];
  if (g.age < 0) return "Cross the red ring. Keep moving to protect the cake.";
  return onLine(s, enemy(g)) ? "Space    Sweep back through the guard." : "Keep going. Watch for the white ring.";
}

function draw(c, s, background, calm) {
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
  if (s.won) {
    label(s.returns + (s.returns === 1 ? " pull" : " pulls"), 276, 21, 13, gold);
    label(s.index === rooms.length - 1 ? "Enter   Again" : "Enter   Next", 624, 21, 14, green, "right");
    label("R   Replay", 445, 21, 13, dim, "right");
  } else if (s.lost) {
    label("R   Try again", 624, 21, 15, red, "right");
  } else {
    label(floors[Math.floor(s.index / 4)], 280, 21, 13, dim);
    label("[  Rooms  ]", 475, 21, 12, dim, "center");
    label((s.time / 60).toFixed(1) + " s", 624, 21, 13, white, "right");
  }

  c.save();
  c.beginPath();
  c.rect(0, 40, 640, 280);
  c.clip();
  if (s.room.shutter) {
    const y = s.room.exit;
    rect(562, y - 35, 78, 70, s.closes ? "#104a40" : "#223343");
    rect(620, y - 35, 7, 70, s.closes ? green : dim);
    label(s.closes ? ((s.closes - s.time) / 60).toFixed(1) : "Lift", 590, y - 18, 14, s.closes ? green : dim, "center");
  }
  if (s.ice) {
    const b = s.ice;
    rect(b.x, b.y, b.w, b.h, "#265574");
    circle(s.room.grip, 24, blue);
    label("Ice", s.room.grip.x, s.room.grip.y, 14, blue, "center");
  }
  if (s.tray) {
    const { x, y, pad } = s.tray;
    rect(pad.x, pad.y, pad.w, pad.h, near(s.porter, pad) ? "#705c26" : "#284a5b");
    label("Pad", pad.x + pad.w / 2, pad.y + 16, 14, blue, "center");
    rect(x - 17, y - 17, 34, 34, blue);
    circle(s.tray, 24, blue);
  }
  if (s.bell) circle(s.bell, 24, gold);
  s.tickets?.forEach((p, i) => { circle(p, 24, white); label(i + 1, p.x, p.y, 18, white, "center"); });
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
    person(c, "guard", foe);
  }
  let wobble = 0;
  for (const hit of s.hits) {
    const age = clock - hit.time;
    if (age > 60 || !hit.guard) continue;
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
  const close = Math.hypot(hero.x - s.porter.x, hero.y - s.porter.y) < 42;
  const porter = close ? { x:s.porter.x + (s.porter.x < 320 ? 39 : -45), y:s.porter.y + 3 } : s.porter;
  const stride = calm || s.won || s.lost ? 0 : Math.round(3 * Math.sin(s.time / 3));
  const ring = (p, colour) => {
    circle(p, 12, ink, 5);
    circle(p, 12, colour, 2);
    rect(p.x - 3, p.y + 13, 6, 3, colour);
  };
  ring(hero, white);
  ring(porter, gold);
  person(c, "porter", porter, { stride: s.tailMoving ? -stride : 0, wobble, drop: s.lost ? (calm ? 16 : Math.min(22, s.after)) : 0 });
  person(c, "runner", hero, { stride: s.moving ? stride : 0 });
  if (!s.time && !s.index) {
    label("You", hero.x, hero.y + 28, 12, white, "center");
    label("Porter", porter.x + 12, porter.y + 25, 12, gold, "center");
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
    }
  }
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
    pull: ["Space"], retry: ["KeyR"], next: ["Enter"], back: ["BracketLeft"], ahead: ["BracketRight"],
  });
  const robot = asked.get("robot") === "1";
  const level = Number(asked.get("level") ?? (robot ? 1 : save.read(1)?.level)) - 1;
  let s, moves, last, background, hold;
  let unlocked = Math.max(rooms[level] ? level : 0, Math.min(rooms.length - 1, save.read(1)?.unlocked ?? 0));
  function start(index) {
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
      if (input.pressed("back") && s.index) start(s.index - 1);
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
          if (!robot && !asked.has("level")) save.write(1, { level: unlocked + 1, unlocked });
        }
      }
      const advice = hint(s);
      if (last !== advice) {
        say(advice);
        last = advice;
      }
    },
    draw() { draw(c, s, background, settings.calm); },
  };
};
