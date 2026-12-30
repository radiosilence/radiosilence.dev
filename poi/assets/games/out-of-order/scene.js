// The street as it is this instant: who is standing in it, what the wet makes of it, and the rain.

import { at, cloud, DARKER, dither, EDGE, hash, LEVEL, shade } from "./light.js";
import { GROUND, HIGH, KERB, TOP, WIDE } from "./paint.js";

const puddle = new Float32Array(WIDE * HIGH);
for (let y = GROUND; y < HIGH - TOP; y += 1) for (let x = 0; x < WIDE; x += 1) puddle[(y + TOP) * WIDE + x] = cloud(x / 34 + 3, y / 7) * 0.7 + cloud(x / 11, y / 3 + 8) * 0.3 + (y > KERB + 4 ? 0.13 : -0.04);
const isGutter = (y) => y >= KERB && y <= KERB + 4;

export const scene = () => {
  const now = new Uint8Array(WIDE * HIGH);
  let still = null, view = [0, -TOP, WIDE, HIGH];
  const place = (x, y) => { const [a, b] = [Math.round(x), Math.round(y)]; return a < view[0] || b < view[1] || a >= view[0] + view[2] || b >= view[1] + view[3] ? -1 : (b + TOP) * WIDE + a; };
  const drop = (x, y, colour) => { const p = place(x, y); if (p >= 0) now[p] = colour; };

  /** The houses and the lamps upside down in the pavement and the road. Puddles are glass, and the rest breaks them up. */
  const wet = (time) => {
    const [left, , wide] = view;
    for (let y = GROUND + 3; y < Math.min(HIGH - TOP, view[1] + view[3]); y += 1) {
      if (isGutter(y)) continue;
      const deep = y - GROUND - 2, row = (y + TOP) * WIDE;
      const calm = Math.sin(y * 0.6 - time / 37) * 0.5, slow = Math.round(Math.sin(y * 1.7 + time / 23) * 0.35 + calm), quick = Math.round(Math.sin(y * 1.7 + time / 23) * 1.1 + calm);
      for (let x = left; x < left + wide; x += 1) {
        const pool = puddle[row + x], isPool = pool > 0.54;
        const from = Math.round(GROUND + 2 - deep * 1.12 - (isPool ? 0 : (hash(x >> 1, y >> 1, 3) - 0.35) * 13)) + TOP, over = x + (isPool ? slow : quick);
        if (from < 0 || from > GROUND + TOP + 6 || over < 0 || over >= WIDE) continue;
        const colour = still.picture[from * WIDE + over];
        if (LEVEL[colour] > (isPool ? 0.1 : 0.27) + dither(x, y) * (isPool ? 0.1 : 0.42)) now[row + x] = isPool ? DARKER[colour] : DARKER[DARKER[colour]];
        else if (isPool) now[row + x] = DARKER[DARKER[now[row + x]]];
      }
    }
  };

  /** Somebody, with the light of wherever they are. Those indoors have the light of the room, and are behind whatever is outside. */
  const stand = ({ pixels, x, y = 137, isBack = false, room = null, clip = null }) => {
    const foot = (GROUND - 1 + TOP) * WIDE, side = (field) => field[foot + Math.max(0, Math.round(x) - 14)] > field[foot + Math.min(WIDE - 1, Math.round(x) + 14)];
    const [isLampLeft, isCallLeft] = [side(still.lamps), side(still.call)], drawn = [];
    for (const one of pixels) {
      const px = Math.round(x) + (isBack ? -one.x : one.x), py = Math.round(y) + one.y, p = place(px, py);
      if (px < 0 || px >= WIDE) continue;
      if (clip && (px < clip[0] || py < clip[1] || px >= clip[0] + clip[2] || py >= clip[1] + clip[3])) continue;
      if (room && p >= 0 && still.ahead[p]) continue;
      const light = (Math.min(Math.max(py, -TOP), GROUND - 1) + TOP) * WIDE + px;
      const [isLeft, isRight] = isBack ? [one.right, one.left] : [one.left, one.right];
      const edge = (isLampLeft ? isLeft : isRight) ? EDGE.left : (isCallLeft ? isLeft : isRight) ? EDGE.right : EDGE.inside;
      const colour = room ? shade(one.kind, one.tone, ...room, one.x + 64, one.y + 64) : shade(one.kind, one.tone, still.sky[light], still.lamps[light], still.call[light], one.x + 64, one.y + 64, edge);
      drawn.push([px, py, colour]);
    }
    return drawn;
  };
  const people = (all, time) => {
    const drawn = all.map(stand);
    all.forEach(({ room, y = 137 }, index) => {
      if (room) return;
      for (const [x, py, colour] of drawn[index]) {
        const down = Math.round(y + 1 + (y - py) / 1.12), over = x + Math.round(Math.sin(down * 1.7 + time / 23) * 0.6), p = place(over, down);
        if (p < 0 || isGutter(down)) continue;
        const isPool = puddle[p] > 0.54;
        if (isPool || LEVEL[colour] > 0.2 + dither(x, down) * 0.5) now[p] = isPool ? DARKER[colour] : DARKER[DARKER[colour]];
      }
    });
    for (const one of drawn) for (const [x, y, colour] of one) drop(x, y, colour);
  };

  const rain = (time) => {
    const [left, top, wide, high] = view;
    for (let index = 0; index < 460; index += 1) {
      const close = index % 3, fast = 3.1 + close * 1.5, fall = hash(index, 1) * 310 + time * fast, round = Math.floor(fall / 310);
      const y = (fall % 310) - 65, x = hash(index, 2, round) * 540 - 20 - y * 0.12;
      if (x < left || x >= left + wide || y < top || y > top + high || y > GROUND + hash(index, 4) * 60) continue;
      const p = place(x, y);
      if (p < 0) continue;
      const lamp = still.lamps[p], call = still.call[p];
      const colour = lamp > 0.62 ? 14 : lamp > 0.4 ? 13 : lamp > 0.24 ? 12 : call > 0.45 ? 22 : call > 0.2 ? 20 : still.sky[p] > 0.7 ? 7 : close === 2 ? 5 : 4;
      for (let along = 0; along < 3 + close * 2; along += 1) drop(x + along * 0.12, y - along, colour);
    }
    for (let index = 0; index < 90; index += 1) {
      const beat = time / 17 + hash(index, 6), turn = Math.floor(beat), age = beat - turn;
      const x = hash(index, turn, 7) * WIDE, y = GROUND + 2 + hash(index, turn, 8) ** 0.8 * 92, p = place(x, y);
      if (p < 0 || (y > KERB - 2 && y < KERB + 5)) continue;
      const colour = still.lamps[p] > 0.45 ? 14 : still.lamps[p] > 0.2 ? 12 : still.call[p] > 0.3 ? 21 : still.sky[p] > 0.6 ? 7 : 5;
      if (age < 0.3) { drop(x, y - 1, colour); drop(x, y, colour); } else if (age < 0.8) {
        const out = 1 + age * 4;
        drop(x - out, y, colour); drop(x + out, y, colour);
        if (y > KERB) { drop(x - out + 2, y + 1, colour); drop(x + out - 2, y + 1, colour); }
      }
    }
  };

  return {
    now, drop,
    /** `still` is a painted street. */
    set(painted) { still = painted; },
    /** `behind` and `over` draw whatever else moves, before the people and after them. */
    draw({ time, window, all = [], behind = () => {}, over = () => {} }) {
      view = window;
      for (let y = view[1]; y < view[1] + view[3]; y += 1) { const row = (y + TOP) * WIDE; now.set(still.picture.subarray(row + view[0], row + view[0] + view[2]), row + view[0]); }
      behind();
      wet(time);
      people(all, time);
      rain(time + 400);
      over();
    },
  };
};
export { at };
