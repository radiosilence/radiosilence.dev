// The rooms: everything in a sector that doesn't move, painted once in flat daylight. The lamps are the renderer's.

import { WORLD_H, WORLD_W } from "./levels.js";

/** Pixels to a unit of the floor, and how far the back wall stands above it. */
export const SHARP = 2.5;
export const ABOVE = 48;
/** Under the room, in the furniture's picture, is a shelf of things that are drawn wherever they stand. */
export const SHELF = WORLD_H + ABOVE;
export const THING = 60;
export const SHEET_H = SHELF + THING;

const INK = "#0c0e15";
const TAU = Math.PI * 2;

const chance = (seed) => {
  let s = (seed * 7919 + 17) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const canvas = () => {
  const made = document.createElement("canvas");
  made.width = WORLD_W * SHARP;
  made.height = SHEET_H * SHARP;
  const c = made.getContext("2d");
  c.setTransform(SHARP, 0, 0, SHARP, 0, ABOVE * SHARP);
  c.lineJoin = c.lineCap = "round";
  return [made, c];
};

const rect = (c, x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
const disc = (c, x, y, rx, colour, ry = rx) => {
  c.fillStyle = colour;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
};
const line = (c, width, colour, ...points) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
};
const frame = (c, x, y, w, h, colour, width = 1.4) => { c.strokeStyle = colour; c.lineWidth = width; c.strokeRect(x, y, w, h); };

/** Something square, seen from above and in front, `tall` high. Answers where its top and its front are. */
const box = (c, [x, y, w, h], tall, top, front, edge) => {
  const t = [x, y - tall, w, h];
  const f = [x, y + h - tall, w, tall];
  rect(c, x - 1.2, y - tall - 1.2, w + 2.4, h + tall + 2.4, INK);
  rect(c, ...t, top);
  rect(c, ...f, front);
  line(c, 1.2, edge, x + 0.6, y + h - tall, x + w - 0.6, y + h - tall);
  line(c, 0.9, edge, x + 0.6, y + h - tall, x + 0.6, y - tall + 0.6, x + w - 0.6, y - tall + 0.6);
  return { t, f };
};

const leaves = (c, dice, x, y, w, h, tones, many, size = 5) => {
  for (let i = 0; i < many; i += 1) {
    const px = x + dice() * w;
    const py = y + dice() * h;
    const tone = tones[Math.min(tones.length - 1, Math.floor(((py - y) / h + dice() * 0.7) * tones.length * 0.7))];
    const a = dice() * TAU;
    const s = size * (0.6 + dice() * 0.7);
    c.fillStyle = tones[tones.length - 1 - tones.indexOf(tone)];
    c.beginPath();
    c.ellipse(px, py, s, s * 0.5, a, 0, TAU);
    c.fill();
  }
};
const GREENS = ["#1f4a38", "#2f6a49", "#4b8a57", "#7fb36a"];
const BOOKS = ["#7d2f2f", "#2f4d6b", "#8a6a35", "#3d5c43", "#5a3d5e", "#a5885a", "#23344a"];

/** What each of a level's walls is. The rules only know their floor. */
const PIECES = {
  wall(c, at, dice, tone) {
    const { t, f } = box(c, at, 34, tone.top, tone.wall, tone.trim);
    rect(c, f[0], f[1] + f[3] - 5, f[2], 5, tone.dark);
    if (t[3] > 60) line(c, 0.8, tone.dark, t[0] + t[2] / 2, t[1] + 6, t[0] + t[2] / 2, t[1] + t[3] - 5);
    rect(c, f[0] + 4, f[1] + 7, f[2] - 8, 13, tone.dark);
    rect(c, f[0] + 5.4, f[1] + 8.4, f[2] - 10.8, 10.2, tone.accent);
  },
  hedge(c, at, dice, tone) {
    const [x, y, w, h] = at;
    box(c, at, 11, tone.dark, tone.wood, tone.trim);
    line(c, 1, tone.trim, x + 2, y + h - 6, x + w - 2, y + h - 6);
    c.save();
    c.beginPath();
    c.roundRect(x - 1.5, y - 29, w + 3, h + 19, 7);
    c.fillStyle = "#143327";
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.4;
    c.stroke();
    c.clip();
    leaves(c, dice, x - 2, y - 30, w + 4, h + 3, GREENS, (w * h) / 9, 4.4);
    c.globalAlpha = 0.45;
    rect(c, x - 2, y + h - 27, w + 4, 18, "#0f261f");
    c.globalAlpha = 1;
    leaves(c, dice, x, y + h - 26, w, 14, GREENS.slice(0, 2), w / 2, 3.6);
    c.restore();
  },
  planter(c, at, dice, tone) {
    const [x, y, w, h] = at;
    const { t } = box(c, at, 14, tone.top, tone.wall, tone.trim);
    rect(c, t[0] + 4, t[1] + 4, t[2] - 8, t[3] - 8, "#2b2119");
    for (let i = 0; i < 3; i += 1) {
      const px = x + w * (0.2 + i * 0.3);
      const py = y + h * 0.45 - 14 + (i % 2) * 5;
      disc(c, px, py - 5, 16, INK, 15);
      disc(c, px, py - 5, 14.8, "#1b4030", 13.8);
      leaves(c, dice, px - 12, py - 18, 24, 24, GREENS, 46, 5.4);
    }
    for (let i = 0; i < 9; i += 1) disc(c, x + 8 + dice() * (w - 16), y + h - 20 + dice() * 5, 1.4, i % 2 ? "#e9d9a8" : "#d9776b");
  },
  plinth(c, at, dice, tone) {
    // Two marble steps, and on them the firm's emblem: a brass ring round a stone ball.
    const [x, y, w, h] = at;
    box(c, at, 8, tone.top, tone.wall, tone.trim);
    box(c, [x + 11, y + 9, w - 22, h - 22], 20, tone.top, tone.wall, tone.trim);
    const [mx, my] = [x + w / 2, y + h / 2 - 34];
    disc(c, mx, my + 18, 22, "rgba(20,18,16,.45)", 9);
    c.lineWidth = 9;
    c.strokeStyle = INK;
    c.beginPath();
    c.ellipse(mx, my, 23, 23, 0, 0, TAU);
    c.stroke();
    c.lineWidth = 6.4;
    c.strokeStyle = "#a87c33";
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = "#f0cf7c";
    c.beginPath();
    c.arc(mx, my, 24.4, Math.PI * 0.95, Math.PI * 1.65);
    c.stroke();
    disc(c, mx, my, 12, INK);
    disc(c, mx, my, 10.8, "#8f8675");
    disc(c, mx - 3, my - 3, 6, "#c9bfa9");
    rect(c, mx - 15, y + h - 18, 30, 7, "#a87c33");
    line(c, 0.8, "#5d431b", mx - 11, y + h - 15.4, mx + 11, y + h - 15.4);
    line(c, 0.8, "#5d431b", mx - 8, y + h - 13, mx + 8, y + h - 13);
  },
  fountain(c, at, dice, tone) {
    // It is turned off at night, and the rain has filled it.
    const [x, y, w, h] = at;
    const [mx, my] = [x + w / 2, y + h / 2];
    box(c, at, 12, tone.dark, tone.dark, tone.trim);
    rect(c, x + 5, y - 7, w - 10, h - 10, tone.top);
    disc(c, mx, my - 12, w * 0.43, INK, h * 0.4);
    disc(c, mx, my - 11, w * 0.4, "#2f6b7d", h * 0.36);
    disc(c, mx - 8, my - 18, w * 0.2, "#5fa3b3", h * 0.12);
    for (let i = 0; i < 6; i += 1) { c.strokeStyle = "#a8dbe2"; c.lineWidth = 0.8; c.beginPath(); c.ellipse(mx - 20 + dice() * 40, my - 26 + dice() * 34, 3 + dice() * 3, 1.6, 0, 0, TAU); c.stroke(); }
    rect(c, mx - 6, my - 34, 12, 26, INK);
    rect(c, mx - 4.8, my - 33, 9.6, 24, tone.top);
    disc(c, mx, my - 34, 16, INK, 6);
    disc(c, mx, my - 35, 14.6, tone.top, 4.8);
    disc(c, mx, my - 35.4, 11, "#2f6b7d", 3.2);
    disc(c, mx, my - 43, 4.6, INK);
    disc(c, mx, my - 43, 3.4, tone.trim);
  },
  desk(c, at, dice, tone) {
    const [x, y, w, h] = at;
    const { f } = box(c, at, 18, tone.wood, tone.panel, tone.trim);
    for (let px = f[0] + 5; px < f[0] + f[2] - 10; px += 18) frame(c, px, f[1] + 4.5, 13, f[3] - 8, tone.trim, 0.9);
    const many = Math.max(1, Math.floor(w / 48));
    for (let i = 0; i < many; i += 1) {
      const px = x + (w * (i + 0.5)) / many;
      // A screen seen from behind, some papers and a mug.
      rect(c, px - 11, y - 31, 22, 15, INK);
      rect(c, px - 9.8, y - 29.8, 19.6, 12.6, "#39424f");
      rect(c, px - 9.8, y - 29.8, 19.6, 2.4, "#6b7787");
      rect(c, px - 2.5, y - 17, 5, 4, INK);
      c.save();
      c.translate(px + 15, y - 6);
      c.rotate(0.2 - dice() * 0.5);
      rect(c, -5, -4, 9, 7, "#e6e0d0");
      line(c, 0.6, "#8c8878", -3, -2, 2, -2);
      line(c, 0.6, "#8c8878", -3, 0, 1, 0);
      c.restore();
      disc(c, px - 16, y - 6, 2.7, INK);
      disc(c, px - 16, y - 6.6, 2, i % 2 ? "#d1584b" : "#e9e2d0");
    }
  },
  column(c, at, dice, tone) {
    // Fluted marble on a square foot, cut off by the ceiling that isn't drawn.
    const [x, y, w, h] = at;
    box(c, at, 9, tone.top, tone.wall, tone.trim);
    const [mx, base] = [x + w / 2, y + h - 15];
    const r = w * 0.34;
    disc(c, mx, base - 3, r + 6, INK, r * 0.46);
    disc(c, mx, base - 5, r + 4.8, "#e2d8c2", r * 0.4);
    disc(c, mx, base - 7, r + 1.4, INK, r * 0.38);
    rect(c, mx - r - 1.2, base - 78, r * 2 + 2.4, 70, INK);
    const marble = c.createLinearGradient(mx - r, 0, mx + r, 0);
    marble.addColorStop(0, "#d9cfb9"); marble.addColorStop(0.3, "#f1e9d6"); marble.addColorStop(0.62, "#b7ab93"); marble.addColorStop(1, "#6f6656");
    c.fillStyle = marble;
    c.fillRect(mx - r, base - 78, r * 2, 70);
    c.beginPath(); c.ellipse(mx, base - 8, r, r * 0.34, 0, 0, Math.PI); c.fill();
    for (let i = -3; i <= 3; i += 1) line(c, 1.5, "rgba(74,66,54,.5)", mx + Math.sin(i * 0.42) * r, base - 74, mx + Math.sin(i * 0.42) * r, base - 8 + Math.cos(i * 0.42) * r * 0.3);
    line(c, 1.2, "#8a7550", mx - r, base - 71, mx + r, base - 71);
    box(c, [x + 5, y - 24, w - 10, 20], 8, "#d9cfb9", "#a89c84", tone.trim);
    disc(c, x + 9, y - 5.4, 4, INK); disc(c, x + 9, y - 5.4, 2.6, tone.trim);
    disc(c, x + w - 9, y - 5.4, 4, INK); disc(c, x + w - 9, y - 5.4, 2.6, tone.trim);
  },
  ticker(c, at, dice, tone) {
    // A dealing desk round a board of prices.
    const [x, y, w, h] = at;
    PIECES.desk(c, at, dice, tone);
    rect(c, x + 13, y - 44, w - 26, 27, INK);
    rect(c, x + 15, y - 42, w - 30, 23, "#14211f");
    for (let r = 0; r < 4; r += 1) {
      for (let i = 0; i < 4; i += 1) {
        const up = dice() > 0.45;
        const px = x + 19 + i * 16.5;
        line(c, 1.5, "#8fa79e", px, y - 38.4 + r * 5.2, px + 5, y - 38.4 + r * 5.2);
        line(c, 1.5, up ? "#7fd08a" : "#e8705c", px + 7.4, y - 38.4 + r * 5.2, px + 8.4 + dice() * 4, y - 38.4 + r * 5.2);
      }
    }
  },
  crates(c, at, dice, tone) {
    const [x, y, w, h] = at;
    let py = y;
    while (py < y + h - 6) {
      const d = Math.min(34, y + h - py);
      const tall = 20 + Math.floor(dice() * 3) * 8;
      const wood = [["#b98d58", "#8d6538", "#dcb57e"], ["#a67c4c", "#7c5730", "#cda570"], ["#8f9a72", "#66704e", "#b7c197"]][Math.floor(dice() * 3)];
      const { t, f } = box(c, [x + dice() * 1.5, py, w - 1.5, d], tall, wood[0], wood[1], wood[2]);
      for (let k = 1; k < 4; k += 1) line(c, 0.8, wood[1], t[0] + 1, t[1] + (t[3] * k) / 4, t[0] + t[2] - 1, t[1] + (t[3] * k) / 4);
      if (py + d >= y + h - 6) {
        frame(c, f[0] + 3, f[1] + 3, f[2] - 6, f[3] - 6, wood[2], 1.8);
        line(c, 1.8, wood[2], f[0] + 4, f[1] + f[3] - 4, f[0] + f[2] - 4, f[1] + 4);
      }
      rect(c, t[0] + t[2] / 2 - 5, t[1] + 6, 9, 6, "#efe6d2");
      line(c, 0.8, "#5b5348", t[0] + t[2] / 2 - 3, t[1] + 8.4, t[0] + t[2] / 2 + 2, t[1] + 8.4);
      py += d;
    }
  },
  lorry(c, at) {
    // A van backed up to the bay, seen from its side.
    const [x, y, w, h] = at;
    const base = y + h;
    rect(c, x + 3, base - 12, w - 6, 12, "#14161b");
    c.beginPath();
    c.roundRect(x, base - 62, w * 0.74, 56, 3);
    c.fillStyle = "#e7e3d8";
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.stroke();
    rect(c, x + 1.2, base - 61, w * 0.74 - 2.4, 17, "#f7f4ea");
    rect(c, x + 1, base - 34, w * 0.74 - 2, 9, "#2a8f8a");
    rect(c, x + 1, base - 23.5, w * 0.74 - 2, 2.4, "#e0a33a");
    for (let i = 1; i < 6; i += 1) line(c, 0.7, "#bdb8ab", x + (w * 0.74 * i) / 6, base - 43, x + (w * 0.74 * i) / 6, base - 8);
    c.beginPath();
    c.moveTo(x + w * 0.76, base - 6);
    c.lineTo(x + w * 0.76, base - 50);
    c.lineTo(x + w * 0.9, base - 50);
    c.lineTo(x + w - 2, base - 28);
    c.lineTo(x + w, base - 6);
    c.closePath();
    c.fillStyle = "#2a8f8a";
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(x + w * 0.8, base - 29);
    c.lineTo(x + w * 0.8, base - 45);
    c.lineTo(x + w * 0.885, base - 45);
    c.lineTo(x + w - 7, base - 29);
    c.closePath();
    c.fillStyle = "#243746";
    c.fill();
    line(c, 1.6, "#8fb6c8", x + w * 0.83, base - 31, x + w * 0.87, base - 43);
    rect(c, x + w - 4, base - 19, 4, 5, "#ffe39a");
    for (const wx of [0.17, 0.85]) {
      disc(c, x + w * wx, base - 5, 9, INK);
      disc(c, x + w * wx, base - 5, 7.4, "#23262d");
      disc(c, x + w * wx, base - 5, 3.4, "#a8adb5");
    }
  },
  container(c, at) {
    const { f } = box(c, at, 36, "#9c4630", "#7f3524", "#cf7a5c");
    for (let px = f[0] + 5; px < f[0] + f[2] - 4; px += 7) {
      line(c, 2.4, "#6a2a1c", px, f[1] + 4, px, f[1] + f[3] - 4);
      line(c, 1, "#a85640", px + 2.2, f[1] + 4, px + 2.2, f[1] + f[3] - 4);
      line(c, 1.2, "#83392a", px, at[1] - 33, px, at[1] + at[3] - 39);
    }
    rect(c, f[0] + f[2] - 34, f[1] + 9, 24, 13, "#e9dcc0");
    rect(c, f[0] + f[2] - 31, f[1] + 12, 18, 2.4, "#7f3524");
    rect(c, f[0] + f[2] - 31, f[1] + 16.4, 12, 2.4, "#7f3524");
  },
  racking(c, at, dice) {
    const [x, y, w, h] = at;
    const { t } = box(c, at, 34, "#3a4654", "#1b212b", "#e58a2f");
    for (let py = t[1] + 5; py < t[1] + t[3] - 14; py += 21) {
      const tone = ["#b98d58", "#5f7f92", "#a5533e", "#8f9a72"][Math.floor(dice() * 4)];
      rect(c, t[0] + 3.6, py - 1, t[2] - 7.2, 17.4, INK);
      rect(c, t[0] + 4.8, py, t[2] - 9.6, 15, tone);
      line(c, 1.6, "rgba(255,244,214,.5)", t[0] + t[2] / 2, py + 0.5, t[0] + t[2] / 2, py + 14);
    }
    for (const k of [0.36, 0.72]) line(c, 2.2, "#e58a2f", x + 2, y + h - 34 * (1 - k), x + w - 2, y + h - 34 * (1 - k));
    rect(c, x + 5, y + h - 31, w - 14, 9, "#b98d58");
    rect(c, x + 8, y + h - 18, w - 14, 8, "#5f7f92");
    for (const px of [x + 1.6, x + w - 1.6]) line(c, 2.6, "#c86f1f", px, y + h - 33, px, y + h - 1);
  },
  server(c, at, dice) {
    const { t, f } = box(c, at, 38, "#2d3947", "#161d27", "#6f8aa3");
    for (let py = t[1] + 6; py < t[1] + t[3] - 28; py += 30) {
      rect(c, t[0] + 5, py, t[2] - 10, 25, "#1c2530");
      for (let k = 0; k < 6; k += 1) line(c, 1, "#40536a", t[0] + 7.5, py + 4 + k * 3.4, t[0] + t[2] - 7.5, py + 4 + k * 3.4);
      disc(c, t[0] + t[2] - 2.6, py + 5, 1.1, dice() > 0.3 ? "#68e0ff" : "#ffb347");
      disc(c, t[0] + 2.6, py + 9, 1.1, dice() > 0.3 ? "#7dffb0" : "#68e0ff");
    }
    // Cables in a tray along the top.
    for (const [k, tone] of [["#2f86c9", 0], ["#e0a33a", 2.6]].map(([a, b]) => [b, a])) {
      c.beginPath();
      c.moveTo(t[0] + t[2] / 2 + k - 1, t[1] + 2);
      for (let py = 0; py < t[3]; py += 18) c.quadraticCurveTo(t[0] + t[2] / 2 + k + (dice() - 0.5) * 6, t[1] + py + 9, t[0] + t[2] / 2 + k, t[1] + Math.min(t[3] - 2, py + 18));
      c.strokeStyle = tone;
      c.lineWidth = 1.6;
      c.stroke();
    }
    for (let r = 0; r < 6; r += 1) {
      rect(c, f[0] + 4, f[1] + 4 + r * 5.4, f[2] - 8, 3.8, "#26313f");
      for (let k = 0; k < 4; k += 1) if (dice() > 0.25) disc(c, f[0] + 7 + k * 3.6, f[1] + 5.9 + r * 5.4, 0.95, ["#68e0ff", "#7dffb0", "#ffb347"][Math.floor(dice() * 3)]);
      line(c, 0.9, "#6f8aa3", f[0] + f[2] - 11, f[1] + 5.9 + r * 5.4, f[0] + f[2] - 6, f[1] + 5.9 + r * 5.4);
    }
  },
  shelf(c, at, dice, tone) {
    const [x, y, w, h] = at;
    const tall = 40;
    const { t } = box(c, at, tall, tone.wood, "#1d120c", tone.trim);
    // From above, the dust and what somebody has put down there. From in front, two rows of files.
    if (w > h) {
      for (const [row, high] of [[0, 15], [1, 15]]) {
        const base = y + h - 3 - row * 18.5;
        let px = x + 4;
        while (px < x + w - 7) {
          const wide = 3 + Math.floor(dice() * 4);
          if (dice() < 0.09) { px += 7; continue; }
          const high2 = high - dice() * 4;
          rect(c, px, base - high2, wide, high2, BOOKS[Math.floor(dice() * BOOKS.length)]);
          line(c, 0.7, "rgba(255,238,200,.55)", px + 1, base - high2 + 3, px + wide - 1, base - high2 + 3);
          px += wide + 0.5;
        }
        rect(c, x + 2, base, w - 4, 3, tone.wood);
      }
      for (let k = 1; k < w / 70; k += 1) rect(c, x + k * 68 - 1.5, y + h - tall + 1, 3, tall - 2, tone.wood);
      for (let k = 0; k < w / 45; k += 1) {
        const px = x + 8 + dice() * (w - 32);
        rect(c, px - 0.8, t[1] + 4.2, 17.6, 12.6, INK);
        rect(c, px, t[1] + 5, 16, 11, "#c3a271");
        line(c, 1.2, "#8f7145", px, t[1] + 10, px + 16, t[1] + 10);
      }
    } else {
      for (let py = t[1] + 8; py < t[1] + t[3] - 16; py += 19 + dice() * 9) {
        rect(c, t[0] + 4.2, py - 0.8, t[2] - 8.4, 13.6, INK);
        rect(c, t[0] + 5, py, t[2] - 10, 12, dice() > 0.5 ? "#c3a271" : "#8c7f6b");
        line(c, 1.2, "#6f5735", t[0] + 5, py + 6, t[0] + t[2] - 5, py + 6);
      }
      for (const row of [0, 1]) {
        const base = y + h - 3 - row * 18;
        for (let px = x + 3; px < x + w - 5; px += 4.4) rect(c, px, base - 14 + dice() * 3, 3.8, 13, BOOKS[Math.floor(dice() * BOOKS.length)]);
        rect(c, x + 1.5, base, w - 3, 2.6, tone.wood);
      }
    }
  },
  kiosk(c, at, dice, tone) {
    // A newsstand, shut for the night under a striped awning.
    const [x, y, w, h] = at;
    const { f } = box(c, at, 44, "#23505a", "#2f6b75", tone.trim);
    for (let i = 0; i < 6; i += 1) line(c, 1.4, "#1f4a53", f[0] + 6, f[1] + 17 + i * 4, f[0] + f[2] - 6, f[1] + 17 + i * 4);
    const strip = (w + 8) / 9;
    for (let i = 0; i < 9; i += 1) {
      c.beginPath();
      c.moveTo(x - 1 + i * (w + 2) / 9, f[1] - 9);
      c.lineTo(x - 1 + (i + 1) * (w + 2) / 9, f[1] - 9);
      c.lineTo(x - 4 + (i + 1) * strip, f[1] + 11);
      c.arc(x - 4 + (i + 0.5) * strip, f[1] + 11, strip / 2, 0, Math.PI);
      c.closePath();
      c.fillStyle = i % 2 ? "#efe6d2" : "#c8483d";
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 0.8;
      c.stroke();
    }
    rect(c, x + w / 2 - 12, y - 30, 24, 17, INK);
    disc(c, x + w / 2, y - 21.5, 6.4, "#f3ecd9");
    line(c, 1.2, INK, x + w / 2, y - 25.5, x + w / 2, y - 21.5, x + w / 2 + 3, y - 20);
  },
  bench(c, at, dice, tone) {
    // Two rows of seats back to back.
    const [x, y, w, h] = at;
    rect(c, x + 2, y + h - 6, w - 4, 6, "#12151b");
    const many = Math.floor(w / 18);
    for (const [row, high] of [[0, 25], [1, 15]]) {
      for (let i = 0; i < many; i += 1) {
        const px = x + 1 + (i * (w - 2)) / many;
        const wide = (w - 2) / many - 2;
        const py = y + (row ? h - 25 : -13);
        c.fillStyle = INK;
        c.beginPath();
        c.roundRect(px - 1, py - 1, wide + 2, high + 7, 4);
        c.fill();
        c.fillStyle = row ? "#d98a3c" : "#b36a29";
        c.beginPath();
        c.roundRect(px, py, wide, high + (row ? 3 : 5), 3.4);
        c.fill();
        if (row) rect(c, px + 1.5, py + 10.5, wide - 3, 1.4, "#8f5220");
        else rect(c, px + 2, py + 2.4, wide - 4, 1.6, "#eaa862");
      }
    }
    rect(c, x + 2, y + h - 7.4, w - 4, 2.2, "#8f98a6");
    if (dice() > 0.4) { rect(c, x + w * 0.62, y + h - 21, 12, 8, "#ece6d6"); line(c, 0.8, "#6b675c", x + w * 0.62 + 2, y + h - 18, x + w * 0.62 + 9, y + h - 18); }
  },
  console(c, at, dice) {
    // Where the calls come in: a horseshoe of screens.
    const [x, y, w, h] = at;
    const { f } = box(c, at, 24, "#33404f", "#1b232e", "#7f9ab3");
    for (let r = 0; r < Math.max(1, Math.floor(h / 34)); r += 1) {
      for (let i = 0; i < Math.floor(w / 23); i += 1) {
        const px = x + 5 + i * 22;
        const py = y - 38 + r * 30;
        rect(c, px - 1, py - 1, 20, 15, INK);
        rect(c, px + 0.4, py + 0.4, 17.2, 12.2, "#0f3b45");
        for (let k = 0; k < 3; k += 1) line(c, 1, ["#68e0ff", "#7dffb0", "#ffb347"][k], px + 2.4, py + 3 + k * 3.2, px + 5 + dice() * 9, py + 3 + k * 3.2);
      }
    }
    for (let px = f[0] + 5; px < f[0] + f[2] - 6; px += 9) {
      disc(c, px, f[1] + 7, 1.7, dice() > 0.5 ? "#ffb347" : "#7dffb0");
      line(c, 1.2, "#42556a", px, f[1] + 12, px, f[1] + 19);
    }
  },
  sofa(c, at) {
    const [x, y, w, h] = at;
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(x - 1.2, y - 19, w + 2.4, h + 20, 8);
    c.fill();
    c.fillStyle = "#7c2736";
    c.beginPath();
    c.roundRect(x, y - 18, w, h + 15, 7);
    c.fill();
    c.fillStyle = "#9c3a49";
    c.beginPath();
    c.roundRect(x + 2, y - 17, w - 4, 13, 5);
    c.fill();
    const many = Math.max(2, Math.round(w / 36));
    for (let i = 0; i < many; i += 1) {
      const px = x + 9 + (i * (w - 18)) / many;
      c.fillStyle = "#b85060";
      c.beginPath();
      c.roundRect(px, y - 1, (w - 18) / many - 1.6, h - 9, 4);
      c.fill();
      disc(c, px + (w - 18) / many / 2, y - 10, 1.2, "#5b1a26");
    }
    for (const px of [x + 5, x + w - 5]) rect(c, px - 2, y + h - 2.4, 4, 3.4, "#caa35a");
  },
  bar(c, at, dice, tone) {
    const [x, y, w, h] = at;
    const { f } = box(c, at, 25, "#6b3f26", "#3f2417", "#d9ae5d");
    for (let px = f[0] + 5; px < f[0] + f[2] - 14; px += 21) frame(c, px, f[1] + 6, 16, f[3] - 11, "#a87c33", 1.1);
    for (let i = 0; i < w / 13; i += 1) {
      const px = x + 7 + i * 12.4;
      if (px > x + w - 6) break;
      const tone2 = ["#3d7a56", "#b5662c", "#2f5f7d", "#d9cfa8"][Math.floor(dice() * 4)];
      const high = 11 + dice() * 5;
      rect(c, px - 3, y - 14 - high, 6, high + 1, INK);
      rect(c, px - 2, y - 13 - high, 4, high - 1, tone2);
      rect(c, px - 1.4, y - 17.4 - high, 2.8, 4, INK);
      line(c, 0.8, "rgba(255,255,255,.6)", px - 1, y - 11 - high, px - 1, y - 16);
    }
    void tone;
  },
  piano(c, at) {
    const [x, y, w, h] = at;
    for (const px of [x + 9, x + w - 9]) rect(c, px - 2.5, y + h - 16, 5, 16, INK);
    c.beginPath();
    c.moveTo(x + 2, y + h - 12);
    c.lineTo(x + 2, y - 8);
    c.bezierCurveTo(x + 6, y - 30, x + 40, y - 27, x + 44, y - 8);
    c.bezierCurveTo(x + 50, y + 14, x + w - 2, y + 4, x + w - 2, y + 26);
    c.lineTo(x + w - 2, y + h - 12);
    c.closePath();
    c.fillStyle = "#17181f";
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.stroke();
    c.save();
    c.clip();
    c.globalAlpha = 0.4;
    c.beginPath();
    c.moveTo(x + 6, y + 40);
    c.lineTo(x + 34, y - 30);
    c.lineTo(x + 46, y - 30);
    c.lineTo(x + 16, y + 40);
    c.fillStyle = "#8fa3c4";
    c.fill();
    c.restore();
    rect(c, x + 5, y + h - 22, w - 10, 9, "#f1ead8");
    for (let px = x + 8; px < x + w - 7; px += 5) rect(c, px, y + h - 22, 2.4, 5, INK);
    rect(c, x + 2, y + h - 13, w - 4, 4, "#2a2b34");
    line(c, 1.2, "#caa35a", x + 4, y + h - 23.4, x + w - 4, y + h - 23.4);
  },
};

const TONES = [
  { top: "#c9bfa9", wall: "#9d927d", dark: "#4a4a47", trim: "#d9ae5d", wood: "#8a6242", panel: "#5f4330", accent: "#2f5d54" },
  { top: "#8b8f93", wall: "#7a4a3b", dark: "#33353a", trim: "#b9c0c4", wood: "#5d4a3a", panel: "#443529", accent: "#d9b25a" },
  { top: "#9a9a92", wall: "#73756f", dark: "#2f3236", trim: "#e0a92f", wood: "#8d6538", panel: "#5e4325", accent: "#e0a92f" },
  { top: "#6b7f92", wall: "#46586a", dark: "#1f2833", trim: "#9fb8cc", wood: "#4c5b69", panel: "#33404d", accent: "#68e0ff" },
  { top: "#7a4f33", wall: "#5a3522", dark: "#24140d", trim: "#d9ae5d", wood: "#7a4a2b", panel: "#4c2c1a", accent: "#7c2736" },
];

// Things on the back wall, by the theme: how it is papered, and what hangs or stands along it.
const BACKS = [
  (c) => {
    rect(c, 0, -34, 960, 54, "#b9ad95");
    rect(c, 0, 2, 960, 18, "#2f5d54");
    rect(c, 0, 0, 960, 2.4, "#d9ae5d");
    for (let x = 30; x < 960; x += 60) { rect(c, x - 3, -34, 6, 54, "#cdc3ad"); rect(c, x + 3, -34, 1.4, 54, "#7f7561"); }
  },
  (c, dice) => {
    rect(c, 0, -34, 960, 54, "#7d4536");
    for (let r = 0; r < 9; r += 1) {
      for (let i = -1; i < 60; i += 1) {
        c.globalAlpha = 0.35 + dice() * 0.5;
        rect(c, i * 16 + (r % 2) * 8, -34 + r * 6, 15, 5, dice() > 0.5 ? "#8f5443" : "#6b392d");
      }
    }
    c.globalAlpha = 1;
    rect(c, 0, 14, 960, 6, "#4b4d52");
  },
  (c) => {
    rect(c, 0, -34, 960, 54, "#8d908a");
    for (let x = 0; x < 960; x += 8) rect(c, x, -34, 1, 54, "#767973");
    rect(c, 0, 8, 960, 12, "#c99a2b");
    for (let x = -10; x < 960; x += 24) { c.fillStyle = "#23262b"; c.beginPath(); c.moveTo(x, 20); c.lineTo(x + 12, 20); c.lineTo(x + 24, 8); c.lineTo(x + 12, 8); c.fill(); }
  },
  (c) => {
    rect(c, 0, -34, 960, 54, "#51667a");
    for (let x = 0; x < 960; x += 48) { frame(c, x + 1.5, -32, 45, 46, "#3b4d5f", 1.2); disc(c, x + 5, -28, 1, "#9fb8cc"); disc(c, x + 43, -28, 1, "#9fb8cc"); }
    line(c, 4, "#2b3846", 0, -22, 960, -22);
    line(c, 1.4, "#e0a33a", 0, -23, 960, -23);
    line(c, 1.4, "#2f86c9", 0, -20.6, 960, -20.6);
    rect(c, 0, 14, 960, 6, "#26313d");
  },
  (c) => {
    rect(c, 0, -34, 960, 54, "#6d2b36");
    for (let x = 10; x < 960; x += 20) for (let y = -28; y < 0; y += 12) { disc(c, x + ((y + 28) % 24 ? 10 : 0), y, 2.2, "#8a404b", 3.2); disc(c, x + ((y + 28) % 24 ? 10 : 0), y, 0.9, "#c98f5c"); }
    rect(c, 0, 0, 960, 20, "#5a3522");
    rect(c, 0, -1, 960, 2, "#d9ae5d");
    for (let x = 8; x < 960; x += 40) frame(c, x, 5, 32, 11, "#7a4f33", 1.3);
  },
];

const HANGINGS = {
  window(c, x) {
    rect(c, x - 27, -31, 54, 32, INK);
    rect(c, x - 25, -29, 50, 28, "#7fa2cc");
    rect(c, x - 25, -14, 50, 13, "#9dbbdc");
    // The city, and it is raining on it.
    for (let i = 0; i < 7; i += 1) {
      const high = 6 + ((i * 7 + Math.floor(x)) % 5) * 3;
      rect(c, x - 25 + i * 7.2, -1 - high, 6.6, high, "#47638a");
      for (let k = 0; k < 2; k += 1) if ((i + k + Math.floor(x / 9)) % 3) rect(c, x - 23 + i * 7.2 + k * 2.6, 0.6 - high + k * 3, 1.3, 1.3, "#ffe39a");
    }
    line(c, 2.2, "#e8e2d2", x, -30, x, -1);
    line(c, 2.2, "#e8e2d2", x - 26, -16, x + 26, -16);
    frame(c, x - 26, -30, 52, 30, "#e8e2d2", 2.2);
    rect(c, x - 29, 0, 58, 3.4, "#cfc6b1");
  },
  lift(c, x, tone) {
    rect(c, x - 23, -27, 46, 47, INK);
    rect(c, x - 20, -24, 40, 44, "#a87c33");
    rect(c, x - 17, -20, 34, 40, "#c9a558");
    line(c, 1.4, INK, x, -20, x, 20);
    for (const s of [-1, 1]) { line(c, 1.1, "#7f5b22", x + s * 4, -16, x + s * 13, -2, x + s * 4, 14); line(c, 1.1, "#f0d58f", x + s * 13, -16, x + s * 4, -2, x + s * 13, 14); }
    rect(c, x - 8, -32, 16, 5.4, INK);
    rect(c, x - 2, -31, 4, 3.4, "#ffce6b");
    void tone;
  },
  door(c, x, tone) {
    rect(c, x - 17, -24, 34, 44, INK);
    rect(c, x - 15, -22, 30, 42, tone.panel);
    frame(c, x - 11, -18, 22, 14, tone.trim, 1);
    frame(c, x - 11, 0, 22, 15, tone.trim, 1);
    disc(c, x + 11, 0, 1.6, "#f0cf7c");
    rect(c, x - 12, -31.5, 24, 6.4, "#1d6b4c");
    line(c, 1.2, "#c9f3d9", x - 7, -28.3, x + 6, -28.3);
  },
  shutter(c, x) {
    rect(c, x - 45, -32, 90, 52, INK);
    rect(c, x - 42, -29, 84, 49, "#a7aca9");
    for (let y = -27; y < 18; y += 4.4) { rect(c, x - 42, y, 84, 1.3, "#767c7b"); rect(c, x - 42, y + 1.3, 84, 0.9, "#cfd3ce"); }
    rect(c, x - 42, 15, 84, 5, "#e0a92f");
    c.fillStyle = "#e9dcc0";
    c.font = "800 19px ui-monospace, monospace";
    c.textAlign = "center";
    c.fillText(String(1 + Math.floor(x / 190)), x, 2);
  },
  clock(c, x) {
    disc(c, x, -16, 11, INK);
    disc(c, x, -16, 9.4, "#f3ecd9");
    for (let i = 0; i < 12; i += 1) disc(c, x + Math.sin((i / 12) * TAU) * 7.6, -16 - Math.cos((i / 12) * TAU) * 7.6, 0.6, INK);
    line(c, 1.5, INK, x + 3, -20, x, -16, x - 5.4, -17.4);
  },
  picture(c, x) {
    rect(c, x - 16, -28, 32, 24, INK);
    rect(c, x - 14.5, -26.5, 29, 21, "#d9ae5d");
    rect(c, x - 11.5, -23.5, 23, 15, "#3d5c6b");
    disc(c, x + 5, -19, 2.4, "#f3e3b0");
    c.fillStyle = "#24352f";
    c.beginPath();
    c.moveTo(x - 11.5, -8.5);
    c.lineTo(x - 5, -17);
    c.lineTo(x, -12);
    c.lineTo(x + 4, -15);
    c.lineTo(x + 11.5, -8.5);
    c.fill();
  },
  plant(c, x) {
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(x - 11, 9); c.lineTo(x + 11, 9); c.lineTo(x + 8, 29); c.lineTo(x - 8, 29);
    c.fill();
    c.fillStyle = "#c2704a";
    c.beginPath();
    c.moveTo(x - 9.4, 10.5); c.lineTo(x + 9.4, 10.5); c.lineTo(x + 7, 27.6); c.lineTo(x - 7, 27.6);
    c.fill();
    for (let i = 0; i < 11; i += 1) {
      const a = -Math.PI / 2 + (i - 5) * 0.27;
      const l = 30 - Math.abs(i - 5) * 1.5;
      const [ex, ey] = [x + Math.cos(a) * l, 8 + Math.sin(a) * l + Math.abs(i - 5) * 1.8];
      c.lineWidth = 6;
      for (const [w, tone] of [[6.4, INK], [4.2, GREENS[1 + (i % 3)]]]) {
        c.strokeStyle = tone;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(x + (i - 5) * 0.8, 9);
        c.quadraticCurveTo(x + Math.cos(a) * l * 0.4, 8 + Math.sin(a) * l * 0.9, ex, ey);
        c.stroke();
      }
    }
  },
  lamp(c, x) {
    line(c, 3.4, INK, x, -30, x, -20);
    c.fillStyle = INK;
    c.beginPath(); c.moveTo(x - 4, -23); c.lineTo(x + 4, -23); c.lineTo(x + 11, -10); c.lineTo(x - 11, -10); c.fill();
    c.fillStyle = "#3f8f7c";
    c.beginPath(); c.moveTo(x - 3, -22); c.lineTo(x + 3, -22); c.lineTo(x + 9, -11.4); c.lineTo(x - 9, -11.4); c.fill();
    disc(c, x, -9.4, 4.4, "#ffe9b0", 2.2);
  },
  vending(c, x) {
    rect(c, x - 18, -26, 36, 54, INK);
    rect(c, x - 16, -24, 32, 50, "#b83f36");
    rect(c, x - 13, -20, 19, 33, "#16222e");
    for (let r = 0; r < 4; r += 1) for (let k = 0; k < 4; k += 1) rect(c, x - 11.6 + k * 4.4, -18 + r * 8, 3, 5.4, ["#f3dc4b", "#68e0ff", "#efe6d2", "#7fb36a"][(r + k) % 4]);
    rect(c, x + 8.4, -16, 5, 8, "#efe6d2");
    rect(c, x - 13, 16, 19, 6, "#0e1218");
  },
  cabinet(c, x) {
    for (const [k, tone] of [[-13, "#667a70"], [13, "#5b6d64"]]) {
      rect(c, x + k - 13.5, -14, 27, 43, INK);
      rect(c, x + k - 12, -12.5, 24, 40, tone);
      for (let r = 0; r < 4; r += 1) { frame(c, x + k - 10.5, -10.6 + r * 9.6, 21, 8, "#3f4d46", 1); rect(c, x + k - 3, -7.8 + r * 9.6, 6, 1.8, "#d5dcd2"); }
    }
    rect(c, x - 19, -21, 14, 7, "#c3a271");
  },
  board(c, x, tone) {
    // Times, or tonight's orders, or both.
    rect(c, x - 34, -31, 68, 27, INK);
    rect(c, x - 32, -29, 64, 23, "#14211f");
    for (let r = 0; r < 4; r += 1) {
      line(c, 1.7, "#ffce6b", x - 28, -25 + r * 5.2, x - 28 + 13 + ((r * 7) % 9), -25 + r * 5.2);
      line(c, 1.7, "#ffce6b", x + 3, -25 + r * 5.2, x + 10, -25 + r * 5.2);
      line(c, 1.7, r === 2 ? "#e8705c" : "#7fd08a", x + 17, -25 + r * 5.2, x + 27, -25 + r * 5.2);
    }
    void tone;
  },
  trolley(c, x) {
    rect(c, x - 20, 4, 40, 18, INK);
    rect(c, x - 18.6, 5.4, 37.2, 4, "#c9ced6");
    for (const [k, tone] of [[-10, "#b98d58"], [5, "#a5533e"]]) { rect(c, x + k - 8, -11, 15, 17, INK); rect(c, x + k - 6.8, -9.8, 12.6, 14.6, tone); line(c, 1.3, "rgba(255,244,214,.6)", x + k - 0.5, -9.6, x + k - 0.5, 4); }
    disc(c, x - 13, 25, 3.6, INK);
    disc(c, x + 13, 25, 3.6, INK);
    line(c, 2.4, "#c9ced6", x + 20, 8, x + 25, -14);
  },
};

/** The painting on the floor that isn't its tiles. */
const CARPETS = {
  runner(c, x, y, w, h, tone = "#24484a", trim = "#d9ae5d") {
    rect(c, x, y, w, h, tone);
    frame(c, x + 5, y + 5, w - 10, h - 10, trim, 1.8);
    frame(c, x + 9, y + 9, w - 18, h - 18, trim, 0.7);
    c.globalAlpha = 0.5;
    for (let px = x + 24; px < x + w - 12; px += 30) for (let py = y + 24; py < y + h - 12; py += 30) {
      c.fillStyle = trim;
      c.beginPath();
      c.moveTo(px, py - 5); c.lineTo(px + 5, py); c.lineTo(px, py + 5); c.lineTo(px - 5, py);
      c.fill();
    }
    c.globalAlpha = 1;
    const isWide = w > h;
    for (let k = 1; k < (isWide ? h : w); k += 3) {
      if (isWide) { line(c, 1, trim, x - 4, y + k, x, y + k); line(c, 1, trim, x + w, y + k, x + w + 4, y + k); }
      else { line(c, 1, trim, x + k, y - 4, x + k, y); line(c, 1, trim, x + k, y + h, x + k, y + h + 4); }
    }
  },
  round(c, x, y, r, tone, trim) {
    disc(c, x, y, r, tone, r * 0.8);
    c.strokeStyle = trim;
    for (const [k, w] of [[0.92, 2.2], [0.8, 0.9], [0.4, 1.4]]) { c.lineWidth = w; c.beginPath(); c.ellipse(x, y, r * k, r * 0.8 * k, 0, 0, TAU); c.stroke(); }
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * TAU;
      line(c, 1.2, trim, x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.336, x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.624);
    }
  },
  bay(c, x, y, w, h, mark) {
    c.globalAlpha = 0.75;
    frame(c, x, y, w, h, "#e0a92f", 3.4);
    c.fillStyle = "#e0a92f";
    c.font = "800 46px ui-monospace, monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(mark, x + w / 2, y + h / 2);
    c.textBaseline = "alphabetic";
    c.globalAlpha = 1;
  },
  arrows(c, x, y, many, way) {
    c.globalAlpha = 0.6;
    for (let i = 0; i < many; i += 1) line(c, 4, "#e9e2cf", x + i * 26 * way, y - 8, x + (i * 26 + 9) * way, y, x + i * 26 * way, y + 8);
    c.globalAlpha = 1;
  },
  cables(c, dice, x, y, w) {
    for (const tone of ["#1a222c", "#2f86c9", "#1a222c", "#e0a33a"]) {
      c.strokeStyle = tone;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y + dice() * 14);
      c.bezierCurveTo(x + w * 0.3, y - 14 + dice() * 34, x + w * 0.6, y - 14 + dice() * 34, x + w, y + dice() * 14);
      c.stroke();
    }
  },
  papers(c, dice, x, y, many) {
    for (let i = 0; i < many; i += 1) {
      c.save();
      c.translate(x + (dice() - 0.5) * 74, y + (dice() - 0.5) * 46);
      c.rotate(dice() * TAU);
      rect(c, -5.6, -4, 11.2, 8, "rgba(12,14,21,.45)");
      rect(c, -5, -4.4, 10, 7.4, "#e6e0d0");
      line(c, 0.7, "#8c8878", -3, -2, 3, -2);
      line(c, 0.7, "#8c8878", -3, 0, 2, 0);
      c.restore();
    }
  },
  leaves(c, dice, x, y, many) {
    for (let i = 0; i < many; i += 1) {
      c.fillStyle = ["#a5642e", "#c78a3a", "#7a4a2b"][i % 3];
      c.beginPath();
      c.ellipse(x + (dice() - 0.5) * 110, y + (dice() - 0.5) * 70, 3.4, 1.7, dice() * TAU, 0, TAU);
      c.fill();
    }
  },
};

/** The floor's own picture, with the back wall standing at the top of it. */
export function paintFloor(level) {
  const [made, c] = canvas();
  const dice = chance(level.id);
  const tone = TONES[level.theme];
  for (const [kind, ...rest] of level.carpets ?? []) {
    if (["cables", "papers", "leaves"].includes(kind)) CARPETS[kind](c, dice, ...rest);
    else CARPETS[kind](c, ...rest);
  }
  // Whatever stands on the floor darkens it all round.
  c.save();
  c.shadowColor = "rgba(4,6,12,.85)";
  c.shadowBlur = 13 * SHARP;
  c.shadowOffsetX = 5 * SHARP;
  c.shadowOffsetY = 5 * SHARP;
  for (const [x, y, w, h] of level.walls.slice(4)) rect(c, x, y, w, h, "rgba(4,6,12,.9)");
  c.shadowOffsetX = 0;
  for (const wall of [[-40, -60, 1040, 80], [-40, 20, 60, 520], [940, 20, 60, 520]]) rect(c, ...wall, "rgba(4,6,12,1)");
  c.restore();
  BACKS[level.theme](c, dice);
  rect(c, 0, -ABOVE, 960, 14, tone.dark);
  rect(c, 0, -35.4, 960, 1.6, tone.trim);
  for (const [kind, x] of level.back ?? []) HANGINGS[kind](c, x, tone);
  // The walls at the sides are cut through, and so is the one nearest.
  for (const x of [0, 940]) {
    rect(c, x, -ABOVE, 20, 540 + ABOVE, "#10131b");
    rect(c, x ? 940 : 17, -34, 3, 556, tone.wall);
  }
  rect(c, 0, 520, 960, 28, "#10131b");
  rect(c, 17, 520, 926, 3, tone.wall);
  return made;
}

/** The things on the shelf: where each is, and where its foot is in its own square. */
export const THINGS = { phone: 0, ringing: 1, breakerRed: 2, breakerYellow: 3, coffee: 4, broken: 5, camera: 6, cameraDead: 7 };
export const THING_FOOT = [THING / 2, 50];

const SHELFFUL = {
  phone(c, isRinging) {
    // A payphone on its post, under a hood.
    rect(c, -3.4, -14, 6.8, 14, INK);
    rect(c, -2.2, -14, 4.4, 13, "#5b6673");
    disc(c, 0, 0, 7, INK, 3);
    disc(c, 0, -0.8, 5.8, "#6b7787", 2.2);
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(-13, -47, 26, 34, 6);
    c.fill();
    c.fillStyle = "#1f6fb0";
    c.beginPath();
    c.roundRect(-11.6, -45.6, 23.2, 31.2, 5);
    c.fill();
    rect(c, -9, -36, 18, 20, "#123a5e");
    rect(c, -11.6, -42.4, 23.2, 5, "#8fd0ff");
    rect(c, -3, -34, 10, 15, INK);
    rect(c, -2, -33, 8, 13, "#c3ccd6");
    for (let r = 0; r < 3; r += 1) for (let k = 0; k < 3; k += 1) disc(c, 0 + k * 2, -26.6 + r * 2.2, 0.7, "#2b3140");
    rect(c, -0.6, -31.4, 5.2, 2.4, "#24333f");
    c.save();
    c.translate(-6, -27);
    if (isRinging) c.rotate(-0.35);
    rect(c, -1.9, -7, 3.8, 13.6, INK);
    disc(c, 0, -5.6, 2.7, INK);
    disc(c, 0, 5.6, 2.7, INK);
    c.restore();
    line(c, 1, INK, -6, -20, -4, -16.4, 0, -19.4);
  },
  breaker(c, isYellow) {
    rect(c, -13, -35, 26, 35, INK);
    rect(c, -11.6, -33.6, 23.2, 32, "#4c5866");
    rect(c, -11.6, -33.6, 23.2, 4, "#7f8c9b");
    rect(c, -9, -27, 18, 21, "#1a212b");
    for (const [i, k] of [-6, 0, 6].entries()) {
      rect(c, k - 1.8, -24, 3.6, 10, "#39424f");
      rect(c, k - 1.8, isYellow || i === 1 ? -24 : -18.4, 3.6, 4.4, isYellow ? "#f3dc4b" : "#ff5544");
    }
    disc(c, 0, -9.8, 2, isYellow ? "#f3dc4b" : "#ff5544");
    c.fillStyle = "#f3dc4b";
    c.beginPath();
    c.moveTo(9, -5); c.lineTo(5.6, -1.6); c.lineTo(11, -1.6);
    c.fill();
  },
  coffee(c, isBroken) {
    // Somebody's pride: copper, with an eagle on it that has seen better days.
    rect(c, -13, -15, 26, 15, INK);
    rect(c, -11.8, -14, 23.6, 13, "#5d4a3a");
    rect(c, -11.8, -14, 23.6, 2.6, "#8a6d53");
    if (isBroken) {
      disc(c, 2, 1, 15, "rgba(58,32,18,.85)", 4.4);
      c.save();
      c.translate(0, -18);
      c.rotate(0.34);
      rect(c, -10, -8, 20, 13, INK);
      rect(c, -8.8, -6.8, 17.6, 10.6, "#8f5a34");
      line(c, 1.4, INK, -6, -5, -1, 0, -4, 3);
      c.restore();
      line(c, 1.6, "#e8b27a", 9, -26, 12, -31);
      return;
    }
    rect(c, -11, -33, 22, 19, INK);
    rect(c, -9.8, -31.8, 19.6, 17, "#b5662c");
    rect(c, -9.8, -31.8, 19.6, 4.6, "#eda866");
    rect(c, -7, -24, 14, 5, "#2a1a12");
    for (const k of [-4, 4]) { rect(c, k - 1.4, -20, 2.8, 3, "#d5dcd2"); rect(c, k - 2.4, -16.4, 4.8, 3.4, "#f3ecd9"); }
    disc(c, 0, -36, 3.4, INK);
    disc(c, 0, -36.4, 2.3, "#eda866");
  },
  camera(c, isDead) {
    // Its bracket. The lens turns, so that is drawn where it looks.
    disc(c, 0, 0, 7.4, INK);
    disc(c, 0, 0, 6, isDead ? "#39424f" : "#56616f");
    disc(c, -1.6, -1.8, 2.6, isDead ? "#4c5866" : "#97a4b3");
  },
};

/** Everything that somebody can stand behind, painted where it stands, and the shelf under it. */
export function paintSet(level) {
  const [made, c] = canvas();
  const dice = chance(level.id + 40);
  const tone = TONES[level.theme];
  const pieces = level.walls.slice(4).map((at, i) => ({ at, kind: level.pieces?.[i] ?? "wall" }));
  pieces.sort((a, b) => a.at[1] + a.at[3] - b.at[1] - b.at[3]);
  for (const { at, kind } of pieces) PIECES[kind](c, at, dice, tone);
  const put = (index, draw) => {
    c.save();
    c.translate(index * THING + THING_FOOT[0], SHELF - ABOVE + THING_FOOT[1]);
    draw();
    c.restore();
  };
  // Nothing in the room may hang down on to the shelf.
  c.clearRect(0, SHELF - ABOVE, WORLD_W, THING);
  put(THINGS.phone, () => SHELFFUL.phone(c, false));
  put(THINGS.ringing, () => SHELFFUL.phone(c, true));
  put(THINGS.breakerRed, () => SHELFFUL.breaker(c, false));
  put(THINGS.breakerYellow, () => SHELFFUL.breaker(c, true));
  put(THINGS.coffee, () => SHELFFUL.coffee(c, false));
  put(THINGS.broken, () => SHELFFUL.coffee(c, true));
  put(THINGS.camera, () => SHELFFUL.camera(c, false));
  put(THINGS.cameraDead, () => SHELFFUL.camera(c, true));
  return made;
}

/** How tall the front of each is, and how far up its picture goes over the floor behind it. */
export const SIZES = {
  wall: [34, 40], hedge: [12, 38], planter: [14, 52], plinth: [8, 70], fountain: [12, 40], desk: [18, 40], column: [60, 66], ticker: [18, 54],
  crates: [30, 48], lorry: [56, 24], container: [36, 42], racking: [34, 42], server: [38, 46], shelf: [40, 48], kiosk: [44, 52], bench: [14, 22],
  console: [24, 48], sofa: [10, 28], bar: [25, 42], piano: [14, 40],
};
