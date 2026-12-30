// The inside of a street cabinet: the pairs that come up through the floor of it, the test clip, and the board of sockets
// that Wren rings people from. All of it is drawn to the size it's shown at, so that where things are is known here.

import { at, dither, hash } from "./light.js";
import { canvas, HIGH, TOP, WIDE } from "./paint.js";

/** The sockets, left to right: the seven boxes, three other numbers and one with no label. */
export const SOCKETS = ["1", "2", "3", "4", "5", "6", "7", "spot", "apex", "vera", "x"];
const C = at;
const TINT = {
  a: { wire: C["2f8f8a"], under: C["17393f"], to: C["1f5e5e"], past: C["17393f"], heard: C.a9e6dc },
  b: { wire: C["9c5426"], under: C["35222a"], to: C["9c5426"], past: C["35222a"], heard: C.ffd98a },
  c: { wire: C["c23a3c"], under: C["3a141d"], to: C["7a2430"], past: C["3a141d"], heard: C.ec6a55 },
};

/** Where everything goes in a picture so wide and so high. A `small` one hasn't the room for all of it at once, so it shows the
 *  wires while there's a call on them ("wire", or "wires" with the third), the sockets while she chooses one ("ring"), and words
 *  otherwise ("read"). */
export const layout = (wide, high, small = "") => {
  if (small) {
    const many = { wire: 2, wires: 3 }[small] ?? 0, isRing = small === "ring", foot = isRing ? high : high - 46, gap = 24, text = many ? foot - gap * many - 2 : isRing ? 60 : foot - 32;
    const wires = Object.fromEntries(["a", "b", "c"].map((side, index) => [side, isRing || (many && index >= many) ? -40 : many ? text + 14 + gap * index : text + 9 + index * 8]));
    const each = 6, step = (wide - 4) / each, board = isRing ? text + 2 : foot, pitch = Math.floor((foot - board) / 2);
    const sockets = Object.fromEntries(SOCKETS.map((id, index) => [id, { x: Math.round(2 + step * ((index % each) + 0.5)), y: board + 11 + Math.floor(index / each) * pitch }]));
    // The twelfth place on the board is for whatever puts the plug back.
    const keys = isRing ? { x: 2 + step * 5, y: board + pitch, wide: step, high: pitch } : { x: 0, y: foot, wide, high: high - foot };
    return { isTall: true, small, wide, high, text, wires, gap, head: 86, board, sockets, step, pitch, foot, keys, splice: { x: isRing ? 13 : 24, y: foot - 5 } };
  }
  const isTall = high > wide, text = isTall ? Math.round(high * 0.41) - 5 : Math.round(high * 0.4), gap = isTall ? 13 : 14;
  const wires = { a: text + 10, b: text + 10 + gap, c: text + 10 + gap * 2 }, head = isTall ? 46 : 74;
  const board = wires.c + 10, each = isTall ? 6 : 11, pitch = isTall ? 37 : 31, side = isTall ? 5 : 8, step = (wide - side * 2) / each;
  const sockets = Object.fromEntries(SOCKETS.map((id, index) => [id, { x: Math.round(side + step * ((index % each) + 0.5)), y: board + 11 + Math.floor(index / each) * pitch }])), foot = board + (isTall ? 76 : 35);
  return { isTall, small, wide, high, text, wires, gap, head, board, sockets, step, pitch, foot, keys: { x: 0, y: foot, wide, high: high - foot }, splice: { x: isTall ? 13 : 24, y: wires.c + 4 } };
};

/** What stays still. `taken` are the boxes whose pairs have been cut, and `isLive` is whether the third pair is. */
export const paint = (plan, { taken, isLive, known }) => {
  const on = canvas(), { wide, high, text, wires, board, sockets, foot, head } = plan, up = -TOP;
  const box = (x, y, w, h, ...rest) => on.box(x, y + up, w, h, ...rest), lit = (x, y, w, h, colour) => on.lit(x, y + up, w, h, colour);
  box(0, 0, wide, high, (x, y) => 0.42 + hash(x, y + 60) * 0.06);
  // Bundles of old cable behind everything, tied every so often, and the rows of terminals that they came to.
  for (let bundle = 0; bundle < 3; bundle += 1) for (let x = 0; x < wide; x += 1) {
    const sag = text - 13 + bundle * 5 + Math.sin(x / 29 + bundle * 2) * 3 + Math.sin(x / 71 + bundle) * 4;
    for (let deep = 0; deep < 4; deep += 1) on.dot(x, sag + deep + up, x % 47 < 2 ? 0.2 : [0.75, 0.55, 0.4, 0.2][deep], bundle === 1 ? "paint" : "stone");
  }
  box(0, 0, wide, text - 14, 0.16); box(0, text - 14, wide, 1, 0.7);
  box(0, text, wide, board - text, (x, y) => (y === text + up ? 0.16 : 0.24 + hash(x >> 3, y) * 0.04));
  for (const side of ["a", "b", "c"]) {
    const y = wires[side], isDead = side === "c" && !isLive;
    for (let x = 2; x < wide; x += Math.max(24, plan.step)) { box(Math.round(x), y - 5, 5, 10, 0.5); lit(Math.round(x) + 1, y - 3, 3, 1, "93a1c4"); lit(Math.round(x) + 1, y + 2, 3, 1, "56638a"); }
    lit(0, y - 1, wide, 2, (x, b) => { const way = (x + (b & 1) * 3) % 8 < 4; if (isDead) return way ? "2e3754" : "232a40"; return { a: ["2f8f8a", "1f5e5e"], b: ["9c5426", "653826"], c: ["c23a3c", "7a2430"] }[side][way ? 0 : 1]; });
    lit(0, y + 1, wide, 1, "0d0f1a");
  }
  // The board: brown plate, brass sockets, and a card in a frame over each.
  const isBare = plan.small && plan.small !== "ring";
  box(3, board, wide - 6, foot - board - (plan.isTall ? 0 : 14), (x, y) => (y === board + up ? 1.2 : y === foot + up - 1 ? 0.3 : 0.62 + hash(x, y >> 1) * 0.08), "wood");
  if (plan.isTall && !isBare) box(3, board + plan.pitch, wide - 6, 1, 0.3, "wood");
  for (const [id, { x, y }] of isBare ? [] : Object.entries(sockets)) {
    const isCut = taken.includes(Number(id)), isBox = Number(id) > 0, isDead = id === "x" && !isLive;
    if (isCut) {
      box(x - 6, y - 6, 13, 13, 0.3, "wood");
      for (const [bx, by] of [[-5, -5], [4, -5], [-5, 4], [4, 4]]) { lit(x + bx, y + by, 2, 2, "dfe7f5"); lit(x + bx, y + by + 1, 1, 1, "56638a"); }
      lit(x - 1, y - 1, 1, 3, "1f5e5e"); lit(x, y - 2, 1, 2, "2f8f8a"); lit(x + 1, y, 1, 2, "9c5426");
      continue;
    }
    on.each(x - 7, y - 7 + up, 15, 15, (a, b) => {
      const away = Math.hypot(a - x, b - up - y), shine = a - x + b - up - y;
      if (away < 2.6) on.glow(a, b, "0d0f1a");
      else if (away < 5.4) on.glow(a, b, isBox ? (shine < -4 ? "a9e6dc" : shine < 2 ? "2f8f8a" : "17393f") : isDead ? (shine < -4 ? "56638a" : "2e3754") : shine < -4 ? "fff3cf" : shine < 2 ? "cc7a30" : "653826");
      else if (away < 6.6) on.glow(a, b, "1d1722");
    });
    if (known.includes(id)) lit(x + 7, y - 7, 2, 2, "ffd98a");
  }
  if (!plan.isTall) { box(0, foot - 13, wide, high, 0.13); box(0, foot - 13, wide, 1, 0.5); } else { box(0, foot, wide, high, 0.13); box(0, foot, wide, 1, 0.5); }
  const picture = on.light([{ kind: "lamp", x: head + 30, y: wires.b + up, reach: wide * 0.36, strong: 0.72 }, { kind: "white", x: wide * 0.8, y: up, reach: 40, strong: 0.2 }], { ambient: 0.32 });
  return picture.picture;
};

/** Draws one instant of it into `now`, over a copy of what stays still. */
export const wires = ({ now, plan, still, wire, clip, plug, isRinging, time, chosen }) => {
  const { wide, high, head, wires: ys, splice, sockets } = plan;
  now.set(still);
  const drop = (x, y, colour) => { const a = Math.round(x), b = Math.round(y); if (a >= 0 && b >= 0 && a < wide && b < high && b < HIGH) now[b * WIDE + a] = colour; };
  const box = (x, y, w, h, colour) => { for (let b = 0; b < h; b += 1) for (let a = 0; a < w; a += 1) drop(x + a, y + b, colour); };
  /** A cord that hangs, and what is going along it. */
  const cord = (from, to, sag, colours, beads) => {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) + sag * 2) * 2;
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps, x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t + sag * 4 * t * (1 - t);
      const isBead = beads && (step / 2 - time * 0.9) % 22 > -3 && (step / 2 - time * 0.9) % 22 <= 0;
      drop(x, y + 2, 0); drop(x, y, isBead ? C.fff3cf : colours[step % 6 < 3 ? 0 : 1]); drop(x, y + 1, isBead ? C.ffd98a : colours[1]);
    }
  };
  const ahead = plan.isTall ? 150 : 215, scale = (wide - head) / ahead;
  if (wire) {
    wire.call.lines.forEach((line, index) => line.words.forEach((word, which) => {
      const left = head + (word.from - wire.now) * scale, width = (word.to - word.from) * scale;
      if (left > wide || left + width < 0) return;
      const isPast = word.from <= wire.now, isHeard = wire.heard[index][which], tint = TINT[line.side], y = ys[line.side];
      const isSharp = line.isNoise || line.tags.includes("loud"), tall = line.tags.includes("loud") ? 6 : line.isAside ? 2 : line.isNoise ? 4 : 4;
      for (let x = Math.max(0, Math.round(left)); x < Math.min(wide, left + width - 1.5); x += 1) {
        const along = x - Math.round(left), end = Math.min(along, Math.round(left + width - 2) - x), wave = isSharp ? [1, 0.4, 0.8, 0.2, 0.6][along % 5] : 0.72 + hash(along + index * 31, which) * 0.28;
        const half = Math.max(1, Math.round(tall * wave * Math.min(1, 0.45 + end * 0.35)));
        for (let b = -half; b < half; b += 1) {
          const edge = b === -half ? 1 : 0;
          drop(x, y + b, word.isLost ? (dither(x, b) > 0.7 ? tint.past : 0) : isPast && !isHeard ? tint.past : isPast ? tint.heard : edge ? tint.wire : tint.to);
        }
      }
    }));
    for (let y = ys.a - 8; y < ys.c + 8; y += 1) if (y % 3) drop(head, y, C["56638a"]);
  }
  // Whoever has been rung in: a plug, and a cord back to the splice.
  const socket = plug && sockets[plug];
  if (socket) {
    const over = { x: socket.x, y: socket.y - 13 }, tints = isRinging ? [C["653826"], C["35222a"]] : [C.f2a03d, C["9c5426"]];
    cord(over, splice, 3, tints, !isRinging && wire?.at); cord(socket, over, 0, tints);
    box(socket.x - 2, socket.y - 3, 5, 8, C.cc7a30); box(socket.x - 2, socket.y - 3, 1, 8, C.ffd98a);  box(socket.x - 1, socket.y - 1, 1, 1, C.fff3cf);
    // A lamp that blinks once a second until they pick it up.
    const isOn = !isRinging || time % 60 < 30;
    box(socket.x + 7, socket.y - 7, 3, 3, isOn ? C.fff3cf : C["653826"]);
  } else {
    const rest = chosen ? { x: sockets[chosen].x + 5, y: sockets[chosen].y + 1 } : { x: splice.x + 11, y: splice.y + 9 };
    cord(chosen ? { x: rest.x, y: rest.y - 6 } : { x: rest.x, y: rest.y + 5 }, splice, chosen ? 3 : 4, [C["653826"], C["35222a"]]);
    box(rest.x - 2, rest.y - 3, 4, 7, C.f2a03d); box(rest.x - 2, rest.y - 3, 1, 7, C.fff3cf); box(rest.x - 3, rest.y + 3, 6, 4, 0); box(rest.x - 1, rest.y - 6, 2, 3, C["93a1c4"]);
  }
  if (chosen) { const { x, y } = sockets[chosen]; for (let turn = 0; turn < 40; turn += 1) if (turn % 10 < 6) drop(x + Math.cos(turn / 6.37) * 8.5, y + Math.sin(turn / 6.37) * 8.5, C.fff3cf); }
  // The clip, open while it's on its way, and her cord.
  if (clip !== null) {
    const isOn = Boolean(wire?.at), y = clip, open = isOn ? 0 : 3, tint = isOn ? C.d8f23a : C["8fa526"];
    cord({ x: head - 9, y: y + 1 }, splice, 3, isOn ? [C.d8f23a, C["8fa526"]] : [C["8fa526"], C["4b5a1a"]], false);
    for (let along = 0; along < 12; along += 1) {
      const gap = Math.round(open * (along / 11)) + 1 + (along < 3 ? 1 : 0);
      drop(head - 9 + along, y - gap - 1, along % 3 ? tint : C.fff3cf); drop(head - 9 + along, y - gap - 2, C["4b5a1a"]); drop(head - 9 + along, y + gap, along % 3 ? C["8fa526"] : C["4b5a1a"]); drop(head - 9 + along, y + gap + 1, 0);
    }
    box(head - 11, y - 2, 4, 5, C["93a1c4"]); box(head - 10, y - 1, 2, 3, C["3a4560"]);
    if (isOn) for (const [a, b] of [[4, -6], [6, -4], [6, 4], [4, 6]]) drop(head + a, y + b, C.fff3cf);
  }
  box(splice.x - 6, splice.y - 3, 13, 8, C["1a2034"]); box(splice.x - 6, splice.y - 3, 13, 1, C["93a1c4"]); box(splice.x - 4, splice.y - 1, 2, 2, wire?.at ? C.d8f23a : C["4b5a1a"]); box(splice.x + 1, splice.y - 1, 2, 2, socket && !isRinging ? C.ffd98a : C["35222a"]);
  return { drop, box };
};
