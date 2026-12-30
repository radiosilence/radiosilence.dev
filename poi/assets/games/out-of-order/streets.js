// The three streets, as they are on a given night. `has` answers for the story: what has been taken and who has been seen to.

import { hash } from "./light.js";
import { canvas, GROUND } from "./paint.js";

const FLAT = ["653826", "9c5426", "cc7a30"], DIM = ["35222a", "653826", "653826"], COLD = ["3a4560", "56638a", "93a1c4"];

const cutler = (on, has, lights) => {
  on.sky(9, 0.5);
  on.tower(196, 0, 40, 5); on.tower(246, 20, 30, 8);
  // The corner house, behind the van.
  on.chimney(12, 30, 2); on.chimney(60, 32, 2); on.roof(-10, 40, 98, 16, 0.6); on.bricks(0, 56, 86, GROUND - 56, 0.6); on.box(0, 55, 88, 1, 0.9);
  on.pane(10, 62, 11, 17, null); on.pane(36, 62, 11, 17, DIM); on.pane(62, 62, 11, 17, null);
  // Apex Cars, with somebody on the board.
  on.bricks(86, 38, 112, GROUND - 38, 0.66); on.box(84, 35, 116, 3, 0.95); on.box(84, 38, 116, 1, 0.25);
  on.pane(96, 46, 12, 19, null); on.pane(126, 46, 12, 19, null); on.pane(156, 46, 12, 19, FLAT); on.pane(178, 46, 12, 19, null);
  on.box(88, 74, 108, 11, 0.3); on.lit(90, 75, 104, 9, "ffd98a"); on.lit(90, 83, 104, 1, "f2a03d"); on.words("CABS", 96, 77, (x, y) => on.glow(x, y, "9c5426")); on.words("APEX CARS", 153, 77, (x, y) => on.glow(x, y, "35222a"));
  on.box(90, 88, 16, 40, 0.3); on.box(92, 90, 12, 16, 0.12); on.box(92, 109, 12, 15, 0.4); on.box(102, 107, 2, 2, 1.3);
  on.box(108, 88, 86, 30, 0.35);
  on.lit(110, 90, 82, 26, (x, y) => (y < 92 ? "ffd98a" : (x + y * 3) % 23 === 0 ? "cc7a30" : y > 111 ? "653826" : (x + y) % 2 ? "9c5426" : y < 101 ? "cc7a30" : "9c5426"));
  // The map, the board and the desk.
  on.lit(151, 94, 15, 12, (x, y) => (x === 151 || y === 94 ? "653826" : hash(x, y) > 0.82 ? "c23a3c" : (x * 3 + y) % 7 === 0 ? "f2a03d" : "ffd98a")); on.lit(168, 95, 8, 10, (x, y) => ((y & 1) ? "35222a" : "e6bfa2"));
  on.lit(160, 110, 28, 6, (_, y) => (y === 110 ? "f2a03d" : "35222a")); on.lit(181, 105, 3, 5, "35222a"); on.lit(163, 107, 6, 3, "7a2430");
  on.lit(150, 90, 1, 26, "35222a"); on.box(108, 118, 86, 10, 0.4); on.box(107, 116, 88, 2, 0.9);
  lights.push({ kind: "lamp", x: 160, y: 100, reach: 20, strong: 0.34, pool: 0.4, spread: 34, deep: 8 });
  // A shop with its shutter down, and what it was.
  on.bricks(198, 52, 62, GROUND - 52, 0.62); on.box(197, 50, 64, 2, 0.85); on.pane(208, 58, 11, 14, null); on.pane(236, 58, 11, 14, null);
  on.box(200, 80, 58, 8, (_, y) => (y === 80 ? 1 : 0.42)); on.box(204, 90, 50, 38, (_, y) => [0.95, 0.72, 0.45, 0.6][y & 3]); on.box(243, 98, 8, 11, (x, y) => (y < 101 ? 1.3 : (y & 1) ? 0.7 : 1.1));
  // The Bright Spot. It is the brightest thing in the street and means to be.
  on.bricks(260, 34, 112, GROUND - 34, 0.6); on.box(258, 31, 116, 3, 0.95); on.pane(272, 42, 12, 18, null); on.pane(302, 42, 12, 18, has("mended") ? FLAT : null); on.pane(332, 42, 12, 18, DIM); on.pane(354, 42, 10, 18, null);
  on.box(262, 68, 108, 13, 0.4); on.lit(264, 69, 104, 11, "17393f"); on.lit(264, 69, 104, 1, "5dbbb2"); on.lit(264, 79, 104, 1, "1f5e5e"); on.words("THE BRIGHT SPOT", 270, 72, (x, y) => on.glow(x, y, "fff3cf"));
  on.box(264, 83, 78, 37, 0.5);
  on.lit(266, 85, 74, 33, (x, y) => (y < 87 ? "fff3cf" : y > 108 ? ((x + y) % 2 ? "93a1c4" : "a9e6dc") : "dfe7f5"));
  for (const x of [268, 283, 316, 330]) { on.lit(x, 90, 11, 13, "93a1c4"); on.each(x, 91, 11, 11, (a, b) => { const away = Math.hypot(a - x - 5, b - 96); if (away < 4.6) on.glow(a, b, away > 3.4 ? "56638a" : hash(a, b, 4) > 0.55 ? "5dbbb2" : "2f8f8a"); }); on.lit(x, 105, 11, 13, "93a1c4"); on.lit(x + 1, 106, 9, 11, "dfe7f5"); on.lit(x + 3, 108, 5, 6, "56638a"); }
  on.lit(296, 86, 18, 1, "56638a");
  if (!has("mended")) {
    const x = has("n1") ? 300 : 299;
    on.lit(304, 87, 2, 3, "56638a"); on.lit(x, 90, 11, 16, (a, b) => (a < x + 2 || a > x + 8 ? (b > 101 ? null : "35222a") : a === x + 5 ? "653826" : b < 93 ? "9c5426" : "35222a")); on.lit(x + 7, 104, 4, 4, "ffd98a");
  } else on.lit(301, 87, 8, 1, "653826"), on.lit(304, 86, 1, 2, "653826");
  on.box(264, 118, 78, 2, 0.95); on.box(264, 120, 78, 8, 0.45); on.box(344, 84, 24, 44, 0.3); on.box(346, 86, 20, 18, 0.12); on.box(346, 107, 20, 18, 0.4);
  lights.push({ kind: "white", x: 303, y: 100, reach: 26, strong: 0.62, pool: 0.62, spread: 36, deep: 10 });
  // And home, for somebody.
  on.chimney(384, 26, 3); on.chimney(446, 28, 2); on.roof(372, 34, 112, 16, 0.5); on.bricks(372, 50, 108, GROUND - 50, 0.55); on.box(372, 49, 108, 1, 0.9);
  on.pane(384, 57, 11, 18, null); on.pane(412, 57, 11, 18, FLAT); on.pane(452, 57, 11, 18, null); on.pane(386, 94, 12, 20, DIM); on.box(408, 88, 14, 40, 0.3); on.box(410, 91, 10, 12, 0.14); on.pane(436, 94, 12, 20, null); on.box(458, 88, 14, 40, 0.28); on.box(428, 50, 2, 78, 0.35);
  on.wire(0, 6, 200, 22, 14); on.wire(200, 22, 480, 2, 16); on.wire(0, 12, 200, 26, 16, 0.42); on.box(199, 18, 2, 34, 0.7);
  lights.push(on.lamp(206, 22, 22), on.lamp(426, 24, 20));
};

const basin = (on, has, lights) => {
  on.sky(31, 0.35);
  for (const [x, y, wide, seed] of [[150, 40, 26, 3], [206, 24, 30, 4], [346, 44, 24, 6], [376, 30, 32, 7], [426, 52, 40, 9]]) on.tower(x, y, wide, seed, 0.16);
  // The depot, and the shelter where the night buses turn.
  on.bricks(0, 46, 150, GROUND - 46, 0.5); on.box(0, 43, 152, 3, 0.85); for (let x = 8; x < 140; x += 22) on.pane(x, 52, 13, 12, null);
  on.box(0, 74, 150, 9, 0.3); on.words("NIGHT BUSES", 14, 76, (x, y) => on.dot(x, y, 1.7)); on.box(82, 86, 40, 42, (x) => (x % 4 ? 0.3 : 0.16));
  on.box(124, 84, 54, 3, (_, y) => (y === 84 ? 1.1 : 0.4)); on.lit(128, 87, 46, 1, "93a1c4"); for (const x of [125, 175]) on.box(x, 87, 2, 42, 0.8);
  on.box(128, 91, 46, 30, (x, y) => ((x + y) % 13 < 2 ? 0.6 : 0.2)); on.box(130, 94, 16, 21, 0.4); on.lit(131, 95, 14, 19, (x, y) => ((y - 95) % 3 === 2 ? "93a1c4" : (x * 7 + y) % 5 ? "56638a" : "93a1c4"));
  if (has("n3") && has("!mended")) for (let turn = 0; turn < 20; turn += 1) on.glow(138 + Math.cos(turn / 3.2) * 5, 106 + Math.sin(turn / 3.2) * 2.6, "ec6a55");
  if (has("!mended")) {
    if (has("n3")) { on.box(150, 119, 12, 9, (x, y) => ((x + y) % 5 ? 0.85 : 0.6), "wood"); on.box(154, 118, 2, 11, 0.15); } else on.box(146, 122, 27, 6, (x, y) => (y === 122 ? 1.2 : x % 5 ? 0.8 : 0.5), "wood");
    on.box(165, 125, 5, 3, 0.85, "red");
  }
  on.box(86, 76, 2, 53, 0.8); on.box(80, 66, 14, 11, 0.9, "red"); on.words("N14", 81, 69, (x, y) => on.dot(x, y, 2));
  lights.push({ kind: "white", x: 150, y: 92, reach: 22, strong: 0.36, pool: 0.4, spread: 34 });
  // The railway bridge.
  on.bricks(176, 58, 176, GROUND - 58, 0.5); on.box(174, 54, 180, 4, 0.9); on.box(174, 58, 180, 1, 0.2); for (let x = 176; x < 352; x += 9) on.box(x, 47, 1, 7, 0.6); on.box(174, 46, 180, 1, 0.75);
  on.each(238, 66, 100, 62, (x, y) => {
    const across = Math.abs(x - 288), top = 114 - Math.sqrt(Math.max(0, 48 ** 2 - across ** 2)) * 0.98;
    if (across > 48 || y < top) return;
    if (y < top + 3) { on.dot(x, y, 0.95); return; }
    // The far mouth of it, and the light that gets through.
    const far = 118 - Math.sqrt(Math.max(0, 27 ** 2 - (across * 1.05) ** 2)) * 0.95;
    if (across < 25 && y > far) on.glow(x, y, y > 116 ? "232a40" : (x + y) % 2 ? "653826" : "35222a"); else on.dot(x, y, 0.13 + (y % 4 === 0 ? 0.06 : 0));
  });
  // The lock, and the water beyond it.
  on.lit(352, 104, 128, 24, (x, y) => (y === 104 ? "3a4560" : hash(x >> 2, y) > 0.86 ? "3a4560" : hash(x >> 3, y, 2) > 0.8 ? "2e3754" : "141828"));
  for (const x of [383, 389, 398, 437, 446, 455]) for (let y = 106; y < 124; y += 2) if (hash(x, y) > 0.3) on.lit(x + Math.round(hash(y, x) * 2), y, 2, 1, hash(x, y, 3) > 0.5 ? "9c5426" : "653826");
  on.box(352, 122, 128, 6, 0.6); on.box(352, 121, 128, 1, 1.1);
  on.box(364, 88, 4, 40, 0.75); on.box(346, 92, 44, 4, (_, y) => (y === 92 ? 1.7 : 0.8)); on.box(386, 91, 5, 6, 1.9); on.box(358, 98, 5, 30, 0.35); for (let y = 101; y < 126; y += 5) on.box(350, y, 16, 2, 0.6);
  if (!(has("nellTold") && has("n3"))) {
    on.lit(414, 94, 66, 1, "7a2430"); on.box(416, 95, 64, 3, 0.75, "red"); on.box(414, 98, 66, 15, 0.5, "red"); on.box(406, 113, 74, 13, (x, y) => (y === 113 ? 1.1 : 0.3), "red");
    on.words("SECOND", 424, 114, (x, y) => on.glow(x, y, "ffd98a")); on.words("THOUGHTS", 424, 120, (x, y) => on.glow(x, y, "cc7a30"));
    for (const x of [421, 437, 453, 469]) on.lit(x, 101, 9, 7, (a, b) => (has("nellTold") ? "0d0f1a" : a === x || b === 101 ? "cc7a30" : (a + b) % 3 ? "ffd98a" : "f2a03d"));
    on.box(445, 85, 4, 9, 0.4); on.box(444, 84, 6, 2, 1, "wood"); for (const x of [428, 459]) on.box(x, 91, 7, 3, 1, "paint");
    if (!has("nellTold")) lights.push({ kind: "lamp", x: 444, y: 104, reach: 17, strong: 0.35, pool: 0.4, spread: 26 });
  }
  for (const x of [402, 474]) { on.box(x, 120, 4, 9, 0.6); on.box(x - 1, 119, 6, 2, 1.4); }
  on.wire(0, 20, 180, 38, 12); on.wire(180, 38, 480, 14, 16);
  lights.push(on.lamp(202, 22, 22), on.lamp(372, 26, -20));
};

const approach = (on, has, lights) => {
  on.sky(57, 0.2);
  on.tower(0, 62, 26, 12, 0.12); on.tower(34, 48, 22, 13, 0.14); on.tower(120, 56, 30, 14, 0.12);
  // The lay-by. Nobody has had a reason to stop in it for years.
  for (let x = 0; x < 160; x += 1) {
    const top = 84 - Math.sin(x / 13) * 5 - Math.sin(x / 5.2) * 3 - hash(x, 1) * 4;
    for (let y = Math.round(top); y < GROUND; y += 1) on.dot(x, y, hash(x >> 1, y >> 1, 6) > 0.62 ? 0.34 : y < top + 2 ? 0.4 : 0.17);
  }
  for (const [x, top, size] of [[60, 58, 15], [128, 50, 18], [8, 66, 13]]) { on.box(x - 1, top, 3, GROUND - top, 0.3); on.each(x - size, top - size, size * 2, size * 2, (a, b) => { if (Math.hypot(a - x, (b - top) * 1.15) < size * (0.72 + hash(a >> 1, b >> 1) * 0.3)) on.dot(a, b, hash(a >> 1, b >> 1, 8) > 0.55 ? 0.36 : 0.2); }); }
  for (let x = 0; x < 150; x += 12) on.box(x, 104, 1, 24, 0.7); on.box(0, 104, 150, 1, 0.8); on.box(0, 116, 150, 1, 0.55);
  if (has("n1")) for (const x of [74, 78, 114, 117, 121]) for (let up = 0; up < 5 + (x % 4) * 2; up += 1) on.dot(x + Math.round(up * 0.3 * (x % 2 ? 1 : -1)), 129 - up, 0.75);
  // The hospital.
  on.bricks(150, 24, 222, GROUND - 24, 0.42); on.box(148, 20, 226, 4, 0.8); on.box(246, 2, 70, 20, 0.4); on.box(244, 0, 74, 2, 0.7); on.box(262, -12, 2, 12, 0.6);
  for (let floor = 0; floor < 3; floor += 1) for (let x = 160; x < 364; x += 15) {
    const roll = hash(x, floor, 21);
    if (floor === 2 && x > 228 && x < 352) continue;
    on.box(x, 30 + floor * 18, 10, 11, 0.22); if (roll > 0.42) on.lit(x + 1, 31 + floor * 18, 8, 9, (a, b) => (roll > 0.86 ? (b < 33 + floor * 18 ? "ffd98a" : "cc7a30") : b < 33 + floor * 18 ? "dfe7f5" : (a + b) % 3 ? "93a1c4" : "56638a")); else on.box(x + 1, 31 + floor * 18, 8, 9, 0.14); on.box(x - 1, 41 + floor * 18, 12, 1, 0.9);
  }
  on.box(232, 66, 124, 14, (_, y) => (y === 66 ? 1 : 0.35)); on.lit(236, 68, 116, 10, "7a2430"); on.lit(236, 68, 116, 1, "ec6a55"); on.words("CASUALTY", 310, 71, (x, y) => on.glow(x, y, "fff3cf"));
  on.box(238, 80, 112, 48, 0.3); on.box(230, 78, 128, 3, 1); on.box(232, 81, 3, 47, 0.8); on.box(354, 81, 3, 47, 0.8);
  on.lit(242, 83, 104, 42, (x, y) => (x % 26 === 8 ? "3a4560" : y < 85 ? "fff3cf" : y > 114 ? ((x + y) % 2 ? "56638a" : "93a1c4") : (x + y * 2) % 9 === 0 ? "93a1c4" : "dfe7f5"));
  // Chairs, a clock, a poster about hands.
  for (let x = 246; x < 280; x += 8) on.lit(x, 111, 6, 2, "c23a3c"), on.lit(x, 104, 1, 8, "7a2430"), on.lit(x + 4, 113, 1, 6, "3a4560");
  on.lit(318, 90, 7, 7, "3a4560"); on.lit(319, 91, 5, 5, "fff3cf"); on.lit(321, 92, 1, 2, "0d0f1a"); on.lit(322, 93, 1, 1, "0d0f1a"); on.lit(330, 92, 8, 12, (x, y) => (y < 95 ? "2f8f8a" : (x + y) % 3 ? "a9e6dc" : "5dbbb2")); on.lit(262, 90, 9, 8, "5dbbb2");
  on.box(242, 125, 104, 3, 0.8); lights.push({ kind: "white", x: 294, y: 102, reach: 34, strong: 0.6, pool: 0.62, spread: 48, deep: 10 });
  on.box(178, 92, 34, 8, 1.3); on.words("WARDS", 183, 94, (x, y) => on.dot(x, y, 0.1)); on.box(194, 100, 2, 28, 0.5);
  // Marlow Court. Her window is the fifth one up.
  on.box(384, -45, 96, 173, (x, y) => ((x - 384) % 24 === 0 ? 0.8 : (y + 45) % 17 === 0 ? 0.72 : 0.42)); on.box(382, -45, 2, 173, 0.95);
  for (let floor = 0; floor < 6; floor += 1) for (let flat = 0; flat < 4; flat += 1) {
    const [x, y] = [389 + flat * 24, 78 - floor * 17], isHers = floor === 2 && flat === 1, roll = hash(flat, floor, 33);
    on.box(x, y, 15, 11, 0.2); on.box(x - 1, y + 11, 17, 1, 0.9);
    if (!isHers) { if (roll > 0.74) on.lit(x + 1, y + 1, 13, 9, (a, b) => (a === x + 7 ? "35222a" : roll > 0.88 ? ((a + b) % 3 ? "56638a" : "3a4560") : (a + b) % 4 ? "653826" : "9c5426")); else on.box(x + 1, y + 1, 13, 9, (a, b) => (a === x + 7 ? 0.4 : a - x + b - y < 6 ? 0.35 : 0.12)); }
  }
  if (!has("veraDark")) on.lit(414, 45, 13, 9, (x, y) => (x < 416 || x > 424 ? "cc7a30" : y < 47 ? "f2a03d" : "ffd98a"));
  else on.box(414, 45, 13, 9, 0.08);
  if (!has("veraDark") && !has("veraUp")) { on.lit(419, 47, 4, 4, "35222a"); on.lit(418, 51, 7, 3, "35222a"); }
  if (has("veraUp")) for (const [flat, floor] of [[0, 2], [2, 2], [1, 1]]) on.lit(390 + flat * 24, 79 - floor * 17, 13, 9, (x, y) => (y < 80 - floor * 17 + 1 ? "f2a03d" : "ffd98a"));
  on.box(384, 90, 96, 38, 0.36); on.box(382, 88, 98, 3, 1); on.words("MARLOW CT", 439, 93, (x, y) => on.dot(x, y, 1.6));
  on.box(442, 100, 30, 28, 0.55); on.lit(445, 103, 24, 25, (x, y) => (x === 457 ? "1d1722" : has("veraUp") ? (y < 105 ? "fff3cf" : (x + y) % 4 ? "f2a03d" : "ffd98a") : (x + y) % 7 === 0 ? "56638a" : "3a4560")); on.lit(473, 112, 2, 2, has("veraUp") ? "ffd98a" : "c23a3c");
  if (has("veraUp") && has("n3")) { on.lit(450, 113, 1, 15, "35222a"); on.lit(450, 120, 9, 2, "35222a"); on.lit(458, 121, 1, 7, "35222a"); on.lit(451, 118, 8, 2, "c23a3c"); }
  if (has("veraDark")) for (const x of [436, 440]) { on.lit(x, 122, 3, 6, "dfe7f5"); on.lit(x, 121, 2, 1, "56638a"); }
  if (!has("veraDark")) on.box(476, 104, 4, 5, 1.2);
  lights.push({ kind: "lamp", x: 457, y: 106, reach: has("veraUp") ? 26 : 12, strong: has("veraUp") ? 0.55 : 0.15, pool: has("veraUp") ? 0.8 : 0.2, spread: 26 });
  on.wire(0, 34, 150, 20, 14); on.wire(0, 40, 150, 26, 15, 0.42);
  lights.push(on.lamp(158, 26, -20), on.lamp(372, 24, 22));
};

const STREETS = { cutler, basin, approach };
/** What people leave on the ledge, on the glass or beside the box. */
const LEFT = {
  1: (on, has, isThere) => {
    if (has("lenVera")) { if (isThere && has("isLast")) on.lit(348, 78, 10, 7, (x, y) => (y % 3 === 1 && x > 348 && x < 357 ? "56638a" : "fff3cf")); return; }
    if (has("n3") && isThere) { on.box(377, 111, 1, 19, 0.9, "wood"); on.box(377, 119, 9, 2, 1, "wood"); on.box(385, 120, 1, 10, 0.8, "wood"); on.box(378, 117, 7, 2, 0.95, "red"); } else if (isThere) on.lit(350, 104, 13, 3, (x, y) => (y === 104 ? "ec6a55" : "7a2430"));
    if (has("n2") && isThere) on.lit(359, 101, 4, 4, "c23a3c");
  },
  2: (on, has, isThere) => {
    if (!isThere) return;
    if (has("sunnyDays")) { for (const [x, y] of [[123, 80], [130, 80]]) on.lit(x, y, 2, 1, "fff3cf"); return; }
    if (has("isLast") && has("robbed") && has("!ashaFound")) { on.lit(124, 125, 10, 3, "dfe7f5"); return; }
    const drawing = (x, y) => { on.lit(x, y, 9, 8, "fff3cf"); on.lit(x + 1, y + 3, 6, 2, "56638a"); on.lit(x + 3, y + 2, 3, 1, "56638a"); for (const wheel of [1, 3, 5, 7]) on.lit(x + wheel, y + 5, 1, 1, "0d0f1a"); };
    drawing(122, 79); if (has("isLast")) { on.lit(127, 75, 2, 3, "875638"); on.lit(129, 76, 3, 3, "c08656"); }
    if (has("robbed") && has("n2")) on.lit(134, 106, 3, 1, "ffd98a");
  },
  3: (on, has) => {
    if (has("nellTold")) { if (has("isLast")) { on.box(410, 112, 2, 18, 1.1); on.box(413, 112, 2, 18, 0.8); on.box(409, 116, 5, 4, 1.8); } else { on.box(410, 113, 2, 17, 1.1); on.box(413, 113, 2, 17, 0.8); } return; }
    on.box(404, 116, 1, 14, 1.1); on.box(413, 104, 1, 26, 1.1); on.box(404, 116, 10, 2, 0.8, "paint"); on.box(413, 104, 2, 11, 0.8, "paint"); on.box(418, 125, 4, 5, 0.9); on.lit(418, 127, 4, 2, "cc7a30");
  },
  4: () => {},
  5: (on, _, isThere) => { if (isThere) { on.lit(278, 77, 3, 4, "fff3cf"); on.lit(293, 80, 4, 3, "ffd98a"); } },
  6: (on, has) => { for (let step = 0; step < 9; step += 1) on.lit(400 + step * (has("veraUp") ? 5 : 1.6), 133 + (step % 2) * 2, 2, 1, "0d0f1a"); },
  7: (on, has, isThere) => { if (isThere) on.lit(100, 77, 5, 4, (_, y) => (y === 78 ? "56638a" : "fff3cf")); },
};
const PLACES = { cutler: [[2, 132], [1, 356]], basin: [[4, 112], [3, 392]], approach: [[7, 96], [5, 288], [6, 420]] };
const CABINETS = { cutler: 232, basin: 212, approach: 196 };

/** Paints one. `calls` is how many lamps the cabinet has lit, and `tonight` is how many boxes are in the van. */
export const street = (name, { has, calls = 0, tonight = 0 }) => {
  const on = canvas(), lights = [];
  STREETS[name](on, has, lights);
  on.ground();
  lights.push(on.van(1, tonight));
  for (const [id, x] of PLACES[name]) {
    const isThere = has(`box${id}`);
    on.front(true);
    if (isThere) lights.push(on.phone(x, id)); else on.gone(x);
    LEFT[id](on, has, isThere);
    on.front(false);
  }
  on.front(true);
  on.cabinet(CABINETS[name], calls);
  return on.light(lights);
};
