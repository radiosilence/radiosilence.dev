// The page: which picture is up, the words under it or in it, and what the keys, the mouse and a finger do.
// The rules are in play.js, the wires in wire.js and every word in script.js.

import * as cabinet from "./cabinet.js";
import { arcs, behind, bolts, crowd, her } from "./crowd.js";
import { at, INK } from "./light.js";
import { noises } from "./noises.js";
import { TOP, WIDE } from "./paint.js";
import { BOLT, CUT, VAN, mend, play } from "./play.js";
import { EARS, wanderer } from "./robot.js";
import { scene } from "./scene.js";
import { PEOPLE, PHONES, STREETS } from "./script.js";
import { street } from "./streets.js";
import { APART, drive, row } from "./van.js";
import { written } from "./wire.js";

const FEET = 137, LOCK = 340, SAVED = 2;
const isTouch = matchMedia("(pointer: coarse)").matches;
/** What is written by each socket. */
const CARDS = { 1: "Bright Spot", 2: "Cab rank", 3: "Barge Lock", 4: "Buses", 5: "Casualty", 6: "Marlow Ct", 7: "Lay-by", spot: "Washing", apex: "Cabs", vera: "Flat 5B", x: "" };
const KEYS = { spot: "8", apex: "9", vera: "0", x: "X" };
const keyOf = (id) => KEYS[id] ?? id;

const make = (tag, props = {}, ...inside) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...inside);
  return element;
};
const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };

export const mount = ({ stage, dice, input, sound, save, settings, asked, say }) => {
  /* Starting somewhere else: ?night=2&taken=1,7&flags=robbed&open=call:bo2 */
  const list = (name) => (asked.get(name) ?? "").split(",").filter(Boolean);
  const isPlaced = ["night", "taken", "flags", "open"].some((name) => asked.has(name));
  const was = isPlaced
    ? { night: Number(asked.get("night") ?? 1), taken: list("taken").map(Number), flags: list("flags"), known: list("known") }
    : mend(save.read(SAVED));
  const game = play({ was, keep: (record) => { if (!isPlaced) save.write(SAVED, record); }, hear: ({ who, text }) => say(who ? `${who}: ${text}` : text) });
  const { s } = game;
  const [where, which] = (asked.get("open") ?? "").split(":");
  if (where === "street") game.jump.arrive(which);
  if (["cabinet", "ring"].includes(where)) { s.street = which ?? "cutler"; game.jump.open(where); }
  if (where === "call") { s.street = game.streetOf(which); game.jump.begin(which); }
  if (where === "last") game.jump.home();
  if (asked.has("x")) s.x = Number(asked.get("x"));

  const robot = asked.get("robot"), ear = EARS[robot]?.(), wander = robot === "wander" ? wanderer({ dice }) : null;
  const guest = asked.get("guest"), guestAt = Number(asked.get("guestat") ?? 60);

  const digits = Object.fromEntries(Array.from({ length: 10 }, (_, digit) => [`d${digit}`, [`Digit${digit}`, `Numpad${digit}`]]));
  input.bind({
    left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"], up: ["KeyW", "ArrowUp"], down: ["KeyS", "ArrowDown"],
    use: ["KeyE", "Space", "Enter"], ring: ["KeyR"], cut: ["KeyQ"], x: ["KeyX"], point: ["Pointer"], ...digits,
  });

  let steps = 0, queued = {}, chosen = 0, socket = "1";
  let walked = 0, shownX = s.x, camera = null, isOnPhone = false, ringing = 0, onStreet = s.street, isInside = false, aim = null, spoken = 0, clipAt = null, drove = 0;
  const heard = noises(sound), pictures = scene(), dusk = new Uint8Array(pictures.now.length);
  const press = (name) => { queued[name] = true; };
  const button = (label, does, props = {}) => {
    const made = make("button", { type: "button", ...props });
    made.append(label);
    made.addEventListener("click", does);
    return made;
  };

  /* What the page is made of: one canvas, and the words over it. */
  const canvas = make("canvas"), on = canvas.getContext("2d");
  const plate = make("div", { className: "plate" }), card = make("div", { className: "card" });
  const top = make("div", { className: "top" }), hint = make("p", { className: "hint" }), keys = make("div", { className: "keys" });
  const pairs = Object.fromEntries(["a", "b", "c"].map((side) => [side, button("", () => { queued.wire = side; }, { className: `pair ${side}` })]));
  const plugs = Object.fromEntries(cabinet.SOCKETS.map((id) => [id, button("", () => { queued.plug = id; }, { className: "socket" })]));
  const inside = make("div", { className: "inside" }, top, hint, ...Object.values(pairs), ...Object.values(plugs), keys);
  const root = make("div", { className: "ooo" }, canvas, plate, inside, card);
  stage.append(root);
  // The game answers a press at once, so a finger can lift on a button that wasn't there when it went down. That isn't a click.
  let under = null;
  const buttonAt = ({ target }) => target.closest("button") ?? target;
  root.addEventListener("pointerdown", (event) => { under = buttonAt(event); }, true);
  root.addEventListener("click", (event) => {
    if (event.detail && under && under !== buttonAt(event)) event.stopPropagation();
    under = null;
  }, true);

  let image = null, ink = null, size = { wide: 300, high: 169, up: 26, one: 3.5, isSmall: false }, plan = cabinet.layout(300, 169);
  let painted = "", board = null, boardFor = "";

  /* Words. */

  /** One line that somebody says. The caller's comes a piece at a time. */
  const speech = () => {
    const [line] = s.say, words = make("p", { className: line.kind }), spans = [], born = steps;
    if (line.pieces) line.pieces.forEach(({ text, voice, isLost }) => { spans.push(make("span", { className: `f${voice}${isLost ? " lost" : ""}` }, text)); words.append(spans.at(-1), " "); });
    else words.textContent = line.text;
    return { nodes: [...(line.who ? [make("p", { className: "who" }, line.who)] : []), words], touch: () => spans.forEach((span, index) => { span.style.visibility = steps - born >= index * 16 ? "visible" : "hidden"; }) };
  };
  const fill = (element, ...nodes) => element.replaceChildren(...nodes);

  const drawStreetWords = () => {
    const text = make("p"), small = make("p", { className: "hint" }), act = make("button", { type: "button" });
    input.button(act, "use");
    fill(plate, text, act, small);
    let before = null;
    return () => {
      const spot = game.near(), { bolts: out, note } = s, name = spot?.id && PHONES[spot.id] ? `${PHONES[spot.id].name}. ` : "", looks = s.ringing ? `${name}It's ringing.` : note ? note.text : spot ? `${name}${game.looks(spot)}` : "";
      if (looks !== before) { before = looks; text.textContent = looks; if (looks) say(looks); }
      plate.classList.toggle("bare", !looks);
      act.hidden = !spot || ["bolts", "thing"].includes(spot.kind) || Boolean(s.isLast && s.lastDone && s.lastly.queue);
      write(act, spot?.kind === "phone" ? (s.ringing ? "Answer it" : out === 4 ? (s.held ? "Let go, then hold to cut the cable" : "Hold to cut the cable") : out ? `Hold to unscrew. ${out} of 4` : "Hold to unscrew") : spot?.kind === "van" ? (s.isLast ? "Drive home" : "Get in") : "Open");
      write(small, spot ? "" : s.isLast ? STREETS[s.street].name : s.isSent && game.calls().length ? `${STREETS[s.street].name}. There's a lamp lit on the cabinet.` : `${STREETS[s.street].name}. ${isTouch ? "Tap where to go." : "A and D to walk, E to do things, or click."}`);
    };
  };
  const drawSaid = (to) => {
    const { nodes, touch } = speech();
    fill(to, make("div", { className: "speech" }, ...nodes), ...(to === plate ? [button("Go on", () => press("use"))] : []));
    return touch;
  };
  const drawMenu = () => {
    const all = s.menu.map(({ id, label }, index) => button(`${index + 1}. ${label}`, () => { queued.pick = id; }));
    chosen = 0;
    say("Where to?");
    const pencil = game.pencil();
    fill(plate, make("p", { className: "who" }, "Where to?"), ...(pencil ? [make("p", { className: "told" }, pencil)] : []), make("div", { className: "menu" }, ...all));
    return () => all.forEach((made, index) => made.classList.toggle("on", index === chosen));
  };
  const drawCard = () => {
    const { title, text, pencil, button: label, isList } = s.card;
    say(`${title} ${text}`);
    const words = make("div", { className: "words" }, ...[...(isList ? text.split("\n\n") : [text]), pencil].filter(Boolean).map((part) => make("p", { className: part === pencil ? "pencil" : "" }, part)));
    words.dataset.own = "";
    card.className = `card ${title ? "count" : isList ? "sheet list" : "sheet"}`;
    fill(card, make("div", {}, ...(title ? [make("h2", {}, title)] : []), words, button(label, () => press("use"))));
    // A long one is read by scrolling it, with a finger, a wheel or the keys.
    return () => { words.scrollTop += (input.held("down") ? 4 : 0) - (input.held("up") ? 4 : 0); };
  };
  const drawCalls = () => {
    const live = s.menu.filter(({ isLive }) => isLive), all = live;
    chosen = 0;
    say("The street cabinet");
    const made = all.map(({ id, label, isLive }) => button(label, () => { queued.pick = id; }, { className: isLive ? "live" : "" }));
    fill(top, make("p", { className: "who" }, live.length ? "Somebody's on the line" : "Nothing on the wires"), make("div", { className: "calls" }, ...made));
    return () => { made.forEach((one, index) => one.classList.toggle("on", index === chosen)); write(hint, s.note?.text ?? (size.isSmall ? "" : "Listen in, or plug in below to ring somebody.")); };
  };
  const drawPlug = () => {
    socket = s.menu.find(({ id, isOff }) => id === socket && !isOff)?.id ?? s.menu.find(({ isOff }) => !isOff).id;
    fill(top, make("div", { className: "speech" }, make("p", { className: "who" }, "Ring who?"), make("p")));
    say("Ring who?");
    let before = "";
    return () => {
      const one = s.menu.find(({ id }) => id === socket), text = `${one.label}${one.note && one.note !== "dead" ? `, ${one.note}` : ""}`;
      if (text !== before) { before = text; top.lastChild.lastChild.textContent = text; say(text); }
      write(hint, s.wire && size.isSmall ? "They'll hear whatever you hear. The call's holding." : s.wire ? "They'll hear whatever you hear, from when they pick up. The call's holding while you choose." : isTouch ? "Tap a socket to plug in." : "Left and right, then E. Or press its number, or click it.");
    };
  };
  const drawPaper = () => {
    const { wire } = s, { call } = wire, paper = make("div", { className: "paper" }), rows = new Map();
    fill(top, make("p", { className: "who" }, call.line), paper);
    return () => {
      call.lines.forEach((line, index) => {
        if (wire.now < line.from) return;
        const text = written(line, wire.heard[index]), isPast = wire.now > line.to, isLost = !text && isPast;
        if (!text && !isLost) return;
        let one = rows.get(index);
        if (!one) {
          one = make("div", { className: `${line.side}${line.isAside ? " aside" : ""}` }, make("b", {}, line.side === "c" ? "No label" : call[line.side]), make("span"));
          rows.set(index, one);
          const next = [...rows.keys()].filter((key) => key > index).sort((x, y) => x - y)[0];
          paper.insertBefore(one, next === undefined ? null : rows.get(next));
        }
        const wanted = isLost ? "· · ·" : isPast ? text : text.replace(/ —$/, "");
        if (one.dataset.text === wanted) return;
        one.dataset.text = wanted;
        one.classList.toggle("lost", isLost);
        if (line.side !== "c" || isLost) { one.lastChild.textContent = wanted; return; }
        // The third pair's words keep the lettering of whichever phone each came off.
        fill(one.lastChild, ...line.words.flatMap(({ word, voice, isLost: isOut }, at2) => [make("span", { className: `f${voice}${isOut ? " lost" : ""}` }, isOut ? word : wire.heard[index][at2] ? word : "—"), " "]));
      });
      const { guest: them } = wire, name = them && PEOPLE[them.who].who, isNew = s.known.length < 5;
      write(hint, s.note ? s.note.text : wire.isOver ? "They've gone." : them && !them.isOn ? "Ringing." : them ? (isNew ? `${name || "Whoever it is"} hears what you hear, from here on. Take the clip off and neither of you hears a thing.` : `${name || "Whoever it is"} hears what you hear.`)
        : !wire.want ? (call.hasThird ? "Three wires now, and still one good ear." : `Two wires, one clip, one good ear. ${isTouch ? "Tap a wire to clip on to it." : "W for the top one, S for the bottom, or click a wire."}`) : wire.turns < 3 && s.known.length < 3 ? "You only get the end you're clipped to. It takes a moment to swap, so look along the wire." : "");
    };
  };

  /** The names by the sockets and on the wires, and the buttons along the foot of the cabinet. */
  let keysFor = "";
  const touchInside = () => {
    const { wire, mode } = s, isTalk = mode === "say", all = game.numbers(wire ? game.boxOf(wire.id) : null);
    for (const [id, one] of Object.entries(plugs)) {
      const entry = all.find((each) => each.id === id), isCut = s.taken.includes(Number(id)), isKnown = s.known.includes(id) && !isCut, name = isKnown ? PEOPLE[id].who.replace(/,.*/, "") : "";
      const text = [keyOf(id), isCut ? "" : CARDS[id], name].join("|");
      if (one.dataset.text !== text) { one.dataset.text = text; fill(one, make("b", {}, keyOf(id)), make("span", {}, isCut ? "" : CARDS[id]), make("i", {}, name)); one.setAttribute("aria-label", isCut ? `${PHONES[id].name}, gone` : `Ring ${entry.label}${PHONES[id] ? `, ${PHONES[id].place}` : ""}${name ? `, ${name}` : ""}`); }
      one.hidden = size.isSmall && mode !== "ring";
      one.disabled = Boolean(entry.isOff) || isTalk || Boolean(wire?.guest) || Boolean(wire?.isOver);
    }
    for (const [side, one] of Object.entries(pairs)) {
      const name = !wire || (side === "c" && !wire.call.hasThird) ? "" : side === "c" ? "No label" : wire.call[side];
      write(one, name); one.hidden = !name || mode !== "wire" || wire.isOver; one.classList.toggle("on", wire?.want === side); one.setAttribute("aria-pressed", String(wire?.want === side));
    }
    const wants = isTalk ? "say" : mode === "wire" ? (wire.isOver ? "over" : wire.guest ? "guest" : "wire") : mode;
    if (keysFor === wants) return;
    keysFor = wants;
    const named = (key, label) => (isTouch ? label : `${key}. ${label}`);
    fill(keys, ...{
      say: () => [button("Go on", () => press("use"))],
      over: () => [button("Go on", () => press("use"))],
      wire: () => [button(named("E", "Clip off"), () => press("use")), button(named("R", "Ring somebody in"), () => press("ring")), button(named("Q", "Hang up"), () => press("cut"))],
      guest: () => [button(named("E", "Clip off"), () => press("use")), button(named("Q", "Cut them off"), () => press("cut"))],
      ring: () => [...(size.isSmall ? [] : [button(named("E", "Plug in"), () => press("use"))]), button(named("Q", "Put it back"), () => press("cut"))],
      cabinet: () => [...(size.isSmall ? [button("Ring somebody", () => press("ring"))] : []), button(named("Q", "Close it up"), () => press("cut"))],
    }[wants]());
  };

  /* Pictures. */

  const show = (from, left, above) => {
    for (let y = 0; y < size.high; y += 1) { const start = (y + above) * WIDE + left; for (let x = 0; x < size.wide; x += 1) ink[y * size.wide + x] = INK[from[start + x]]; }
    on.putImageData(image, 0, 0);
  };
  const paint = (name, does) => { if (painted === name) return; painted = name; pictures.set(does()); };
  const drawStreet = () => {
    const calls = game.calls().length;
    const stowed = s.tonight.length - (s.carries ? 1 : 0);
    paint([s.street, s.night, s.taken, [...game.jump.flags], calls, stowed, s.isLast].join("|"), () => street(s.street, { has: game.has, calls: s.isLast ? 0 : calls, tonight: stowed }));
    const { drop } = pictures, left = Math.round(camera), all = crowd(game, steps), box = PHONES[s.at];
    all.push(her(game, { time: steps, walked, x: shownX, isOnPhone, isWalking: s.isWalking && s.mode === "street" }));
    pictures.draw({
      time: settings.calm ? 0 : steps, window: [left, size.up, size.wide, size.high], all,
      behind: () => behind(game, { time: settings.calm ? 0 : steps, drop }),
      over: () => {
        if (s.ringing && box) arcs({ x: box.x, since: steps - ringing, drop });
        if (box && !s.ringing && !isOnPhone && s.mode === "street" && (s.bolts || s.turning)) bolts({ x: box.x, y: 52, s, long: s.bolts === 4 ? CUT : BOLT, drop });
        const spot = s.mode === "street" && game.near();
        const point = (x, y) => { for (let one = 0; one < 4; one += 1) for (let a = -3 + Math.ceil(one / 2); a <= 3 - Math.ceil(one / 2); a += 1) drop(x + a, y + one, at.ffd98a); };
        if (spot && !s.bolts && !s.turning) point(spot.x, { phone: 54, van: 80, cabinet: 92 }[spot.kind] ?? 82);
        // Where to go once the caller has hung up.
        if (s.mode === "street" && s.isSent && !s.ringing && calls && spot?.kind !== "cabinet") point(STREETS[s.street].cabinet, settings.calm ? 90 : 90 + Math.round(Math.sin(steps / 20) * 1.5));
      },
    });
    show(pictures.now, left, size.up + TOP);
  };
  const drawRow = () => {
    paint(`row ${s.taken}`, () => row(s.taken));
    const spare = Math.max(0, APART * 7 - size.wide) / 2, left = Math.round(240 - size.wide / 2 + (settings.calm ? 0 : Math.sin(steps / 240) * spare));
    pictures.draw({ time: settings.calm ? 0 : steps, window: [left, size.up, size.wide, size.high] });
    show(pictures.now, left, size.up + TOP);
  };
  const drawCabinet = () => {
    const is = [size.wide, size.high, plan.small, s.taken, s.known, game.has("again")].join("|"), { wire } = s;
    if (boardFor !== is) { boardFor = is; board = cabinet.paint(plan, { taken: s.taken, isLive: game.has("again"), known: s.known }); }
    const isShown = s.mode === "wire" || s.mode === "say" || s.mode === "ring";
    cabinet.wires({ now: dusk, plan, still: board, wire: isShown ? wire : null, clip: plan.small === "ring" ? null : clipAt, plug: wire?.guest?.who, isRinging: Boolean(wire?.guest) && !wire.guest.isOn, time: steps, chosen: s.mode === "ring" && plugs[socket] ? socket : null });
    show(dusk, 0, 0);
  };

  const put = (element, x, y, w, h) => Object.assign(element.style, { left: `${x * size.one}px`, top: `${y * size.one}px`, width: `${w * size.one}px`, height: `${h * size.one}px` });
  /** Puts the words and the buttons where the picture of the cabinet has room for them. */
  const lay = () => {
    const { wide, high, one, full, tall, isSmall } = size;
    plan = cabinet.layout(wide, high, !isSmall ? "" : s.mode === "ring" ? "ring" : s.mode === "wire" ? (s.wire.call.hasThird ? "wires" : "wire") : "read");
    put(top, 0, 0, full, plan.small ? plan.text : plan.text - 14);
    put(hint, 0, plan.text - 13, full, 12);
    if (plan.small) Object.assign(hint.style, { top: "auto", height: "auto", bottom: `${(high - plan.text) * one}px` });
    else hint.style.bottom = "";
    for (const [side, element] of Object.entries(pairs)) put(element, 0, plan.wires[side] - plan.gap / 2, full, plan.gap);
    for (const [id, element] of Object.entries(plugs)) { const { x, y } = plan.sockets[id]; put(element, x - plan.step / 2, y - 9, plan.step, plan.pitch - 1); }
    put(keys, plan.keys.x, plan.keys.y, Math.min(full, plan.keys.wide), Math.min(tall - plan.keys.y, plan.keys.high));
  };

  /** Which of the pictures this is. */
  const place = () => (s.mode === "card" ? (s.card.title || s.card.isList ? "row" : "parked") : isInside ? "cabinet" : s.show === "drive" ? "drive" : "street");
  let shown = "", touch = () => {};

  const nearness = (x, reach) => Math.max(0, 1 - Math.abs(s.x - x) / reach);
  const listen = (before) => {
    const now = place(), { wire } = s, boxes = Object.entries(PHONES).filter(([id, phone]) => phone.street === s.street && !s.taken.includes(Number(id)));
    heard.rain(steps, now === "drive" || now === "parked" ? "van" : now === "cabinet" ? "cabinet" : "street", { box: Math.max(0, ...boxes.map(([, { x }]) => nearness(x, 45))), van: nearness(VAN, 70), water: s.street === "basin" ? nearness(420, 130) : 0, bridge: s.street === "basin" ? nearness(286, 60) : 0 });
    heard.line(Boolean(isInside && wire?.at));
    if (now === "drive") heard.van(drove);
    if (s.street === "basin" && now === "street" && (steps + 900) % 2600 === 0) heard.train();
    if (s.ringing) heard.ring(steps - ringing, 0.2);
    if (wire?.guest && !wire.guest.isOn && s.mode === "wire") heard.ring(wire.now - wire.guest.from + 100, 0.05, 0.4);
    if (s.mode === "wire" && wire) {
      wire.call.lines.forEach((line, index) => line.words.forEach((word, at2) => {
        if (wire.now !== Math.round((word.from * 2 + word.to) / 3) || !wire.heard[index][at2]) return;
        if (word.voice) heard.piece(word.voice); else heard.word(word.word, wire.call[line.side], line.tags.includes("loud"));
      }));
    }
    if (s.mode === "say" && s.say[0].pieces) { const index = (steps - spoken) / 16, piece = s.say[0].pieces[index]; if (piece && !piece.isLost) heard.piece(piece.voice); }
    if (before.want !== wire?.want && isInside && wire) heard.clip(false);
    if (!before.at && wire?.at && isInside) heard.clip(true);
    if (!before.guest && wire?.guest) heard.plug();
    if (before.isInside !== isInside) heard.door();
    if (s.bolts > before.bolts) heard.bolt();
    if (s.taken.length > before.taken) heard.gone();
    if (s.turning && s.bolts < 4 && s.turning % 7 === 1) heard.ratchet(s.turning);
    if (s.turning && s.bolts === 4 && s.turning % 6 === 1) heard.grind();
    if (Math.floor(walked / 16) !== Math.floor(before.walked / 16)) heard.foot(Math.floor(walked / 16) % 2 === 1, Math.floor(walked / 16) % 3 === 0);
  };

  return {
    step() {
      steps += 1;
      const { pressed, held } = input, all = { ...queued };
      queued = {};
      for (const name of ["use", "up", "down", "left", "right", "ring", "cut"]) if (pressed(name)) all[name] = true;
      const digit = Object.keys(digits).find((name) => pressed(name))?.slice(1), dialled = pressed("x") ? "x" : digit && cabinet.SOCKETS.find((id) => keyOf(id) === digit);
      const before = { want: s.wire?.want, at: s.wire?.at, guest: s.wire?.guest, bolts: s.bolts, taken: s.taken.length, isInside, walked, ringing: s.ringing, x: s.x, line: s.say[0], mode: s.mode };
      let goto, isAimed = false, choice = all.pick;
      if (s.mode === "street") {
        const spots = game.spots();
        if (pressed("point")) {
          const x = input.pointer.x / size.one + camera;
          aim = spots.find((spot) => Math.abs(spot.x - x) < 16) ?? null;
          goto = aim?.x ?? x;
        }
        if (held("left") || held("right")) aim = null;
        // A click on the van or the cabinet opens it on arrival. A phone wants the button held down.
        if (aim && s.goal === null && goto === undefined && game.near()?.x === aim.x) {
          if (aim.kind === "phone") isAimed = held("point");
          else { isAimed = ["van", "cabinet"].includes(aim.kind); aim = null; }
        }
      } else {
        aim = null;
        // A card has a button of its own. It may be a long one, and somebody may be scrolling it.
        if (pressed("point") && s.mode === "say") all.use = true;
      }
      if (["cabinet", "van"].includes(s.mode)) {
        const some = s.mode === "van" ? s.menu : s.menu.filter(({ isLive }) => isLive);
        if (all.down || all.right) chosen = (chosen + 1) % (some.length || 1);
        if (all.up || all.left) chosen = (chosen + some.length - 1) % some.length || 0;
        if (all.use) choice ??= some[chosen]?.id ?? "back";
        if (s.mode === "van" && digit) choice ??= some[Number(digit) - 1]?.id;
        if (s.mode === "cabinet") { all.plug ??= dialled; if (all.ring) choice ??= "ring"; }
      } else if (s.mode === "ring") {
        const free = s.menu.filter(({ id, isOff }) => plugs[id] && !isOff).map(({ id }) => id), here = free.indexOf(socket);
        const across = (all.right ? 1 : 0) - (all.left ? 1 : 0), down = (all.down ? 1 : 0) - (all.up ? 1 : 0);
        if (across) socket = free[(here + across + free.length) % free.length];
        else if (down) { const { x, y } = plan.sockets[socket], other = free.filter((id) => (plan.sockets[id].y - y) * down > 0).sort((a, b) => Math.abs(plan.sockets[a].x - x) - Math.abs(plan.sockets[b].x - x))[0]; if (other) socket = other; }
        choice ??= all.plug ?? dialled ?? (all.use ? socket : all.ring ? "back" : undefined);
      } else if (s.mode === "wire") all.plug ??= dialled;
      let controls = { left: held("left"), right: held("right"), use: held("use") || all.use || isAimed, goto, pick: choice, plug: all.plug, wire: all.wire, pressed: { ...all, off: s.mode === "wire" && all.use } };
      if (wander) controls = wander(game);
      if (ear && s.mode === "wire") {
        const { wire } = s, want = ear(wire);
        controls = wire.isOver ? { pressed: { use: true } } : want === undefined || want === wire.want ? {} : { wire: want };
        if (guest && !wire.guest && wire.now === guestAt) wire.ring(guest);
      }
      game.step(controls);

      // What the pictures need to know of what has just happened.
      if (["cabinet", "ring", "wire"].includes(s.mode)) isInside = true;
      else if (s.mode !== "say" || (s.show && !s.wire)) isInside = false;
      if (s.ringing && !before.ringing) ringing = steps;
      if (before.ringing && !s.ringing && s.mode === "say") isOnPhone = true;
      if (s.mode !== "say") isOnPhone = false;
      if (s.say[0] !== before.line) spoken = steps;
      if (place() === "drive") drove += 1;
      walked += Math.min(3, Math.abs(s.x - before.x));
      const box = PHONES[s.at], isBusy = box && (s.bolts > 0 || s.turning > 0 || s.ringing || isOnPhone);
      const target = isBusy ? box.x - s.faces * 17 : s.x;
      shownX = onStreet === s.street && Math.abs(s.x - before.x) < 8 ? shownX + (target - shownX) * (isBusy ? 0.14 : 0.3) : s.x;
      const atLock = s.street === "basin" && s.mode === "say" && ((s.fight > 0 && !isInside) || (s.show && s.show !== "drive"));
      const look = Math.max(0, Math.min(WIDE - size.wide, (atLock ? LOCK - 20 : shownX + s.faces * size.wide * 0.09) - size.wide / 2));
      camera = camera === null || (onStreet !== s.street) || Math.abs(s.x - before.x) >= 8 ? look : camera + (look - camera) * 0.045;
      onStreet = s.street;
      const goal = s.wire ? plan.wires[s.wire.want] ?? plan.wires.c + 1 : null;
      clipAt = goal === null ? null : clipAt === null ? goal : clipAt + (goal - clipAt) * 0.13;
      listen(before);
    },
    draw() {
      const now = place(), state = [now, s.mode, s.mode === "say" ? s.say.length + s.say[0].text : s.mode === "wire" ? s.wire.id : s.menu.length, s.card?.title, s.card?.text, s.night].join("|");
      if (camera === null) camera = Math.max(0, Math.min(WIDE - size.wide, shownX - size.wide / 2));
      if (state !== shown) {
        shown = state;
        if (size.isSmall && isInside) lay();
        plate.classList.remove("bare"); plate.hidden = isInside || s.mode === "card"; inside.hidden = !isInside; card.hidden = s.mode !== "card";
        touch = s.mode === "card" ? drawCard() : s.mode === "street" ? drawStreetWords() : s.mode === "van" ? drawMenu() : s.mode === "cabinet" ? drawCalls() : s.mode === "ring" ? drawPlug() : s.mode === "wire" ? drawPaper() : drawSaid(isInside ? top : plate);
        if (s.mode === "say" && isInside) write(hint, "");
      }
      touch();
      if (isInside) touchInside();
      if (now === "cabinet") drawCabinet();
      else if (now === "row") drawRow();
      else if (now === "street") drawStreet();
      else { drive({ now: dusk, wide: size.wide, high: size.high, time: now === "drive" && !settings.calm ? drove : 60, rain: steps, tonight: s.tonight.length, isCalm: settings.calm }); show(dusk, 0, 0); }
    },
    resize(width, height, ratio) {
      const isTall = height > width, scale = Math.max(1, Math.round((width * ratio) / (isTall ? 160 : 320))), one = scale / ratio;
      const wide = Math.min(WIDE, Math.ceil(width / one)), high = Math.min(224, Math.ceil(height / one));
      size = { wide, high, one, full: Math.min(wide, width / one), tall: height / one, isSmall: !isTall && width < 860, up: Math.min(225 - high, Math.round(FEET - high * (isTall ? 0.6 : 0.67))) };
      root.classList.toggle("small", size.isSmall);
      root.style.setProperty("--dot", `${one}px`);
      keysFor = "";
      Object.assign(canvas, { width: wide, height: high });
      Object.assign(canvas.style, { width: `${wide * one}px`, height: `${high * one}px` });
      image = on.createImageData(wide, high);
      ink = new Uint32Array(image.data.buffer);
      lay();
      camera = null;
      boardFor = "";
    },
  };
};
