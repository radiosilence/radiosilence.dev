import { dice } from "../shared/loop.js";

// The floor is painted once, at a fixed resolution. Only solid counters rise above the tiles.
const floors = [
  ["#31525e", "#365b64", "#679299", "#214451"],
  ["#385877", "#405f7a", "#91acbf", "#2e4666"],
  ["#4e5553", "#565f57", "#b5a780", "#374447"],
  ["#455163", "#4b5769", "#848e9c", "#303850"],
  ["#416063", "#426669", "#94ab9a", "#2e4b53"],
  ["#624b50", "#694f50", "#c69778", "#463a4a"],
];

export function auction(s) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  const c = canvas.getContext("2d");
  const rand = dice(928 + s.index).below;
  const floor = Math.floor(s.index / 4);
  const [tile, other, gleam, seam] = floors[floor];
  const dark = "#0e2030";
  function r(x, y, w, h, colour) {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  }
  function wash(x, y, size, colour) {
    const light = c.createRadialGradient(x, y, 0, x, y, size);
    light.addColorStop(0, colour);
    light.addColorStop(1, "transparent");
    r(x - size, y - size, size * 2, size * 2, light);
  }
  r(0, 0, 640, 360, "#091725");
  c.save();
  c.beginPath();
  c.rect(14, 52, 612, 256);
  c.clip();
  r(0, 0, 640, 360, seam);
  for (let y = 44; y < 310; y += 26) {
    for (let x = 2; x < 630; x += 36) {
      r(x, y, 35, 25, rand(3) ? tile : other);
      r(x, y, 34, 1, "#c1fcff18");
      r(x, y, 1, 24, "#c1fcff10");
      for (let j = 0; j < 6; j++) r(x + rand(30), y + rand(22), 2 + rand(5), 2, rand(2) ? "#0f26351a" : "#ceffff0d");
    }
  }
  // Skylights across the wet tiles.
  for (const x of [64, 265, 453]) {
    for (let i = 0; i < 126; i++) {
      for (let j = 0; j < 3; j++) r(x - i + j * 42, 52 + i * 2, 36, 2, "#93f4ff12");
    }
    for (let i = 0; i < 85; i++) {
      const offset = rand(216);
      r(x + rand(108) - Math.floor(offset / 2), 66 + offset, 2 + rand(15), 1, "#deffff23");
    }
  }
  for (const y of [76, 271]) {
    for (let x = 22; x < 620; x += 16) r(x, y, 10, 2, "#fce99060");
  }
  for (const x of [92, 492]) {
    r(x - 1, 58, 12, 244, "#172b3877");
    for (let y = 59; y < 302; y += 5) r(x, y, 10, 2, "#89a7a570");
    r(x, 58, 1, 244, "#aedbdb77");
  }
  // The painted fish points towards the loading bay.
  c.save();
  c.translate(532, 178);
  c.globalAlpha = 0.25;
  for (let i = -12; i <= 12; i++) {
    const len = Math.floor(28 * Math.sqrt(1 - (i / 13) ** 2));
    r(-len, i, 2 * len, 1, gleam);
    r(-37, i, 15 - Math.abs(i), 1, gleam);
  }
  r(14, -6, 4, 4, seam);
  for (let i = -9; i <= 9; i++) r(6 - Math.round(i * i / 18), i, 2, seam);
  c.restore();
  for (const y of [52, 303]) r(14, y, 612, 6, "#06142140");
  for (const x of [15, 609]) {
    r(x, 52, 17, 256, "#0a23344a");
    for (let y = 54; y < 300; y += 7) r(x + 5, y, 2, 4, "#ffffff28");
  }
  for (const { x, y, w, h } of s.room.walls) {
    for (let i = 0; i < 8; i++) r(x - i * 2, y + i * 2, w, h, "#04131f1d");
  }
  for (const x of [68, 380, 564]) {
    wash(x, 56, 105, floor === 5 ? "#ffa85575" : "#81f6ff55");
    wash(x, 296, 92, "#ffba5937");
  }
  if (floor === 1) {
    for (let j = 0; j < 260; j++) {
      const x = rand(610) + 14, y = rand(27);
      r(x, j % 2 ? 52 + y : 307 - y, rand(8) + 1, 2, "#b3e7ff42");
    }
  }
  if (floor === 2 || floor === 4) {
    for (const x of [192, 406]) {
      for (let j = 0; j < 7; j++) {
        for (let k = 0; k < 9; k++) r(x + k, 61 + j * 36 + k, 5, 18, "#efb66665");
      }
    }
  }
  if (floor === 5) {
    for (let i = 0; i < 148; i++) {
      const x = 18 + rand(603), y = 55 + rand(242);
      r(x, y, 2 + rand(3), 2, ["#f4d65d87", "#de7e6e9f", "#76ddd499"][i % 3]);
    }
  }
  c.restore();
  // Pipes, joints, lamp guards and deep window reveals.
  for (const y of [41, 308]) {
    r(0, y, 640, 12, dark);
    r(0, y + 2, 640, 2, "#446771");
    r(0, y + 6, 640, 3, "#284956");
    for (let x = 4; x < 640; x += 44) {
      r(x, y, 6, 11, "#0a1b29");
      r(x + 1, y, 3, 9, "#537480");
      r(x + 1, y + 2, 3, 2, "#92abb0");
    }
    for (const x of [43, 355, 539]) {
      r(x - 3, y + 1, 56, 10, dark);
      r(x, y + 3, 50, 6, y < 200 ? "#60a1ac" : "#9c633d");
      r(x + 2, y + 4, 46, 3, y < 200 ? "#b8eeee" : "#ffcf82");
      for (let i = 6; i < 50; i += 11) r(x + i, y + 3, 1, 6, dark);
    }
  }
  for (const x of [0, 626]) {
    r(x, 42, 14, 278, dark);
    for (let y = 48; y < 310; y += 32) {
      r(x + 3, y, 8, 28, "#375061");
      r(x + 4, y, 2, 26, "#527583");
      r(x + 6, y + 3, 2, 3, dark);
    }
  }
  function fish(x, y, tint) {
    r(x - 2, y + 2, 16, 5, "#203748");
    r(x + 1, y, 11, 7, tint);
    r(x, y + 2, 14, 3, tint);
    r(x + 2, y + 1, 9, 2, "#d4f1de");
    r(x, y + 2, 2, 2, dark);
    r(x + 13, y, 3, 6, tint);
    r(x + 5, y + 4, 7, 2, "#446b80");
  }
  for (const { x, y, w, h } of s.room.walls) {
    const edge = floor === 2 || floor === 5 ? "#e0ad6a" : "#b6d4cc";
    r(x, y - 6, w, h + 6, "#081824");
    r(x + 2, y - 5, w - 4, h + 2, "#315365");
    r(x + 2, y + h - 5, w - 4, 2, "#152f41");
    const across = Math.max(1, Math.floor(w / 37)), down = Math.max(1, Math.floor(h / 33));
    const width = Math.floor(w / across), height = Math.floor(h / down);
    for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) {
      const a = x + i * width, b = y - 6 + j * height;
      r(a + 1, b + 1, width - 2, height - 3, "#62858d");
      r(a + 1, b + 1, width - 2, 2, edge);
      r(a + 2, b + 2, 2, height - 5, edge);
      r(a + 5, b + 4, width - 9, height - 10, "#163346");
      if (rand(4) === 0 || floor === 2) {
        r(a + 6, b + 6, width - 11, height - 13, "#a57550");
        for (let k = 11; k < height - 7; k += 7) r(a + 6, b + k, width - 11, 2, "#503d35");
        r(a + 9, b + 6, 3, height - 12, "#d9ad77");
        r(a + width - 13, b + 6, 3, height - 12, "#d9ad77");
      } else {
        for (let k = 0; k < 28; k++) r(a + 6 + rand(width - 14), b + 5 + rand(height - 14), 3, 3, rand(2) ? "#688c9b" : "#557384");
        for (let k = 6; k <= height - 13; k += 9) fish(a + 8 + rand(width - 28), b + k, rand(4) ? "#9ec4cc" : "#f18c61");
      }
      r(a + width - 15, b + height - 7, 10, 5, "#efc063");
      r(a + width - 13, b + height - 5, 5, 1, dark);
    }
  }
  if (floor === 5) {
    for (let x = 14; x < 620; x++) {
      const y = Math.round(51 + Math.abs(Math.sin((x - 14) * Math.PI / 202)) * 13);
      r(x, y, 1, 2, dark);
      if (x % 22) continue;
      for (let i = 0; i < 10; i++) {
        const w = 7 - Math.floor(i * 0.7);
        r(x - w, y + i, 2 * w, 1, ["#e98561", "#6ebabb", "#eed170"][x / 22 % 3]);
      }
    }
  }
  return canvas;
}
