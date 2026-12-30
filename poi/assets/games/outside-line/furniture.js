// What stands about in the buildings. Each of these is drawn from the middle of its foot, at 0, 0, in colours made from the
// wall behind it, so that nothing in a room is brighter than whoever is walking through it.

import { box, disc, group, line, mix, path, svg } from "./draw.js";

/** The colours that a room's things are made of. */
export const shades = (wall) => ({
  dark: mix(wall, "#17141f", 0.66), deep: mix(wall, "#17141f", 0.46), mid: mix(wall, "#17141f", 0.3), soft: mix(wall, "#17141f", 0.14),
  pale: mix(wall, "#fff6e0", 0.42), wood: mix(wall, "#6b3b22", 0.62), plank: mix(wall, "#8d5530", 0.6), leaf: mix(wall, "#1f5a44", 0.7), ink: "#1d1a26",
});

const row = (many, make) => Array.from({ length: many }, (_, at) => make(at));
const spines = (x, y, wide, c, from = 0) => {
  const colours = [c.dark, c.soft, c.pale, c.deep, c.wood, c.mid];
  const all = [];
  for (let at = 0, left = x; left < x + wide - 1.6; at += 1) {
    const broad = 1.6 + ((at * 7 + from) % 3) * 0.6, high = 6.4 + ((at * 5 + from) % 4) * 0.7;
    all.push(box(left, y - high, broad - 0.25, high, colours[(at * 3 + from) % 6]));
    left += broad;
  }
  return all;
};

export const FURNITURE = {
  window: (c, sky) => [box(-9, -44, 18, 24, c.dark), box(-7.6, -42.6, 15.2, 21.2, sky), disc(3.4, -37, 2.6, "#f3ead0"), path("M-7.6-26l4-4 3 2.6 4.6-5 3.6 4v7h-15.2z", mix(sky, "#000000", 0.35)), box(-0.6, -42.6, 1.2, 21.2, c.dark), box(-7.6, -33, 15.2, 1.1, c.dark), box(-10.4, -20.6, 20.8, 1.8, c.wood)],
  notice: (c) => [box(-9, -40, 18, 15, c.wood), box(-7.8, -38.8, 15.6, 12.6, c.soft), box(-6.6, -37.6, 4.6, 6, c.pale), box(-1, -37, 6, 4, c.pale), box(-0.6, -31.8, 4, 4.4, c.pale), box(-6, -30.4, 4, 3, c.pale), disc(-4.3, -37.4, 0.5, c.ink), disc(2, -36.8, 0.5, c.ink)],
  bench: (c) => [box(-13, -10, 26, 2.2, c.plank), box(-13, -18, 26, 2.4, c.plank), box(-13, -14.2, 26, 1.8, c.wood), box(-11, -18, 1.6, 18, c.dark), box(9.4, -18, 1.6, 18, c.dark)],
  counter: (c) => [box(-14, -17, 28, 17, c.wood), box(-15, -18.8, 30, 2.4, c.plank), box(-11.6, -14, 10, 10.6, c.plank), box(1.6, -14, 10, 10.6, c.plank), box(5, -24, 7, 5.4, c.deep), box(6, -23, 5, 2.4, c.pale), path("M-9-18.8q0-4 3-4t3 4z", c.pale), disc(-6, -23, 0.7, c.pale)],
  ring: (c) => [disc(0, -31, 7, "none", { stroke: "#efe7d2", "stroke-width": 3.4 }), ...row(4, (at) => line(["M-7.6-34.6l3 1.6", "M4.6-29l3 1.6", "M3.8-38l-1.6 3", "M-2.2-27l-1.6 3"][at], "#c4503f", 2.4))],
  shelf: (c) => [box(-13, -42, 26, 42, c.dark), ...row(4, (at) => box(-11.8, -40.6 + at * 10.2, 23.6, 8.8, c.deep)), box(-10, -36.6, 6, 4.8, c.wood), path("M-1-31.8q0-5 3.6-5t3.6 5z", c.pale), box(-9.6, -24.6, 4, 3, c.pale), box(-4, -27, 5, 5.4, c.leaf), path("M4-21.6l2-6h3l1 6z", c.wood), box(-10, -16.6, 9, 5, c.plank), disc(4.6, -13.6, 2.2, c.pale), box(-9, -6.6, 7, 5, c.wood), box(1, -5.6, 8, 4, c.pale)],
  brollies: (c) => [path("M-4 0l-1-11h10l-1 11z", c.dark), line("M-2-10l-1.6-12q-.4-2.6-2.6-1.6M1-10v-15q.4-2.4 2.6-1.4M2.8-10l3-11", c.wood, 1.2), path("M-2.4-11l-1.8-9 2.6-.4 1.4 9.4zM.2-11v-10.6h1.8V-11z", c.leaf)],
  crates: (c) => [box(-13, -14, 14, 14, c.plank), line("M-13-14l14 14M1-14l-14 14", c.wood, 1.2), box(-13, -14, 14, 1.6, c.wood), box(-13, -1.6, 14, 1.6, c.wood), box(2, -11, 11, 11, c.plank), box(2, -6.4, 11, 1.4, c.wood), box(-9, -25, 11, 11, c.plank), box(-9, -20.4, 11, 1.4, c.wood)],
  plant: (c) => [path("M-4 0l-1.2-8h10.4l-1.2 8z", c.wood), ...["M0-8q-9-3-10-13 8 1 10 13", "M0-8q9-4 9-15-8 3-9 15", "M0-8q-6-9-2-19 6 8 2 19", "M0-8q-10 1-12-5 7-2 12 5", "M0-8q9 0 12-5-7-3-12 5"].map((d, at) => path(d, at % 2 ? c.leaf : mix("#1f5a44", "#000000", 0.18)))],
  portrait: (c) => [box(-6.4, -46, 12.8, 16, mix("#c79a3e", "#17141f", 0.25)), box(-5, -44.6, 10, 13.2, c.dark), path("M-4-31.4q.4-5 4-5t4 5z", c.mid), disc(0, -39, 2.5, c.pale), path("M-2.6-39.6q0-3 2.6-3t2.6 3z", c.wood)],
  cabinet: (c) => [box(-6, -27, 12, 27, c.deep), ...row(4, (at) => box(-5, -26 + at * 6.6, 10, 5.6, c.mid)), ...row(4, (at) => box(-1.6, -24.2 + at * 6.6, 3.2, 1, c.pale)), box(-4, -30, 6, 3, c.wood)],
  desk: (c) => [box(-14, -15.6, 28, 2.2, c.plank), box(-12.6, -13.4, 9, 13.4, c.wood), box(-11.6, -11.8, 7, 3.6, c.plank), box(-11.6, -7, 7, 3.6, c.plank), box(10.8, -13.4, 1.8, 13.4, c.wood), line("M7-15.6v-6l-4-4", c.dark, 1), path("M-1-24.4l5.6-3 1.4 2.4-5 3z", c.leaf), box(-9, -17.6, 7, 2, c.pale), box(-8.4, -19, 6, 1.4, c.soft)],
  books: (c) => [box(-13, -45, 26, 45, c.wood), ...row(4, (at) => box(-11.6, -43.4 + at * 11, 23.2, 9.6, c.dark)), ...row(4, (at) => spines(-11, -33.8 + at * 11, 22, c, at * 5)).flat()],
  coats: (c) => [line("M0 0v-38M-5 0h10", c.dark, 1.6), line("M-5-36q1 3 5 3t5-3", c.dark, 1.3), path("M-7-34q3-2 5 0l1 17h-8z", c.deep), path("M2-33q2-2 4 0l2 12h-6z", c.leaf), path("M-3-39h6l1 3h-8z", c.wood)],
  globe: (c) => [line("M0 0v-9M-5 0h10", c.wood, 1.8), disc(0, -16, 7, c.leaf), path("M-4-20q3-3 5 0t-2 4-4 0zM1-14q4-2 4 1t-3 3z", c.pale), line("M-6.6-21.6A9 9 0 1 0 6.6-10", c.plank, 1.1)],
  ladder: (c) => [line("M-6 0L2-42M1 0L9-42", c.plank, 1.6), ...row(6, (at) => line(`M${-4.8 + at * 1.25} ${-6 - at * 6.4}h7`, c.plank, 1.4))],
  vase: (c) => [box(-5, -13, 10, 13, c.pale), box(-6, -14.6, 12, 2, c.soft), box(-6, -1.8, 12, 1.8, c.soft), path("M-3-14.6q-4-7 0-11 1-2-.6-4h7.2q-1.600 2-.6 4 4 4 0 11z", c.leaf), line("M-4.200-20.500q4.200 2 8.400 0", c.pale, 1)],
  chairs: (c) => row(3, (at) => group({ transform: `translate(${-11 + at * 9} 0)` }, box(0, -9, 7, 1.6, c.deep), box(0, -18, 1.5, 9, c.deep), line("M.7-8V0M6.300-8V0", c.dark, 1.1))),
  podium: (c) => [path("M-6 0l1-19h10l1 19z", c.wood), path("M-8-19.600l15-3.400v3.400z", c.plank), box(-3, -14, 6, 6, c.plank), line("M4-24l4-3", c.pale, 1.4)],
  piano: (c) => [path("M-15-13h25q6 0 6-5-7-1-9-4.600H-15z", c.ink), path("M-13-22.600L-10-35 9-24l-1 1.400z", c.dark), line("M-1-22.600l-1-7", c.ink, 0.8), box(-17, -15, 4, 1.500, c.pale), line("M-11-13V0M11-14V0M1-13v9", c.ink, 1.700), box(-26, -8, 6, 1.700, c.wood), line("M-25-6V0M-21-6V0", c.wood, 1)],
  bunting: (c) => [line("M-40-52Q-12-40 16-52T60-50", c.pale, 0.7), ...row(13, (at) => { const x = -38 + at * 7.400, y = -51 + Math.abs(Math.sin((at + 0.700) * 0.420)) * 5.500; return path(`M${x} ${y}h5l-2.500 5.600z`, ["#c4503f", "#efe7d2", "#2f8f8a"][at % 3]); })],
  tea: (c) => [box(-13, -13, 26, 1.800, c.pale), path("M-12-11.200h24l-1 5h-22z", c.pale), line("M-10-7V0M10-7V0", c.wood, 1.500), path("M-9-13q-1-8 4-8t4 8z", c.deep), box(-6, -22.400, 2, 1.600, c.deep), box(1, -15, 9, 1, c.soft), ...row(4, (at) => disc(3 + at * 1.800, -16 - (at % 2), 1.200, c.plank))],
  drawings: (c) => row(4, (at) => group({ transform: `translate(${-13 + at * 7.600} ${-40 + (at % 2) * 3}) rotate(${at % 2 ? 3 : -4})` }, box(0, 0, 6, 7.400, "#efe7d2"), disc(3, 2.600, 1.300, ["#c4503f", "#efb52a", "#2f8f8a", "#5a6bb0"][at]), line("M1 6h4M3 4v2", c.dark, 0.6))),
  table: (c) => [box(-10, -14, 20, 1.800, c.plank), line("M-8-12V0M8-12V0", c.wood, 1.700)],
  trolley: (c) => [box(-9, -16, 18, 1.500, c.pale), box(-9, -7, 18, 1.500, c.pale), line("M-8-17V-2M8-17V-2M8-17l3-3", c.deep, 1.200), disc(-8, -1.400, 1.400, c.ink), disc(8, -1.400, 1.400, c.ink), box(-6, -20, 3, 4, c.leaf), box(-2, -19, 4, 3, c.soft), path("M4-16l.600-5h1.600l.600 5z", c.mid)],
  bed: (c) => [box(-16, -20, 2, 20, c.deep), box(14, -13, 2, 13, c.deep), box(-14, -8, 28, 2.600, c.deep), path("M-14-8v-4q4-2 9-2h19v6z", c.pale), path("M-5-14h19v6H-2z", c.leaf), path("M-13.600-13q1-4 5-3.600 4 0 3.600 3.600z", "#f3ead0")],
  skeleton: (c) => [line("M0-2V-40M-4 0h8", c.deep, 1), disc(0, -35, 2.900, "#efe7d2"), disc(-1, -35.400, 0.7, c.ink), disc(1.200, -35.400, 0.7, c.ink), line("M0-32v13M-3.600-30h7.200M-3-27.500h6M-2.600-25h5.200M-3-19h6M-2.400-19l-.6 8 .4 7M2.400-19l.6 8-.4 7M-3.600-30l-1.400 7 1 6M3.600-30l1.400 7-1 6", "#efe7d2", 1)],
  sofa: (c) => [box(-15, -9, 30, 7, c.leaf, { rx: 1.5 }), path("M-13-9v-7q0-2 3-2h20q3 0 3 2v7z", mix("#1f5a44", c.pale, 0.2)), box(-17, -13, 5, 11, c.leaf, { rx: 2 }), box(12, -13, 5, 11, c.leaf, { rx: 2 }), line("M-13-1.500V0M13-1.500V0", c.ink, 1.500), line("M0-16v7", c.leaf, 0.7)],
  numbered: (c) => [box(-7.5, -37, 15, 37, c.dark), box(-6, -35.5, 12, 35.500, c.wood), box(-4.400, -33, 8.800, 12, c.plank), box(-4.400, -18, 8.800, 14, c.plank), disc(4, -16.500, 0.9, "#e9c86a"), box(-1.800, -29, 3.600, 2.600, "#e9c86a")],
  keys: (c) => [box(-9, -42, 18, 14, c.wood), ...row(10, (at) => group({ transform: `translate(${-6.600 + (at % 5) * 3.300} ${-39.500 + Math.floor(at / 5) * 6})` }, disc(0, 0, 0.500, c.ink), ...(at === 3 ? [] : [line("M0 .600v2.600", "#e9c86a", 0.9)])))],
  bath: (c) => [path("M-15-11h30q0 8-6 8.600h-18q-6-.600-6-8.600z", c.pale), box(-16, -12.400, 32, 2, "#f3ead0"), line("M-9-2.400V0M9-2.400V0", c.dark, 1.600), line("M11-12.400v-5q0-2-3-2", c.deep, 1.300), path("M-6-12.400q1-4 4-3.500l2-1 .4 1.600q1 1.300-1 2.900z", "#e9c86a")],
  clock: (c) => [box(-5, -42, 10, 42, c.wood), path("M-6-42q6-6 12 0z", c.plank), disc(0, -36, 3.600, "#f3ead0"), line("M0-36v-2.400M0-36l1.700 1", c.ink, 0.6), box(-3, -30, 6, 18, c.dark), line("M0-30l.8 11", "#e9c86a", 0.7), disc(1, -18, 1.600, "#e9c86a")],
  vault: (c) => [disc(0, -20, 14.500, c.dark), disc(0, -20, 12.500, c.mid), disc(0, -20, 9, c.soft), ...row(8, (at) => disc(Math.cos(at * 0.785) * 10.700, -20 + Math.sin(at * 0.785) * 10.700, 0.8, c.dark)), line("M-5-20h10M0-25v10M-3.500-23.500l7 7M3.500-23.500l-7 7", c.dark, 1.200), disc(0, -20, 2, c.dark)],
  panel: (c) => [box(-10, -31, 21, 24, "#5d6b62", { rx: 1 }), box(-8.500, -29.500, 18, 11, "#101312"), box(-7, -27, 7, 7, "#c98a5b"), box(1, -25, 7, 5, "#7fb0ab"), ...row(5, (at) => disc(-6 + at * 3.600, -14.500, 1, at === 3 ? "#e5382b" : "#ff8a1f")), box(-12, -8, 25, 2, c.plank), line("M-10-6V0M11-6V0", c.wood, 1.600)],
  pram: (c) => [path("M-8-15h15q0 9-7 9t-8-9z", c.leaf), path("M-1-15q0-9 8-8v8z", c.dark), line("M-8-15l-5-4", c.dark, 1.200), disc(-5, -2.600, 2.600, "none", { stroke: c.ink, "stroke-width": 1 }), disc(5, -2.600, 2.600, "none", { stroke: c.ink, "stroke-width": 1 })],
  bikes: (c) => [disc(-9, -6.500, 6, "none", { stroke: c.ink, "stroke-width": 1.200 }), disc(8, -6.500, 6, "none", { stroke: c.ink, "stroke-width": 1.200 }), line("M-9-6.500l5-10h9l3 10M-4-16.500L0-6.500l5-10M-9-6.500H0M-5-18.500h-3M5-16.500l-1-4h4", "#c4503f", 1.300)],
  post: (c) => [box(-9, -40, 18, 18, c.dark), ...row(9, (at) => group({ transform: `translate(${-7.800 + (at % 3) * 5.400} ${-38.800 + Math.floor(at / 3) * 5.500})` }, box(0, 0, 4.800, 4.700, c.mid), ...(at % 4 === 1 ? [box(0.8, 1, 3.600, 2.700, "#f3ead0")] : [])))],
};

/** What Pia is there for, about as big as it is in her hand. Drawn from the middle of its foot. */
export const THINGS = {
  teeth: () => [box(-4, -9, 8, 9, "#bfe0dc", { rx: 1.4, opacity: 0.75 }), box(-4.4, -10.6, 8.8, 2.4, "#8a9794", { rx: 0.6 }), path("M-3-5.400q3-2.400 6 0v1.800h-6z", "#d8707a"), box(-2.500, -4.600, 5, 1.800, "#fffaf0"), line("M-1.200-4.600v1.800M0-4.600v1.800M1.200-4.600v1.800", "#c9bda5", 0.35)],
  umbrella: () => [path("M-1.800-3L-2.600-17q2.600-2 5.200 0L1.800-3z", "#2b2a38"), line("M0-18v-3M0-3v3q.3 1.600 2 .8", "#a06a3c", 1.200), path("M1-15h2.600v7H1z", "#f7efd8")],
  book: () => [box(-5, -7, 10, 7, "#b5443a", { rx: 0.6 }), box(-5, -7, 1.600, 7, "#7f2b2a"), line("M-1-4.400q1.600-2 3 0t-1.600 1.700-1.400-1.700", "#f3ead0", 0.7)],
  ledger: () => [box(-6, -8.500, 12, 8.500, "#2f6b57", { rx: 0.5 }), box(-6, -8.500, 2, 8.500, "#1d4639"), box(-2, -6.500, 6, 2.600, "#f3ead0")],
  petition: () => [box(-5, -10, 10, 10, "#a06a3c"), box(-4, -9, 8, 8.400, "#fffaf0"), ...row(5, (at) => line(`M-3-${7.600 - at * 1.400}q1-.8 2 0t2 0 ${1 + (at % 2)} 0`, "#3b4a80", 0.45)), box(-2, -10.800, 4, 1.700, "#8a9794")],
  chart: () => [box(-5, -11, 10, 11, "#8a9794"), box(-4.200, -9.600, 8.400, 9, "#fffaf0"), line("M-3.500-4h2l1-3 1.500 5 1-2h1.500", "#c4503f", 0.7), box(-2, -12, 4, 2, "#5a6664")],
  chapter: () => [...row(4, (at) => box(-4.600 + at * 0.4, -8.600 - at * 0.7, 9, 8.600, at % 2 ? "#fffaf0" : "#e3d9c0")), svg("text", { x: 1, y: -4.200, class: "sign", "text-anchor": "middle", fill: "#2b2a38", "font-size": 5.500 }, "9")],
  tuba: () => [disc(-3, -10, 6.400, "none", { stroke: "#c98f2a", "stroke-width": 2.600 }), path("M1-14L-5-31q7-4.500 13-1L5.500-10z", "#e0a83a"), svg("ellipse", { cx: 1.600, cy: -32, rx: 7.200, ry: 2.300, fill: "#8a5a1c" }), line("M-3-14v7M0-14v7", "#8a5a1c", 1.200)],
  box: () => [box(-6.500, -7, 13, 7, "#8c9690"), path("M-6.500-7q0-2.500 6.500-2.500t6.500 2.500z", "#aab4ad"), disc(0, -4, 1.300, "#2b2a38"), box(-0.4, -4, 0.8, 2.200, "#2b2a38")],
  cat: () => [path("M-5 0q-1-8 3-9l5 0q3 2 2 9z", "#2b2a38"), disc(4, -9.600, 3, "#2b2a38"), path("M1.800-11.400l.4-3 2 1.700zM4.600-12.400l2-1.900.3 3z", "#2b2a38"), disc(4.900, -9.900, 0.55, "#e9c86a"), line("M-5-1q-4-1-3-7", "#2b2a38", 1.300)],
};
