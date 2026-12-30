import { cards, fresh, homeFor, isLast, machines, settle } from "./campaign.js";
import { ending, letter, rack, route } from "./desk.js";
import { html, move } from "./draw.js";
import { ask, beginHome, go, typistStep, youStep } from "./home.js";
import { HOME, HOPS, JOBS } from "./jobs.js";
import { homeRobot, robot } from "./robot.js";
import { house, strip } from "./scene.js";
import { RATE, ahead, begin, hold, isHidden, isLaden, order, pull, step, traceAt, wayLeft } from "./sim.js";
import { tune } from "./tune.js";
import { LOST, SAYS, TYPES, YOURS } from "./words.js";

const VERSION = 2;
const at = (all, one) => all[Math.min(Math.max(one, 0), all.length - 1)];

export const mount = ({ stage, seed, dice, save, sound, settings, asked, say }) => {
  const host = stage.getRootNode().host, music = tune(sound);
  let kept = { ...fresh(), ...save.read(VERSION) }, screen = "rack", chosen, job, picked = [], state, view, letters = "", isFrozen = false, plays = 0, path = [], bot, shape = [1, 1, false];
  let speech = { text: "", until: 0 }, told = new Set(), backs = [], feet = 0, shown;
  const isShown = ["robot", "done", "refused", "end"].some((name) => asked.has(name));
  const keep = () => { if (!isShown) save.write(VERSION, kept); };

  // --- What's always on the stage during a job.

  const typed = html("output", { className: "typed" }), left = html("p", { className: "left" }, html("b"), html("span"));
  const press = (text, does, of = {}) => html("button", { type: "button", className: "key", textContent: text, onclick: (event) => { does(); event.currentTarget.blur(); host.focus({ preventScroll: true }); }, ...of });
  const stop = press("Stop", () => stay()), ice = press("Freeze", () => { isFrozen = !isFrozen; });
  const orders = html("div", { className: "orders" }), glass = html("div", { className: "glass" }), wire = html("div", { className: "glass wire" });
  const board = html("div", { className: "board" }, glass, html("div", { className: "low" }, html("div", { className: "city" }, wire, left), html("div", { className: "hand" }, typed, stop, ice), orders));
  const over = html("div", { className: "over" });
  stage.append(board, over);

  const show = (is) => { shown = is; over.replaceChildren(...(is ? [is] : [])); board.hidden = !view; over.classList.toggle("low", Boolean(is?.classList.contains("letter"))); };
  const talk = (all, long = 3.500, isYours = false) => {
    const text = Array.isArray(all) ? all[dice.below(all.length)] : all;
    if (!text) return;
    speech = { text, isYours, until: state.tick + Math.max(long, text.length * 0.062) * RATE };
    say(text);
  };

  // --- Before a job.

  const toRack = () => {
    view = undefined;
    screen = "rack";
    if (kept.isOver) { screen = "ending"; show(ending(kept, () => { kept = fresh(); keep(); toRack(); })); return; }
    if (isLast(kept) && !chosen?.isRefused && !chosen?.isDone) { home(); return; }
    const all = cards(kept);
    if (!chosen || (!chosen.isDone && !chosen.isRefused && !all.some((one) => one.job === chosen.job && one.isLost === chosen.isLost))) chosen = all.find((one) => !one.isLost);
    show(rack(kept, {
      chosen, choose: (one) => { chosen = one; toRack(); }, take: (one) => { job = one; picked = []; toRoute(); },
      no: (one) => { keep(); chosen = { job: one, isRefused: true }; toRack(); }, on: () => { chosen = undefined; toRack(); },
    }));
  };
  const toRoute = (isPicking = false) => {
    view = undefined;
    screen = "route";
    const all = machines(kept, job);
    if (!picked.length && !isPicking) picked = job.route.filter((id) => all.some((one) => one.id === id && !one.isShut));
    const last = picked.at(-1);
    const made = route(kept, job, { picked, last, change: (now) => { picked = now; toRoute(true); }, ring: enter, back: toRack, spent: () => { keep(); toRoute(); } });
    show(made.is);
    view = { route: made.sky };
    board.hidden = true;
    fit();
  };

  // --- During it.

  const hops = () => { const all = machines(kept, job); return picked.map((id) => all.find((one) => one.id === id) ?? HOPS.find((one) => one.id === id)); };
  const start = (now) => {
    state = now;
    [screen, letters, isFrozen, path] = ["job", "", false, []];
    speech = { text: "", until: 0 };
    const isHome = Boolean(job.isHome);
    view = { isHome, house: house(job, { isHome }), strip: strip(job, hops(), { isHome }) };
    glass.replaceChildren(view.house.is);
    wire.replaceChildren(view.strip.is);
    layOrders();
    show();
    fit();
    look();
    host.focus({ preventScroll: true });
  };
  const enter = () => {
    plays += 1;
    [told, backs, feet] = [new Set(), [], 0];
    const isHome = Boolean(job.isHome), from = (seed + plays * 7919) >>> 0;
    bot = !asked.has("robot") ? undefined : isHome ? homeRobot({ seed }) : robot({ reaction: Number(asked.get("robot")) || 300, seed });
    start(isHome ? beginHome(job, hops(), from) : begin(job, hops(), from));
  };
  const look = () => { path = view.isHome ? [] : ahead(state, Math.max(3 * RATE, state.lag)); };
  const isOn = () => screen === "job" && !isFrozen;
  const give = (name) => { if (isOn() && !view.isHome) order(state, name); };
  const shout = (kind) => { if (isOn() && view.isHome) ask(state, kind); };
  const stay = () => { if (!isOn()) return; if (view.isHome) go(state, 0); else hold(state); };

  /** The same orders as buttons, for a hand that hasn't a keyboard under it. */
  const layOrders = () => {
    if (view.isHome) {
      const legs = (text, way, name) => press(text, () => { if (isOn()) go(state, way); }, { ariaLabel: name });
      orders.replaceChildren(legs("Left", -1, "Walk left"), legs("Right", 1, "Walk right"), press("Door!", () => shout("d")), press("Phone!", () => shout("p")), press("Lights!", () => shout("l")));
      orders.dataset.floor = "home";
      return;
    }
    const next = state.pia.does === "stairs" ? state.path[state.pia.leg].floor : state.pia.floor, on = (all, letter) => all.map((one, many) => [one, `${letter}${many + 1}`]).filter(([one]) => one.floor === next).map(([one, name]) => [one.x ?? (one.from + one.to) / 2, name]);
    if (orders.dataset.floor === `${job.id} ${next}`) return;
    orders.dataset.floor = `${job.id} ${next}`;
    orders.replaceChildren(...[...on(state.doors, "d"), ...on(state.phones, "p"), ...on(state.lights, "l")].sort((a, b) => a[0] - b[0]).map(([, name]) => press({ d: "Door ", p: "Phone ", l: "Lights " }[name[0]] + name[1], () => give(name))));
  };
  glass.addEventListener("click", (event) => {
    const name = event.target.closest("[data-tag]")?.dataset.tag;
    if (name && view?.isHome) shout(name[0]); else if (name) give(name);
  });
  wire.addEventListener("click", (event) => {
    if (!isOn() || view.isHome) return;
    const id = event.target.closest("[data-order]")?.dataset.order, hop = event.target.closest("[data-hop]")?.dataset.hop;
    if (id) pull(state, Number(id)); else if (hop) give(`w${hop}`);
  });

  // The page's own bindings go by where a key is, and these go by what is printed on it.
  const down = new Set();
  const key = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const is = event.key.toLowerCase(), isButton = event.composedPath()[0] !== host, take = () => event.preventDefault();
    if (screen !== "job") {
      if (/^[1-9]$/.test(is) && screen === "route") over.querySelectorAll(".machine > button:first-child")[is - 1]?.click();
      else if (/^[1-9]$/.test(is) && screen === "rack") over.querySelectorAll("button.slot")[is - 1]?.click();
      else if (is === "enter" && !isButton) over.querySelector(".go")?.click();
      return;
    }
    if (is === "f" && !event.repeat) { isFrozen = !isFrozen; return; }
    if (view.isHome) {
      if (is === "arrowleft" || is === "arrowright") { take(); if (!event.repeat) { down.add(is); if (isOn()) go(state, is === "arrowleft" ? -1 : 1); } } else if (is === " ") { if (!isButton) { take(); stay(); } } else if (!event.repeat && "dpl".includes(is)) shout(is);
      return;
    }
    if (event.repeat) return;
    if (is === " ") { if (!isButton) { take(); stay(); } } else if (is === "backspace") { take(); if (letters) letters = ""; else if (isOn()) pull(state); } else if ("dplw".includes(is)) letters = is; else if (/^[1-9]$/.test(is) && letters) { give(letters + is); letters = ""; }
  };
  const lift = (event) => {
    const is = event.key.toLowerCase();
    if (!down.delete(is) || !isOn() || !view.isHome) return;
    if (!down.size) go(state, 0); else go(state, down.has("arrowleft") ? -1 : 1);
  };
  host.addEventListener("keydown", key);
  host.addEventListener("keyup", lift);

  /** The last night is started by whoever has read what it is. */
  const home = () => {
    job = homeFor(kept);
    picked = HOME.route;
    enter();
    screen = "said";
    show(letter("Outside Line", [
      "Nobody has a card for you tonight. Pia rings instead. There are men with hats on in your building, and she's at the dentist's, at the keyboard.",
      "“You fetch the cat, and I'll do the doors. It's only typing.”",
      `${shape[2] ? "Left and Right are your legs. Ask" : "Hold an arrow to walk. Press D, P or L to ask"} her for a door, a phone or the lights, and she'll find the key in the end. The last bus is in ${HOME.bus} seconds.`,
    ], [["Pick up the cat", () => { show(); screen = "job"; host.focus({ preventScroll: true }); }]]));
  };

  // --- After it.

  /** The latest place to go on from that's far enough back, leaves enough time to get out, and hasn't gone wrong twice. */
  const back = () => backs.findLast((one) => state.tick - one.tick > 6 * RATE && !(one.goes >= 2) && (!(one.trace.is || one.isHome) || one.hold - one.trace.at > wayLeft(one) * 1.25));
  const lose = () => {
    const [title, line] = LOST[job.isHome && state.over === "caught" ? "home" : state.over], from = back();
    screen = "end";
    show(letter(title, [line], [
      ...(from ? [[`Go back ${Math.round((state.tick - from.tick) / RATE)} seconds`, () => { from.goes = (from.goes ?? 0) + 1; const now = Object.assign(structuredClone(from), { dice: (from.dice + from.goes * 7919) >>> 0 }); backs = backs.slice(0, backs.indexOf(from) + 1); start(now); }]] : []),
      ["From the beginning", enter], ...(job.isHome ? [] : [["Another way there", toRoute]]),
    ]));
  };
  const finish = () => {
    screen = "end";
    if (job.isHome) { settle(kept, HOME, []); keep(); toRack(); return; }
    const isNew = kept.jobs[job.id] !== "done", names = state.wire.slice(0, -1).filter((_, one) => state.names[one + 1]).map(({ id }) => id);
    settle(kept, job, names);
    keep();
    const where = names.map((id) => HOPS.find((one) => one.id === id).name.toLowerCase());
    show(letter("Out", [
      job.done,
      where.length ? `Your name's still in the ${where.join(" and the ").replace(/ and the (?=.* and )/g, ", the ")}.${isNew ? " Somebody will read it, two jobs from now." : ""}` : "You left your name nowhere.",
    ], [["Back to the cards", () => { chosen = undefined; toRack(); }]]));
    chosen = undefined;
  };

  const hear = ([kind, about]) => {
    music.hear(kind, about);
    if (kind === "stairs" || kind === "got") { const now = structuredClone(state); now.events.length = 0; if (!state.guards.some((guard) => guard.sees)) backs.push(now); }
    if (view.isHome) { if (kind === "asked" && dice() < 0.6) talk(TYPES[about[0]], 2.200); else if (TYPES[kind]) talk(TYPES[kind], 2.200); else if (kind === "excuse") talk(YOURS, 3, true); else if (kind === "band") talk("That's Bettina!"); return; }
    if (kind === "waits" && state.orders.some(({ name }) => name[0] === "d")) return;
    if (kind === "got" && job.coach.some(([when]) => !told.has(when) && when(state))) return;
    if (kind === "held") talk(isHidden(state) ? SAYS.hidden : SAYS.held, 2); else if (SAYS[kind]) talk(SAYS[kind], kind === "excuse" ? 3 : 2.500);
  };
  const guide = () => {
    if (state.tick < speech.until || state.tick < 20) return;
    const one = job.coach?.find(([when]) => !told.has(when) && when(state));
    if (!one) return;
    told.add(one[0]);
    talk(one[1], 4);
  };

  const fit = () => {
    const [, , isNarrow] = shape;
    if (view?.route) { const { width, height } = view.route.is.getBoundingClientRect(); view.route.size(width, height, isNarrow); view.route.draw(undefined, {}); }
    if (!view?.house) return;
    const a = glass.getBoundingClientRect(), b = wire.getBoundingClientRect();
    view.house.size(a.width, a.height, isNarrow);
    view.strip.size(b.width, b.height, isNarrow);
  };

  // --- What an address can ask for: a job, a route, a player made of numbers, orders at given steps, and earlier jobs.

  const script = new Map((asked.get("script") ?? "").split(",").filter(Boolean).map((one) => one.split(":")));
  for (const id of (asked.get("done") ?? "").split(",").filter(Boolean)) { const one = JOBS.find((any) => any.id === id); if (one) settle(kept, one, []); }
  for (const id of (asked.get("refused") ?? "").split(",").filter(Boolean)) kept.jobs[id] = "refused";
  const wanted = asked.get("job");
  if (asked.has("end")) kept.isOver = true;
  if (wanted === "home") { home(); if (asked.has("at")) { show(); screen = "job"; } } else if (wanted) {
    job = JOBS.find(({ id }) => id === wanted) ?? at(JOBS, (Number(wanted) || 1) - 1);
    if (asked.has("hops")) { picked = asked.get("hops").split(",").filter((id) => HOPS.some((one) => one.id === id)); enter(); } else toRoute();
  } else toRack();

  return {
    step() {
      if (!isOn()) return;
      bot?.(state);
      const now = script.get(String(state.tick));
      if (now === "hold") hold(state); else if (now) order(state, now);
      if (view.isHome) step(state, { walks: youStep, types: typistStep }); else step(state);
      state.events.splice(0).forEach(hear);
      guide();
      if (state.pia.does === "walk" && !state.pia.held && (!view.isHome || state.wish)) {
        const foot = Math.floor((state.pia.x * 10) / (isLaden(state) ? 12 : 8.800));
        if (foot !== feet) music.step(isLaden(state), view.isHome);
        feet = foot;
      }
      if (state.tick % 4 === 0 && !view.isHome) look();
      if (state.over) { if (state.over === "out") finish(); else lose(); }
    },
    draw() {
      music.trace(screen === "job" && state?.trace.is ? 1 - traceAt(state) / state.wire.length : undefined);
      if (!view?.house) return;
      const isCalm = settings.calm;
      const text = state.tick < speech.until && !shown ? speech.text : "", isHers = view.isHome && !speech.isYours;
      view.house.draw(state, { soon: path, text: isHers ? "" : text, isCalm });
      view.strip.draw(state, { isCalm, text: isHers ? text : "" });
      layOrders();
      const seconds = Math.max(0, Math.ceil((state.hold - state.trace.at) / RATE)), isTimed = view.isHome || state.trace.is;
      const [many, what] = left.children;
      many.textContent = isTimed ? seconds : "";
      what.textContent = view.isHome ? "seconds until the bus" : isTimed ? "seconds until he finds you" : "Nobody's on the wire yet";
      typed.textContent = view.isHome ? state.typist.text.toUpperCase() : letters.toUpperCase();
      const does = view.isHome ? "Stand still" : state.pia.held ? "Go on" : "Stop";
      if (stop.textContent !== does) stop.textContent = does;
      ice.setAttribute("aria-pressed", isFrozen);
      move(board, { "data-frozen": isFrozen });
    },
    resize(width, height) {
      shape = [width, height, width < height];
      stage.style.setProperty("--u", `${width / (shape[2] ? 390 : 1050)}px`);
      stage.classList.toggle("tall", shape[2]);
      fit();
    },
    destroy() { host.removeEventListener("keydown", key); host.removeEventListener("keyup", lift); },
  };
};
