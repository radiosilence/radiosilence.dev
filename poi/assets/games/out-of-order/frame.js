// One finished picture at ?frame, to hold the rest of the drawing to. Nothing in the game uses it yet.
//
// A pixel is stored as what it is made of and how pale that is, and not as a colour. How much light falls on it, and
// from which of the lamps, picks the colour off a ramp, with an ordered dither between one step and the next.

// The middle 320 by 180 is the picture. The rest is for screens that it doesn't divide into evenly.
const WIDE = 480, HIGH = 270, LEFT = 80, TOP = 45;
const COLOURS = [
  "#0d0f1a", "#141828", "#1a2034", "#232a40", "#2e3754", "#3a4560", "#56638a", "#93a1c4",
  "#1d1722", "#35222a", "#653826", "#9c5426", "#cc7a30", "#f2a03d", "#ffd98a", "#fff3cf",
  "#0f2229", "#17393f", "#1f5e5e", "#2f8f8a", "#5dbbb2", "#a9e6dc",
  "#4b5a1a", "#8fa526", "#d8f23a",
  "#2b1a1b", "#543226", "#875638", "#c08656",
];
const at = Object.fromEntries(COLOURS.map((colour, index) => [colour.slice(1), index]));
const ramp = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
const COOL = ramp(0, 7), WARM = [0, ...ramp(8, 15)], TEAL = [0, ...ramp(16, 21)], VEST = ramp(22, 24), SKIN = [0, ...ramp(25, 28)];
/** What things are made of: the ramp for what little light there is, for the street lamp's, and for the phone box's. */
const STUFF = { stone: [COOL, WARM, TEAL], paint: [TEAL, TEAL, TEAL], vest: [VEST, VEST, VEST], skin: [SKIN, SKIN, SKIN] };
const KINDS = Object.keys(STUFF);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((step) => (step + 0.5) / 16);
const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const hash = (a, b = 0, c = 0) => {
  let n = Math.imul(a + 7, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 29, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise, for cloud and for where the puddles lie. */
const cloud = (x, y) => {
  const [a, b] = [Math.floor(x), Math.floor(y)], ease = (t) => t * t * (3 - 2 * t), u = ease(x - a), v = ease(y - b);
  return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v;
};

const GROUND = 128, KERB = 150, LAMP = [133, 27], BOX = [209, 97], ROOM = [277, 62], VAN = [21, 104];
const near = (x, y, [lx, ly], reach, squash = 1) => 1 / (1 + ((x - lx) ** 2 + ((y - ly) * squash) ** 2) / reach ** 2);
const cone = (x, y) => {
  const down = y - LAMP[1], across = Math.abs(x - LAMP[0]);
  return down <= 0 ? 0 : Math.max(0, Math.min(1, (12 + down * 0.62 - across) / 14)) * Math.max(0, 1 - down / 150);
};
/** What falls on something standing in the street, or on the ground: from the sky, the street lamp and the phone box. */
const light = (x, y) => {
  if (y >= GROUND) {
    const pool = 1 / (1 + ((x - 134) / 58) ** 2 + ((y - 137) / 15) ** 2);
    return [0.3, 1.05 * pool + 0.4 * near(x, y, [VAN[0], 131], 12, 1.6), 0.85 / (1 + ((x - 208) / 24) ** 2 + ((y - 133) / 10) ** 2)];
  }
  return [0.3 + 0.12 * (y / GROUND), 0.8 * near(x, y, LAMP, 32) + 0.5 * cone(x, y) + 0.55 * near(x, y, ROOM, 13) + 0.3 * near(x, y, VAN, 13), 0.75 * near(x, y, BOX, 21, 0.7)];
};

const WREN = `
.....hhhhh............
....hhhhhhhh..........
...hhhhhhhhhh.........
...hhhhhhhssss........
...hhhhkpssgs.........
...ghhkppsssss........
...ghhkHHpsssg........
....hhsHHHpsS.........
.....sSSHHpps.........
.....SSSccppp.........
....ccSccccc..........
...cvvcCcccc..........
..ccvvvCccccc.........
.cccvvvvCccccc........
.cccvvvvvCcccc........
.cccvvvvvvCccc........
.cccvvvvvvvCc.........
.cccrrrrrrrr..........
.cccrrrrrrrr..........
.cccvvvvvvvv..........
.cccvvvvvvvv..........
.cccvvvvvvvv..........
.cccrrrrrrrr..........
.cccrrrrrrrr..........
..ccvvvvvvvv..........
..ccvvvvvvvv..........
..HHcccccccc..........
..HHctttttttc.........
..wttttttttt..........
.wwttttttttt..........
.w.ttttttttt..........
.w.tttttTttt..........
.w.ttttt.tttt.........
ww.ttttt.tttt.........
...ttttt..ttt.........
...tttt...ttt.........
...tttt...ttt.........
...tttt...ttt.........
...tttt..tttt.........
...tttt..ttt..........
..bbbbb..bbbb.........
..bbbbbb.bbbbbb.......
..bbbbbb.bbbbbb.......`.trim().split("\n");
const CLOTH = {
  h: ["stone", 1.15], k: ["stone", 0.75], g: ["stone", 1.3], s: ["skin", 1], S: ["skin", 0.62], H: ["skin", 1.05], p: null,
  v: ["vest", 1.5], r: ["stone", 1.7], c: ["stone", 0.8], t: ["stone", 0.62], C: ["stone", 0.3], T: ["stone", 0.24], b: ["stone", 0.3], w: ["stone", 1.25],
};
const LETTERS = { H: "5 5 7 5 5", A: "2 5 7 5 5", L: "4 4 4 4 7", O: "7 5 5 5 7", R: "6 5 6 5 5", N: "6 5 5 5 5", D: "6 5 5 5 6", U: "5 5 5 5 7", G: "7 4 5 5 7", T: "7 2 2 2 2", E: "7 4 6 4 7", "&": "2 4 3 4 7", " ": "0 0 0 0 0" };

/** Paints everything that stays still, as colours by number. */
const paint = (lift = 0) => {
  const kind = new Uint8Array(WIDE * HIGH), pale = new Float32Array(WIDE * HIGH), fixed = new Int16Array(WIDE * HIGH).fill(-1);
  const rim = new Uint8Array(WIDE * HIGH), stands = new Uint8Array(WIDE * HIGH);
  const place = (x, y) => {
    const [px, py] = [Math.round(x) + LEFT, Math.round(y) + TOP];
    return px < 0 || py < 0 || px >= WIDE || py >= HIGH ? -1 : py * WIDE + px;
  };
  const dot = (x, y, tone, what = "stone") => { const p = place(x, y); if (p < 0) return; kind[p] = KINDS.indexOf(what); pale[p] = tone; fixed[p] = -1; rim[p] = 0; };
  /** A colour of its own, for whatever makes light and doesn't only catch it. */
  const glow = (x, y, colour) => { const p = place(x, y); if (p >= 0) fixed[p] = at[colour]; };
  const each = (x, y, wide, high, does) => { for (let b = y; b < y + high; b += 1) for (let a = x; a < x + wide; a += 1) does(a, b); };
  const box = (x, y, wide, high, tone, what) => each(x, y, wide, high, (a, b) => dot(a, b, typeof tone === "function" ? tone(a, b) : tone, what));
  const lit = (x, y, wide, high, colour) => each(x, y, wide, high, (a, b) => glow(a, b, typeof colour === "function" ? colour(a, b) : colour));
  const wire = (x1, y1, x2, y2, sag, tone = 0.5) => {
    for (let step = 0; step <= (x2 - x1) * 3; step += 1) { const t = step / (x2 - x1) / 3; dot(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t), tone); }
  };

  // The sky, with the city's own light on the underside of it.
  each(-LEFT, -TOP, WIDE, GROUND + TOP, (x, y) => {
    const high = (y + TOP) / (GROUND + TOP), lump = cloud(x / 46 + 9, y / 15) * 0.65 + cloud(x / 17, y / 7 + 40) * 0.35;
    const shade = high * 1.5 + lump * 1.7 - 0.85 + dither(x, y) * 0.9;
    glow(x, y, COLOURS[shade > 2.2 ? 3 : shade > 1.55 ? 2 : shade > 0.8 ? 1 : 0].slice(1));
  });
  // Marlow Court, a long way behind.
  each(191, 6, 40, GROUND, (x, y) => glow(x, y, (x === 191 || y === 6) ? "232a40" : "141828"));
  lit(204, 1, 12, 5, "141828"); lit(209, -8, 1, 9, "141828");
  for (let floor = 0; floor < 9; floor += 1) for (let flat = 0; flat < 6; flat += 1) {
    const roll = hash(flat, floor, 5);
    lit(195 + flat * 6, 12 + floor * 8, 3, 3, roll > 0.93 ? "cc7a30" : roll > 0.8 ? "653826" : "0d0f1a");
  }

  const bricks = (x, y, wide, high, tone) => box(x, y, wide, high, (a, b) => {
    const row = Math.floor(b / 3), brick = Math.floor((a + (row & 1) * 3) / 6);
    return b % 3 === 0 || (a + (row & 1) * 3) % 6 === 0 ? tone * 0.72 : tone * (0.9 + hash(brick, row) * 0.3);
  });
  const pane = (x, y, wide, high, isLit) => {
    box(x - 1, y - 2, wide + 2, 1, 0.95);
    box(x - 1, y - 1, wide + 2, high + 2, 0.24);
    if (isLit) lit(x, y, wide, high, (a, b) => (a === x + (wide >> 1) ? "653826" : b < y + 2 ? "9c5426" : (a + b) % 5 ? "cc7a30" : "9c5426"));
    else box(x, y, wide, high, (a, b) => (a === x + (wide >> 1) || b === y + (high >> 1) ? 0.6 : (a - x) + (b - y) < 5 ? 0.42 : 0.12));
    box(x - 2, y + high + 1, wide + 4, 1, 1.05);
    box(x - 2, y + high + 2, wide + 4, 1, 0.3);
  };
  const chimney = (x, y, pots) => {
    bricks(x, y, pots * 5 + 3, 14, 0.5); box(x - 1, y, pots * 5 + 5, 2, 0.75);
    for (let pot = 0; pot < pots; pot += 1) box(x + 2 + pot * 5, y - 4, 3, 4, 0.6);
  };

  // The works at the far left, and the two houses next to it.
  bricks(-LEFT, 30, 66, GROUND - 30, 0.52); box(-LEFT, 28, 68, 3, 0.8);
  for (let x = -74; x < -20; x += 18) { pane(x, 42, 11, 18, false); pane(x, 78, 11, 18, false); }
  chimney(-6, 34, 2); chimney(52, 36, 2);
  for (let y = 46; y < 60; y += 1) box(-14 + Math.max(0, 52 - y), y, 90 - 2 * Math.max(0, 52 - y), 1, y % 3 ? 0.36 : 0.26);
  bricks(-14, 60, 90, GROUND - 60, 0.6); box(-15, 59, 92, 1, 0.9);
  pane(-6, 66, 10, 15, false); pane(14, 66, 10, 15, false); pane(36, 66, 10, 15, true); pane(56, 66, 10, 15, false);
  // An alley, with a gate.
  box(76, 88, 18, 40, (x) => (x % 3 ? 0.3 : 0.14)); box(76, 87, 18, 1, 0.6);

  // The shop that the lamp stands in front of.
  bricks(94, 40, 86, GROUND - 40, 0.72);
  box(92, 37, 90, 3, 0.95); box(92, 40, 90, 1, 0.25);
  pane(104, 50, 12, 19, false); pane(130, 50, 12, 19, false); pane(156, 50, 12, 19, false);
  box(95, 80, 84, 8, (x, y) => (y === 80 ? 1 : 0.42)); box(95, 88, 84, 1, 0.15);
  // Where the letters were, the paint is paler.
  [..."LAUNDRY"].forEach((letter, index) => { if (index !== 3) box(110 + index * 8, 82, 5, 4, (x, y) => (hash(x, y, index) > 0.25 ? 0.55 : 0.42)); });
  box(99, 91, 54, 36, (x, y) => [0.95, 0.72, 0.45, 0.6][y & 3]);
  box(97, 89, 2, 39, 0.75); box(153, 89, 2, 39, 0.75); box(122, 122, 8, 2, 0.2);
  box(107, 97, 13, 17, (x, y) => (y < 102 ? 1.2 : (y & 1) && x > 108 && x < 118 ? 0.7 : 1.1)); box(118, 111, 2, 3, 0.4);
  box(158, 90, 16, 38, 0.32); box(160, 92, 12, 16, 0.12); box(160, 111, 12, 14, 0.4); box(169, 109, 2, 2, 1.3); box(157, 127, 18, 1, 0.9);

  // A yard wall behind the box, low, so that the box stands against the sky.
  bricks(180, 88, 66, GROUND - 88, 0.42); box(180, 86, 66, 2, 0.7);
  for (let x = 182; x < 246; x += 5) box(x, 84, 1, 2, 0.45);

  // The house on the right. Somebody's in.
  chimney(302, 6, 3);
  for (let y = 18; y < 32; y += 1) box(246 + Math.max(0, 26 - y), y, 92 - 2 * Math.max(0, 26 - y), 1, y % 3 ? 0.34 : 0.24);
  bricks(246, 32, 92, GROUND - 32, 0.62); box(245, 31, 94, 1, 0.9);
  pane(269, 50, 17, 24, false); pane(306, 50, 13, 24, false);
  lit(269, 50, 17, 24, (x, y) => (x < 272 - (y > 66 ? 1 : 0) || x > 283 ? ((x + y) % 2 ? "9c5426" : "653826") : y < 54 ? "f2a03d" : "ffd98a"));
  // They're holding a telephone, and looking out.
  [[276, 57, 5, 6], [275, 59, 1, 3], [277, 63, 3, 1], [274, 64, 9, 10], [273, 66, 1, 8], [281, 58, 2, 6], [282, 62, 2, 6], [283, 67, 1, 7]].forEach((part) => lit(...part, "35222a"));
  lit(268, 73, 19, 1, "35222a"); lit(277, 50, 1, 5, "cc7a30");
  pane(306, 92, 13, 24, false); box(262, 90, 16, 38, 0.3); box(264, 93, 12, 9, 0.12); box(260, 88, 20, 2, 0.9); box(274, 110, 1, 2, 1.4); box(260, 126, 20, 2, 0.8);
  box(290, 32, 2, 96, 0.36);
  bricks(338, 44, 62, GROUND - 44, 0.5); box(338, 42, 62, 2, 0.8); pane(350, 56, 12, 18, false); pane(376, 56, 12, 18, false); box(346, 92, 50, 36, (x, y) => (y & 3 ? 0.4 : 0.24));

  // The pole, and what this has all been about.
  box(238, 2, 2, GROUND - 1, (x) => (x === 238 ? 1 : 0.5)); box(230, 6, 18, 2, 0.95); box(232, 13, 14, 2, 0.9);
  for (const x of [230, 235, 242, 247]) box(x, 3, 1, 3, 1.1);
  wire(-LEFT, -8, 230, 4, 17); wire(-LEFT, -4, 235, 4, 20); wire(-LEFT, 6, 232, 12, 16, 0.42);
  wire(242, 4, 400, -10, 9); wire(247, 4, 400, -4, 10); wire(246, 12, 268, 47, 5, 1.7); box(266, 46, 3, 2, 0.9);

  // The ground: slabs, a kerb and the road.
  each(-LEFT, GROUND, WIDE, HIGH - TOP - GROUND, (x, y) => {
    if (y < KERB) {
      const deep = y - GROUND, slant = (x - 160) / (1 + deep * 0.022), isJoint = [0, 5, 12, 21].includes(deep) || Math.abs(slant % 17) < 0.5;
      dot(x, y, isJoint ? 0.34 : 0.62 + hash(Math.floor(slant / 17), deep > 12 ? 3 : deep > 5 ? 2 : 1) * 0.16);
    } else dot(x, y, y < KERB + 1 ? 1.15 : y < KERB + 4 ? 0.5 : y === KERB + 4 ? 0.12 : 0.36 + hash(x, y) * 0.16);
  });

  // The van, with its side open and one in the back already.
  const body = (x, y) => (y < 90 ? 0.95 : y === 107 ? 0.35 : y > 120 ? 0.42 : 0.72);
  for (let y = 88; y < 129; y += 1) { const nose = y < 104 ? Math.round((104 - y) * 0.62) : 0; box(-18 + nose, y, 94 - nose, 1, body); }
  for (let y = 92; y < 104; y += 1) box(-15 + Math.round((104 - y) * 0.62), y, 16 - Math.round((104 - y) * 0.62), 1, (x) => ((x + y) % 11 < 3 ? 0.55 : 0.14));
  box(4, 90, 1, 36, 0.35); box(75, 88, 1, 40, 1); box(-20, 122, 98, 3, 0.25); box(-19, 111, 3, 4, 1.2); lit(75, 108, 2, 5, "653826");
  box(10, 91, 23, 32, 0.12); lit(11, 92, 21, 30, (x, y) => (y < 94 ? "ffd98a" : dither(x, y) > (y - 92) / 34 ? "653826" : "35222a"));
  lit(17, 98, 11, 24, (x, y) => (x === 17 || y === 98 ? "5dbbb2" : x > 25 ? "1f5e5e" : "2f8f8a")); lit(19, 101, 6, 9, "17393f"); lit(17, 112, 11, 1, "1d1722"); lit(21, 103, 2, 4, "5dbbb2");
  box(33, 89, 2, 36, 1.05);
  const words = (text, x, y, tone) => [...text].forEach((letter, index) => LETTERS[letter].split(" ").forEach((bits, row) => { for (let bit = 0; bit < 3; bit += 1) if (bits & (4 >> bit)) dot(x + index * 4 + bit, y + row, tone); }));
  words("HALLORAN", 40, 94, 2.1); words("& DAUGHTER", 36, 101, 1.7);
  for (const hub of [-4, 58]) each(hub - 7, 118, 15, 15, (x, y) => { const away = Math.hypot(x - hub, y - 125); if (away < 7.2) dot(x, y, away < 2 ? 1.2 : away < 3.6 ? 0.6 : 0.08); });

  // The lamp, dark against its own light.
  lit(112, 28, 2, 102, (x) => (x === 112 ? "0d0f1a" : "653826")); lit(110, 118, 6, 12, (x) => (x === 115 ? "9c5426" : "0d0f1a")); lit(109, 129, 8, 2, "0d0f1a");
  for (let x = 112; x < 127; x += 1) lit(x, Math.round(28 - Math.sqrt(x - 112) * 1.5), 1, 2, "653826");
  lit(124, 21, 20, 3, (x, y) => (y === 21 ? "653826" : "0d0f1a")); lit(126, 24, 16, 2, "fff3cf"); lit(128, 26, 12, 1, "ffd98a");

  // The box.
  const [bx, by] = [195, 64];
  box(bx + 2, by - 2, 25, 1, 0.8, "paint"); box(bx, by - 1, 29, 3, (x, y) => (y === by - 1 ? 1.25 : 0.7), "paint"); box(bx + 1, by + 2, 27, 7, 0.55, "paint");
  lit(bx + 4, by + 3, 21, 5, "a9e6dc"); [[7, 0], [8, 0], [9, 0], [6, 1], [7, 1], [13, 1], [14, 1], [12, 0], [13, 0], [11, 0]].forEach(([x, y]) => lit(bx + 5 + x, by + 4 + y, 1, 1, "17393f"));
  lit(bx + 11, by + 4, 8, 1, "17393f"); lit(bx + 10, by + 5, 2, 2, "17393f"); lit(bx + 18, by + 5, 2, 2, "17393f");
  box(bx + 1, by + 9, 27, 57, 0.8, "paint");
  lit(bx + 4, by + 10, 21, 52, (x, y) => {
    const fall = (y - by) / 62 + Math.abs(x - bx - 14) / 46 + (dither(x, y) - 0.5) * 0.28;
    return fall < 0.36 ? "a9e6dc" : fall < 0.72 ? "5dbbb2" : fall < 1.04 ? "2f8f8a" : "1f5e5e";
  });
  lit(bx + 4, by + 10, 21, 1, "fff3cf"); lit(bx + 4, by + 11, 1, 51, "2f8f8a"); lit(bx + 24, by + 11, 1, 51, "2f8f8a");
  lit(bx + 12, by + 21, 11, 20, "17393f"); lit(bx + 13, by + 22, 9, 4, "93a1c4"); lit(bx + 14, by + 23, 5, 2, "0f2229");
  for (let key = 0; key < 9; key += 1) lit(bx + 16 + (key % 3) * 2, by + 28 + Math.floor(key / 3) * 2, 1, 1, "a9e6dc");
  lit(bx + 13, by + 27, 2, 9, "0d0f1a"); lit(bx + 20, by + 36, 2, 3, "0d0f1a");
  // Three of its four bolts are on the shelf.
  lit(bx + 10, by + 43, 15, 1, "93a1c4"); lit(bx + 10, by + 44, 15, 2, "17393f"); for (const x of [12, 14, 17]) lit(bx + x, by + 42, 1, 1, "fff3cf");
  lit(bx + 22, by + 22, 1, 1, "fff3cf");
  box(bx + 25, by + 9, 3, 57, (x) => (x === bx + 27 ? 0.35 : 0.95), "paint"); box(bx + 1, by + 9, 3, 57, (x) => (x === bx + 1 ? 1.2 : 0.7), "paint");
  box(bx, by + 62, 29, 4, (x, y) => (y === by + 62 ? 1.2 : 0.5), "paint");

  // Her toolbox, and the lid.
  each(157, 125 - lift, 16, 13, (x, y) => { stands[place(x, y)] = 1; });
  box(157, 131 - lift, 16, 7, (x, y) => (y === 131 - lift ? 1.2 : 0.55)); box(157, 125 - lift, 16, 5, (x, y) => (y === 125 - lift ? 0.9 : 0.25)); box(163, 129 - lift, 9, 2, 0.12); box(165, 127 - lift, 1, 4, 1.4); box(168, 128 - lift, 1, 3, 1.1); box(163, 133 - lift, 4, 2, 1.2);

  // Wren, with whoever it is.
  const [wx, wy] = [189, 95 - lift];
  const has = (row, column) => { const letter = WREN[row]?.[column]; return letter && letter !== "."; };
  WREN.forEach((row, b) => [...row].forEach((letter, a) => {
    if (letter === ".") return;
    if (letter === "p") { glow(wx + a, wy + b, WREN[b][a + 1] === "p" ? "56638a" : "93a1c4"); return; }
    dot(wx + a, wy + b, CLOTH[letter][1], CLOTH[letter][0]);
    const p = place(wx + a, wy + b);
    rim[p] = !has(b, a - 1) || !has(b - 1, a) ? 1 : !has(b, a + 1) ? 2 : 3;
  }));
  for (let step = 0; step <= 26; step += 1) { const t = step / 26; glow(wx + 13 + t * 9, wy + 9 + Math.sin(t * Math.PI * 0.94) * 15 - t * 2, step & 1 ? "0d0f1a" : "1f5e5e"); }

  // And then the light.
  const picture = new Uint8Array(WIDE * HIGH);
  each(-LEFT, -TOP, WIDE, HIGH, (x, y) => {
    const p = place(x, y), step = dither(x, y);
    const haze = 0.62 * near(x, y, LAMP, 9) + 0.16 * cone(x, y) * Math.max(0, 1 - (y - LAMP[1]) / 120);
    if (fixed[p] >= 0) {
      const isSky = fixed[p] < 4;
      const warmth = Math.floor(haze * 6.4 + step);
      picture[p] = isSky && warmth > 0 ? WARM[Math.min(6, warmth)] : fixed[p];
      return;
    }
    let [sky, lamp, call] = light(x, rim[p] || stands[p] ? Math.min(y, GROUND - 1) : y);
    // Whatever faces the lamp or the box has an edge of it, and the middle of her has neither.
    if (rim[p] === 1) lamp *= 2.1; else if (rim[p] === 2) call *= 1.9; else if (rim[p] === 3) { lamp *= 0.85; call *= 0.7; }
    const all = sky + lamp + call, isLamp = lamp / all, isCall = call / all, pick = dither(x + 2, y + 1);
    const which = isLamp > 0.32 + pick * 0.3 ? 1 : isCall > 0.3 + pick * 0.3 ? 2 : 0;
    const steps = STUFF[KINDS[kind[p]]][which];
    const value = pale[p] * all * (which === 0 ? 6.6 : which === 1 ? 5.2 : 4.4) * (kind[p] === 2 ? 0.55 : 1) + (which === 1 ? haze * 3 : 0);
    picture[p] = steps[Math.max(0, Math.min(steps.length - 1, Math.floor(value + step - 0.35)))];
  });
  // The ground can shine. What stands on it can't.
  const isGround = picture.map((_, p) => Number(!rim[p] && !stands[p]));
  return { picture, isGround, hides: rim };
};

export const frame = ({ stage, settings, say }) => {
  const canvas = document.createElement("canvas");
  canvas.className = "still";
  stage.append(canvas);
  say("A wet street at night. An engineer in a yellow vest stands at a phone box with the handset to her ear. In a window across the road somebody else is on the telephone.");
  const to = canvas.getContext("2d");
  // What stands nearer than the houses is mirrored from its own feet, so the mirror has a picture of its own.
  const { picture: still, isGround, hides } = paint(), { picture: mirror } = paint(9), now = new Uint8Array(still.length);
  const darker = new Uint8Array(COLOURS.length);
  for (const steps of [COOL, WARM, TEAL, VEST, SKIN]) steps.forEach((colour, index) => { darker[colour] = steps[Math.max(0, index - 1)]; });
  darker[at["4b5a1a"]] = at["232a40"];
  const ink = COLOURS.map((colour) => { const n = Number.parseInt(colour.slice(1), 16); return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16); });
  const level = COLOURS.map((colour) => { const n = Number.parseInt(colour.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; });
  const sheet = new ImageData(WIDE, HIGH), pixels = new Uint32Array(sheet.data.buffer);
  const whole = new OffscreenCanvas(WIDE, HIGH), on = whole.getContext("2d");
  const puddle = new Float32Array(WIDE * HIGH);
  for (let y = GROUND; y < HIGH - TOP; y += 1) for (let x = 0; x < WIDE; x += 1) puddle[(y + TOP) * WIDE + x] = cloud(x / 34 + 3, y / 7) * 0.7 + cloud(x / 11, y / 3 + 8) * 0.3 + (y > KERB + 4 ? 0.13 : -0.04);
  let steps = 0, size = [1, 1];

  const wet = (time) => {
    for (let y = GROUND + 3; y < HIGH - TOP; y += 1) {
      if (y >= KERB && y <= KERB + 4) continue;
      const deep = y - GROUND - 2, row = (y + TOP) * WIDE;
      for (let x = 0; x < WIDE; x += 1) {
        if (!isGround[row + x]) continue;
        const pool = puddle[row + x], isPool = pool > 0.54;
        const sway = Math.round(Math.sin(y * 1.7 + time / 23) * (isPool ? 0.35 : 1.1) + Math.sin(y * 0.6 - time / 37) * 0.5);
        const smear = isPool ? 0 : (hash(x >> 1, y >> 1, 3) - 0.35) * 13;
        const from = Math.round(GROUND + 2 - deep * 1.12 - smear) + TOP, over = x + sway;
        if (from < 0 || from > GROUND + TOP + 6 || over < 0 || over >= WIDE) continue;
        const colour = mirror[from * WIDE + over], bright = level[colour];
        if (bright > (isPool ? 0.1 : 0.27) + dither(x, y) * (isPool ? 0.1 : 0.42)) now[row + x] = isPool ? darker[colour] : darker[darker[colour]];
        else if (isPool) now[row + x] = darker[darker[now[row + x]]];
      }
    }
  };
  const drop = (x, y, colour) => { const [a, b] = [Math.round(x) + LEFT, Math.round(y) + TOP]; if (a >= 0 && b >= 0 && a < WIDE && b < HIGH) now[b * WIDE + a] = colour; };
  const isBehind = (x, y) => !hides[(Math.round(y) + TOP) * WIDE + Math.round(x) + LEFT];
  const rain = (time) => {
    for (let index = 0; index < 460; index += 1) {
      const close = index % 3, fast = 3.1 + close * 1.5, fall = hash(index, 1) * 310 + time * fast, round = Math.floor(fall / 310);
      const y = (fall % 310) - 65, x = hash(index, 2, round) * 520 - 90 - y * 0.12;
      if (y > GROUND + hash(index, 4) * 60) continue;
      const lamp = 0.8 * near(x, y, LAMP, 24) + 0.5 * cone(x, y), call = near(x, y, BOX, 20, 0.7);
      const colour = lamp > 0.62 ? 14 : lamp > 0.36 ? 12 : lamp > 0.2 ? 11 : call > 0.45 ? 21 : call > 0.2 ? 19 : close === 2 ? 5 : 4;
      for (let along = 0; along < 3 + close * 2; along += 1) if (isBehind(x, y - along)) drop(x + along * 0.12, y - along, colour);
    }
    for (let index = 0; index < 90; index += 1) {
      const beat = time / 17 + hash(index, 6), turn = Math.floor(beat), age = beat - turn;
      const x = hash(index, turn, 7) * WIDE - LEFT, y = GROUND + 2 + hash(index, turn, 8) ** 0.8 * 92;
      const [, lamp, call] = light(x, y), colour = lamp > 0.45 ? 13 : lamp > 0.2 ? 11 : call > 0.3 ? 20 : 5;
      if (y > KERB - 2 && y < KERB + 5) continue;
      if (age < 0.3) { drop(x, y - 1, colour); drop(x, y, colour); }
      else if (age < 0.8) { const out = 1 + age * 4; drop(x - out, y, colour); drop(x + out, y, colour); if (y > KERB) { drop(x - out + 2, y + 1, colour); drop(x + out - 2, y + 1, colour); } }
    }
    // The roof of the box, and the lamp, drip.
    for (const [x, y, wait] of [[195, 67, 53], [223, 67, 71], [141, 38, 97]]) { const fall = (time % wait) ** 2 * 0.045; if (fall < GROUND - y) { drop(x, y + fall, 21); drop(x, y + fall - 1, 20); } }
  };

  return {
    step() { if (!settings.calm) steps += 1; },
    draw() {
      now.set(still);
      wet(steps);
      rain(steps + 400);
      for (let p = 0; p < now.length; p += 1) pixels[p] = ink[now[p]];
      on.putImageData(sheet, 0, 0);
      const [wide, high] = size, scale = Math.max(1, Math.round(Math.max(Math.min(wide / 320, high / 180), high / 215)));
      const isTall = wide < high, middle = [LEFT + (isTall ? 200 : 160), TOP + 94];
      to.imageSmoothingEnabled = false;
      to.drawImage(whole, Math.round(wide / 2 - middle[0] * scale), Math.round(high / 2 - middle[1] * scale), WIDE * scale, HIGH * scale);
    },
    resize(wide, high, ratio) {
      size = [Math.round(wide * ratio), Math.round(high * ratio)];
      [canvas.width, canvas.height] = size;
    },
  };
};
