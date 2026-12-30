import { HOPS, JOBS } from "./jobs.js";
import { robot } from "./robot.js";
import { RATE, RULES, ahead, begin, hold, isHidden, order, orderAt, pull, reach, step, traceAt } from "./sim.js";
import { SAYS } from "./words.js";

const SVG = "http://www.w3.org/2000/svg";
const HIGH = 62;
const WIPE = Math.round(2.2 * RATE);

/** An element, with its attributes and what goes in it. */
const svg = (kind, of = {}, ...within) => {
  const is = document.createElementNS(SVG, kind);
  for (const [name, value] of Object.entries(of)) is.setAttribute(name, value);
  is.append(...within);
  return is;
};
const html = (kind, of = {}, ...within) => {
  const is = Object.assign(document.createElement(kind), of);
  is.append(...within);
  return is;
};
const move = (is, of) => { for (const [name, value] of Object.entries(of)) is.setAttribute(name, value); };
const plural = (seconds) => `${seconds.toFixed(1)} s`;

export const mount = ({ stage, seed, dice, save, sound, settings, asked, say }) => {
  const host = stage.getRootNode().host;
  const kept = { done: 0, count: 0, due: {}, best: {}, ...save.read(1) };
  const house = html("div", { className: "house" }), wire = html("div", { className: "wire" });
  const typed = html("div", { className: "typed" }), says = html("div", { className: "says" });
  const stop = html("button", { type: "button", textContent: "Hold" }), ice = html("button", { type: "button", textContent: "Freeze" });
  const desk = html("div", { className: "desk" }, typed, says, ice, stop);
  const panel = html("div", { className: "panel" });
  stage.append(house, wire, desk, panel);

  let screen = "brief", job = JOBS[0], picked = ["dentist"], state, view, letter = "", isFrozen = false, plays = 0, wiped, wiping, path = [], bot;

  const speak = (kind) => {
    const all = SAYS[kind];
    if (!all) return;
    says.textContent = all[dice.below(all.length)];
    say(says.textContent);
  };

  // --- Before a job.

  const isAudited = (id) => kept.due[id] === kept.count;
  const hops = () => picked.map((id) => HOPS.find((hop) => hop.id === id))
    .map((hop) => (isAudited(hop.id) ? { ...hop, hold: hop.hold / 2 } : hop));
  const brief = () => {
    screen = "brief";
    panel.hidden = false;
    const open = JOBS.slice(0, Math.min(kept.done, JOBS.length - 1) + 1);
    const lag = hops().reduce((sum, hop) => sum + hop.lag, 0.2), long = hops().reduce((sum, hop) => sum + hop.hold, 18);
    const audited = HOPS.filter((hop) => isAudited(hop.id)).map((hop) => hop.name);
    panel.replaceChildren(
      html("div", { className: "row" }, ...open.map((one) => {
        const is = html("button", { type: "button", textContent: one.name, onclick: () => { job = one; brief(); } });
        is.setAttribute("aria-pressed", one === job);
        return is;
      })),
      html("h2", { textContent: job.name }),
      html("p", { textContent: job.wants }),
      html("p", { textContent: "Go through other people's machines, in the order that you pick them:" }),
      html("div", { className: "row hops" }, ...HOPS.map((hop, at) => {
        const now = isAudited(hop.id) ? hop.hold / 2 : hop.hold, place = picked.indexOf(hop.id);
        const is = html("button", { type: "button", onclick: () => pick(hop.id) }, `${at + 1} ${hop.name}${place < 0 ? "" : ` · ${place + 1}`}`,
          html("small", { textContent: `+${hop.lag} s late` }), html("small", { textContent: `+${now} s to trace${isAudited(hop.id) ? " (audited)" : ""}` }));
        is.setAttribute("aria-pressed", place >= 0);
        return is;
      })),
      html("p", { className: "sum", textContent: `An order takes ${plural(lag)} to arrive. The trace takes ${long} s to find you.` }),
      ...(audited.length ? [html("p", { textContent: `Somebody has read the logs you left at: ${audited.join(", ")}.` })] : []),
      html("div", { className: "row" }, html("button", { type: "button", textContent: "Ring Pia", onclick: enter })),
    );
  };
  const pick = (id) => {
    picked = picked.includes(id) ? picked.filter((one) => one !== id) : [...picked, id];
    brief();
  };

  // --- During it.

  const build = () => {
    const floors = job.floors, tall = floors * HIGH;
    const root = svg("svg", { viewBox: `0 0 480 ${tall + 4}` });
    const down = (floor) => tall - floor * HIGH;
    const tag = (name, x, y) => {
      const ring = svg("circle", { cx: x, cy: y, r: 0, fill: "none", stroke: "#ff8a1f", "stroke-width": 2 });
      const box = svg("rect", { x: x - 10, y: y - 7, width: 20, height: 14, fill: "#101312", stroke: "#ff8a1f" });
      root.append(svg("g", { "data-tag": name }, svg("rect", { x: x - 16, y: y - 12, width: 32, height: 26, fill: "transparent" }),
        ring, box, svg("text", { x, y: y + 3.4, "text-anchor": "middle" }, name.toUpperCase())));
      return { ring, box };
    };
    for (let floor = 0; floor < floors; floor += 1) {
      root.append(svg("rect", { x: 1, y: down(floor) - HIGH + 2, width: 478, height: HIGH - 2, fill: "#39443f", stroke: "#7e8c82" }));
    }
    const nooks = state.nooks.map(({ floor, x }) => {
      const is = svg("rect", { x: x * 10 - 9, y: down(floor) - 36, width: 18, height: 36, fill: "#1c2320", stroke: "#7e8c82", "stroke-dasharray": "3 2" });
      root.append(is);
      return is;
    });
    job.path.forEach(([floor, x], at) => {
      const next = job.path[at + 1];
      if (next && next[0] !== floor) {
        for (const one of [floor, next[0]]) root.append(svg("path", { d: `M${x * 10 - 8} ${down(one)}h5v-6h5v-6h5v-6h5v-6`, fill: "none", stroke: "#7e8c82", "stroke-width": 2 }));
      }
      if (job.path[at][2]) root.append(svg("text", { x: x * 10, y: down(floor) - 3, "text-anchor": "middle", fill: "#fff3d6", style: "" }, "✕"));
    });
    const lights = state.lights.map(({ floor, from, to }, at) => {
      const shade = svg("rect", { x: from * 10, y: down(floor) - HIGH + 3, width: (to - from) * 10, height: HIGH - 4, fill: "#050706", opacity: 0 });
      const lamp = svg("path", { d: `M${from * 10} ${down(floor) - HIGH + 5}H${to * 10}`, stroke: "#fff3d6", "stroke-width": 2.5 });
      root.append(shade, lamp);
      return { shade, lamp, at };
    });
    const cones = state.guards.map(() => { const is = svg("path", { fill: "#e5382b", opacity: 0.32 }); root.append(is); return is; });
    const trail = svg("path", { fill: "none", stroke: "#eee93c", "stroke-width": 2, "stroke-dasharray": "1 4", "stroke-linecap": "round" });
    const there = svg("g", { opacity: 0.75 }, svg("circle", { cx: 0, cy: -24, r: 4.5, fill: "none", stroke: "#eee93c" }), svg("path", { d: "M-4 -18h8v18h-8z", fill: "none", stroke: "#eee93c" }));
    root.append(trail, there);
    const doors = state.doors.map(({ floor, x }, at) => {
      const leaf = svg("rect", { x: x * 10 - 2.5, y: down(floor) - HIGH + 18, width: 5, height: HIGH - 18, fill: "#c9cfbf" });
      root.append(leaf);
      return { leaf, high: HIGH - 18, y: down(floor) - HIGH + 18, ...tag(`d${at + 1}`, x * 10, down(floor) - HIGH + 11) };
    });
    const phones = state.phones.map(({ floor, x }, at) => {
      const is = svg("rect", { x: x * 10 - 4, y: down(floor) - 30, width: 8, height: 11, fill: "#c9cfbf" });
      root.append(is);
      return { is, ...tag(`p${at + 1}`, x * 10, down(floor) - HIGH + 11) };
    });
    lights.forEach((light) => {
      const { floor, from, to } = state.lights[light.at];
      Object.assign(light, tag(`l${light.at + 1}`, (from + to) * 5, down(floor) - HIGH + 14));
    });
    const person = (fill) => {
      const mark = svg("text", { x: 0, y: -33, "text-anchor": "middle" });
      const body = svg("g", {}, svg("circle", { cx: 0, cy: -24, r: 4.5, fill }), svg("path", { d: "M-4 -18h8l1 18h-10z", fill }), svg("path", { d: "M2 -26l6 2l-6 2z", fill }));
      const all = svg("g", {}, body, mark);
      root.append(all);
      return { all, body, mark };
    };
    const guards = state.guards.map(() => person("#ff6a5c")), pia = person("#eee93c");
    root.addEventListener("click", (event) => { const name = event.target.closest("[data-tag]")?.dataset.tag; if (name) give(name); });
    house.replaceChildren(root);

    const many = state.wire.length, wide = 460 / many;
    const line = svg("svg", { viewBox: "0 0 500 74", preserveAspectRatio: "xMidYMid meet" });
    line.append(svg("path", { d: "M20 38H480", stroke: "#7e8c82", "stroke-width": 2 }));
    const hot = svg("path", { stroke: "#e5382b", "stroke-width": 4 });
    line.append(hot);
    const nodes = ["You", ...state.wire.slice(0, -1).map(({ id }) => HOPS.find((hop) => hop.id === id).name), "Building"].map((name, at) => {
      const dot = svg("circle", { cx: 20 + at * wide, cy: 38, r: 6, fill: "#101312", stroke: "#c9cfbf", "stroke-width": 2 });
      const label = svg("text", { x: 20 + at * wide, y: 62, "text-anchor": at ? (at === many ? "end" : "middle") : "start" }, name);
      if (at === many) label.setAttribute("x", 492);
      if (!at) label.setAttribute("x", 8);
      const group = svg("g", { "data-hop": at }, svg("rect", { x: 20 + at * wide - 30, y: 24, width: 60, height: 46, fill: "transparent" }), dot, label);
      line.append(group);
      return dot;
    });
    const tracer = svg("path", { fill: "#e5382b", d: "M-9 0L7 -9V9z" }), lamps = svg("g"), left = svg("text", { x: 492, y: 12, "text-anchor": "end" });
    line.append(tracer, lamps, left);
    line.addEventListener("click", (event) => {
      const id = event.target.closest("[data-order]")?.dataset.order, hop = event.target.closest("[data-hop]")?.dataset.hop;
      if (id && !isFrozen) pull(state, Number(id)); else if (hop) wipe(Number(hop));
    });
    wire.replaceChildren(line);
    view = { down, nooks, lights, cones, trail, there, doors, phones, guards, pia, hot, nodes, tracer, lamps, left, wide, many };
  };

  const enter = () => {
    plays += 1;
    state = begin(job, hops(), (seed + plays * 7919) >>> 0);
    [screen, wiped, wiping, letter, isFrozen] = ["job", new Set(), 0, "", false];
    bot = asked.has("robot") ? robot({ reaction: Number(asked.get("robot")) || 300, leads: !asked.has("late"), seed }) : undefined;
    path = ahead(state, Math.max(3 * RATE, state.lag));
    says.textContent = "I'm in.";
    panel.hidden = true;
    build();
    host.focus({ preventScroll: true });
  };
  const give = (name) => { if (screen === "job" && !isFrozen) order(state, name); };
  const wipe = (hop) => {
    if (screen !== "clean" || wiping || wiped.has(hop) || hop < 1 || hop >= state.wire.length || traceAt(state) <= hop) return;
    wiping = { hop, left: WIPE };
  };
  const button = (does) => (event) => { does(); event.currentTarget.blur(); host.focus({ preventScroll: true }); };
  stop.onclick = button(() => { if (screen === "job" && !isFrozen) hold(state); else if (screen === "clean") finish(); });
  ice.onclick = button(() => { if (screen === "job") isFrozen = !isFrozen; });

  // The page's own bindings go by where a key is, and these go by what is printed on it.
  const key = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const is = event.key.toLowerCase();
    if (screen === "brief") {
      if (/^[1-5]$/.test(is)) pick(HOPS[is - 1].id);
      if (is === "enter" && event.composedPath()[0] === host) enter();
      return;
    }
    if (screen === "clean") {
      if (/^[1-9]$/.test(is)) wipe(Number(is));
      if (is === "enter" || is === " ") { event.preventDefault(); finish(); }
      return;
    }
    if (screen === "end") { if (is === "enter" && event.composedPath()[0] === host) panel.querySelector("button")?.click(); return; }
    if (event.repeat) return;
    if (is === " ") { event.preventDefault(); if (!isFrozen) hold(state); }
    else if (is === "backspace") { event.preventDefault(); if (letter) letter = ""; else if (!isFrozen) pull(state); }
    else if (is === "f") isFrozen = !isFrozen;
    else if ("dpl".includes(is)) letter = is;
    else if (/^[1-9]$/.test(is) && letter) { give(letter + is); letter = ""; }
  };
  host.addEventListener("keydown", key);

  // --- After it.

  const finish = () => {
    if (screen !== "clean") return;
    const dirty = state.wire.slice(0, -1).filter((_, at) => !wiped.has(at + 1)).map(({ id }) => id);
    kept.count += 1;
    dirty.forEach((id) => { kept.due[id] = kept.count + 1; });
    kept.done = Math.max(kept.done, JOBS.indexOf(job) + 1);
    save.write(1, kept);
    end("Out, and nobody the wiser", [
      `${Math.round(state.tick / RATE)} seconds in the building, ${state.sent} orders${state.pia.excuses ? "" : ", and one chat with a guard"}.`,
      dirty.length ? `You left your name at: ${dirty.map((id) => HOPS.find((hop) => hop.id === id).name).join(", ")}. Somebody will read that, two jobs from now.` : "You left nothing behind.",
    ], JOBS.indexOf(job) + 1 < JOBS.length ? "Next job" : "That's all of them, for now", () => { job = JOBS[Math.min(JOBS.indexOf(job) + 1, JOBS.length - 1)]; brief(); });
  };
  const end = (title, lines, does, then) => {
    screen = "end";
    panel.hidden = false;
    panel.replaceChildren(html("h2", { textContent: title }), ...lines.map((text) => html("p", { textContent: text })),
      html("div", { className: "row" }, html("button", { type: "button", textContent: does, onclick: then }),
        html("button", { type: "button", textContent: "Change the route", onclick: brief })));
  };
  const over = () => {
    if (state.over === "out") { screen = "clean"; return; }
    const was = state.over === "caught" ? ["They've got Pia", "She'll be out by teatime. She's telling them about her knees."] : ["They've found you", "The trace got to the end of the wire. Pia had to climb out of a window, and she'd like you to know that."];
    end(was[0], [was[1]], "Again", enter);
  };

  const hear = ([kind, about]) => {
    if (kind === "held") speak(isHidden(state) ? "hidden" : "held"); else speak(kind);
    const notes = { sent: [900, 900, 0.03], landed: [180, 140, 0.09], pulled: [500, 300, 0.05], met: [1200, 1700, 0.09], excuse: [300, 260, 0.2], picks: [140, 150, 0.2] }[kind];
    if (notes) sound.tone({ from: notes[0], to: notes[1], length: notes[2], shape: "square", loud: 0.08 });
    if (kind === "landed" && about[0] === "p") for (const at of [0, 0.25, 0.9, 1.15]) sound.tone({ from: 440, length: 0.2, at, loud: 0.05 });
  };

  if (asked.has("job")) job = JOBS[Math.min(Math.max(Number(asked.get("job")) || 1, 1), JOBS.length) - 1];
  else job = JOBS[Math.min(kept.done, JOBS.length - 1)];
  if (asked.has("hops")) { picked = asked.get("hops").split(",").filter((id) => HOPS.some((hop) => hop.id === id)); enter(); } else brief();

  return {
    step() {
      if (screen === "job" && !isFrozen) {
        bot?.(state);
        step(state);
        state.events.splice(0).forEach(hear);
        if (state.tick % 4 === 0) path = ahead(state, Math.max(3 * RATE, state.lag));
        if (state.over) over();
      } else if (screen === "clean") {
        state.trace.at += 1;
        if (state.trace.at >= state.hold) {
          state.over = "traced";
          over();
        } else if (wiping) {
          wiping.left -= 1;
          if (traceAt(state) <= wiping.hop) wiping = undefined;
          else if (!wiping.left) { wiped.add(wiping.hop); wiping = undefined; }
        }
      }
    },
    draw() {
      if (screen === "brief" || screen === "end" || !view) return;
      const { down } = view, { pia } = state;
      state.lights.forEach((light, at) => { move(view.lights[at].shade, { opacity: light.dark ? 0.78 : 0 }); move(view.lights[at].lamp, { opacity: light.dark ? 0.15 : 1 }); });
      state.doors.forEach((door, at) => { const { leaf, high } = view.doors[at]; move(leaf, { height: door.open ? 6 : high, opacity: door.open && door.open < 40 && !settings.calm && door.open % 16 < 8 ? 0.6 : 1 }); });
      state.phones.forEach((phone, at) => {
        const shake = phone.ring && !settings.calm ? Math.sin(state.tick * 1.3) * 2 : 0;
        move(view.phones[at].is, { fill: phone.ring ? "#ff8a1f" : phone.calls >= RULES.calls ? "#5b645e" : "#c9cfbf", transform: `translate(${shake} 0)` });
      });
      for (const [kind, all] of [["d", view.doors], ["p", view.phones], ["l", view.lights]]) {
        all.forEach(({ ring }, at) => {
          const coming = state.orders.find((one) => one.name === `${kind}${at + 1}`);
          move(ring, { r: coming ? 11 + (1 - (state.tick - coming.from) / state.lag) * 22 : 0 });
        });
      }
      const place = (is, { floor, x }) => move(is, { transform: `translate(${x * 10} ${down(floor)})` });
      state.guards.forEach((guard, at) => {
        const { all, body, mark } = view.guards[at], far = reach(state, guard) * 10, y = down(guard.floor);
        place(all, guard);
        move(body, { transform: `scale(${guard.way} 1)` });
        mark.textContent = guard.sees ? "?!" : { talk: "blah", answer: "phone", idle: "…", heard: "?", excuse: "?" }[guard.does] ?? (guard.fooled ? "ah" : "");
        move(view.cones[at], { d: far ? `M${guard.x * 10} ${y - 24}h${far * guard.way}v23h${-far * guard.way}z` : "" });
      });
      if (pia.does === "stairs") {
        const next = state.path[pia.leg], share = 1 - pia.left / RULES.stairs;
        place(view.pia.all, { x: pia.x, floor: pia.floor + (next.floor - pia.floor) * share });
      } else place(view.pia.all, pia);
      move(view.pia.all, { opacity: isHidden(state) ? 0.45 : 1 });
      move(view.pia.body, { transform: `scale(${pia.way} 1)` });
      view.pia.mark.textContent = { pick: "picking", wait: "door?", work: "working", talk: "…" }[pia.does] ?? (pia.held ? "stopped" : "");
      const soon = path.slice(0, 3 * RATE);
      let d = "", last;
      soon.forEach((at, many) => { if (many % 6) return; d += `${last?.floor === at.floor ? "L" : "M"}${at.x * 10} ${down(at.floor) - 3}`; last = at; });
      move(view.trail, { d });
      const lands = path[Math.min(state.lag, path.length) - 1];
      move(view.there, { opacity: lands && state.lag > 20 ? 0.8 : 0 });
      if (lands) place(view.there, lands);

      const at = traceAt(state), x = 20 + at * view.wide;
      move(view.tracer, { transform: `translate(${x} 38)`, opacity: state.trace.is ? 1 : 0 });
      move(view.hot, { d: state.trace.is ? `M${x} 38H480` : "" });
      view.left.textContent = state.trace.is ? `${Math.max(0, (state.hold - state.trace.at) / RATE).toFixed(0)} s until they find you` : "Nobody's looking yet";
      view.lamps.replaceChildren(...state.orders.map((one) => svg("g", { "data-order": one.id, transform: `translate(${20 + orderAt(state, one) * view.wide} 38)` },
        svg("rect", { x: -14, y: -24, width: 28, height: 40, fill: "transparent" }), svg("circle", { r: 6, fill: "#ff8a1f" }), svg("text", { y: -10, "text-anchor": "middle" }, one.name.toUpperCase()))));
      view.nodes.forEach((dot, hop) => {
        const isDone = wiped.has(hop), isGone = state.trace.is && at <= hop && hop < view.many;
        move(dot, { fill: isDone ? "#8fd0a8" : isGone ? "#e5382b" : wiping?.hop === hop ? "#ff8a1f" : "#101312", r: wiping?.hop === hop ? 6 + 6 * (1 - wiping.left / WIPE) : 6 });
      });
      typed.textContent = screen === "clean" ? "" : `${letter.toUpperCase()}_`;
      if (screen === "clean") says.textContent = "She's out. Press a machine's number to wipe your name from it before the trace gets there, then hang up.";
      const does = screen === "clean" ? "Hang up" : pia.held ? "Go on" : "Hold";
      if (stop.textContent !== does) stop.textContent = does;
      ice.setAttribute("aria-pressed", isFrozen);
      ice.hidden = screen !== "job";
    },
    destroy() { host.removeEventListener("keydown", key); },
  };
};
