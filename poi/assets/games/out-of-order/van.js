// The front of the van from the back of it, on the way from one street to the next, and the seven boxes in a row.

import { at, dither, hash } from "./light.js";
import { canvas, WIDE } from "./paint.js";

const C = at;
/** Bridie is on the radio. `time` moves the road, and `rain` goes on when it doesn't. */
export const drive = ({ now, wide, high, time, rain, tonight, isCalm }) => {
  const drop = (x, y, colour) => { const a = Math.round(x), b = Math.round(y); if (a >= 0 && b >= 0 && a < wide && b < high) now[b * WIDE + a] = colour; };
  const box = (x, y, w, h, colour) => { for (let b = 0; b < h; b += 1) for (let a = 0; a < w; a += 1) drop(x + a, y + b, typeof colour === "function" ? colour(a, b) : colour); };
  const middle = Math.round(wide / 2), sky = Math.round(high * 0.3), dash = Math.round(high * 0.52), roof = 9;
  for (let y = 0; y < high; y += 1) for (let x = 0; x < wide; x += 1) {
    let colour = 0;
    if (y < sky) colour = y / sky + dither(x, y) * 0.6 > 1.05 ? C["1d1722"] : C["141828"];
    else if (y < dash) { const deep = (y - sky) / (dash - sky); colour = Math.abs(x - middle) < 14 + deep * wide * 0.7 ? (deep + dither(x, y) * 0.5 > 0.7 ? C["1a2034"] : C["141828"]) : C["0d0f1a"]; }
    now[y * WIDE + x] = colour;
  }
  // Houses either side, then the lamps, each coming on from the far end of the street, with its light in the wet under it.
  for (const side of [-1, 1]) for (let x = 0; x < middle; x += 1) {
    const near = x / middle, top = sky - near * sky * 1.15 - 4 - hash(Math.floor(Math.log(x + 4) * 4), side + 2) * 5;
    for (let y = Math.max(roof, Math.round(top)); y < sky + near * (dash - sky) * 0.75; y += 1) drop(middle + side * (x + 10), y, y < top + 1 ? C["232a40"] : C["0d0f1a"]);
  }
  for (let one = 0; one < 34; one += 1) {
    // A few windows still up, sliding out to the sides.
    const far = 1 - ((time / 420 + hash(one, 9)) % 1), near = 1 / (0.12 + far * 1.4), side = one % 2 ? 1 : -1, x = middle + side * near * wide * (0.075 + hash(one, 10) * 0.02), y = sky - near * (hash(one, 11) * 7 - 1);
    if (y > roof && near < 7) box(x, y, Math.max(1, near * 0.5), Math.max(1, near * 0.8), hash(one, 12) > 0.4 ? C["653826"] : C["9c5426"]);
  }
  for (let one = 9; one >= 0; one -= 1) {
    const far = 1 - ((time / 150 + one / 10) % 1), near = 1 / (0.09 + far * 1.5), side = one % 2 ? 1 : -1;
    const x = middle + side * near * wide * 0.052, y = sky - near * sky * 0.085, size = Math.max(1, Math.round(near * 0.42));
    if (y > roof - 4) { for (let up = y; up < sky + near * 3; up += 1) drop(x + side * size, up, near > 3 ? C["35222a"] : C["1d1722"]); box(x - size, y, size * 2 + 1, Math.max(1, size >> 1), C.fff3cf); box(x - size - 1, y + (size >> 1), size * 2 + 3, 1, C.f2a03d);
      const reach = size * 5; for (let b = -reach; b <= reach; b += 1) for (let a = -reach; a <= reach; a += 1) { const px = Math.round(x + a), py = Math.round(y + b), away = Math.hypot(a, b) / reach; if (py > roof && py < dash && px > 0 && px < wide && away < 1 && (1 - away) * 0.8 > dither(px, py) && now[py * WIDE + px] < 5) now[py * WIDE + px] = away < 0.45 ? C["653826"] : C["35222a"]; } }
    for (let down = 0; down < near * 3.4; down += 1) if (dither(x + down, down) > 0.3) box(x - size + Math.sin(down + time / 9) * 1.5, sky + near * 2 + down, size + 1, 1, near > 4 ? C["9c5426"] : C["653826"]);
  }
  for (let dash1 = 0; dash1 < 7; dash1 += 1) { const far = 1 - ((time / 60 + dash1 / 7) % 1), near = 1 / (0.12 + far * 1.6); box(middle - near * 0.3, sky + near * 5.4, Math.max(1, near * 0.6), Math.max(1, near * 0.7), C["56638a"]); }
  // Rain on the glass, and the wipers that clear it.
  const turn = isCalm ? 0.12 : (1 - Math.cos((rain / 74) * Math.PI)) / 2, since = (rain % 148) / 148;
  for (let index = 0; index < 260; index += 1) {
    const x = hash(index, 1) * wide, fall = isCalm ? 0 : rain * (0.05 + hash(index, 3) * 0.1), y = roof + ((hash(index, 2) * dash + fall) % (dash - roof));
    const isSwept = Math.hypot(x - wide * 0.66, y - dash) < wide * 0.4 || Math.hypot(x - wide * 0.24, y - dash) < wide * 0.34;
    if (isSwept && hash(index, 5) > 0.25 + since * 0.5) continue;
    const under = now[Math.round(y) * WIDE + Math.round(x)]; drop(x, y, under > 8 ? C.ffd98a : C["56638a"]); if (index % 3 === 0) drop(x, y - 1, C["2e3754"]);
  }
  for (const [from, long] of [[0.24, 0.34], [0.66, 0.4]]) { const angle = Math.PI * (0.94 - turn * 0.6); for (let along = 0; along < wide * long; along += 0.5) { const x = wide * from + Math.cos(angle) * along, y = dash - Math.sin(angle) * along; if (y > roof) { drop(x, y, 0); drop(x + 1, y, C["232a40"]); } } }
  // The frame, the mirror and what's in the back of the van.
  box(0, 0, wide, roof, C["0d0f1a"]); box(0, roof, wide, 1, C["232a40"]);
  for (let y = roof; y < dash; y += 1) { const thick = 7 + (y - roof) * 0.13; box(0, y, thick, 1, 0); drop(thick, y, C["232a40"]); box(wide - thick, y, thick, 1, 0); drop(wide - thick, y, C["35222a"]); }
  const mirror = [middle - 23, roof - 3, 46, 15];
  box(middle - 1, 0, 2, 8, C["232a40"]); box(...mirror, C["3a4560"]); box(mirror[0] + 1, mirror[1] + 1, 44, 13, C["0d0f1a"]);
  for (let one = 0; one < tonight; one += 1) box(mirror[0] + 5 + one * 20, mirror[1] + 2, 15, 12, (a, b) => (a === 0 || b === 0 ? C.a9e6dc : a > 3 && a < 11 && b > 3 && b < 10 ? C["17393f"] : C["2f8f8a"]));
  // The dashboard.
  for (let y = dash; y < high; y += 1) for (let x = 0; x < wide; x += 1) {
    const red = Math.hypot((x - middle + 22) / 34, (y - dash - 13) / 10), warm = Math.hypot((x - wide * 0.73) / 40, (y - dash - 8) / 12), lit = 0.55 / (0.4 + red) + 0.5 / (0.5 + warm), shade = lit + dither(x, y) * 0.5 - (y - dash) * 0.012;
    drop(x, y, y === dash ? C["3a4560"] : y < dash + 3 ? C["1a2034"] : shade > 1.2 ? C["35222a"] : shade > 0.8 ? C["1d1722"] : C["0d0f1a"]);
  }
  const radio = [middle - 44, dash + 7];
  box(...radio, 46, 14, C["35222a"]); box(radio[0], radio[1], 46, 1, C["653826"]); box(radio[0] + 3, radio[1] + 3, 26, 5, C["17393f"]);
  box(radio[0] + 5 + ((Math.sin(rain / 300) + 1) * 10), radio[1] + 3, 1, 5, C.ec6a55); for (let mark = 0; mark < 8; mark += 1) drop(radio[0] + 5 + mark * 3, radio[1] + 6, C["5dbbb2"]);
  for (let hole = 0; hole < 15; hole += 1) drop(radio[0] + 32 + (hole % 5) * 2, radio[1] + 4 + Math.floor(hole / 5) * 2, 0); box(radio[0] + 4, radio[1] + 10, 3, 2, C.c23a3c); box(radio[0] + 9, radio[1] + 10, 3, 2, C["56638a"]); box(radio[0] + 14, radio[1] + 10, 3, 2, C["56638a"]);
  // The handset of the works radio, on its curly lead, and a mint tin.
  for (let along = 0; along < 40; along += 1) drop(radio[0] + 49 + along * 0.35 + Math.sin(along * 1.3) * 2, radio[1] + 6 + along * 0.4, C["2e3754"]);
  box(8, dash - 3, 15, 4, C["7a2430"]); box(8, dash - 3, 15, 1, C.c23a3c);
  // The job sheet under its clip, and a flask.
  const paper = Math.round(wide * 0.13);
  for (let y = 0; y < 21; y += 1) for (let x = 0; x < 17; x += 1) drop(paper + x + y * 0.15, dash + 7 + y, y % 4 === 2 && x > 2 && x < 5 + hash(y, 40) * 11 ? C["56638a"] : x + y < 12 ? C.dfe7f5 : C["93a1c4"]);
  box(paper + 5, dash + 5, 7, 3, C["56638a"]); box(paper + 29, dash + 4, 9, 24, (a) => (a < 2 ? C["1f5e5e"] : a > 6 ? C["2f8f8a"] : C["17393f"])); box(paper + 28, dash + 1, 11, 5, (a) => (a > 7 ? C.a9e6dc : C["56638a"]));
  // The wheel, and her: a grey bun, one good ear and a yellow coat.
  const wx = Math.round(wide * 0.74), wy = dash + 20, size = 27;
  for (const dial of [-9, 9]) for (let y = -6; y <= 6; y += 1) for (let x = -6; x <= 6; x += 1) { const away = Math.hypot(x, y); if (away < 6) drop(wx + dial + x, dash + 10 + y, away > 5 ? C["653826"] : (x === -y && x < 0) || (x === 0 && y === 0) ? C.f2a03d : C["0d0f1a"]); }
  for (let turnAt = 0; turnAt < 400; turnAt += 1) { const angle = turnAt / 63.66, y = wy + Math.sin(angle) * size * 0.8; for (const thick of [0, 1, 2]) drop(wx + Math.cos(angle) * (size - thick), y + (thick === 2 ? 1 : 0), thick === 0 ? C["3a4560"] : C["141828"]); }
  const hx = wx + 3, hy = Math.round(dash - 8 + (isCalm ? 0 : Math.sin(time / 13) * 0.6)), lamp = Math.max(0, Math.sin((time / 150) * Math.PI * 10 - 0.6));
  for (let y = 0; y < high; y += 1) for (let x = -30; x <= 30; x += 1) {
    const shoulder = y - 25, width = 7 + Math.min(17, Math.max(0, shoulder) * 2.1) + Math.min(5, Math.max(0, shoulder - 8) * 0.25);
    if (shoulder >= 0 && Math.abs(x) < width) {
      const isTape = (Math.abs(Math.abs(x) - 11) < 2.5 && shoulder > 5) || (shoulder > 24 && shoulder < 29), edge = x > width - 3;
      drop(hx + x, hy + y, isTape ? (edge || lamp > 0.6 ? C.dfe7f5 : C["93a1c4"]) : Math.abs(x) > width - 2 || shoulder < 1 ? C["4b5a1a"] : x + lamp * 9 + dither(x + 60, y) * 8 > 14 ? C.d8f23a : x + dither(x + 60, y) * 10 > 2 ? C["8fa526"] : C["4b5a1a"]);
    } else if (y > 21 && y <= 27 && Math.abs(x) < 6) drop(hx + x, hy + y, x > 2 ? C["875638"] : C["543226"]);
  }
  for (let y = -12; y <= 12; y += 1) for (let x = -11; x <= 11; x += 1) {
    const away = Math.hypot(x / 9.6, y / 11.4); if (away > 1) continue;
    const strand = Math.sin(x * 1.7 + y * 0.5) * 0.2, shade = 0.42 + x * 0.045 - y * 0.02 + strand + lamp * 0.2 + dither(x + 40, y + 40) * 0.3;
    drop(hx + x, hy + 12 + y, shade > 1 ? C.dfe7f5 : shade > 0.68 ? C["93a1c4"] : shade > 0.38 ? C["56638a"] : C["3a4560"]);
  }
  for (let y = -5; y <= 5; y += 1) for (let x = -5; x <= 5; x += 1) { const away = Math.hypot(x, y); if (away < 5.2) drop(hx + x, hy + 1 + y, away > 4.2 ? C["2e3754"] : x + y * 0.5 + Math.sin(away * 2.4) > 0.6 ? C["93a1c4"] : C["56638a"]); }
  for (const side of [-1, 1]) { box(hx + side * 10 - 1, hy + 11, 3, 6, side > 0 ? C["875638"] : C["543226"]); }
  // A pencil behind the ear that works.
  box(hx + 8, hy + 10, 7, 1, C.f2a03d); drop(hx + 15, hy + 10, C.fff3cf);
  box(wx - 29, wy - 9, 6, 6, C["875638"]); box(wx - 29, wy - 9, 6, 1, C.c08656); box(wx - 30, wy - 3, 7, 20, C["8fa526"]); box(wx - 30, wy - 3, 1, 20, C["4b5a1a"]);
};

/** All seven, and what is left of those that have gone. */
export const APART = 40;
export const row = (taken) => {
  const on = canvas(), lights = [];
  on.sky(12, 0.3); on.box(0, 58, WIDE, 70, (x, y) => (y === 58 ? 0.9 : y % 3 === 0 || (x + (Math.floor(y / 3) & 1) * 3) % 6 === 0 ? 0.36 : 0.44 + hash(x >> 2, Math.floor(y / 3)) * 0.1)); on.ground();
  for (let id = 1; id <= 7; id += 1) { const x = 240 + (id - 4) * APART; if (taken.includes(id)) on.gone(x); else lights.push(on.phone(x, id)); }
  return on.light([...lights, { kind: "white", x: 240, y: 20, reach: 90, strong: 0.16, pool: 0.12, spread: 200 }]);
};
