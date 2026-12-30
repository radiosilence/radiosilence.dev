// The winch and the shutter that it lifts.
const ink = "#091725", blue = "#9cecff", white = "#f2faf6", gold = "#ffda5f";

/** The chain runs over the floor to the ceiling and along it, so that it can be seen which shutter is whose. `taut` is how
 *  much of it has been pulled tight, from 0 at the winch to 1 at the shutter. */
export function chain(c, { x, y }, gate, isTurned, taut = 0) {
  const over = gate.x + gate.w / 2, side = Math.sign(over - x);
  const rise = Math.ceil((y - 74) / 5), tight = taut * (rise + Math.abs(over - x) / 5);
  let n = 0;
  const link = (left, top, i, isUpright) => {
    c.fillStyle = ink;
    c.fillRect(left - 2, top - 2, 6, 6);
    const isTight = n++ < tight;
    c.fillStyle = isTurned ? gold : isTight ? (taut === 1 ? white : blue) : i % 2 ? "#7fa3ad" : "#4f7280";
    if (isUpright) c.fillRect(left, top, 2, isTight ? 4 : 3);
    else c.fillRect(left, isTight ? top : top + 1, isTight ? 4 : 2, isTight ? 2 : 1);
  };
  for (let i = 0; y - 14 - i * 5 > 60; i++) link(x - 1, y - 14 - i * 5, i, true);
  for (let i = 0; i * 5 < Math.abs(over - x); i++) link(x - 1 + side * i * 5, 59, i, false);
}

/** `up` is how far it has been lifted, from 0 to 1. */
export function shutter(c, { x, y, w, h }, up) {
  const r = (left, top, wide, high, colour) => { c.fillStyle = colour; c.fillRect(left, top, wide, high); };
  r(x - 2, y, w + 4, h, "#0615214d");
  for (const edge of [y, y + h - 3]) for (let i = 0; i < w; i += 8) r(x + i, edge, 5, 3, "#efc063");
  const down = Math.round(h * (1 - up));
  if (down > 5) {
    r(x - 3, y, w + 6, down, ink);
    for (let i = 0; i < down - 3; i += 7) {
      const high = Math.min(6, down - 3 - i);
      r(x - 1, y + i, w + 2, high, "#4c6d7b");
      r(x - 1, y + i, w + 2, 1, "#a3c2c6");
      r(x - 1, y + i + high - 1, w + 2, 1, "#294656");
      r(x + 3, y + i + 2, 3, 2, "#294656");
      r(x + w - 6, y + i + 2, 3, 2, "#294656");
    }
    // The bar at the foot of it, striped to be seen.
    r(x - 4, y + down - 8, w + 8, 8, ink);
    for (let i = -3; i < w + 3; i += 1) r(x + i, y + down - 7, 1, 6, (i + 40) % 10 < 5 ? gold : "#3a2a1c");
  }
  // The roll that it winds onto, which gets fatter.
  const fat = 8 + Math.round(5 * up);
  r(x - 5, y - fat + 2, w + 10, fat + 2, ink);
  r(x - 3, y - fat + 4, w + 6, fat - 2, "#6c8f99");
  r(x - 3, y - fat + 5, w + 6, 2, "#c1dad9");
  r(x - 5, y - fat + 2, 4, fat + 2, "#c76b28");
  r(x + w + 1, y - fat + 2, 4, fat + 2, "#c76b28");
}

/** `rope` is how much of the line is round it, from 0 to 1, and `spin` is the angle of its bars. */
export function winch(c, { x, y }, rope, spin, isTurned) {
  const r = (left, top, wide, high, colour) => { c.fillStyle = colour; c.fillRect(x + left, y + top, wide, high); };
  const disc = (top, wide, high, colour) => {
    for (let j = -high; j <= high; j++) {
      const w = Math.round(wide * Math.sqrt(1 - (j / (high + 0.5)) ** 2));
      r(-w, top + j, w * 2, 1, colour);
    }
  };
  disc(10, 19, 8, "#05111d69");
  disc(7, 17, 7, ink);
  disc(6, 15, 6, "#5b4637");
  disc(5, 15, 5, "#8a6a4a");
  for (const side of [-11, 9]) r(side, 5, 2, 2, "#e0ad6a");
  r(-11, -9, 22, 15, ink);
  r(-9, -8, 18, 13, "#7a4d33");
  r(-9, -8, 3, 13, "#a9714a");
  const turns = isTurned ? 4 : Math.floor(rope * 4);
  for (let i = 0; i < 4; i++) {
    const isOn = i >= 4 - turns;
    r(-10, -7 + i * 3, 20, 2, isOn ? gold : "#5b3828");
    if (isOn) r(-10, -6 + i * 3, 20, 1, "#a9702f");
  }
  disc(-10, 13, 6, ink);
  // Four bars to push, foreshortened like the rest.
  for (let k = 0; k < 4; k++) {
    const a = spin + k * Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a) * 0.55;
    for (const [from, to, size, colour] of [[4, 22, 5, ink], [4, 21, 3, "#d9ad77"], [17, 21, 3, "#e24239"]]) {
      for (let d = from; d <= to; d++) r(Math.round(dx * d - size / 2), Math.round(-11 + dy * d - size / 2), size, size, colour);
    }
  }
  disc(-11, 9, 4, ink);
  disc(-12, 8, 4, isTurned ? gold : "#c8dcdc");
  disc(-12, 4, 2, isTurned ? "#a9702f" : "#5f8791");
}

/** The ring fills behind the player, and is white when the line goes all the way round. */
export function lap(c, p, { turn, from, to }) {
  const arc = (a, b, colour, width) => {
    c.beginPath();
    c.arc(p.x, p.y, 30, a, b);
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  };
  arc(0, Math.PI * 2, ink, 6);
  arc(0, Math.PI * 2, turn === 1 ? white : blue, turn === 1 ? 4 : 2);
  if (turn > 0.06 && turn < 1) arc(from, to, white, 4);
}
