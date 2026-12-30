// The rough version: grey boxes and words. The rules are in play.js, the wires in wire.js and every word in script.js.

import { BOLT, CUT, FIGHT, VAN, WIDE, play } from "./play.js";
import { EARS, wanderer } from "./robot.js";
import { PEOPLE, STREETS } from "./script.js";
import { written } from "./wire.js";

const SCENE = [320, 180], AHEAD = 190, HEAD = 0.26;

const make = (tag, props = {}, ...inside) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...inside);
  return element;
};

export const mount = ({ stage, dice, input, sound, save, settings, asked, say }) => {
  if (asked.has("frame")) return import("./frame.js").then(({ frame }) => frame({ stage, settings, say }));

  const root = make("div", { className: "ooo" });
  const street = make("canvas", { className: "street" });
  root.append(street);
  stage.append(root);
  const on = street.getContext("2d");

  /* Starting somewhere else: ?night=2&taken=1,7&flags=robbed&open=call:bo2 */
  const list = (name) => (asked.get(name) ?? "").split(",").filter(Boolean);
  const isPlaced = ["night", "taken", "flags", "open"].some((name) => asked.has(name));
  const was = isPlaced
    ? { night: Number(asked.get("night") ?? 1), taken: list("taken").map(Number), flags: list("flags"), known: [] }
    : save.read(1);
  const ring = () => [0, 0.5, 2, 2.5].forEach((at) => sound.tone({ from: 440, to: 442, shape: "square", length: 0.38, loud: 0.05, at }));
  const game = play({
    was,
    keep: (record) => { if (!isPlaced) save.write(1, record); },
    hear: (line) => {
      const { who, text, kind } = line;
      if (kind === "asker" && text.startsWith("Thank you")) ring();
      say(who ? `${who}: ${text}` : text);
    },
  });
  const { s } = game;
  const [where, which] = (asked.get("open") ?? "").split(":");
  if (where === "street") game.jump.arrive(which);
  if (["cabinet", "ring"].includes(where)) { s.street = which ?? "cutler"; game.jump.open(where); }
  if (where === "call") { s.street = which.startsWith("bo") || which.startsWith("ward") ? "basin" : /^(len|sunny|asha|book)/.test(which) ? "cutler" : "approach"; game.jump.begin(which); }
  if (where === "last") game.jump.home();
  if (asked.has("x")) s.x = Number(asked.get("x"));

  const robot = asked.get("robot");
  const ear = EARS[robot]?.();
  const wander = robot === "wander" ? wanderer({ dice }) : null;
  const guest = asked.get("guest"), guestAt = Number(asked.get("guestat") ?? 60);

  const digits = Array.from({ length: 10 }, (_, digit) => [`d${digit}`, [`Digit${digit}`]]);
  input.bind({
    left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"], up: ["KeyW", "ArrowUp"], down: ["KeyS", "ArrowDown"],
    use: ["KeyE", "Space", "Enter"], ring: ["KeyR"], cut: ["KeyQ"], point: ["Pointer"], ...Object.fromEntries(digits),
  });
  let queued = {}, chosen = 0, steps = 0;
  const press = (name) => { queued[name] = true; };
  const button = (label, does, props = {}) => {
    const made = make("button", { type: "button", ...props });
    made.append(label);
    made.addEventListener("click", does);
    return made;
  };

  /* What is under the street, or over it. It's made again when the mode changes and touched up as it goes. */
  let shown = "", update = () => {}, layer = null, size = [640, 360, 1];
  const put = (element, touch = () => {}) => { layer?.remove(); layer = element; root.append(element); update = touch; };

  const drawFoot = () => {
    const text = make("p"), hint = make("p", { className: "hint" });
    const act = make("button", { type: "button" });
    input.button(act, "use");
    const foot = make("div", { className: "foot" }, text, act, hint);
    let before = null;
    put(foot, () => {
      const spot = game.near(), { bolts, note } = s;
      const looks = note ? note.text : game.looks(spot);
      if (looks !== before) { before = looks; text.textContent = looks; if (looks) say(looks); }
      const isPhone = spot?.kind === "phone";
      act.hidden = !spot || ["bolts", "thing"].includes(spot.kind);
      const label = isPhone ? (bolts === 4 ? "Hold to cut the cable" : bolts ? `Hold to unscrew. ${bolts} of 4` : "Hold to unscrew") : spot?.kind === "van" ? (s.isLast ? "Drive home" : "Get in") : "Open";
      if (act.textContent !== label) act.textContent = label;
      hint.textContent = spot ? "" : s.isLast ? "" : `${STREETS[s.street].name}. ${matchMedia("(pointer: coarse)").matches ? "Tap where to go." : "A and D to walk, E to do things."}`;
    });
  };
  const drawSay = () => {
    const [line] = s.say;
    const words = make("p", { className: line.kind });
    const spans = [];
    if (line.pieces) line.pieces.forEach(({ text, voice, isLost }) => { spans.push(make("span", { className: `f${voice}${isLost ? " lost" : ""}` }, text)); words.append(spans.at(-1)); });
    else words.textContent = line.text;
    const born = steps;
    const foot = make("div", { className: "foot" }, ...(line.who ? [make("p", { className: "who" }, line.who)] : []), words, button("Go on", () => press("use")));
    put(foot, () => spans.forEach((span, index) => { span.style.visibility = steps - born >= index * 16 ? "visible" : "hidden"; }));
  };
  const drawCard = () => {
    const { title, text, button: label } = s.card;
    say(`${title} ${text}`);
    put(make("div", { className: `panel card${s.card.isList ? " list" : ""}` }, ...(title ? [make("h2", {}, title)] : []), ...(text ? [make("p", {}, text)] : []), button(label, () => press("use"))));
  };
  const drawMenu = () => {
    const title = { cabinet: "The street cabinet", ring: "Ring who?", van: "Where to?" }[s.mode];
    const all = s.menu.map(({ id, key, label, note, isLive, isOff }, index) => {
      const made = button(`${key ?? index + 1}. ${label}`, () => { queued.pick = id; }, { className: isLive ? "live" : "", disabled: Boolean(isOff) });
      if (note) made.append(make("small", {}, note));
      return made;
    });
    chosen = s.menu.findIndex(({ isOff }) => !isOff);
    say(title);
    put(make("div", { className: "panel menu" }, make("p", { className: "who" }, title), make("div", { className: all.length > 6 ? "" : "one" }, ...all)),
      () => all.forEach((made, index) => made.classList.toggle("on", index === chosen)));
  };

  const drawWire = () => {
    const { wire } = s, { call } = wire;
    const paper = make("div", { className: "paper" }), lanes = make("canvas", { className: "lanes" });
    const offer = button("", () => press("ring")), cut = button("", () => press("cut"));
    const keys = {
      a: button(`▲ ${call.a}`, () => press("up")), b: button(`▼ ${call.b}`, () => press("down")), off: button("Off both", () => press("use")),
    };
    const done = button("They have gone. Go on", () => press("use"));
    const hint = make("p", { className: "hint" });
    const rows = new Map();
    put(make("div", { className: "panel" }, make("p", { className: "who" }, call.line), paper, hint, lanes, make("div", { className: "keys" }, keys.a, keys.off, keys.b, offer, cut, done)), () => {
      call.lines.forEach((line, index) => {
        if (wire.now < line.from) return;
        const text = written(line, line.words.map((word, at) => wire.heard[index][at] || wire.now < word.to && !wire.heard[index][at] && "wait")
          .map((one) => one === true));
        const isLost = !text && wire.now > line.to;
        if (!text && !isLost) return;
        let row = rows.get(index);
        if (!row) {
          row = make("div", { className: `${line.side}${line.isAside ? " aside" : ""}` }, make("b", {}, call[line.side]), make("span"));
          rows.set(index, row);
          const next = [...rows.keys()].filter((key) => key > index).sort((x, y) => x - y)[0];
          paper.insertBefore(row, next === undefined ? null : rows.get(next));
        }
        const wanted = isLost ? "· · ·" : wire.now <= line.to ? text.replace(/ —$/, "") : text;
        if (row.lastChild.textContent !== wanted) row.lastChild.textContent = wanted;
        row.classList.toggle("lost", isLost);
      });
      const teach = wire.isOver ? "" : wire.guest?.isOn && s.known.length < 5 ? "They hear what you hear, from here on. Take the clip off and neither of you hears a thing." : s.known.length > 1 ? "" : !wire.want ? "Two wires, one clip, one good ear. W for the top one, S for the bottom." : wire.turns < 3 ? "You only get the end you're clipped to. It takes a moment to swap, so look along the wire." : "";
      if (hint.textContent !== teach) hint.textContent = teach;
      for (const [name, key] of Object.entries(keys)) key.classList.toggle("on", (wire.want ?? "off") === name);
      for (const key of [keys.a, keys.b, keys.off, offer, cut]) key.hidden = wire.isOver;
      done.hidden = !wire.isOver;
      const { guest: them } = wire;
      const name = them && (PEOPLE[them.who].who === "Nobody" ? "" : PEOPLE[them.who].who);
      offer.textContent = them ? (them.isOn ? `${name} hears what you hear` : "Ringing") : "R. Let somebody hear this";
      offer.disabled = Boolean(them);
      cut.textContent = them ? "Q. Cut them off" : "Q. Hang up";
      paintLanes(lanes, wire);
    });
  };

  const paintLanes = (canvas, wire) => {
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight], ratio = size[2];
    if (canvas.width !== Math.round(wide * ratio)) { canvas.width = Math.round(wide * ratio); canvas.height = Math.round(high * ratio); }
    const to = canvas.getContext("2d");
    to.setTransform(ratio, 0, 0, ratio, 0, 0);
    to.clearRect(0, 0, wide, high);
    const head = wide * HEAD, scale = (wide - head) / AHEAD, middle = { a: high * 0.3, b: high * 0.72 }, tall = high * 0.19;
    const tint = { a: ["#2f8f8a", "#8fd3cf"], b: ["#9c5426", "#f2b26a"] };
    for (const side of ["a", "b"]) {
      to.fillStyle = "#3a4560";
      to.fillRect(0, middle[side] - 1, wide, 2);
    }
    wire.call.lines.forEach((line, index) => line.words.forEach((word, which) => {
      const left = head + (word.from - wire.now) * scale, width = (word.to - word.from) * scale;
      if (left > wide || left + width < 0) return;
      const isPast = word.from <= wire.now, isHeard = wire.heard[index][which];
      const loud = line.tags.includes("loud") ? 1.35 : line.isAside ? 0.38 : line.isNoise ? 0.6 : 0.85;
      to.fillStyle = tint[line.side][isHeard ? 1 : 0];
      to.globalAlpha = isPast && !isHeard ? 0.35 : 1;
      const y = middle[line.side];
      if (line.isNoise || line.tags.includes("loud")) {
        const teeth = Math.max(3, Math.round(width / 7));
        to.beginPath();
        to.moveTo(left, y);
        for (let tooth = 0; tooth < teeth; tooth += 1) {
          to.lineTo(left + ((tooth + 0.5) / teeth) * width, y - tall * loud);
          to.lineTo(left + ((tooth + 1) / teeth) * width, y);
        }
        for (let tooth = teeth; tooth > 0; tooth -= 1) {
          to.lineTo(left + ((tooth - 0.5) / teeth) * width, y + tall * loud);
          to.lineTo(left + ((tooth - 1) / teeth) * width, y);
        }
        to.fill();
      } else to.fillRect(left + 1, y - tall * loud, Math.max(2, width - 3), tall * loud * 2);
      to.globalAlpha = 1;
    }));
    to.fillStyle = "#dfe3ee55";
    to.fillRect(head - 1, 0, 2, high);
    const place = { a: middle.a, b: middle.b, null: high * 0.51 };
    const target = place[wire.want] ?? place.null;
    clipAt = clipAt === null ? target : clipAt + (target - clipAt) * 0.22;
    to.fillStyle = wire.at ? "#d8f23a" : "#7c8a3a";
    to.fillRect(head - 7, clipAt - tall - 4, 14, 5);
    to.fillRect(head - 7, clipAt + tall - 1, 14, 5);
    to.fillRect(head - 9, clipAt - tall - 4, 4, tall * 2 + 8);
    if (wire.guest) {
      to.strokeStyle = wire.guest.isOn && wire.at ? "#ffd98a" : "#4b577a";
      to.lineWidth = 2;
      to.setLineDash(wire.guest.isOn ? [] : [4, 6]);
      to.beginPath();
      to.moveTo(head - 9, clipAt);
      to.lineTo(18, clipAt);
      to.lineTo(18, high);
      to.stroke();
      to.setLineDash([]);
    }
  };
  let clipAt = null;

  /* The street. */
  const box = (tint, x, y, wide, high) => { on.fillStyle = tint; on.fillRect(x, y, wide, high); };
  const word = (text, x, y, tint = "#8b95b0", tall = 6) => { on.fillStyle = tint; on.font = `${tall}px ui-monospace, monospace`; on.textAlign = "center"; on.fillText(text, x, y); };
  const person = (x, tint, high = 34) => { box(tint, x - 5, 130 - high + 8, 10, high - 8); box("#9aa3b8", x - 3, 130 - high, 6, 7); };
  const GREY = ["#1a2034", "#20273d", "#181d2f", "#252d46"];
  const HOUSES = {
    cutler: [[80, 74, "APEX CARS"], [164, 40, ""], [206, 60, ""], [268, 110, "BRIGHT SPOT"], [382, 98, ""]],
    basin: [[66, 90, "NIGHT BUSES"], [270, 60, "BRIDGE"]],
    approach: [[146, 30, ""], [240, 112, "CASUALTY"], [436, 60, "MARLOW CT"]],
  };
  const drawStreet = (between) => {
    const scale = street.width / SCENE[0];
    on.setTransform(scale, 0, 0, scale, 0, 0);
    box("#0d0f1a", 0, 0, 320, 180);
    const seen = Math.round((s.x - 160) * 4) / 4, camera = Math.max(0, Math.min(WIDE - 320, seen));
    on.save();
    on.translate(-camera, -14);
    HOUSES[s.street].forEach(([x, wide, name], index) => {
      const top = 40 + ((index * 37) % 23);
      box(GREY[index % 4], x, top, wide, 130 - top);
      for (let at = x + 8; at < x + wide - 10; at += 16) box((at * 7 + index) % 5 === 0 ? "#6d6247" : "#0f1322", at, top + 10, 8, 10);
      word(name, x + wide / 2, 78, "#a9b2ca");
    });
    box("#2b3350", 0, 130, WIDE, 50);
    box("#3a4560", 0, 130, WIDE, 2);
    if (s.street === "basin") { box("#101a2b", 330, 134, 150, 46); box("#39435e", 420, 122, 54, 16); word("SECOND THOUGHTS", 447, 131, "#8b95b0", 4); }
    for (const spot of game.spots()) {
      const isNear = game.near()?.x === spot.x;
      const { x } = spot;
      if (spot.kind === "van") { box("#465173", x - 26, 100, 48, 26); box("#1a2034", x + 10, 104, 9, 9); box("#0b0d15", x - 18, 124, 8, 7); box("#0b0d15", x + 8, 124, 8, 7); s.tonight.forEach((_, at) => box("#2f8f8a", x - 22 + at * 9, 106, 7, 14)); }
      if (spot.kind === "cabinet") { box("#56607c", x - 9, 104, 18, 26); if (game.calls().length) box("#ffd98a", x - 2, 108, 4, 4); }
      if (spot.kind === "phone") { box("#2f8f8a", x - 10, 84, 20, 46); box("#0f1322", x - 7, 88, 14, 26); box("#8fd3cf", x - 2, 94, 4, 9); }
      if (spot.kind === "bolts") for (const at of [-8, -4, 4, 8]) box("#a9b2ca", x + at - 1, 129, 2, 2);
      if (spot.kind === "thing" && spot.id === "coat") { box("#6d6247", x - 10, 100, 20, 24); if (!game.has("mended")) box("#a9b2ca", x - 4, 104, 8, 14); }
      if (isNear) box("#ffd98a", x - 6, 134, 12, 1);
    }
    // Whoever is waiting where a phone is, or was.
    const waits = { cutler: [[1, 372, "n1"], [1, 372, "!n1 !lenVera"]], basin: [[4, 96, "!mended"], [3, 408, "!n1 !nellTold"]], approach: [[5, 304, ""], [5, 316, ""], [6, 404, "!veraUp"]] }[s.street];
    for (const [id, x, when] of waits) if ((!s.isLast || id === 5) && when.split(" ").filter(Boolean).every(game.has)) person(x, "#4b577a", 32);
    if (s.fight) {
      const close = 1 - s.fight / FIGHT;
      box("#b7bfd3", 342, 112, 34, 14); box("#ffd98a", 356, 108, 6, 4);
      for (const at of [0, 12, 22]) person(260 + at + close * 60, "#0b0d15", 36);
    }
    const bob = s.isWalking && s.mode === "street" ? Math.abs(Math.sin((steps + between) / 7)) * 1.5 : 0;
    box("#3a4560", s.x - 4, 118 - bob, 8, 12 + bob); box("#d8f23a", s.x - 6, 104 - bob, 12, 15); box("#6b4a35", s.x - 3 + s.faces, 96 - bob, 6, 8);
    if (s.at && (s.bolts || s.turning)) {
      const total = s.bolts === 4 ? CUT : BOLT;
      for (let bolt = 0; bolt < 4; bolt += 1) {
        const x = s.x - 21 + bolt * 14;
        box("#0b0d15", x - 5, 66, 10, 10);
        box("#a9b2ca", x - 4, 67, 8, 8);
        if (bolt < s.bolts) box("#0b0d15", x - 3, 68, 6, 6);
      }
      box("#ffd98a", s.x - 26, 79, (52 * s.turning) / total, 2);
    }
    on.restore();
  };

  const word2 = { at: -1 };
  return {
    step() {
      steps += 1;
      const { pressed, held } = input, all = { ...queued };
      queued = {};
      for (const name of ["use", "up", "down", "ring", "cut"]) if (pressed(name)) all[name] = true;
      let goto;
      if (pressed("point")) {
        if (s.mode === "street") {
          const scale = size[0] / SCENE[0], camera = Math.max(0, Math.min(WIDE - 320, s.x - 160));
          const x = input.pointer.x / scale + camera;
          goto = game.spots().find((spot) => Math.abs(spot.x - x) < 14)?.x ?? x;
        } else if (["say", "card"].includes(s.mode)) all.use = true;
      }
      let choice = all.pick;
      if (["cabinet", "ring", "van"].includes(s.mode)) {
        const move = (way) => { do chosen = (chosen + way + s.menu.length) % s.menu.length; while (s.menu[chosen].isOff); };
        if (all.down) move(1);
        if (all.up) move(-1);
        const digit = digits.findIndex(([name]) => pressed(name));
        const named = digit >= 0 && s.menu.findIndex(({ key }, index) => (key ?? String(index + 1)) === String(digit));
        choice ??= digit >= 0 ? s.menu[named]?.id : all.use ? s.menu[chosen]?.id : undefined;
      }
      let controls = { left: held("left"), right: held("right"), use: held("use") || all.use, goto, pick: choice, pressed: { ...all, off: s.mode === "wire" && all.use } };
      if (wander) controls = wander(game);
      if (ear && s.mode === "wire") {
        const { wire } = s, want = ear(wire);
        controls = wire.isOver ? { pressed: { use: true } } : { pressed: want && want !== wire.want ? { [want === "a" ? "up" : "down"]: true } : {} };
        if (guest && !wire.guest && wire.now === guestAt) wire.ring(guest);
      }
      const was = [s.mode, s.bolts, s.wire?.want, s.say.length].join();
      game.step(controls);
      if (s.mode === "wire") {
        const { wire } = s;
        const heard = wire.heard.reduce((sum, words) => sum + words.filter(Boolean).length, 0);
        if (heard > word2.at && word2.at >= 0) sound.tone({ from: wire.at === "a" ? 210 : 320, to: wire.at === "a" ? 190 : 300, shape: "triangle", length: 0.07, loud: 0.06 });
        word2.at = heard;
      } else word2.at = -1;
      const now = [s.mode, s.bolts, s.wire?.want, s.say.length].join();
      if (now !== was && s.mode === "wire") sound.noise({ filter: "highpass", from: 2400, length: 0.04, loud: 0.12 });
      if (now !== was && s.mode === "street" && s.bolts) sound.tone({ from: 900, to: 300, shape: "square", length: 0.05, loud: 0.04 });
    },
    draw(between) {
      const state = [s.mode, s.mode === "say" ? s.say.length + s.say[0].text : s.mode === "wire" ? s.wire.id : s.menu.length, s.card?.title].join("|");
      if (state !== shown) {
        shown = state;
        clipAt = null;
        ({ street: drawFoot, say: drawSay, card: drawCard, cabinet: drawMenu, ring: drawMenu, van: drawMenu, wire: drawWire })[s.mode]();
      }
      update();
      drawStreet(between);
    },
    resize(width, height, ratio) {
      size = [width, height, ratio];
      street.width = Math.round(width * ratio);
      street.height = Math.round((width * ratio * 9) / 16);
    },
  };
};
