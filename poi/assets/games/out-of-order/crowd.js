// Who is about, where they stand and what else is moving, for each street on each night.

import { at } from "./light.js";
import { cab, cast, wren } from "./people.js";
import { FIGHT } from "./play.js";
import { PHONES } from "./script.js";

const [WHITE, PALE, GREY, SLATE, DIM, NIGHT] = ["fff3cf", "ffd98a", "93a1c4", "56638a", "2e3754", "1a2034"].map((name) => at[name]);
const breath = (time, whose) => (Math.sin(time / 38 + whose * 2.1) > 0.35 ? 1 : 0);

/** Everybody but Wren, for `scene().draw`. */
export const crowd = ({ s, has }, time) => {
  const all = [], is = (names) => names.split(" ").every(has);
  const put = (who, x, more = {}, { y = 134, isBack = false, ...rest } = {}) => all.push({ pixels: cast[who]({ breath: breath(time, all.length), ...more }), x, y, isBack, ...rest });
  if (s.street === "cutler") {
    put("mags", 176, {}, { y: 142, room: [0.5, 0.5, 0], clip: [110, 90, 82, 26] });
    put("dolores", 318, {}, { y: 142, room: [1, 0, 0.1], clip: [266, 85, 74, 33] });
    if (!s.isLast && is("!lenVera !lenCaller")) {
      if (is("n3 box1")) put("len", 382, { pose: "sit" }, { isBack: true });
      else put("len", 374, { pose: has("box1") ? "phone" : "stand" }, { isBack: true });
    }
    if (!s.isLast && (is("n1 !lockDone") || is("n2 !robbed"))) put("sunny", 152, { pose: "stand" }, { isBack: true });
    if (is("n1 !lockDone") || is("n2") || is("n3 robbed")) all.push({ pixels: cab(!has("robbed")), x: 176, y: 148 });
  }
  if (s.street === "basin") {
    const { show } = s, isShown = show && show !== "drive";
    if (!s.isLast && has("!mended") && (has("!n3") || has("box4")) && show !== "rung4") {
      if (has("noBo")) put("kit", 154, { pose: "sit" }, { isBack: true }); else put("kit", 131, { pose: has("box4") ? "phone" : "stand" }, { isBack: true });
    }
    if (!s.isLast && is("!n1 !nellTold")) put("nell", 408, { pose: "sit" }, { isBack: true });
    if (show === "rung3") put("nell", 408, { pose: "phone" }, { isBack: true });
    const close = s.fight ? 1 - s.fight / FIGHT : 0;
    const men = s.fight ? close * 58 : { warned: 30, robbed: null, recorded: null, rung3: -16, rung4: -6, grinder: -20 }[show];
    if (men !== undefined && men !== null) ["first", "second", "third"].forEach((who, index) => put(who, 262 + index * 14 + men, {}, { y: 133 + (index % 2), isBack: !s.fight && show !== "warned" }));
    if (s.fight || (isShown && show !== "warned")) {
      all.push({ pixels: cab(show !== "robbed"), x: 360, y: 148 });
      if (show === "robbed") put("sunny", 338, { pose: "sit" }, { y: 145 }); else put("sunny", 344, { pose: "stand" }, { y: 135, isBack: Boolean(s.fight) });
      if (show === "rung4") put("kit", 330, { pose: "stand" }, { y: 135 });
    }
  }
  if (s.street === "approach") {
    const queue = s.night === 1 ? ["martin", "nurse", "granny"] : s.night === 2 ? [has("robbed") ? "strapped" : "suit", "anorak", "nurse", "granny"] : ["suit", "granny", "anorak", "martin", "nurse", "gil"];
    queue.forEach((who, index) => put(who, 306 + index * 13, index || !has("box5") ? { pose: "stand" } : {}, { y: 134 - (index % 2), isBack: true }));
    put("gil", 256, {}, { y: 141, room: [1, 0, 0.1], clip: [242, 83, 104, 42] });
    if (!s.isLast && has("!veraUp")) put("ray", 404, { pose: has("box6") ? "phone" : "stand" });
  }
  return all;
};

/** Wren, by what she is doing. `walked` is how far she has come, in pixels. */
export const her = ({ s }, { time, walked, x, isOnPhone, isWalking }) => {
  const box = PHONES[s.at], isLow = Boolean(box) && (s.bolts > 0 || s.turning > 0) && !isOnPhone && !s.ringing, isCarrying = Boolean(s.carries), slow = breath(time, 9);
  const pixels = isOnPhone ? wren.phone({ breath: slow })
    : isLow ? wren.crouch({ turn: (s.turning % 21) / 21 })
      : isWalking ? wren.walk({ step: Math.floor(walked / 4) % 8, hasBox: !isCarrying, isCarrying })
        : wren.stand({ breath: slow, hasBox: !isCarrying, isCarrying });
  return { pixels, x, y: 137, isBack: s.faces < 0 };
};

/** What moves without being anybody. `drop` puts one pixel down. */
export const behind = ({ s, has }, { time, drop }) => {
  if (s.street === "cutler") {
    // Four driers, and two of them with something in.
    for (const [x, fast] of [[268, 0.09], [330, 0.075]]) for (let one = 0; one < 5; one += 1) {
      const turn = time * fast + one * 0.7, away = 1.6 + (one % 2) * 1.2;
      drop(x + 5 + Math.cos(turn) * away, 96 + Math.sin(turn) * away, one % 2 ? WHITE : GREY);
    }
  }
  if (s.street === "basin") {
    // A train goes over now and then, with the lights on and hardly anybody in it.
    const along = (time + 900) % 2600, front = 176 + along * 1.6;
    if (along < 420) for (let x = 176; x < 352; x += 1) {
      const from = front - x;
      if (from < 0 || from > 250) continue;
      const seat = from % 84, isGap = seat < 2, isWindow = seat > 8 && seat < 78 && from % 9 > 1;
      for (let y = 36; y < 46; y += 1) if (!isGap) drop(x, y, y === 36 ? SLATE : y > 38 && y < 43 && isWindow ? ((from * 7) % 5 < 1 ? PALE : WHITE) : y === 45 ? NIGHT : DIM);
    }
    if (!(has("nellTold") && has("n3"))) for (let puff = 0; puff < 9; puff += 1) {
      const age = (time / 3 + puff * 13) % 117, x = 447 + age * 0.16 + Math.sin(age / 9 + puff) * 2, y = 83 - age * 0.34;
      if (age < 100) for (let bit = 0; bit < 1 + age / 28; bit += 1) drop(x + bit, y - (bit % 2), age < 40 ? SLATE : DIM);
    }
  }
};

/** A phone that is ringing. Two short bursts and a long gap, as they do here. */
export const RING = 180;
export const isLoud = (since) => { const beat = since % RING; return beat < 24 || (beat >= 36 && beat < 60); };
export const arcs = ({ x, since, drop }) => {
  if (!isLoud(since)) return;
  for (const side of [-1, 1]) for (const [away, tall] of [[19, 5], [23, 8]]) for (let y = -tall; y <= tall; y += 1) drop(x + side * (away - (y * y) / (tall * 3)), 88 + y, away === 19 ? at.a9e6dc : at["5dbbb2"]);
};
/** How far each bolt has come, over the box. */
export const bolts = ({ x, y, s, long, drop }) => {
  const box = (left, top, wide, high, colour) => { for (let b = 0; b < high; b += 1) for (let a = 0; a < wide; a += 1) drop(left + a, top + b, colour); };
  box(x - 29, y - 8, 59, 17, 0); box(x - 28, y - 7, 57, 15, at["141828"]);
  for (let one = 0; one < 4; one += 1) {
    const cx = x - 21 + one * 14, isOut = one < s.bolts, isNow = one === s.bolts, turn = isNow ? (s.turning / long) * Math.PI * 4 : one;
    for (let b = -5; b <= 5; b += 1) for (let a = -5; a <= 5; a += 1) {
      const away = Math.hypot(a, b);
      if (isOut ? away < 3.4 : away < 5.3) drop(cx + a, y + b, isOut ? 0 : away > 4.2 ? at["3a4560"] : isNow && s.turning ? at.ffd98a : GREY);
    }
    if (!isOut) for (let along = -3; along <= 3; along += 1) drop(cx + Math.cos(turn) * along, y + Math.sin(turn) * along, 0);
  }
  if (s.bolts === 4) {
    const cut = s.turning / long;
    box(x - 22, y - 1, 44, 3, at["1f5e5e"]); box(x - 22, y - 1, 44, 1, at["2f8f8a"]); box(x - 1, y - 1, 3, Math.round(cut * 3), 0);
    if (s.turning) for (let spark = 0; spark < 7; spark += 1) { const age = (s.turning * 1.3 + spark * 5) % 14; drop(x + (spark - 3) * age * 0.35, y - 1 + age * (0.2 + (spark % 3) * 0.12), age < 6 ? WHITE : at.f2a03d); }
  }
};
