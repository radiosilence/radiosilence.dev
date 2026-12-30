// What is said between one floor and the next, and the three pictures at the end of it.

import { paint } from "./people.js";

/** Before the first floor, and then after each of the nine. What is in quotation marks is the voice on the payphone. */
export const TOLD = [
  ["You are Ida Kessell, and people pay you to fetch other people out of buildings. In the lobby of Corbel House a payphone is ringing. It is for you.",
    "“I’ve borrowed a camera or two on most of the floors. Your gun lets go when I can see that it’s only a knee. Osric Pell is on nine, and he has had nothing but mints since Monday.”"],
  ["“That’s six weeks at a desk for each of them. They’re well insured. This is an insurance company.”"],
  ["“Go round by the loading dock. The lifts write down who is in them. Everything here does, except the payphones. Nobody remembered to cancel those.”"],
  ["“Pell is an auditor. He found that the firm insures itself against fire, against flood, and against being found out. He asked what the third one was for.”"],
  ["“The technicians only put back what you turn. Don’t be cross with them. One of them used to save me a seat at lunch.”",
    "You ask what he means by used to. He says to mind the wet floor."],
  ["“They sold cover on their own fires from that hall. Eleven fires. Pell wrote down the dates, and he wrote them down before some of them had happened.”"],
  ["You ask how he knows so much about every floor. “I can see eight of them,” he says. You say that there are nine. “Yes. I can’t see mine.”"],
  ["“That was the archive. He read the file in there and then put it back on the shelf. He thought that taking it would be stealing.”",
    "You have it under your coat."],
  ["“They are putting out the cameras on nine, one after another. They have worked out that there’s a corner none of them can see. I’d be glad if you found it first.”"],
  ["There is nobody left on nine to ask. One corner of it is still dark, and somebody in there is talking on a telephone."],
];

/** After the ninth. Each has a picture. */
export const ENDING = [
  "Corbel House has thirty-eight cameras on nine floors, and one corner that none of them can see. Osric Pell has been sitting in it since Monday with a telephone, a bag of mints and a wire into the wall.",
  "“I’ve lost you,” he is saying into the telephone. “I can’t see you anywhere.” “No,” you say, behind him. “It’s a good corner.”",
  "You go down by the stairs, and he says sorry on every floor. In the lobby the payphone is ringing again. He looks at it, and you say that it can’t be for him. He’s right here.",
];

const TAU = Math.PI * 2;
const INK = "#070a12";
const W = 640;
const H = 300;

const glow = (c, x, y, r, tone, a) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tone);
  g.addColorStop(1, "transparent");
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = a;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
};
const box = (c, x, y, w, h, tone) => { c.fillStyle = tone; c.fillRect(x, y, w, h); };
const stroke = (c, width, tone, ...points) => {
  c.strokeStyle = tone;
  c.lineWidth = width;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
};
const stand = (c, x, y, size, who, dim = 0) => {
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(4,6,12,.5)";
  c.beginPath();
  c.ellipse(2 * size, 1 * size, 15 * size, 5 * size, 0, 0, TAU);
  c.fill();
  c.scale(size, size);
  if (dim) c.filter = `brightness(${1 - dim})`;
  paint(c, who);
  c.restore();
};

const FLOORS = ["#c9bfa9", "#7a8791", "#9a9a92", "#6b7f92", "#b9ad95", "#7f8a92", "#8a5c3c", "#64798c", "#7c4636"];
const KINDS = ["guard", "enforcer", "tech"];

/** Nine screens, and on each of them a floor that is done with. */
const screens = (c, t, still) => {
  for (let i = 0; i < 9; i += 1) {
    const [x, y] = [46 + (i % 3) * 112, 22 + Math.floor(i / 3) * 70];
    box(c, x - 5, y - 5, 110, 68, INK);
    box(c, x - 3, y - 3, 106, 64, "#2b3440");
    c.save();
    c.beginPath();
    c.rect(x, y, 100, 58);
    c.clip();
    const isNine = i === 8;
    box(c, x, y, 100, 58, FLOORS[i]);
    box(c, x, y, 100, 14, "rgba(10,14,24,.5)");
    c.fillStyle = "rgba(255,222,120,.34)";
    c.beginPath();
    const swing = still ? 0 : Math.sin(t * 0.008 + i) * 12;
    c.moveTo(x + 6, y + 2); c.lineTo(x + 84 + swing, y + 60); c.lineTo(x + 16 + swing, y + 60);
    c.fill();
    for (let k = 0; k < 2 + (i % 2); k += 1) {
      stand(c, x + 24 + k * 27 + (i % 3) * 5, y + 44 + ((i + k) % 2) * 8, 0.62, { kind: KINDS[(i + k * 2) % 3], face: i + k, facing: k % 2 ? 0.4 : 2.7, fell: 60 + t + i * 31 + k * 17, still });
    }
    box(c, x, y, 100, 58, isNine ? "rgba(6,10,20,.46)" : "rgba(20,30,52,.16)");
    for (let r = 0; r < 58; r += 3) box(c, x, y + r, 100, 1, "rgba(6,10,20,.17)");
    c.fillStyle = "#f6e9b0";
    c.font = "800 11px ui-monospace, monospace";
    c.textAlign = "left";
    c.fillText(String(i + 1), x + 5, y + 12);
    c.restore();
  }
};

const corner = (c, t, still, isFound, left, right) => {
  const wide = right - left;
  box(c, left, 0, wide, H, "#0d1220");
  box(c, left, 226, wide, 74, "#151b2b");
  for (let x = -60 - 46 * 12; x < right; x += 46) stroke(c, 1, "#1d2538", x + 50, 226, x, 300);
  box(c, left, 222, wide, 4, "#252e44");
  // Panelling, and pipes that go up through all nine floors.
  for (let x = 408 - 58 * 16; x < right; x += 58) { c.strokeStyle = "#1a2236"; c.lineWidth = 2; c.strokeRect(x, 16, 46, 196); }
  for (const [x, tone] of [[588, "#33405a"], [606, "#28334a"]]) { box(c, x - 7, 0, 14, 224, INK); box(c, x - 5, 0, 10, 224, tone); box(c, x - 4, 0, 2, 224, "#55658a"); }
  screens(c, t, still);
  for (let i = 0; i < 9; i += 1) glow(c, 96 + (i % 3) * 112, 50 + Math.floor(i / 3) * 70, 110, "#ffdc84", 0.1);
  // The desk that nobody is sitting at.
  box(c, 34, 238, 330, 40, INK);
  box(c, 36, 240, 326, 10, "#5f4330");
  box(c, 36, 250, 326, 27, "#38271c");
  for (const x of [70, 200, 300]) { box(c, x, 226, 44, 14, INK); box(c, x + 2, 228, 40, 10, "#39424f"); for (let k = 0; k < 6; k += 1) box(c, x + 5 + k * 6, 231, 3, 3, ["#f3dc4b", "#68e0ff", "#ff6a55"][k % 3]); }
  // A wire out of the wall, to a man in the corner.
  c.strokeStyle = "#2f7fbd";
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(362, 214); c.bezierCurveTo(400, 296, 450, 236, 498, 262);
  c.stroke();
  const talk = still ? 0 : Math.sin(t * 0.06) * 0.05;
  stand(c, 516, 268, 2.5, { kind: "pell", face: 0, facing: 1.9 + talk, isSitting: true, isCalling: true, still, clock: t });
  for (let k = 0; k < 7; k += 1) { c.fillStyle = "#e9f3ef"; c.beginPath(); c.arc(456 + ((k * 23) % 34), 274 + ((k * 11) % 12), 2, 0, TAU); c.fill(); }
  box(c, 446, 262, 13, 14, INK);
  box(c, 447.4, 263.4, 10.2, 11.4, "#3f9a78");
  if (isFound) stand(c, 584, 246, 2.9, { kind: "ida", face: 0, facing: 2.3, still, clock: t, swayX: 0, swayY: 0 });
  // What light there is comes off the screens.
  const dark = c.createLinearGradient(380, 0, 640, 0);
  dark.addColorStop(0, "transparent");
  dark.addColorStop(1, isFound ? "rgba(5,8,18,.34)" : "rgba(5,8,18,.66)");
  c.fillStyle = dark;
  c.fillRect(380, 0, right - 380, H);
};

const lobby = (c, t, still, left, right) => {
  // Morning, through the doors.
  const sky = c.createLinearGradient(0, 0, 0, 226);
  sky.addColorStop(0, "#5b86b8");
  sky.addColorStop(0.6, "#f0b98a");
  sky.addColorStop(1, "#ffe2b0");
  box(c, left, 0, right - left, H, "#4c4638");
  c.fillStyle = sky;
  c.fillRect(206, 16, 268, 210);
  for (let i = 0; i < 13; i += 1) {
    const high = 34 + ((i * 37) % 70);
    box(c, 206 + i * 21, 206 - high, 20, high, i % 2 ? "#8a7f92" : "#a18a90");
    for (let k = 0; k < high / 12 - 1; k += 1) if ((i + k) % 3) box(c, 210 + i * 21 + (k % 2) * 7, 212 - high + k * 11, 4, 5, "#ffe9b8");
  }
  box(c, 206, 206, 268, 20, "#c9b196");
  for (const x of [204, 336, 470]) { box(c, x - 1.6, 10, 9.2, 218, INK); box(c, x, 10, 6, 216, "#a87c33"); box(c, x + 1, 10, 1.6, 216, "#f0cf7c"); }
  for (const y of [10, 118]) box(c, 204, y, 272, y === 10 ? 8 : 4, "#a87c33");
  for (const x of [318, 354]) { box(c, x, 128, 5, 40, INK); box(c, x + 1, 129, 3, 38, "#f0cf7c"); }
  for (const [x, w, first] of [[left, 204 - left, 20 - 62 * 8], [476, right - 476, 496]]) {
    box(c, x, 0, w, 226, "#8d826c");
    box(c, x, 172, w, 54, "#2f5d54");
    box(c, x, 170, w, 3, "#d9ae5d");
    for (let k = first; k < x + w - 10; k += 62) { box(c, k, 0, 13, 226, "#a2967e"); box(c, k + 13, 0, 3, 226, "#5f5747"); }
  }
  box(c, left, 226, right - left, 74, "#7d735f");
  for (let k = -16; k < 24; k += 1) stroke(c, 1.4, "#655c4b", 340 + (k - 4) * 44, 226, 340 + (k - 4) * 110, 300);
  // The light lies the length of the floor, with the door frames across it.
  c.save();
  c.globalAlpha = 0.5;
  c.fillStyle = "#ffdc9c";
  for (const [a, b] of [[212, 336], [344, 468]]) { c.beginPath(); c.moveTo(a, 226); c.lineTo(b, 226); c.lineTo(340 + (b - 340) * 1.95, 300); c.lineTo(340 + (a - 340) * 1.95, 300); c.fill(); }
  c.restore();
  // The telephone, and two people who aren't answering it.
  c.save();
  const ring = !still && t % 120 < 60 ? Math.sin(t * 1.4) * 0.8 : 0;
  c.translate(116 + ring, 236);
  box(c, -8, -44, 16, 46, INK); box(c, -5, -44, 10, 44, "#5b6673");
  c.fillStyle = INK; c.beginPath(); c.roundRect(-34, -140, 68, 98, 14); c.fill();
  c.fillStyle = "#1f6fb0"; c.beginPath(); c.roundRect(-31, -137, 62, 92, 12); c.fill();
  box(c, -24, -112, 48, 56, "#123a5e"); box(c, -31, -128, 62, 12, "#8fd0ff");
  box(c, -8, -106, 27, 42, INK); box(c, -6, -104, 23, 38, "#c3ccd6");
  for (let r = 0; r < 3; r += 1) for (let k = 0; k < 3; k += 1) box(c, -1.4 + k * 6, -90 + r * 7, 3.6, 3.6, "#2b3140");
  box(c, -20, -106, 9, 42, INK); c.fillStyle = INK; c.beginPath(); c.arc(-15.5, -104, 7, 0, TAU); c.arc(-15.5, -66, 7, 0, TAU); c.fill();
  c.restore();
  if (t % 120 < 60 || still) for (const k of [0, 1, 2]) { c.strokeStyle = "#cfeaff"; c.globalAlpha = 0.8 - k * 0.22; c.lineWidth = 2.6; for (const s of [-1, 1]) { c.beginPath(); c.arc(116, 142, 46 + k * 11, s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5); c.stroke(); } c.globalAlpha = 1; }
  const stride = still ? 0.9 : t * 0.075;
  const away = still ? 0.3 : Math.min(1, t / 420);
  const y = 284 - away * 34;
  const size = 2.7 - away * 0.75;
  // Long shadows towards us, since the morning is in front of them.
  for (const x of [322, 322 + 46 * (size / 2.7) + 8]) { c.fillStyle = "rgba(30,22,20,.4)"; c.beginPath(); c.moveTo(x - 9 * size, y); c.lineTo(x + 9 * size, y); c.lineTo(340 + (x - 340) * 1.5 + 20 * size, 300); c.lineTo(340 + (x - 340) * 1.5 - 20 * size, 300); c.fill(); }
  stand(c, 322 + 46 * (size / 2.7) + 8, y + 1, size * 0.96, { kind: "pell", face: 0, facing: -1.45, stride: stride + 0.7, moving: 0.75, still, clock: t });
  stand(c, 322, y, size, { kind: "ida", face: 0, facing: -1.6, stride, moving: 0.75, still, clock: t, swayX: 0, swayY: -1.1 });
  glow(c, 340, 130, 250, "#ffcf8a", 0.32);
};

/** Paints one picture of the ending to fill w by h, `t` steps after it came up. A wider one shows more of the walls. */
export function paintEnding(c, which, w, h, t, still) {
  const scale = h / H;
  const left = Math.min(0, (W - w / scale) / 2);
  const right = W - left;
  c.setTransform(scale, 0, 0, scale, (w - W * scale) / 2, 0);
  c.lineCap = c.lineJoin = "round";
  if (which < 2) corner(c, t, still, which === 1, left, right);
  else lobby(c, t, still, left, right);
}
