// Everybody who walks. A figure stands on 0, 0 and faces right, and is about 35 high.

import { at, box, disc, group, line, mix, move, path, svg } from "./draw.js";

export const PIA = {
  tall: 32, wide: 3.5, coat: "#efb52a", trim: "#2f8f8a", skin: "#b8785a", hair: "#ece6d8", legs: "#6d4b52", shoes: "#2a1f24",
  stride: 4.4, leg: 2.3, hem: 0.24, stoop: 1.6, bag: "#97304a", isPia: true,
};
export const GUARDS = [
  { tall: 40, wide: 3.6, belly: 0.6, coat: "#3d5488", skin: "#e0a98a", hair: "#3b2a24", beard: "#3b2a24", legs: "#26304e", shoes: "#14161f", stride: 5.6, leg: 2.9, hem: 0.44, stoop: 0.6 },
  { tall: 34, wide: 4.6, belly: 3.4, coat: "#3d5488", skin: "#8a5a42", hair: "#1c1716", legs: "#26304e", shoes: "#14161f", stride: 4.4, leg: 3.3, hem: 0.42, stoop: 0 },
  { tall: 37, wide: 3.5, belly: 0.9, coat: "#3d5488", skin: "#f0c3a4", hair: "#c4622d", beard: "#c4622d", legs: "#26304e", shoes: "#14161f", stride: 5, leg: 2.8, hem: 0.44, stoop: 1.2 },
];
/** The men who come to the player's own building. */
export const SEARCHERS = GUARDS.map((look) => ({ ...look, coat: "#8a6a48", legs: "#4a3a30", isHatted: true }));
export const YOU = {
  tall: 37, wide: 3.4, coat: "#5f8f7d", trim: "#e9e3cc", skin: "#d59c7c", hair: "#4a2f2a", legs: "#38405a", shoes: "#d8d2bc",
  stride: 5, leg: 2.7, hem: 0.42, stoop: 0.4, isYou: true,
};

/** Where a knee or an elbow is, between two ends. */
const joint = (ax, ay, bx, by, length, side) => {
  const [dx, dy] = [bx - ax, by - ay], far = Math.max(0.01, Math.hypot(dx, dy)), half = Math.min(far / 2, length);
  const out = Math.sqrt(Math.max(0, length * length - half * half)) * side;
  return [ax + dx / 2 + (dy / far) * out, ay + dy / 2 - (dx / far) * out];
};
const limb = (is, ax, ay, bx, by, length, side) => {
  const [mx, my] = joint(ax, ay, bx, by, length, side);
  move(is, { d: `M${at(ax, ay)}L${at(mx, my)}L${at(bx, by)}` });
};

export const figure = (look) => {
  const { tall, wide, skin, hair, coat } = look, dark = mix(coat, "#101018", 0.28), light = mix(coat, "#ffffff", 0.22);
  const far = mix(look.legs, "#000000", 0.25);
  const backLeg = line("", far, look.leg), frontLeg = line("", look.legs, look.leg);
  const shoe = "M-1.8 0v-1.9q1.6-.7 2.6 .2q2 .3 2.6 1.7z";
  const backShoe = path(shoe, mix(look.shoes, "#000000", 0.3)), frontShoe = path(shoe, look.shoes);
  const backArm = line("", dark, 2.5), frontArm = line("", mix(coat, "#101018", 0.14), 2.6);
  const backHand = disc(0, 0, 1.35, mix(skin, "#000000", 0.2)), frontHand = disc(0, 0, 1.4, skin);
  const body = path("", coat), shade = path("", dark), rim = line("", light, 0.7);
  const held = group({}), extra = group({});

  if (look.isPia) {
    held.append(line("M-1.6 0q1.6-3 3.2 0", mix(look.bag, "#000000", 0.3), 0.8), path("M-4 0h8l.8 6.2h-9.6z", look.bag), box(-1, 1.1, 2, 1.4, "#efd9a0"));
    extra.append(path("M-3 1.2Q0 3.4 3.4 1.4L3 -1.2L-2.6 -1.4z", look.trim), path("M2.4 .8l2.6 3.6l-2.8-.6z", mix(look.trim, "#000000", 0.2)));
  } else if (!look.isYou) {
    held.append(box(-1, -1.1, 5, 2.2, "#22242c", { rx: 0.5 }), path("M3.6-1.7h1.8v3.4H3.6z", "#d8d2bc"));
  }
  const face = group({},
    path("M3.6 -.6q2.3 1 .5 2.1z", skin),
    ...(look.isPia ? [disc(2.5, -0.6, 1.6, "none", { stroke: "#2a1f24", "stroke-width": 0.6 }), disc(2.6, -0.5, 0.55, "#2a1f24"), line("M.9 -.8L-2.6 -1.2", "#2a1f24", 0.5)] : [disc(2.4, -0.7, 0.65, "#1a1518")]),
    ...(look.beard ? [path("M1 1.2q2.4-1 3.9 .3q-.5 1.3-3.9 .9z", look.beard)] : []));
  const mouth = line("M1.8 2.6h1.5", mix(skin, "#400000", 0.5), 0.6);
  const topping = look.isPia
    ? [disc(-4.4, -2.6, 2.5, hair), path("M-4.4 1.4Q-5.4 -4.9 .5 -4.9Q3.6 -4.7 3.8 -2.4Q.8 -3.1 -.6 -1Q-1.4 1.6 -2.8 2.6z", hair), line("M-5.6 -4l2.6 2.6", look.trim, 0.8)]
    : look.isYou
      ? [path("M-4.5 .8Q-5.4 -5.4 .6 -5.4Q4.4 -5.4 4.2 -2Q1 -3.4 -1 -1.4Q-2 .8 -3.6 2z", hair), line("M-4.4 -1.4Q-1.4 -7.4 3 -4.6", "#22242c", 1.1), disc(-1.2, 0, 1.7, "#22242c")]
      : look.isHatted
        ? [path("M-4.4 .8q-.5-3 .3-4h7.6l.2 1.2q-4 0-5.6 3z", hair), path("M-6 -2.4h12.4l-1.2 1h-10.4zM-3.9 -2.4l.6-4.4q3.6-1.2 7 0l.5 4.4z", "#5a4433"), box(-3.9, -3.6, 8, 1.1, "#2f2520")]
        : [path("M-4.4 .8q-.5-3 .3-4h7.6l.2 1.2q-4 0-5.6 3z", hair), path("M-4.8 -2.3q-.6-3.8 2.2-4.4q3.6-.8 6.6 .4q1.2 1.4 .6 4z", "#26304e"), path("M2.4 -2.9h2.6q2 .2 2.4 1.3h-5z", "#14161f"), disc(1.6, -4.4, 0.9, "#e9c86a")];
  const back = path("M-4.4 2.2q-.8-5 1-6.2h6.8q1.8 1.2 1 6.2q-4.4 1.6-8.8 0z", hair);
  const head = group({}, disc(0, 0, 4.3, skin), face, mouth, back, ...topping);
  const all = group({}, backArm, backHand, backLeg, backShoe, frontLeg, frontShoe, body, shade, rim, extra, head, held, frontArm, frontHand);
  const placed = group({}, all);

  /**
   * `far` is how far they have walked, which is what moves their legs. `does` is what they're up to, `tick` the time, and
   * `isAway` whether they've turned their back.
   */
  const draw = ({ far: walked = 0, way = 1, does = "stand", tick = 0, isCalm = false, isAway = false }) => {
    const isLow = does === "pick", turn = (walked / (2 * look.stride)) * Math.PI, still = isCalm ? 0 : 1;
    const isWalking = does === "walk" || does === "stairs";
    const bob = isWalking ? -Math.abs(Math.cos(turn)) * 0.9 : 0;
    const hip = [isLow ? -1.5 : 0, -tall * (isLow ? 0.27 : 0.45) + bob];
    const lean = look.stoop + (isLow ? 2.6 : 0) + (does === "work" ? 1.6 : 0) + (isWalking ? 0.5 : 0);
    const neck = [hip[0] + lean, hip[1] - tall * 0.35], face0 = [neck[0] + look.stoop * 0.55 + (isLow ? 0.9 : 0), neck[1] - 4.5 + (isLow ? 0.8 : 0)];
    const tap = does === "held" && still && tick % 60 < 14 ? 1.3 : 0;
    const feet = isWalking
      ? [[-Math.sin(turn) * look.stride, -Math.max(0, -Math.cos(turn)) * 2.6], [Math.sin(turn) * look.stride, -Math.max(0, Math.cos(turn)) * 2.6]]
      : isLow ? [[-7, 0], [4, 0]] : [[-1.9, 0], [1.9, 0]];
    [[backLeg, backShoe], [frontLeg, frontShoe]].forEach(([leg, foot], which) => {
      const [x, y] = feet[which];
      limb(leg, hip[0] + (which ? 0.5 : -0.5), hip[1], x, y - 1.4, tall * 0.219, 1);
      move(foot, { transform: `translate(${at(x, y)})${which && tap ? " rotate(-16)" : ""}` });
    });

    const hem = -tall * look.hem + bob + (isLow ? 3.4 : 0), swing = isWalking ? Math.sin(turn * 2) * 0.7 : 0;
    const flare = look.isPia ? 2.5 : 0.2, belly = look.belly ?? 0;
    const [nx, ny] = neck, [hx] = hip;
    move(body, { d: `M${at(nx - wide * 0.8, ny)}Q${at(nx - wide - 1.4, ny + 6, hx - wide - flare + swing, hem)}Q${at(hx, hem + 1, hx + wide + flare + swing * 0.5, hem)}Q${at(hx + wide + 0.6 + belly, (ny + hem) / 2 + 2, nx + wide * 0.85, ny + 0.4)}Q${at(nx, ny - 1.8, nx - wide * 0.8, ny)}z` });
    move(shade, { d: `M${at(nx - wide * 0.8, ny)}Q${at(nx - wide - 1.4, ny + 6, hx - wide - flare + swing, hem)}L${at(hx - wide * 0.35 + swing, hem + 0.5)}Q${at(nx - wide * 0.5, ny + 8, nx - wide * 0.1, ny - 0.8)}z` });
    move(rim, { d: `M${at(nx + wide * 0.75, ny + 2.4)}Q${at(hx + wide + 0.2 + belly, (ny + hem) / 2 + 2, hx + wide + flare * 0.7 + swing * 0.5, hem - 1)}` });
    move(extra, { transform: `translate(${at(nx, ny)})` });

    const beat = still * Math.sin(tick / 7), quick = still * Math.sin(tick / 2.6), reach = tall * 0.19;
    let front, rear, isDown = true;
    if (does === "walk" || does === "stairs") {
      front = [nx - Math.sin(turn) * 3.6 + 1, ny + tall * 0.33];
      rear = [nx + Math.sin(turn) * 3.6, ny + tall * 0.33];
    } else if (does === "pick") {
      front = [nx + 6.4, ny + 3.6 + quick * 0.5]; rear = [nx + 6.2, ny + 5.2 - quick * 0.5]; isDown = false;
    } else if (does === "work") {
      front = [nx + 6 + quick * 0.6, ny + 5 + beat]; rear = [nx + 5 - quick * 0.6, ny + 6 - beat]; isDown = false;
    } else if (does === "talk") {
      front = [nx + 5.2 + beat * 1.3, ny - 1.4 - Math.abs(beat)]; rear = [nx - 1, ny + tall * 0.3];
    } else if (does === "phone") {
      front = [face0[0] - 0.4, face0[1] + 1.6]; rear = [nx - 3.4, ny + tall * 0.24];
    } else if (does === "type") {
      front = [nx + 6.4, ny + 6 + (tick % 34 < 6 ? 1.6 : 0)]; rear = [nx + 5, ny + 6.4 + (tick % 47 < 6 ? 1.6 : 0)]; isDown = false;
    } else if (does === "held" && look.isPia) {
      front = [nx + 0.6, ny + tall * 0.2]; rear = [nx - 1, ny + tall * 0.32];
    } else { front = [nx + 1.4, ny + tall * 0.33]; rear = [nx - 1.4, ny + tall * 0.33]; }
    if (!look.isPia && !look.isYou && ["walk", "stand"].includes(does)) front = [nx + 5, ny + tall * 0.2 + (isWalking ? bob : 0)];
    limb(frontArm, nx + 0.4, ny + 1.6, front[0], front[1], reach, does === "held" ? 1 : -1);
    limb(backArm, nx - 0.6, ny + 1.8, rear[0], rear[1], reach, -1);
    move(frontHand, { cx: at(front[0]), cy: at(front[1]) });
    move(backHand, { cx: at(rear[0]), cy: at(rear[1]) });

    const sway = isWalking ? -Math.sin(turn) * 9 : 0;
    if (look.isPia) move(held, { transform: isDown ? `translate(${at(rear[0], rear[1] + 1.4)}) rotate(${at(sway)})` : `translate(${at(isLow ? -9 : -7, -6.4)})` });
    else if (!look.isYou) move(held, { transform: `translate(${at(front[0], front[1])})`, opacity: ["walk", "stand"].includes(does) ? 1 : 0 });
    const nod = does === "talk" || does === "phone" ? beat * 4 : 0;
    move(head, { transform: `translate(${at(face0[0], face0[1])}) rotate(${at(nod + (isLow ? 14 : 0))})` });
    move(back, { opacity: isAway ? 1 : 0 });
    move(face, { opacity: isAway ? 0 : 1 });
    move(mouth, { opacity: isAway ? 0 : 1, d: does === "talk" && still && tick % 16 < 8 ? "M1.8 2.5h1.5v.7h-1.5z" : "M1.8 2.6h1.5" });
    move(all, { transform: `scale(${way} 1)` });
  };
  draw({});
  return { is: placed, draw, high: tall + 2 };
};

/** What marks somebody who has noticed something. */
export const mark = () => {
  const plate = path("M-4.4-12.6h8.8v9.4h-2.8L0 0l-1.6-3.2h-2.8z", "#e5382b"), text = svg("text", { x: 0, y: -5.4, class: "sign", fill: "#fff6e0", "text-anchor": "middle", "font-size": 9 });
  const is = group({ opacity: 0 }, plate, text);
  return {
    is,
    draw(says, colour) { move(is, { opacity: says ? 1 : 0 }); if (says) { move(plate, { fill: colour }); if (text.textContent !== says) text.textContent = says; } },
  };
};
