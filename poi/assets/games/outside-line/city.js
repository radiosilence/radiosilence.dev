// The city's machines, on their roofs a telephone wire, and on the wire whatever is travelling along it.

import { at, box, disc, group, line, mix, move, path, svg } from "./draw.js";

const INK = "#141724";
const rows = (many, make) => Array.from({ length: many }, (_, one) => make(one));
const body = (x, y, w, h, colour) => [box(x, y, w, h, colour), box(x, y, w * 0.16, h, mix(colour, "#000000", 0.24))];

/** Each stands on 0, 0. `top` is where the wire is tied, and `panes` are the windows that say what the machine knows. */
const BUILDINGS = {
  you: (pane) => ({ top: [0, -62], is: [
    ...body(-24, -52, 48, 52, "#a5533f"), box(-26, -55, 52, 4, "#7d3a30"), box(8, -66, 9, 12, "#a5533f"), box(6.500, -68, 12, 3, "#7d3a30"), line("M0-55v-8", INK, 1.600),
    ...rows(6, (one) => (one === 1 ? pane(-3 + 6 - 8, -46, 14, 12) : box([-18, 0, 11][one % 3], one < 3 ? -46 : -26, 8, 10, "#2c2438"))), box(-5, -13, 10, 13, "#2c2438"),
    path("M-1.500-34v-4.500q0-3 3-3t3 3v4.500z", INK), disc(1.500, -42, 1.800, INK),
  ] }),
  dentist: (pane) => ({ top: [0, -66], is: [
    ...body(-19, -50, 38, 50, "#d9cdb4"), path("M-22-50L0-64L22-50z", "#7a4a5a"), pane(-13, -42, 10, 12), pane(3, -42, 10, 12), pane(3, -22, 10, 10), box(-12, -20, 11, 20, "#7a4a5a"),
    line("M19-40h7", INK, 1.400), path("M22-37q-3.500-6 1.500-6.500 2 .8 4 0 5 .5 1.500 6.500-.5 6-2 7.500-1.500 0-1.500-4-.2-1.500-1-1.500t-1 1.500q0 4-1.500 4-1.500-1.500-2-7.500z", "#fffaf0"),
  ] }),
  library: (pane) => ({ top: [0, -61], is: [
    box(-31, -5, 62, 5, "#b5a583"), box(-28, -38, 56, 33, "#8f8265"), ...rows(4, (one) => pane(-20.500 + one * 11.200, -33, 7, 22)), ...rows(5, (one) => box(-28 + one * 12.700, -38, 5, 33, "#d5c4a0")),
    box(-31, -43, 62, 6, "#d5c4a0"), path("M-31-43L0-59L31-43z", "#e3d4b2"), path("M-7-46.500q3.500-3 7 0 3.500-3 7 0v-4.500q-3.500-3-7 0-3.500-3-7 0z", "#7a5a3c"),
  ] }),
  carpark: (pane) => ({ top: [22, -62], is: [
    ...rows(4, (floor) => group({}, box(-30, -13 - floor * 13, 60, 4, "#aab0b4"), pane(-28, -9 - floor * 13, 56, 9), box(-30, -2 - floor * 13, 60, 2.500, "#7d858c"),
      ...rows(3, (one) => ((one + floor) % 3 === 2 && floor < 3 ? "" : path(`M${-24 + one * 18} ${-2 - floor * 13}v-3.500l2.500-.5 2-2.500h5l2.500 3v3.500z`, ["#c4503f", "#2f6b7d", "#d8d2bc", "#5a4a78"][(one * 2 + floor) % 4]))))),
    ...rows(4, (one) => box(-30 + one * 19, -56, 3, 56, "#c9cfd2")), box(-30, -57, 60, 4, "#c9cfd2"), box(-24, -72, 15, 15, "#2f5fa8", { rx: 1.500 }), svg("text", { x: -16.500, y: -60.500, class: "sign", "font-size": 12, "text-anchor": "middle", fill: "#fffaf0" }, "P"), line("M22-57v-5", INK, 1.600),
  ] }),
  bowling: (pane) => ({ top: [-20, -43], is: [
    ...body(-34, -30, 68, 30, "#4d7f86"), box(-36, -34, 72, 5, "#e0703c"), ...rows(4, (one) => pane(-28 + one * 15, -23, 11, 9)), box(-6, -12, 12, 12, INK), line("M-20-34v-9", INK, 1.600),
    path("M10-34q-5-9-1-17 1.500-3 .5-7-.5-5 4-5t4 5q-1 4 .5 7 4 8-1 17z", "#fffaf0"), line("M9.700-53h7.800M9.500-50.600h8.400", "#c4503f", 1.500), disc(24, -38.500, 5, "#2b2a50"), ...[[22.500, -40], [25.200, -40.500], [24, -37.800]].map(([x, y]) => disc(x, y, 0.8, "#8a88c0")),
  ] }),
  aquarium: (pane) => ({ top: [0, -63], is: [
    path("M-32 0v-26q0-30 32-30t32 30V0z", "#3f6f8a"), path("M-32 0v-26q0-14 9-22-3 9-3 20V0z", "#2c5268"), pane(-20, -41, 40, 24, 9),
    path("M-9-29q6-6 13-1l5-3.500v8.500l-5-3q-7 5-13-1z", "#e0703c"), disc(-5, -30, 0.9, INK), line("M13-20q-2-5 0-8t0-7M-15-19q2-4 0-7t0-6", "#2f8f6f", 1.500), disc(-12, -35, 1, "#fffaf0", { opacity: 0.7 }), disc(-10, -38, 0.7, "#fffaf0", { opacity: 0.7 }),
    box(-6, -13, 12, 13, INK), line("M0-56v-7", INK, 1.600),
  ] }),
  school: (pane) => ({ top: [0, -73], is: [
    ...body(-32, -30, 64, 30, "#b5684a"), path("M-34-30h68l-6-9h-56z", "#5b4a50"), box(-9, -56, 18, 56, "#c97b58"), path("M-11-56L0-71L11-56z", "#5b4a50"), disc(0, -47, 5.500, "#fffaf0"), line("M0-47v-3.500M0-47l2.500 1.500", INK, 1),
    ...rows(4, (one) => pane([-27, -17, 13, 23][one] - (one > 1 ? 1 : 0), -23, 7, 12)), pane(-4, -36, 8, 9), path("M-4 0v-11q4-5 8 0V0z", INK),
  ] }),
  golf: (pane) => ({ top: [-14, -57], is: [
    path("M-38 0q8-9 24-7t30-3 24 10z", "#3f7a55"), ...body(-28, -32, 48, 28, "#efe7d2"), path("M-33-32L-4-52L25-32z", "#4a5a78"), ...rows(3, (one) => pane(-23 + one * 14.500, -25, 9, 12)), box(-31, -7, 54, 2, "#c9bfa4"), line("M30-5v-34", INK, 1.200), path("M30-39l12 4.500-12 4.500z", "#c4503f"), line("M-14-46v-11", INK, 1.600),
  ] }),
};
/** The building that a job is in, made small. */
const small = ({ look, floors }) => (pane) => {
  const high = 18 + floors * 13, wide = 58;
  const roof = { gable: `M-33 ${-high}L-24 ${-high - 13}H24L33 ${-high}z`, mansard: `M-31 ${-high}L-26 ${-high - 12}H26L31 ${-high}z`, pediment: `M-32 ${-high}L0 ${-high - 14}L32 ${-high}z`, flat: `M-31 ${-high}v-5h62v5z`, saw: `M-30 ${-high}v-12l20 12v-12l20 12v-12l20 12z`, chimneys: `M-31 ${-high}v-4h8v-8h8v8h22v-8h8v8h16v4z` }[look.kind];
  return { top: [0, -high - 20], is: [
    line(`M0 ${-high - 4}v-16`, INK, 1.600), ...body(-wide / 2, -high, wide, high, look.body), path(roof, look.roof),
    ...rows(floors, (floor) => rows(4, (one) => pane(-23 + one * 13, -high + 6 + floor * 13, 8, 8))).flat(), box(-5, -11, 10, 11, INK),
  ] };
};

const PANES = { dark: "#26304a", knows: "#ffdf9a", read: "#e5382b", lit: "#ffdf9a" };
export const building = (id, job) => {
  const panes = [], pane = (x, y, w, h, rx = 0) => { const one = box(x, y, w, h, PANES.dark, { rx }); panes.push(one); return one; };
  const { top, is } = (BUILDINGS[id] ?? small(job))(pane);
  let was;
  return {
    is: group({}, ...is.filter(Boolean)), top,
    says(what) { if (what !== was) panes.forEach((one) => move(one, { fill: PANES[what] })); was = what; },
  };
};

/** A wire from roof to roof. `at(2.5)` is half of the way from the third to the fourth. */
export const wire = (ends, sag) => {
  const place = (where) => {
    const one = Math.min(Math.max(0, Math.floor(where)), ends.length - 2), share = Math.min(1, Math.max(0, where - one)), [a, b] = [ends[one], ends[one + 1]];
    return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share + Math.sin(share * Math.PI) * sag];
  };
  const draw = (from, to) => {
    const all = [];
    for (let where = from; where < to; where += 1 / 14) all.push(place(where));
    all.push(place(to));
    return all.map((one, many) => `${many ? "L" : "M"}${at(...one)}`).join("");
  };
  return { at: place, draw, last: ends.length - 1 };
};

/** Hills of dark roofs along the bottom of the view, so that the city doesn't stop between the machines. */
export const roofs = (wide, foot, colour, seed, high) => {
  let d = `M0 ${foot}`, x = 0, one = seed;
  while (x < wide) {
    one = (one * 16807 + 7) % 2147483647;
    const w = 26 + (one % 40), h = high * (0.4 + ((one >> 5) % 60) / 100);
    d += (one >> 9) % 3 ? `V${at(foot - h)}h${w}` : `V${at(foot - h * 0.8)}l${w / 2} ${at(-w * 0.35)}l${w / 2} ${at(w * 0.35)}`;
    x += w;
  }
  return path(`${d}V${foot}z`, colour);
};

/** The man who comes along the wire, a hand at a time. */
export const tracer = () => {
  const [left, right] = [line("", "#8a6a48", 2.300), line("", "#a07c55", 2.300)], legs = line("", "#4a3a30", 2.600);
  const lamp = path("M-8-1L-46-9V11z", "#e5382b", { opacity: 0.28 });
  const is = group({ opacity: 0 }, lamp, left, legs, path("M-3.600 7q3.800-2 7.400 0l.8 11q-4.500 1.600-9 0z", "#8a6a48"), disc(-0.8, 4, 3.900, "#e0a98a"), path("M-6.500 2.200h11.500l-1-1h-1l-.6-4.200q-3-1-6 0l-.5 4.200h-1.600z", "#5a4433"), disc(-5.400, 1, 1.500, "#ff6a5c"), path("M-4.500 5.300q-1.500 .5-2.500 1.500 2 .5 3.500-.2z", "#3b2a24"), right);
  return {
    is,
    draw(x, y, far, isHere) {
      if (!isHere) { move(is, { opacity: 0 }); return; }
      const swing = Math.sin(far * 34), reach = 3.500 + swing * 3.500;
      move(is, { opacity: 1, transform: `translate(${at(x, y)})` });
      move(left, { d: `M-2.500 8L${at(-reach - 1.500, 4)}L${at(-reach, 0)}` });
      move(right, { d: `M2.500 8L${at(6 - reach, 4)}L${at(5.500 - reach, 0)}` });
      move(legs, { d: `M-1.500 17L${at(-3 + swing * 2, 23)}L${at(-1 + swing * 3, 28)}M1.500 17L${at(3 + swing * 2, 23)}L${at(6 + swing * 2, 27)}` });
    },
  };
};
