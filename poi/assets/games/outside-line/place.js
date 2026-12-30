// The building that Pia is in, cut open, in its street at night.

import { FURNITURE, THINGS, shades } from "./furniture.js";
import { at, box, disc, group, line, mix, path, svg } from "./draw.js";

/** From one floor to the next, and how thick a floor is. A step of the game's own measure is ten of these. */
export const HIGH = 62;
export const SLAB = 6;
export const ACROSS = 480;
const DOOR = 43;

export const roomOf = (look) => ({ ...shades(look.wall), wall: look.wall, low: look.low });

const some = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };

const roofs = {
  gable: (y, c) => [path(`M-20 ${y}L18 ${y - 34}H462L500 ${y}z`, c.roof), path(`M-20 ${y}L18 ${y - 34}h5L-13 ${y}z`, c.light), ...[60, 420].map((x) => group({}, box(x, y - 46, 17, 30, c.body), box(x - 2, y - 49, 21, 5, c.edge)))],
  mansard: (y, c) => [path(`M-12 ${y}L4 ${y - 32}H476L492 ${y}z`, c.roof), box(0, y - 35, 480, 4, c.light), ...[70, 180, 300, 410].map((x) => group({}, path(`M${x - 13} ${y - 3}v-19q13-12 26 0v19z`, c.edge), box(x - 9, y - 21, 18, 17, x === 180 ? "#ffdf9a" : c.night), box(x - 0.7, y - 21, 1.400, 17, c.edge)))],
  pediment: (y, c) => [box(-16, y - 9, 512, 9, c.edge), path(`M120 ${y - 9}L240 ${y - 44}L360 ${y - 9}z`, c.body), path(`M108 ${y - 9}L240 ${y - 49}L372 ${y - 9}h-10L240 ${y - 43}L118 ${y - 9}z`, c.edge), disc(240, y - 21, 7, c.night), disc(240, y - 21, 5.400, "#ffdf9a"), box(-10, y - 15, 100, 6, c.body), box(390, y - 15, 100, 6, c.body)],
  flat: (y, c) => [box(-14, y - 10, 508, 10, c.edge), box(-10, y - 13, 500, 3.500, c.light), box(66, y - 31, 44, 18, c.roof), box(70, y - 27, 36, 2, c.edge), box(70, y - 22, 36, 2, c.edge), line(`M402 ${y - 13}v-26M394 ${y - 34}h16M397 ${y - 29}h10`, c.edge, 1.500), box(330, y - 24, 22, 11, c.body)],
  saw: (y, c) => Array.from({ length: 6 }, (_, one) => group({}, path(`M${-12 + one * 84} ${y}v-30l84 30z`, c.roof), path(`M${-12 + one * 84} ${y}v-30l9 3.200v26.800z`, one % 3 === 1 ? "#ffdf9a" : c.night), line(`M${-12 + one * 84} ${y - 30}l84 30`, c.light, 1.800))),
  chimneys: (y, c) => [box(-14, y - 8, 508, 8, c.edge), ...[40, 210, 396].map((x) => group({}, box(x, y - 32, 40, 24, c.body), box(x - 2, y - 35, 44, 4, c.edge), ...[0, 1, 2].map((one) => path(`M${x + 5 + one * 11} ${y - 35}l1-8h6l1 8z`, "#c4714a")))), line(`M96 ${y - 8}v-22M182 ${y - 8}v-22M96 ${y - 28}Q139 ${y - 20} 182 ${y - 28}`, c.edge, 1.200), ...["#efe7d2", "#7fb0ab", "#c4503f", "#efe7d2"].map((colour, one) => path(`M${108 + one * 17} ${y - 25 + Math.sin((one + 0.7)) * 2.500}h11v12l-5.500-2-5.500 2z`, colour)), line(`M330 ${y - 8}v-34M316 ${y - 38}h28M320 ${y - 32}h20M324 ${y - 26}h12`, c.edge, 1.300)],
};

/** The street and everything behind the building, which reaches as far as anybody's window is wide. */
const street = (job, tall, c) => {
  const { look } = job, random = some(look.wall.charCodeAt(2) * 97 + 5), low = mix(look.sky, "#e0906a", 0.2), all = [];
  all.push(box(-900, -900, 2300, 900 + tall, look.sky));
  for (let band = 0; band < 3; band += 1) all.push(box(-900, tall - 120 + band * 36, 2300, 200, mix(look.sky, low, (band + 1) / 3)));
  for (let one = 0; one < 70; one += 1) all.push(disc(-420 + random() * 1300, tall - 130 - random() * 330, 0.4 + random() * 0.7, "#f3ead0", { opacity: 0.35 + random() * 0.5 }));
  const [mx, my] = tall > HIGH * 2 ? [508, -24] : [448, tall - 226];
  all.push(disc(mx, my, 19, "#f6ecd0"), disc(mx + 7, my - 5, 17, look.sky));
  for (const [depth, high, wide] of [[0.12, 120, 58], [0.3, 78, 74]]) {
    const colour = mix(look.sky, depth < 0.2 ? "#4d6486" : "#0a0e1a", depth < 0.2 ? 0.26 : 0.5);
    for (let x = -460; x < 940;) {
      const w = wide * (0.5 + random() * 0.8), h = high * (0.5 + random() * 0.75);
      all.push(box(x, tall - h, w + 1, h, colour));
      if (random() < 0.35) all.push(path(`M${at(x, tall - h)}l${at(w / 2, -w * 0.28)}l${at(w / 2, w * 0.28)}z`, colour));
      for (let row = 0; row < h / 13 - 1; row += 1) for (let col = 0; col < w / 10 - 1; col += 1) if (random() < 0.16) all.push(box(x + 4 + col * 10, tall - h + 6 + row * 13, 4, 5.500, random() < 0.7 ? "#e8b866" : "#9fc3c9", { opacity: depth < 0.2 ? 0.45 : 0.75 }));
      x += w;
    }
  }
  if (look.sea) {
    all.push(box(486, tall - 5, 900, 60, "#27566a"), box(-900, tall - 5, 860, 60, "#27566a"));
    for (let one = 0; one < 26; one += 1) all.push(line(`M${at((one % 2 ? 500 : -330) + random() * 260, tall + 3 + random() * 22)}h${at(8 + random() * 16)}`, "#7fb0ab", 1, { opacity: 0.6 }));
    all.push(path(`M520 ${tall - 1}l5 10h72l9-14z`, "#efe7d2"), path(`M521 ${tall + 2}l3.500 7h73l4-7z`, "#c4503f"), box(538, tall - 15, 42, 14, "#efe7d2"), box(552, tall - 26, 10, 11, "#c4503f"), ...[543, 552, 561, 570].map((x) => box(x, tall - 11, 5, 5, "#ffdf9a")));
  }
  all.push(box(look.sea ? -46 : -900, tall, look.sea ? 566 : 2300, 60, "#2a2b38"), box(look.sea ? -46 : -900, tall, look.sea ? 566 : 2300, 3, "#565564"));
  if (!look.sea) all.push(...Array.from({ length: 24 }, (_, one) => box(-440 + one * 60, tall + 15, 26, 1.800, "#565564")));
  // A street lamp on one side, and the bus stop on the other.
  all.push(path(`M-46 ${tall - 75}l-24 ${75}h48z`, "#ffdf9a", { opacity: 0.13 }), line(`M-46 ${tall}v-78`, "#12141f", 2.600), path(`M-52 ${tall - 75}h12l-2.500-8h-7z`, "#12141f"), box(-50.500, tall - 76, 9, 3, "#ffdf9a"));
  if (job.isHome) all.push(line(`M524 ${tall}v-52`, "#12141f", 2), box(515, tall - 62, 18, 13, "#efe7d2", { rx: 1 }), svg("text", { x: 524, y: tall - 52.400, class: "sign", "font-size": 9, "text-anchor": "middle", fill: "#2a2b38" }, "N9"), box(540, tall - 12, 34, 2.200, "#12141f"), line(`M544 ${tall - 10}v10M570 ${tall - 10}v10`, "#12141f", 1.800));
  return group({}, ...all);
};

/** The building without anything in it that moves. Floor 0 is at the bottom, and its foot is at `floors * HIGH`. */
export const place = (job) => {
  const { look, floors } = job, tall = floors * HIGH, room = roomOf(look), base = (floor) => tall - floor * HIGH - SLAB;
  const c = {
    body: look.body, roof: look.roof, edge: mix(look.body, "#17141f", 0.32), light: mix(look.roof, "#fff6e0", 0.22), night: mix(look.sky, "#000000", 0.3),
  };
  const all = [street(job, tall, c)];
  all.push(box(-10, 0, 500, tall, c.edge), box(-10, 0, 7, tall, c.body), box(483, 0, 7, tall, c.body), ...roofs[look.kind](0, c));
  const zones = [];
  for (let floor = 0; floor < floors; floor += 1) {
    const foot = base(floor), top = foot - HIGH + SLAB, walls = [0, ...job.doors.filter(([on]) => on === floor).map(([, x]) => x * 10).sort((a, b) => a - b), ACROSS];
    walls.slice(1).forEach((to, one) => {
      const from = walls[one], odd = one % 2, wall = odd ? mix(look.wall, look.low, 0.17) : look.wall;
      all.push(box(from, top, to - from, HIGH - SLAB, wall), box(from, foot - 17, to - from, 17, odd ? mix(look.low, "#17141f", 0.1) : look.low), box(from, foot - 18.400, to - from, 1.700, mix(look.low, "#fff6e0", 0.35)));
      for (let x = from + 9; x < to - 4; x += 13) all.push(box(x, foot - 13.500, 0.8, 10.500, mix(look.low, "#17141f", 0.25)));
      const many = Math.max(1, Math.round((to - from) / 68));
      for (let lamp = 0; lamp < many; lamp += 1) zones.push({ floor, x: from + ((lamp + 0.5) * (to - from)) / many });
    });
    all.push(box(0, top, ACROSS, 2.200, mix(look.wall, "#17141f", 0.35)), box(0, foot, ACROSS, SLAB, mix(look.body, "#17141f", 0.5)), box(0, foot, ACROSS, 1.600, mix(look.low, "#fff6e0", 0.5)));
  }
  const glow = mix(look.wall, "#fff3cf", 0.52);
  const lamps = zones.map(({ floor, x }) => {
    const foot = base(floor), top = foot - HIGH + SLAB;
    const light = group({}, path(`M${x - 5} ${top + 9}L${x - 27} ${foot}H${x + 27}L${x + 5} ${top + 9}z`, glow, { opacity: 0.42 }), svg("ellipse", { cx: x, cy: foot, rx: 27, ry: 1.500, fill: "#fff3cf", opacity: 0.5 }));
    const bulb = svg("ellipse", { cx: x, cy: top + 9.200, rx: 4.200, ry: 1.500, fill: "#fff8df" });
    all.push(light);
    return { floor, x: x / 10, light, bulb, foot, top };
  });
  for (const [floor, x, kind] of job.things) all.push(group({ transform: `translate(${x * 10} ${base(floor)})` }, ...FURNITURE[kind](room, look.sky)));
  // The way between floors, seen from the side.
  const flights = new Set();
  job.path.forEach(([floor, x], one) => {
    const next = job.path[one + 1];
    if (!next || next[0] === floor) return;
    const low = Math.min(floor, next[0]), from = base(low), to = base(low + 1), side = x > 24 ? 1 : -1, foot = x * 10, name = `${low} ${x}`;
    if (flights.has(name)) return;
    flights.add(name);
    // A spiral, so that whoever climbs it goes straight up.
    const iron = mix(look.body, "#17141f", 0.68), turn = [];
    all.push(box(foot - 13, to - 1.500, 26, SLAB + 3, "#17141f"), box(foot - 1.200, to - 26, 2.400, from - to + 26, iron));
    for (let step = 0; step < 13; step += 1) {
      const y = from - 3 - step * 4.700, out = Math.cos(step * 0.72) * 12.500 * side;
      all.push(path(`M${foot} ${at(y - 1)}L${at(foot + out, y - 2)}v2.600L${foot} ${at(y + 1.800)}z`, Math.sin(step * 0.72) > 0 ? iron : mix(iron, "#fff6e0", 0.22)));
      turn.push(`${step ? "L" : "M"}${at(foot + out, y - 13)}`);
    }
    all.push(line(turn.join(""), iron, 1));
  });
  const hang = lamps.map(({ x, top, bulb }) => group({}, line(`M${x * 10} ${top}v5`, room.dark, 0.8), path(`M${x * 10 - 5.500} ${top + 9.200}q.6-4.600 5.500-4.800 4.900 .2 5.500 4.800z`, room.dark), bulb));
  if (look.sign) {
    const wide = look.sign.length * 7.400 + 18, y = { gable: -13, mansard: -12, pediment: -4.500, flat: -5, saw: 9, chimneys: 0 }[look.kind];
    const board = look.kind === "saw" ? -18 : y - 9;
    all.push(group({}, ...(look.kind === "pediment" ? [] : [box(240 - wide / 2, board - 2, wide, 14, "#17202a", { rx: 1 }), box(240 - wide / 2, board - 2, wide, 14, "none", { rx: 1, stroke: "#e9c86a", "stroke-width": 0.9 })]),
      svg("text", { x: 240, y: look.kind === "pediment" ? -1.700 : board + 8.300, class: "sign", "text-anchor": "middle", "font-size": look.kind === "pediment" ? 8.500 : 9.500, "letter-spacing": look.kind === "pediment" ? 6 : 1.500, fill: look.kind === "pediment" ? "#fff6e0" : "#ffdf9a" }, look.sign)));
  }
  return { is: group({}, ...all, ...hang), lamps, base, tall, room, up: 50 };
};

/** A wall with a door in it. `draw(share)` is how far open it is. */
export const door = (job, room, foot) => {
  const top = -HIGH + SLAB, wall = mix(job.look.body, "#17141f", 0.4), wood = mix(job.look.roof, "#c98f5b", 0.35), pale = mix(wood, "#fff6e0", 0.2), dark = mix(wood, "#17141f", 0.45);
  const leaf = path("", wood), inset = path("", pale), knob = disc(0, 0, 1.100, "#f3ead0");
  const is = group({ transform: `translate(${foot[0]} ${foot[1]})` }, box(-3.500, top, 7, -top - DOOR, wall), box(-4.600, -DOOR - 2, 9.200, 2.600, dark), box(-3.500, -DOOR, 7, DOOR, "#17141f", { opacity: 0.45 }), leaf, inset, knob);
  return {
    is,
    draw(share) {
      const wide = 3.200 + share * 13, drop = share * 3;
      leaf.setAttribute("d", `M-3 ${-DOOR}L${at(-3 + wide * 1.5, -DOOR - drop * 0.4)}V${at(drop * 0.6)}L-3 0z`);
      leaf.setAttribute("opacity", 1);
      inset.setAttribute("d", share > 0.2 ? `M${at(-3 + wide * 0.3, -DOOR + 5)}L${at(-3 + wide * 1.2, -DOOR + 5 - drop * 0.3)}V${at(-20)}H${at(-3 + wide * 0.3)}z` : `M-1.400 ${-DOOR + 4}h2.400v14h-2.400zM-1.400 ${-DOOR + 23}h2.400v14h-2.400z`);
      knob.setAttribute("cx", at(-3 + wide * 1.300));
      knob.setAttribute("cy", -19);
    },
  };
};

export const cupboard = (room) => {
  const c = room, inside = group({}, box(-9.500, -39, 19, 38, "#17141f"), line("M4-2L6-34", c.plank, 1.200), path("M1.500-2h5.500l-.6-6h-4z", c.pale), box(-8.500, -26, 7, 1.300, c.deep), box(-7.500, -30, 3, 4, c.soft));
  const shut = group({ opacity: 0 }, box(-9.500, -39, 9.200, 38, c.plank), box(0.3, -39, 9.200, 38, c.plank), ...[-34, -31, -28].flatMap((y) => [box(-7.600, y, 5.600, 1.200, c.wood), box(2, y, 5.600, 1.200, c.wood)]), box(-0.9, -30, 1.800, 9, "#17141f"), disc(-3.800, -24.500, 1.700, "#fffaf0"), disc(3.800, -24.500, 1.700, "#fffaf0"), disc(-3.300, -24.500, 0.8, "#17141f"), disc(4.300, -24.500, 0.8, "#17141f"), path("M-.500-6q4 1 3 5.500h-4z", "#efb52a"));
  const ajar = path("M-9.500-39l-6 2.500v38l6-2.500z", c.plank);
  return { is: group({}, box(-11, -41, 22, 41, c.wood), box(-12.500, -43, 25, 2.600, c.plank), inside, ajar, shut), shut, ajar };
};

export const phone = () => {
  const bell = group({}, box(-4.500, -31, 9, 10.500, "#efe7d2", { rx: 1.300 }), disc(0, -24.500, 2.500, "#17141f"), disc(0, -24.500, 1, "#efe7d2"), line("M4-21q3 2 0 4t1.500 4", "#efe7d2", 0.8));
  const handset = path("M-6-33.500q0-2.600 2.600-2.600h6.800q2.600 0 2.600 2.600v2.300H3.200l-.6-1.900h-5.200l-.6 1.900H-6z", "#efe7d2");
  const waves = line("M-9-37q-2.500 3.500 0 7M9-37q2.500 3.500 0 7M-12-39q-4 5.500 0 11M12-39q4 5.500 0 11", "#fff6e0", 1.300, { opacity: 0 });
  return { is: group({}, bell, handset, waves), handset, waves, bell };
};

export const thing = (kind) => group({}, ...THINGS[kind]());
