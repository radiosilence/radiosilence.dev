// A street's worth of pixels, the tools to draw on it with, and the light that falls on it.

import { at, cloud, dither, hash, KINDS, shade, WARM } from "./light.js";

/** A street is 480 long. `TOP` is how far the picture goes above y = 0, and `GROUND` is where the houses meet the pavement. */
export const WIDE = 480, HIGH = 270, TOP = 45, GROUND = 128, KERB = 150;
const LAST = HIGH - TOP;
const kinds = Object.fromEntries(KINDS.map((name, index) => [name, index]));
const FONT = { A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644", G: "34553", H: "55755", I: "72227", K: "55655", L: "44447", M: "57755", N: "65555", O: "25552", P: "65644", R: "65655", S: "34216", T: "72222", U: "55557", W: "55775", V: "55552", X: "55255", Y: "55222", "&": "25257", 1: "26227", 2: "61247", 3: "61216", 4: "55711", 5: "74616", 6: "34652", 7: "71222", " ": "00000", ".": "00002" };

export const canvas = () => {
  const kind = new Uint8Array(WIDE * HIGH), pale = new Float32Array(WIDE * HIGH), fixed = new Int16Array(WIDE * HIGH).fill(-1);
  const ahead = new Uint8Array(WIDE * HIGH);
  let isFront = 0;
  const place = (x, y) => { const [px, py] = [Math.round(x), Math.round(y) + TOP]; return px < 0 || py < 0 || px >= WIDE || py >= HIGH ? -1 : py * WIDE + px; };
  const dot = (x, y, tone, what = "stone") => { const p = place(x, y); if (p < 0) return; kind[p] = kinds[what]; pale[p] = tone; fixed[p] = -1; ahead[p] = isFront; };
  /** A colour of its own, for whatever makes light and doesn't only catch it. */
  const glow = (x, y, colour) => { const p = place(x, y); if (p >= 0) { fixed[p] = at[colour]; ahead[p] = isFront; } };
  const each = (x, y, wide, high, does) => { for (let b = y; b < y + high; b += 1) for (let a = x; a < x + wide; a += 1) does(a, b); };
  const box = (x, y, wide, high, tone, what) => each(x, y, wide, high, (a, b) => dot(a, b, typeof tone === "function" ? tone(a, b) : tone, what));
  const lit = (x, y, wide, high, colour) => each(x, y, wide, high, (a, b) => { const one = typeof colour === "function" ? colour(a, b) : colour; if (one) glow(a, b, one); });
  const bricks = (x, y, wide, high, tone) => box(x, y, wide, high, (a, b) => {
    const row = Math.floor(b / 3), along = a + (row & 1) * 3;
    return b % 3 === 0 || along % 6 === 0 ? tone * 0.72 : tone * (0.9 + hash(Math.floor(along / 6), row) * 0.3);
  });
  /** A sash window. `inside` is dark, or the colours of whatever is lit in there. */
  const pane = (x, y, wide, high, inside) => {
    box(x - 1, y - 2, wide + 2, 1, 0.95);
    box(x - 1, y - 1, wide + 2, high + 2, 0.24);
    if (inside) lit(x, y, wide, high, (a, b) => (a === x + (wide >> 1) || b === y + (high >> 1) ? inside[0] : b < y + 2 ? inside[1] : (a + b) % 5 ? inside[2] ?? inside[1] : inside[1]));
    else box(x, y, wide, high, (a, b) => (a === x + (wide >> 1) || b === y + (high >> 1) ? 0.6 : (a - x) + (b - y) < 5 ? 0.42 : 0.12));
    box(x - 2, y + high + 1, wide + 4, 1, 1.05);
    box(x - 2, y + high + 2, wide + 4, 1, 0.3);
  };
  const words = (text, x, y, put) => [...text].forEach((letter, index) => [...FONT[letter]].forEach((bits, row) => {
    for (let bit = 0; bit < 3; bit += 1) if (bits & (4 >> bit)) put(x + index * 4 + bit, y + row);
  }));
  const chimney = (x, y, pots) => {
    bricks(x, y, pots * 5 + 3, 14, 0.5); box(x - 1, y, pots * 5 + 5, 2, 0.75);
    for (let pot = 0; pot < pots; pot += 1) box(x + 2 + pot * 5, y - 4, 3, 4, 0.6);
  };
  const wire = (x1, y1, x2, y2, sag, tone = 0.5) => {
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) * 2;
    for (let step = 0; step <= steps; step += 1) { const t = step / steps; dot(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t), tone); }
  };
  const roof = (x, y, wide, high, slope) => { for (let row = 0; row < high; row += 1) { const inset = Math.max(0, Math.round((high - row) * slope)); box(x + inset, y + row, wide - inset * 2, 1, (y + row) % 3 ? 0.36 : 0.25); } };

  /** The sky, with the city's own light on the underside of it. */
  const sky = (seed, orange = 0) => each(0, -TOP, WIDE, GROUND + TOP, (x, y) => {
    const high = (y + TOP) / (GROUND + TOP), lump = cloud(x / 46 + seed, y / 15) * 0.65 + cloud(x / 17 + seed, y / 7 + 40) * 0.35;
    const tone = high * 1.5 + lump * 1.7 - 0.85 + dither(x, y) * 0.9;
    glow(x, y, orange && high * 1.2 + lump * 0.7 + dither(x, y) * 0.5 > 2 - orange ? "1d1722" : tone > 2.2 ? "232a40" : tone > 1.55 ? "1a2034" : tone > 0.8 ? "141828" : "0d0f1a");
  });
  /** Somewhere a long way behind, with a few people still up. */
  const tower = (x, y, wide, seed, lights = 0.2) => {
    lit(x, y, wide, GROUND - y, (a, b) => (a === x || b === y ? "232a40" : "141828"));
    for (let row = 0; row * 8 + y + 6 < GROUND; row += 1) for (let flat = 0; flat * 6 + 4 < wide - 4; flat += 1) {
      const roll = hash(flat, row, seed);
      lit(x + 4 + flat * 6, y + 6 + row * 8, 3, 3, roll > 1 - lights * 0.35 ? "cc7a30" : roll > 1 - lights ? "653826" : "0d0f1a");
    }
  };
  const ground = (joint = 17) => each(0, GROUND, WIDE, LAST - GROUND, (x, y) => {
    if (y < KERB) {
      const deep = y - GROUND, slant = (x - 240) / (1 + deep * 0.022), isJoint = [0, 5, 12, 21].includes(deep) || Math.abs(slant % joint) < 0.5;
      dot(x, y, isJoint ? 0.34 : 0.62 + hash(Math.floor(slant / joint), deep > 12 ? 3 : deep > 5 ? 2 : 1) * 0.16);
    } else dot(x, y, y < KERB + 1 ? 1.15 : y < KERB + 4 ? 0.5 : y === KERB + 4 ? 0.12 : 0.36 + hash(x, y) * 0.16);
  });
  const lamp = (x, y = 24, reach = 21) => {
    isFront = 1;
    const isLeft = reach < 0, long = Math.abs(reach), way = isLeft ? -1 : 1;
    lit(x, y + 4, 2, 126 - y, (a) => (a === x + (isLeft ? 1 : 0) ? "0d0f1a" : "653826")); lit(x - 2, 118, 6, 12, (a) => (a === x + 3 ? "9c5426" : "0d0f1a")); lit(x - 3, 129, 8, 2, "0d0f1a");
    for (let along = 0; along < long - 6; along += 1) lit(x + along * way, Math.round(y + 4 - Math.sqrt(along) * 1.5), 1, 2, "653826");
    const head = x + way * long - 10;
    lit(head, y - 3, 20, 3, (a, b) => (b === y - 3 ? "653826" : "0d0f1a")); lit(head + 2, y, 16, 2, "fff3cf"); lit(head + 4, y + 2, 12, 1, "ffd98a");
    isFront = 0;
    return { kind: "lamp", x: head + 10, y: y + 3, reach: 32, strong: 0.8, cone: 0.5, pool: 0.85 };
  };
  /** One of the seven, 29 wide about `x`. What is on its ledge, or taped to its glass, is up to whoever calls. */
  const phone = (x, number) => {
    const [bx, by] = [x - 14, 64];
    box(bx + 2, by - 2, 25, 1, 0.8, "paint"); box(bx, by - 1, 29, 3, (a, b) => (b === by - 1 ? 1.25 : 0.7), "paint"); box(bx + 1, by + 2, 27, 7, 0.55, "paint");
    lit(bx + 4, by + 3, 21, 5, "a9e6dc"); lit(bx + 8, by + 4, 8, 1, "17393f"); lit(bx + 7, by + 5, 2, 2, "17393f"); lit(bx + 15, by + 5, 2, 2, "17393f"); words(String(number), bx + 20, by + 3, (a, b) => glow(a, b, "0d0f1a"));
    lit(bx + 4, by + 10, 21, 52, (a, b) => {
      const fall = (b - by) / 62 + Math.abs(a - bx - 14) / 46 + (dither(a, b) - 0.5) * 0.28;
      return fall < 0.36 ? "a9e6dc" : fall < 0.72 ? "5dbbb2" : fall < 1.04 ? "2f8f8a" : "1f5e5e";
    });
    lit(bx + 4, by + 10, 21, 1, "fff3cf"); lit(bx + 4, by + 11, 1, 51, "2f8f8a"); lit(bx + 24, by + 11, 1, 51, "2f8f8a");
    lit(bx + 10, by + 21, 11, 20, "17393f"); lit(bx + 11, by + 22, 9, 4, "93a1c4"); lit(bx + 12, by + 23, 5, 2, "0f2229");
    for (let key = 0; key < 9; key += 1) lit(bx + 14 + (key % 3) * 2, by + 28 + Math.floor(key / 3) * 2, 1, 1, "a9e6dc");
    lit(bx + 11, by + 27, 2, 9, "0d0f1a"); lit(bx + 18, by + 36, 2, 3, "0d0f1a");
    lit(bx + 8, by + 43, 15, 1, "93a1c4"); lit(bx + 8, by + 44, 15, 2, "17393f");
    box(bx + 25, by + 9, 3, 57, (a) => (a === bx + 27 ? 0.35 : 0.95), "paint"); box(bx + 1, by + 9, 3, 57, (a) => (a === bx + 1 ? 1.2 : 0.7), "paint");
    box(bx, by + 62, 29, 4, (a, b) => (b === by + 62 ? 1.2 : 0.5), "paint");
    return { kind: "call", x, y: 97, reach: 21, strong: 0.75, pool: 0.85 };
  };
  /** What is there when one of them isn't: a clean square of ground, a cut cable and four bolts. */
  const gone = (x) => {
    box(x - 14, 126, 29, 6, (a, b) => (b === 126 ? 0.9 : 0.75)); box(x - 12, 128, 25, 3, 0.5);
    for (const bolt of [-11, -7, 7, 11]) { lit(x + bolt, 127, 2, 2, "dfe7f5"); lit(x + bolt, 129, 2, 1, "0d0f1a"); }
    for (let up = 0; up < 5; up += 1) box(x + Math.round(up * up * 0.2), 128 - up, 1, 1, 0.2); lit(x + 4, 123, 1, 1, "cc7a30"); lit(x + 5, 124, 1, 1, "2f8f8a");
  };
  /** The street cabinet, with one lamp for each call. */
  const cabinet = (x, lamps) => {
    box(x - 11, 102, 22, 28, (a, b) => (b === 102 ? 1.5 : a === x - 11 ? 1.3 : 0.95)); box(x - 12, 100, 24, 2, 1.2); box(x, 104, 1, 24, 0.25); box(x + 3, 115, 1, 3, 1.9);
    box(x - 9, 121, 7, 5, (_, b) => (b % 2 ? 0.3 : 0.9)); box(x + 2, 121, 7, 5, (_, b) => (b % 2 ? 0.3 : 0.9)); box(x - 12, 129, 24, 2, 0.5);
    // They're on a dark strip, or a street lamp would drown them.
    lit(x - 10, 103, 20, 7, "0d0f1a");
    for (let lampAt = 0; lampAt < 3; lampAt += 1) {
      const isLit = lampAt < lamps, left = x - 9 + lampAt * 6;
      if (isLit) lit(left, 104, 5, 5, (a, b) => (Math.abs(a - left - 2) + Math.abs(b - 106) < 4 ? "9c5426" : null));
      lit(left + 1, 105, 3, 3, isLit ? "fff3cf" : "35222a");
    }
  };
  const van = (left, taken) => {
    const body = (_, y) => (y < 90 ? 0.95 : y === 107 ? 0.35 : y > 120 ? 0.42 : 0.72);
    // Facing out of the street, with the side open.
    for (let y = 88; y < 129; y += 1) { const nose = y < 104 ? Math.round((104 - y) * 0.62) : 0; box(left + nose, y, 78 - nose, 1, body); }
    for (let y = 92; y < 104; y += 1) { const nose = Math.round((104 - y) * 0.62); box(left + 3 + nose, y, 14 - nose, 1, (x) => ((x + y) % 11 < 3 ? 0.55 : 0.14)); }
    box(left + 19, 90, 1, 36, 0.35); box(left + 77, 88, 1, 40, 1); box(left - 1, 122, 80, 3, 0.25); lit(left, 111, 2, 3, "93a1c4"); lit(left + 77, 108, 2, 5, "7a2430");
    box(left + 21, 91, 23, 32, 0.12); lit(left + 22, 92, 21, 30, (x, y) => (y < 94 ? "ffd98a" : dither(x, y) > (y - 92) / 34 ? "653826" : "35222a"));
    for (let one = 0; one < Math.min(taken, 2); one += 1) {
      const x = left + 23 + one * 10;
      lit(x, 100, 9, 22, (a, b) => (a === x || b === 100 ? "5dbbb2" : a > x + 6 ? "1f5e5e" : "2f8f8a")); lit(x + 2, 103, 5, 8, "17393f"); lit(x + 3, 104, 2, 3, "5dbbb2"); lit(x, 114, 9, 1, "1d1722");
    }
    box(left + 44, 89, 2, 36, 1.05);
    words("HALLORAN", left + 46, 94, (x, y) => dot(x, y, 1.9)); words("&", left + 60, 101, (x, y) => dot(x, y, 1.9)); words("DAUGHTER", left + 46, 109, (x, y) => dot(x, y, 1.9));
    for (const hub of [left + 13, left + 63]) each(hub - 7, 118, 15, 15, (x, y) => { const away = Math.hypot(x - hub, y - 125); if (away < 7.2) dot(x, y, away < 2 ? 1.2 : away < 3.6 ? 0.6 : 0.08); });
    return { kind: "lamp", x: left + 33, y: 104, reach: 12, strong: 0.3, pool: 0.35, spread: 16 };
  };

  /** Puts the light on. Gives back the picture, and what falls where, for whoever walks through it. */
  const light = (lights, { ambient = 0.3, mist = 1 } = {}) => {
    const picture = new Uint8Array(WIDE * HIGH), sky = new Float32Array(WIDE * HIGH), lamps = new Float32Array(WIDE * HIGH), call = new Float32Array(WIDE * HIGH);
    const into = { lamp: lamps, white: sky, call };
    const cone = ({ x: lx, y: ly }, x, y) => { const down = y - ly, across = Math.abs(x - lx); return down <= 0 ? 0 : Math.max(0, Math.min(1, (12 + down * 0.62 - across) / 14)) * Math.max(0, 1 - down / 150); };
    const haze = new Float32Array(WIDE * HIGH);
    for (let y = -TOP; y < LAST; y += 1) for (let x = 0; x < WIDE; x += 1) {
      const p = (y + TOP) * WIDE + x, isGround = y >= GROUND;
      sky[p] = isGround ? ambient : ambient + 0.12 * (Math.max(0, y) / GROUND);
      for (const one of lights) {
        const { kind: what, reach, strong, pool = 0, spread = one.cone ? 58 : 24, deep = one.cone ? 15 : 10 } = one, put = into[what];
        const across = x - one.x;
        if (isGround) { if (pool) put[p] += pool / (1 + (across / spread) ** 2 + ((y - (one.cone ? 137 : 133)) / deep) ** 2); continue; }
        const near = strong / (1 + (across ** 2 + ((y - one.y) * (what === "call" ? 0.7 : 1)) ** 2) / reach ** 2), shaft = one.cone ? cone(one, x, y) : 0;
        put[p] += near + shaft * (one.cone ?? 0);
        if (one.cone) haze[p] += mist * (0.62 / (1 + (across ** 2 + (y - one.y) ** 2) / 81) + 0.16 * shaft * Math.max(0, 1 - (y - one.y) / 120));
      }
      const step = dither(x, y);
      if (fixed[p] >= 0) { const warmth = Math.floor(haze[p] * 6.4 + step); picture[p] = fixed[p] < 4 && y < GROUND && warmth > 0 ? WARM[Math.min(6, warmth)] : fixed[p]; } else picture[p] = shade(kind[p], pale[p], sky[p], lamps[p], call[p], x, y);
    }
    return { picture, sky, lamps, call, ahead };
  };

  return { place, dot, glow, each, box, lit, bricks, pane, words, chimney, wire, roof, sky, tower, ground, lamp, phone, gone, cabinet, van, light,
    /** What is drawn from now on stands in front of whoever is indoors. */
    front(is) { isFront = Number(is); },
  };
};
