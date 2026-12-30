import { atDoor, begin, enemy, near, onLine, open, step } from "./room.js";
import { rooms } from "./market.js";
import { replay, runs } from "./runner.js";

const gold = "#ffcf52", white = "#f2f5f6", red = "#ff785f", blue = "#78d5ff", green = "#88e9b3";
const ink = "#0d1419", dim = "#afbec7";
const time = (s) => (s.time / 60).toFixed(1) + "s";

function hint(s) {
  if (s.lost) return s.lost;
  if (s.won) {
    if (s.index === rooms.length - 1) return "Cake delivered. Enter to play again.";
    return s.returns === 1 ? "Both through in one pull." : "Both through in " + s.returns + " pulls. Can you do it in one?";
  }
  if (s.sweep) return "Reeling in";
  if (s.time < s.until) return s.notice;
  if (s.bell) return "Lead the porter over the brass bell. Only his boots ring it.";
  if (s.tickets) return "Pull all slips in order. Walk from the highest to 1.";
  if (s.ice) {
    if (!onLine(s, s.room.grip)) return "Cross the blue ring. Only the porter slips on ice.";
    if (s.index > 1) return "The porter slips on ice. Bring the blue ring back first.";
    return s.guards[0].age < 0 ? "Space pulls the ice. Can you take the guard too?" : "Space   Pull before the porter slips.";
  }
  if (s.tray) {
    return "Drag the trolley to the porter. He needs to be on the pad.";
  }
  if (open(s)) {
    if (atDoor(s, s.player)) return "Wait for the porter.";
    return s.closes ? "Get him inside before the lift shuts." : "Take the porter through the green door.";
  }
  if (s.room.linked) return "Linked guards. Catch both on the same line.";
  if (s.index > 1) return "Draw the guards onto your line.";
  const linked = s.guards.filter((g) => !g.gone && g.age >= 0 && onLine(s, enemy(g))).length;
  if (linked === s.guards.length) return "Space   Sweep back along the line.";
  return s.guards.some((g) => g.age >= 0) ? "Keep moving until the triangle lands." : "Cross the red ring. Space when the guard lands.";
}

function draw(c, s, calm) {
  const rect = (x, y, w, h, colour) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  const label = (str, x, y, size, colour, align = "left") => {
    c.fillStyle = colour;
    c.font = "bold " + size + "px B612, sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(str, x, y, align === "center" ? 608 : 580);
  };
  const line = (points, colour, width) => {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    for (const p of points) c.lineTo(p.x, p.y);
    c.stroke();
  };
  const circle = (p, r, colour, solid = false) => {
    c.beginPath();
    c.arc(p.x, p.y, r, 0, Math.PI * 2);
    if (solid) { c.fillStyle = colour; c.fill(); }
    else { c.strokeStyle = colour; c.lineWidth = 2; c.stroke(); }
  };

  rect(0, 0, 640, 360, ink);
  rect(14, 52, 612, 256, "#1d2931");
  label((s.index + 1) + "/" + rooms.length + "   " + s.room.name, 16, 26, 17, white);
  if (s.lost || s.won) {
    label(s.lost ? "R   Try again" : "Enter   Continue", 385, 26, 17, s.lost ? red : green, "center");
  } else {
    label("● You", 303, 26, 14, white);
    label("■ Porter", 377, 26, 14, gold);
  }
  label(time(s), 622, 26, 15, dim, "right");
  if (s.room.shutter) {
  const door = open(s);
  rect(562, s.room.exit - 35, 64, 70, door ? "#214c3c" : "#2f3b43");
  rect(620, s.room.exit - 35, 6, 70, door ? green : dim);
  const left = s.closes ? ((s.closes - s.time) / 60).toFixed(1) : "OUT";
  label(door ? left : "Shut", 590, s.room.exit - 18, 14, door ? green : dim, "center");
  }
  if (s.room.linked) line(s.guards, red, 2);
  for (const wall of s.room.walls) rect(wall.x, wall.y, wall.w, wall.h, "#465560");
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
    rect(x - 13, y - 13, 26, 26, ink);
    circle(s.tray, 24, blue);
  }

  if (s.bell) circle(s.bell, 24, gold);
  s.tickets?.forEach((p, i) => { circle(p, 24, white); label(i + 1, p.x, p.y, 18, white, "center"); });
  if (s.parked) {
    const { x, y } = s.parked;
    rect(x - 17, y - 17, 34, 34, "#375668");
    rect(x - 13, y - 13, 26, 26, ink);
  }
  for (const g of s.guards) {
    if (g.gone) continue;
    const foe = enemy(g);
    c.setLineDash([6, 5]);
    line([foe, g], g.age < 0 ? "#995349" : red, 2);
    c.setLineDash([]);
    circle(g, 24, red);
    const side = g.from < g.y ? 1 : -1;
    c.fillStyle = red;
    c.beginPath();
    c.moveTo(foe.x, foe.y + side * 13);
    c.lineTo(foe.x - 12, foe.y - side * 10);
    c.lineTo(foe.x + 12, foe.y - side * 10);
    c.fill();
    if (g.age >= 0 && onLine(s, foe)) circle(foe, 18, white);
  }

  line([s.porter, ...s.path], gold, 3);
  if (s.sweep) line(s.trace, white, 2);
  const { x, y } = s.porter;
  rect(x - 11, y - 11, 22, 22, gold);
  if (x === s.player.x && y === s.player.y) circle(s.player, 16, gold);
  circle(calm && s.sweep ? s.porter : s.player, 10, white, true);

  const advice = hint(s);
  label(advice, 320, 337, 17, s.lost ? red : advice.startsWith("Space") ? gold : white, "center");
}

export const mount = ({ stage, asked, input, settings, save, say }) => {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  Object.assign(canvas.style, { width: "100%", height: "100%", objectFit: "contain" });
  stage.append(canvas);
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  input.bind({
    left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"],
    up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"],
    pull: ["Space"], retry: ["KeyR"], next: ["Enter"], back: ["BracketLeft"], ahead: ["BracketRight"],
  });
  const robot = asked.get("robot") === "1";
  const level = Number(asked.get("level") ?? (robot ? 1 : save.read(1)?.level)) - 1;
  let s, moves, last;
  let unlocked = Math.max(rooms[level] ? level : 0, Math.min(rooms.length - 1, save.read(1)?.unlocked ?? 0));
  function start(index) {
    s = begin(index);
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
      else if (!s.lost && !s.won) {
        const dx = input.held("right") - input.held("left");
        const dy = input.held("down") - input.held("up");
        const action = robot ? moves.next().value ?? {} : { dx, dy, pull: input.pressed("pull") };
        if (s.time || action.dx || action.dy || action.pull) step(s, action);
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
    draw() { draw(c, s, settings.calm); },
  };
};
