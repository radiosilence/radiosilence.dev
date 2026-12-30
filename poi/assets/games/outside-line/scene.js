// What is seen of a job while it goes on: the building, and under it the city with the wire across its roofs.

import { building, roofs, tracer, wire } from "./city.js";
import { at, box, disc, group, line, mix, move, path, svg } from "./draw.js";
import { onward } from "./home.js";
import { HOPS } from "./jobs.js";
import { GUARDS, PIA, SEARCHERS, YOU, figure, mark } from "./people.js";
import { ACROSS, HIGH, cupboard, door, phone, place, thing } from "./place.js";
import { RATE, RULES, isHidden, isLaden, isRead, orderAt, reach, traceAt } from "./sim.js";
import { CALLS } from "./words.js";

const LAMP = "#ff8a1f", ENAMEL = "#f1ead6", INK = "#22212c", ALARM = "#e5382b";

const wrap = (text, most) => {
  const lines = [""];
  for (const one of text.split(" ")) {
    if (lines.at(-1) && lines.at(-1).length + one.length >= most) lines.push(one); else lines[lines.length - 1] += (lines.at(-1) ? " " : "") + one;
  }
  return lines;
};

/** Something said. It goes on the road for the ground floor, over the roof for the top one, and otherwise beside whoever says it. */
const bubble = (fill, ink, size, most = 38) => {
  const back = path("", fill), words = group({}), is = group({ opacity: 0, "pointer-events": "none" }, back, words);
  let was, wide = 0, high = 0;
  return {
    is,
    /** `side` is 1 for the right of `x`, `from` and `to` are as far as it may reach, and `off` is how far down the road is, or up the roof. */
    draw(text, x, y, side, from, to, off) {
      move(is, { opacity: text ? 1 : 0 });
      if (!text) return;
      if (text !== was) {
        const lines = wrap(text, most);
        was = text;
        words.replaceChildren(...lines.map((one, many) => svg("text", { x: 6.500, y: at(4 + size * (0.86 + many * 1.22)), fill: ink, "font-size": size }, one)));
        wide = Math.max(...[...words.children].map((one) => one.getComputedTextLength?.() || one.textContent.length * size * 0.5)) + 13;
        high = lines.length * size * 1.22 + 8;
      }
      let left, top, tail;
      if (off) {
        left = Math.max(from, Math.min(to - wide, x - wide * (side > 0 ? 0.2 : 0.8)));
        top = off > 0 ? y + off : y + off - high;
        const foot = Math.max(9, Math.min(wide - 9, x - left));
        tail = off > 0 ? `M${at(foot - 4)} 1L${at(x - left)} ${at(-off + 9)}L${at(foot + 4)} 1z` : `M${at(foot - 4)} ${at(high - 1)}L${at(x - left)} ${at(high - off - 38)}L${at(foot + 4)} ${at(high - 1)}z`;
      } else {
        const goes = side > 0 ? x + 9 + wide < to ? 1 : -1 : x - 9 - wide > from ? -1 : 1;
        left = goes > 0 ? x + 9 : x - 9 - wide;
        top = y - 34;
        tail = goes > 0 ? "M1 6L-6 7.500L1 13z" : `M${at(wide - 1)} 6L${at(wide + 6)} 7.500L${at(wide - 1)} 13z`;
      }
      move(is, { transform: `translate(${at(left, top)})` });
      move(back, { d: `M3 0H${at(wide - 3)}q3 0 3 3V${at(high - 3)}q0 3-3 3H3q-3 0-3-3V3q0-3 3-3z${tail}` });
    },
  };
};

/** An enamel plate with the letter and number of something on it, and a ring that closes as an order for it arrives. */
const plate = (name, x, y, scale) => {
  const back = box(-9.500, -6, 19, 12, ENAMEL, { rx: 1.500, stroke: INK, "stroke-width": 0.8 }), text = svg("text", { y: 3.300, class: "sign", "text-anchor": "middle", "font-size": 9, fill: INK }, name.toUpperCase());
  const ring = disc(0, 0, 0, "none", { stroke: LAMP, "stroke-width": 2.200 }), left = box(-9.500, 6.800, 0, 1.900, LAMP);
  const is = group({ "data-tag": name, transform: `translate(${at(x, y)}) scale(${scale})` }, box(-15, -10, 30, 25, "transparent"), ring, back, text, left);
  return {
    is,
    draw({ coming, share = 0, isDead = false }) {
      move(ring, { r: coming === undefined ? 0 : at(12 + (1 - coming) * 20) });
      move(back, { fill: coming === undefined ? isDead ? "#8c8a86" : ENAMEL : LAMP });
      move(left, { width: at(Math.min(1, share) * 19) });
    },
  };
};

const bus = () => group({}, box(-44, -33, 88, 28, "#c4503f", { rx: 3 }), box(-44, -19, 88, 2.500, "#efe7d2"), ...[0, 1, 2, 3, 4].map((one) => box(-39 + one * 14, -30, 11, 9, "#ffdf9a")), box(33, -30, 8, 21, "#ffdf9a"), svg("text", { x: -25, y: -9.500, class: "sign", "font-size": 7, fill: "#efe7d2" }, "N9"), ...[-26, 25].flatMap((x) => [disc(x, -4.500, 5.500, "#141724"), disc(x, -4.500, 2.200, "#7d858c")]), path("M44-14l60 6v8H44z", "#ffdf9a", { opacity: 0.16 }));

/** The roofs from the player to the building, with the wire. Also drawn before a job, while its route is chosen. */
export const strip = (job, hops, { isHome = false } = {}) => {
  const is = svg("svg", { "aria-hidden": true, preserveAspectRatio: "xMidYMax slice" });
  let parts = {}, was = "";
  const build = (wide, isNarrow) => {
    const foot = isNarrow ? 122 : 127, ids = isHome ? ["dentist", "you"] : ["you", ...hops.map(({ id }) => id), "job"], step = (wide - 92) / (ids.length - 1);
    const sky = job.look.sky, all = [box(0, 0, wide, 150, mix(sky, "#0b0f1c", 0.25)), roofs(wide, foot, mix(sky, "#4d6486", 0.16), 7, 96), roofs(wide, foot, mix(sky, "#0b0f1c", 0.62), 23, 58), box(0, foot, wide, 40, "#161824"), box(0, foot, wide, 1.600, "#3b3d4d")];
    const ends = [], nodes = ids.map((id, one) => {
      const made = building(id, job), x = 46 + one * step, name = HOPS.find((hop) => hop.id === id)?.name;
      ends.push([x + made.top[0], foot + made.top[1]]);
      made.is.setAttribute("transform", `translate(${at(x)} ${foot})`);
      const isMachine = !isHome && one > 0 && one < ids.length - 1;
      const text = isHome ? ["Pia", isNarrow ? "" : "You"][one] : isMachine ? isNarrow ? `W${one}` : `W${one} ${name}` : one ? isNarrow ? "" : "Pia" : isNarrow ? "" : "You";
      const label = svg("text", { x: at(x), y: isNarrow ? 144 : 142, class: "sign", "text-anchor": "middle", "font-size": isNarrow ? 19 : 11.500, fill: ENAMEL }, text);
      all.push(group(isMachine ? { "data-hop": one } : {}, box(x - step / 2, foot - 80, step, 110, "transparent"), made.is, label));
      return made;
    });
    const over = wire(ends, Math.min(17, 5 + step / 11)), man = tracer(), hot = line("", ALARM, 2.200), lamps = group({}), coach = isHome ? bus() : undefined, typist = isHome ? figure(PIA) : undefined, says = bubble(ENAMEL, INK, isNarrow ? 20 : 15, isNarrow ? 22 : 34);
    all.push(line(over.draw(0, over.last), "#c9cfbf", 1.300), hot, man.is, lamps);
    if (isHome) {
      const desk = 122;
      typist.is.setAttribute("transform", `translate(${desk} ${foot - 1}) scale(1.900)`);
      all.push(typist.is, box(desk + 11, foot - 33, 34, 3, "#8d5530"), box(desk + 14, foot - 30, 3, 30, "#6b3b22"), box(desk + 40, foot - 30, 3, 30, "#6b3b22"), path(`M${desk + 22} ${foot - 33}l3-3h14l3 3z`, "#d9cdb4"), box(desk + 28, foot - 55, 18, 15, "#d9cdb4", { rx: 1.500 }), box(desk + 26.500, foot - 53, 2, 11, "#9fe0d8"), box(desk + 35, foot - 40, 4, 4, "#a89c86"), coach, says.is);
    }
    is.replaceChildren(...all);
    is.setAttribute("viewBox", `0 0 ${at(wide)} 150`);
    parts = { nodes, over, man, hot, lamps, wide, foot, coach, typist, says, isNarrow };
  };
  return {
    is,
    size(w, h, isNarrow) { const now = `${w} ${h} ${isNarrow}`; if (now !== was && w && h) build(Math.max(isNarrow ? 420 : 640, (w / h) * 150), isNarrow); was = now; },
    draw(state, { isCalm, text }) {
      if (!parts.nodes) return;
      const { nodes, over, man, hot, lamps, foot, coach, typist, says } = parts;
      if (!state) { nodes.forEach((one, many) => one.says(many && many < nodes.length - 1 ? "dark" : "lit")); return; }
      const where = traceAt(state), isOn = state.trace.is && !state.isHome;
      man.draw(...over.at(where), where, isOn);
      move(hot, { d: isOn ? over.draw(where, over.last) : "" });
      nodes.forEach((one, many) => one.says(state.isHome || !many || many === nodes.length - 1 ? "lit" : isRead(state, many) ? "read" : state.names[many] ? "knows" : "dark"));
      lamps.replaceChildren(...state.orders.map((one) => {
        const [x, y] = over.at(orderAt(state, one));
        return group({ "data-order": one.id, transform: `translate(${at(x, y)})` }, box(-16, -26, 32, 44, "transparent"), disc(0, 0, 8.500, LAMP, { opacity: 0.28 }), disc(0, 0, 4.800, LAMP), disc(-1, -1, 1.700, "#fff3d6"),
          svg("text", { y: -11, class: "sign", "text-anchor": "middle", "font-size": parts.isNarrow ? 18 : 11, fill: "#fff3d6" }, one.name.toUpperCase()));
      }));
      if (coach) {
        const gone = Math.min(1, state.trace.at / state.hold);
        coach.setAttribute("transform", `translate(${at(220 + (parts.wide - 320) * gone)} ${foot + 21}) scale(.95)`);
        typist.draw({ does: "type", tick: state.typist.keys.length && !isCalm ? state.tick : 20 });
        says.draw(text, 176, parts.isNarrow ? 82 : 58, 1, 0, parts.wide);
      }
    },
  };
};

/** The building, and everybody in it. */
export const house = (job, { isHome = false } = {}) => {
  const is = svg("svg", { role: "img", "aria-label": "The building, cut open", preserveAspectRatio: "xMidYMid slice" });
  const made = place(job), { base, room } = made, last = job.path.find(([, , what]) => what === "work");
  const put = (one, floor, x) => move(one, { transform: `translate(${at(x * 10, base(floor))})` });
  const layer = (...within) => { const one = group({}, ...within); is.append(one); return one; };
  layer(made.is);
  const nooks = job.nooks.map(([floor, x]) => { const one = cupboard(room); put(one.is, floor, x); return { ...one, floor, x }; });
  const phones = job.phones.map(([floor, x, pocket = -1]) => { const one = phone(); put(one.is, floor, x); if (pocket >= 0) one.is.setAttribute("display", "none"); return one; });
  const goal = thing(job.thing), aim = path("M-4-7h8L0 0z", ENAMEL);
  if (last) { goal.setAttribute("transform", `translate(${at(last[1] * 10, base(last[0]) - (job.id === "petition" ? 14 : 0))})`); aim.setAttribute("transform", `translate(${at(last[1] * 10, base(last[0]) - (job.isBig ? 38 : 21))})`); }
  layer(...nooks.map((one) => one.is), ...phones.map((one) => one.is), ...(last ? [goal, aim] : []));
  const beams = job.guards.map(() => path("", ALARM, { opacity: 0.3 }));
  layer(...beams);
  const shades = job.lights.map(([floor, from, to]) => box(from * 10, base(floor) - HIGH + 8, (to - from) * 10, HIGH - 8, "#0a0d1c", { opacity: 0 }));
  layer(...shades);
  const trail = line("", PIA.coat, 1.900, { "stroke-dasharray": "0.1 5.500" }), ghost = figure(PIA);
  ghost.is.setAttribute("opacity", 0.42);
  layer(trail, ghost.is);
  const doors = job.doors.map(([floor, x]) => door(job, room, [x * 10, base(floor)]));
  layer(...doors.map((one) => one.is));
  const guards = job.guards.map((_, one) => { const made1 = figure((isHome ? SEARCHERS : GUARDS)[one % 3]), sign = mark(); return { ...made1, sign }; });
  const calls = job.guards.map(() => bubble("#cfdcea", INK, 7.200, 24));
  layer(...calls.map((one) => one.is));
  layer(...guards.map((one) => one.is));
  const lead = figure(isHome ? YOU : PIA), sign = mark(), carried = thing(job.thing);
  lead.is.firstChild.append(carried);
  carried.setAttribute("transform", job.isBig ? "translate(-5 -11)" : isHome ? "translate(5 -14) scale(.8)" : "translate(5.500 -9) scale(.62)");
  layer(lead.is, sign.is, ...guards.map((one) => one.sign.is));
  const says = bubble(ENAMEL, INK, 8.600, 44), stood = box(0, 0, 0, 2.400, PIA.coat);
  layer(stood);
  let plates = { d: [], p: [], l: [] }, shape = [1, 1, false], seen = "";
  const plating = layer();
  layer(says.is);
  const buildPlates = (scale) => {
    const top = (floor) => base(floor) - HIGH + 17, spots = { d: [], p: [], l: [] }, apart = 21.500 * scale;
    // Lights are the only ones that may move over: a plate for anything else is right above what it's for.
    job.doors.forEach(([floor, x]) => spots.d.push([floor, x * 10]));
    job.phones.forEach(([floor, x]) => spots.p.push([floor, x * 10]));
    job.lights.forEach(([floor, from, to]) => {
      const near = [...spots.d, ...spots.p, ...spots.l].filter(([on]) => on === floor).map(([, x]) => x), middle = (from + to) * 5;
      const free = Array.from({ length: 41 }, (_, one) => middle + (one % 2 ? -1 : 1) * Math.ceil(one / 2) * 4).find((x) => near.every((one) => Math.abs(one - x) >= apart));
      spots.l.push([floor, free ?? middle]);
    });
    plates = Object.fromEntries(Object.entries(spots).map(([letter, all]) => [letter, all.map(([floor, x], one) => plate(`${letter}${one + 1}`, x, top(floor), scale))]));
    plating.replaceChildren(...Object.values(plates).flat().map((one) => one.is));
  };
  buildPlates(1);
  let view = [0, 0, 1, 1], eye;

  const frame = (state) => {
    const [w, h, isNarrow] = shape, high = made.tall + (isNarrow ? 62 : 94 - made.tall * 0.07), tall = isNarrow ? Math.max(high, 235 * (h / w)) : Math.max(high, 566 * (h / w)), wide = tall * (w / h);
    let x = ACROSS / 2 - wide / 2;
    if (wide < 530) {
      const wants = state.pia.x * 10 + (isHome ? 0 : state.pia.way * wide * 0.16);
      eye = eye === undefined ? wants : eye + (wants - eye) * 0.06;
      x = Math.max(-22, Math.min(502 - wide, eye - wide / 2));
    }
    view = [x, made.tall + 37 - tall, wide, tall];
    const now = at(...view);
    if (now !== seen) is.setAttribute("viewBox", now);
    seen = now;
  };

  const drawGuard = (state, guard, one, isCalm) => {
    const { is: body, draw, sign: note, high } = guards[one], foot = base(guard.floor), far = reach(state, guard) * 10, isWalking = guard.does === "walk" || (["answer", "heard"].includes(guard.does) && guard.left <= 0);
    put(body, guard.floor, guard.x);
    draw({ far: guard.x * 10 * guard.way + 400, way: guard.way, tick: state.tick + one * 40, isCalm, isAway: guard.does === "talk", does: guard.does === "talk" ? "phone" : isWalking ? "walk" : "stand" });
    const from = guard.x * 10 + guard.way * 5, to = Math.max(0, Math.min(ACROSS, guard.x * 10 + guard.way * far));
    move(beams[one], { d: far > 6 ? `M${at(from, foot - 24)}L${at(to, foot - 37)}V${at(foot)}H${at(guard.x * 10 + guard.way * 9)}L${at(from, foot - 21)}z` : "", opacity: guard.sees ? 0.62 : 0.3 });
    const says1 = guard.sees || guard.does === "excuse" ? "!" : guard.does === "heard" ? "?" : guard.does === "answer" ? "?" : "";
    note.draw(says1, guard.sees || guard.does === "excuse" ? ALARM : "#4a5a78");
    move(note.is, { transform: `translate(${at(guard.x * 10, foot - high - 1)})` });
    const isIn = guard.x * 10 > view[0] && guard.x * 10 < view[0] + view[2];
    const talks = state.friends?.widow && one === 2 && guard.left > 60 * 100 ? "It's plum, is it? Go on, then." : CALLS[(one * 3 + guard.phone * 4 + job.name.length + (state.phones[guard.phone]?.calls ?? 0)) % CALLS.length];
    calls[one].draw(guard.does === "talk" && isIn ? state.isBand && guard.floor === 1 ? "Is that a tuba?" : talks : "", guard.x * 10, foot + 1, guard.way, view[0] + 3, view[0] + view[2] - 3);
  };

  return {
    is,
    size(w, h, isNarrow) { if (isNarrow !== shape[2]) buildPlates(isNarrow ? 1.300 : 1); shape = [w || 1, h || 1, isNarrow]; },
    draw(state, { soon = [], text = "", isCalm = false }) {
      frame(state);
      const { pia } = state, tick = isCalm ? 0 : state.tick, isIn = isHidden(state);
      made.lamps.forEach(({ floor, x, light, bulb }) => {
        const isOut = state.lights.some((one) => one.dark && one.floor === floor && x >= one.from && x <= one.to);
        move(light, { opacity: isOut ? 0 : 1 });
        move(bulb, { fill: isOut ? "#3a3844" : "#fff8df" });
      });
      state.lights.forEach((one, many) => { move(shades[many], { opacity: one.dark ? 0.74 : 0 }); });
      const share = (one) => Math.min(1, one.open / 26) * (one.open > RULES.open * 0.55 ? 1 : 0.35 + (one.open / (RULES.open * 0.55)) * 0.65);
      state.doors.forEach((one, many) => doors[many].draw(one.open ? share(one) : 0));
      const coming = (name) => { const one = state.orders.find((order) => order.name === name); return one && (state.tick - one.from) / state.lag; };
      state.phones.forEach((one, many) => {
        const shake = one.ring && !isCalm ? Math.sin(state.tick * 1.4) * 5 : 0, on = state.guards.find((guard) => guard.does === "talk" && state.phones[guard.phone] === one);
        move(phones[many].handset, { transform: `translate(0 ${one.ring ? -1.500 : 0}) rotate(${at(shake)} 0 -34)`, opacity: on ? 0 : 1 });
        move(phones[many].waves, { opacity: one.ring && (isCalm || state.tick % 40 < 26) ? 1 : 0 });
        move(phones[many].is, { opacity: one.calls >= one.most && !on && !one.ring ? 0.45 : 1 });
        plates.p[many].draw({ coming: coming(`p${many + 1}`), share: on ? on.left / RULES.talk : 0, isDead: one.calls >= one.most });
        if (one.pocket >= 0) move(plates.p[many].is, { transform: `translate(${at(one.x * 10, base(one.floor) - HIGH + 17)}) scale(${shape[2] ? 1.300 : 1})` });
      });
      state.doors.forEach((one, many) => plates.d[many].draw({ coming: coming(`d${many + 1}`), share: one.open / RULES.open }));
      state.lights.forEach((one, many) => plates.l[many].draw({ coming: coming(`l${many + 1}`), share: one.dark / RULES.dark }));
      state.guards.forEach((guard, one) => drawGuard(state, guard, one, isCalm));

      const climbs = pia.does === "stairs" ? 1 - pia.left / RULES.stairs : 0, to = pia.to ?? state.path[pia.leg]?.floor ?? pia.floor;
      const floor = pia.floor + ((pia.does === "stairs" ? to : pia.floor) - pia.floor) * climbs;
      put(lead.is, floor, pia.x);
      const does = { pick: "pick", work: "work", talk: "talk", stairs: "stairs", wait: "stand" }[pia.does] ?? (pia.held || (isHome && !state.wish) ? "held" : "walk");
      lead.draw({ far: pia.x * 10 * pia.way + 400 + climbs * 62, way: pia.way, tick, isCalm, does });
      move(lead.is, { opacity: isIn ? 0 : 1 });
      nooks.forEach((one) => { const isHere = isIn && one.floor === pia.floor && Math.abs(one.x - pia.x) <= RULES.nook; move(one.shut, { opacity: isHere ? 1 : 0 }); move(one.ajar, { opacity: isHere ? 0 : 1 }); });
      const hasIt = isHome || (job.isLeft ? !pia.got : pia.got);
      move(carried, { opacity: hasIt ? 1 : 0 });
      if (last) { move(goal, { opacity: hasIt ? 0 : 1 }); move(aim, { opacity: pia.got ? 0 : 1 }); if (job.isLeft && !pia.got) move(goal, { opacity: 0.4 }); }
      sign.draw(pia.does === "wait" && !isHome ? "?" : "", "#c98a1f");
      move(sign.is, { transform: `translate(${at(pia.x * 10, base(floor) - lead.high - 1)})` });
      move(stood, { x: at(pia.x * 10 - 10), y: at(base(floor) - lead.high - 5), width: pia.held && !isIn && !isHome ? at((pia.patience / RULES.patience) * 20) : 0 });
      says.draw(text, pia.x * 10, base(floor), -(pia.way || 1), view[0] + 4, view[0] + view[2] - 4, pia.does === "stairs" ? 0 : !pia.floor ? 15 : pia.floor === job.floors - 1 ? -62 : 0);

      let d = "", before;
      soon.slice(0, 3 * RATE).forEach((one, many) => { if (many % 5 || one.does === "stairs") return; d += `${before?.floor === one.floor ? "L" : "M"}${at(one.x * 10, base(one.floor) - 1.500)}`; before = one; });
      move(trail, { d });
      const lands = soon[Math.min(state.lag, soon.length) - 1], isShown = lands && !isHome && state.lag > 20 && Math.abs(lands.x - pia.x) + Math.abs(lands.floor - pia.floor) * 9 > 1.200;
      move(ghost.is, { opacity: isShown ? 0.42 : 0 });
      if (isShown) { const way = lands.x === pia.x ? pia.way : Math.sign(lands.x - pia.x) || pia.way; put(ghost.is, lands.floor, lands.x); ghost.draw({ far: lands.x * 10 * way + 400, way: lands.floor === pia.floor ? way : lands.x > 24 ? -1 : 1, does: "walk" }); }
    },
    /** Which way is out, for whoever has to walk there. */
    onward: (state) => onward(state), laden: isLaden,
  };
};
