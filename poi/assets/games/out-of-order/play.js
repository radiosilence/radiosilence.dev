// The rules, with no page and no pictures: three nights, seven phones, and what comes of what Wren does.

import { AFTER, ASKED, ASKED_AGAIN, BOLTS, BOOKED, CALLS, HEARD, LAST, LOCK, LOOKS, MESSAGES, PENCIL, PEOPLE, PHONES, RADIO, SENT, STREETS, THINGS } from "./script.js";
import { listen, parse } from "./wire.js";

export const WIDE = 480, VAN = 40;
const PACE = 1.15, NEAR = 18;
/** Steps to turn one bolt, and to cut the cable once all four are out. */
export const BOLT = 42, CUT = 66;
/** How long the three men take to reach the cab. */
export const FIGHT = 1500;
export const NIGHTS = ["Thursday", "Friday", "Saturday"];
const LEFT = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];

/** Which box a call is on, so that nobody rings it, and when it comes. */
const LINES = {
  sunny1: { street: "cutler", box: 2, when: "n1 box2 !lockDone" },
  len1: { street: "cutler", box: 1, when: "n1 box1" },
  book1: { street: "cutler", box: "apex", when: "n1 !lockDone" },
  bo1: { street: "basin", box: 4, when: "n1 box4 lockDone" },
  dad1: { street: "approach", box: 5, when: "n1 box5" },
  ray1: { street: "approach", box: 6, when: "n1 box6" },
  sunny2: { street: "cutler", box: 2, when: "n2 box2 !robbed" },
  asha2: { street: "cutler", box: 2, when: "n2 box2 robbed" },
  len2: { street: "cutler", box: 1, when: "n2 box1 !lenVera !lenCaller" },
  ward2: { street: "basin", box: 3, when: "!n1 !nellTold" },
  bo2: { street: "basin", box: 4, when: "n2 box4 !mended !noBo" },
  kettle2: { street: "approach", box: "vera", when: "n2 !veraUp" },
  len3: { street: "cutler", box: 1, when: "n3 box1 !lenVera !lenCaller" },
  bo3: { street: "basin", box: 4, when: "n3 box4 !mended !noBo" },
  vera3: { street: "approach", box: 6, when: "n3 box6 veraUp" },
  self3: { street: "approach", box: null, when: "n3 box7" },
  // One to a street that needs none of the seven, so that there's somebody to hear on the last night whichever have gone.
  mags3: { street: "cutler", box: "apex", when: "n3" },
  depot3: { street: "basin", box: null, when: "n3" },
  ward3: { street: "approach", box: null, when: "n3" },
};

/** Reads `Name: words`, `* what happens` and `> pieces / of / a voice`. */
export const lines = (block) => block.trim().split("\n").map((raw) => {
  if (raw.startsWith("> ")) return { who: "", kind: "asker", text: raw.slice(2).replaceAll(" / ", " "), pieces: raw.slice(2).split(" / ") };
  if (raw.startsWith("* ")) return { who: "", kind: "told", text: raw.slice(2) };
  const [, who, text] = raw.match(/^([^:]+): (.*)$/);
  return { who, kind: who === "Wren" ? "wren" : "said", text };
});

/** A saved game, read part by part, so that whatever is wrong with one of them costs only that one. */
export const mend = (record) => {
  if (!record || typeof record !== "object") return null;
  const names = (list) => (Array.isArray(list) ? [...new Set(list.filter((one) => typeof one === "string"))] : []);
  const night = [1, 2, 3].includes(record.night) ? record.night : 1;
  const taken = Array.isArray(record.taken) ? [...new Set(record.taken.filter((id) => Number.isInteger(id) && PHONES[id]))] : [];
  // How far through the last night it is: at the last phone, or home and reading what Bridie wrote down.
  const end = night === 3 && taken.length >= 6 && ["last", "over"].includes(record.end) ? record.end : "";
  return {
    night, end, taken: taken.slice(0, end === "over" ? 7 : night * 2), flags: names(record.flags), known: names(record.known).filter((id) => PEOPLE[id]),
    street: STREETS[record.street] ? record.street : "cutler", played: names(record.played).filter((id) => LINES[id]),
    drives: Number.isInteger(record.drives) ? Math.max(0, record.drives) : 0, asked: [1, 2, 3].includes(record.asked) ? record.asked : 0,
  };
};

export const play = ({ was = null, keep = () => {}, hear = () => {} } = {}) => {
  const fresh = () => ({ night: 1, end: "", taken: [], flags: [], known: [], street: "cutler", played: [], drives: 0, asked: 0 });
  const s = {
    ...fresh(), ...was,
    x: 64, faces: 1, mode: "card",
    bolts: 0, turning: 0, held: false, fight: 0, putBack: 0, looked: 0,
    say: [], then: null, menu: [], wire: null, isLast: false, isOver: false, note: null, card: null, carries: null, ringing: null, show: null, goal: null,
    /** Whether she has been rung and hasn't been to a cabinet since. */
    isSent: false,
  };
  s.tonight = s.taken.slice((s.night - 1) * 2);
  const flags = new Set(s.flags);
  const store = () => {
    s.flags = [...flags];
    keep({ night: s.night, end: s.end, taken: s.taken, flags: s.flags, known: s.known, street: s.street, played: s.played, drives: s.drives, asked: s.asked });
  };

  const has = (name) => {
    if (name[0] === "!") return !has(name.slice(1));
    if (/^n\d$/.test(name)) return s.night === Number(name[1]);
    if (/^box\d$/.test(name)) return !s.taken.includes(Number(name[3]));
    if (name === "fight") return s.fight > 0;
    if (name === "company") return flags.has(name) || flags.has("lenCaller");
    if (name === "isLast") return s.isLast;
    if (name === "oneLeft") return s.taken.length < 7;
    if (name === "helped") return !flags.has("robbed") || flags.has("veraUp");
    return flags.has(name);
  };
  const holds = (names) => names.split(" ").filter(Boolean).every(has);
  const first = (list) => list.find(([when]) => holds(when))?.[1];
  const left = () => 7 - s.taken.length;
  const note = (text) => { s.note = { text, left: 260 }; };

  const tell = (block, then) => {
    s.say = lines(block);
    // Its words are off the seven phones, so each phone that goes takes some with it. On the last there's only the one voice.
    let at = 0;
    for (const line of s.say.filter(({ pieces }) => pieces)) {
      line.pieces = line.pieces.map((text) => { at += 1; const voice = s.isLast ? s.last : (at * 3) % 7 + 1; return { text, voice, isLost: !s.isLast && s.taken.includes(voice) }; });
      line.text = line.pieces.map(({ text, isLost }) => (isLost ? "…" : text)).join(" ");
    }
    s.then = then;
    s.mode = "say";
    hear(s.say[0]);
  };
  const walk = () => { s.mode = "street"; s.goal = null; s.held = true; s.show = null; store(); };
  /** It rings until she answers it or walks off. */
  const ring = (block) => { s.ringing = block; s.held = true; hear({ who: "", kind: "told", text: "It's ringing." }); };
  const open = (mode, menu) => { s.mode = mode; s.menu = menu; };

  /** Who is near enough to a phone to pick it up. */
  const picks = (to) => {
    if (to === "spot") return !flags.has("spotEmpty");
    if (to === "apex") return true;
    if (to === "x") return flags.has("again");
    if (to === "vera") return (s.night === 1 || flags.has("veraUp"));
    if (s.taken.includes(Number(to))) return false;
    return {
      1: !flags.has("lenVera") && !flags.has("lenCaller"),
      2: s.night < 3 && !flags.has("robbed") && !s.fight,
      3: !flags.has("nellTold"),
      4: !flags.has("mended"),
      5: true, 6: true, 7: false,
    }[to];
  };
  const numbers = (but) => [
    ...Object.entries(PHONES).map(([id, phone]) => (s.taken.includes(Number(id))
      ? { id, key: id, label: phone.name, note: "four bolts", isOff: true }
      : { id, key: id, label: phone.name, note: `${phone.place}${s.known.includes(id) ? `. ${PEOPLE[id].who}` : ""}`, isOff: id === String(but) })),
    { id: "spot", key: "8", label: PEOPLE.spot.name, note: "launderette, Cutler Row" },
    { id: "apex", key: "9", label: PEOPLE.apex.name, note: "cabs, Cutler Row", isOff: but === "apex" },
    { id: "vera", key: "0", label: PEOPLE.vera.name, note: "a flat, Hospital Approach", isOff: but === "vera" },
    { id: "x", key: "X", label: PEOPLE.x.name, note: flags.has("again") ? "It was always there" : "dead", isOff: !flags.has("again") },
    { id: "back", key: "Q", label: "Nobody", note: "" },
  ];
  const know = (id) => { if (!s.known.includes(id)) s.known.push(id); };

  /* The van, the nights and the streets. */

  const evening = () => {
    s.x = 64; s.street = "cutler"; s.tonight = []; s.played = []; s.drives = 0; s.isLast = false; s.isSent = false; s.end = "";
    flags.delete("spotEmpty");
    if (s.night === 3) { if (!flags.has("robbed")) flags.add("sunnyDays"); if (!flags.has("veraUp")) flags.add("veraDark"); }
  };
  /** What she has written on the job sheet, for as long as it's any use. */
  const pencil = () => (flags.has("booked") && !flags.has("lockDone") ? PENCIL : "");
  const sheet = () => {
    store();
    s.card = { title: "", text: first(RADIO.sheet[s.night]), pencil: pencil(), button: "Get in the van" };
    s.mode = "card";
  };
  const arrive = (street) => {
    Object.assign(s, { street, x: VAN + 24, faces: 1, bolts: 0, turning: 0, carries: null });
    walk();
    if (street !== "basin" || s.night !== 1 || flags.has("lockDone")) return;
    for (const how of ["warned", "recorded"]) if (flags.has(how)) { flags.add("lockDone"); tell(LOCK[how], walk); s.show = how; return; }
    s.fight = FIGHT;
    tell(LOCK.start, walk);
  };
  const settle = (how) => {
    s.fight = 0;
    flags.add("lockDone").add(how);
    if (how === "rung4") flags.add("kitLip");
    tell(LOCK[how], walk);
    s.show = how;
  };
  const drive = (street) => {
    const talk = RADIO.drive[(s.night - 1) * 2 + s.drives];
    s.drives += 1;
    if (talk && s.drives <= 2) { tell(talk.join("\n"), () => arrive(street)); s.show = "drive"; } else arrive(street);
  };
  const home = () => {
    if (s.night === 1 && !flags.has("lockDone")) flags.add("lockDone").add("robbed");
    if (s.night === 2 && flags.has("lenVera")) flags.add("veraUp");
    if (s.night < 3) {
      s.card = { title: `${LEFT[left()]} left.`, text: "", button: "Go home" };
      s.mode = "card";
      s.night += 1;
      evening();
      store();
      s.then = sheet;
      return;
    }
    const last = Number(Object.keys(PHONES).find((id) => has(`box${id}`)));
    s.isLast = true;
    s.end = "last";
    s.last = last;
    s.lastly = first(LAST[last]);
    s.lastDone = false;
    Object.assign(s, { street: PHONES[last].street, x: Math.max(28, PHONES[last].x - (last === 6 ? 32 : 90)), faces: 1, bolts: 0, turning: 0, carries: null });
    walk();
  };
  const finish = () => {
    s.isOver = true;
    s.card = { title: `${LEFT[left()]} left.`, text: "", button: "Sunday" };
    s.mode = "card";
    s.then = () => {
      s.card = { title: "", text: ["While you were out", ...MESSAGES.map(first)].filter(Boolean).join("\n\n"), button: "Thursday, again", isList: true };
      s.mode = "card";
      s.then = again;
    };
    // Kept until they start again, so that the note can be read another day.
    s.end = "over";
    store();
  };
  const again = () => { Object.assign(s, fresh(), { isOver: false, putBack: 0 }); flags.clear(); flags.add("again"); evening(); sheet(); };

  /* The cabinet and the wires. */

  const calls = () => Object.entries(LINES)
    .filter(([id, line]) => line.street === s.street && !s.played.includes(id) && holds(line.when)).map(([id]) => id);
  const cabinet = () => {
    s.isSent = false;
    const live = calls();
    open("cabinet", [
      ...live.map((id) => ({ id: `call ${id}`, label: parse(CALLS[id], has).line, note: "", isLive: true })),
      { id: "ring", label: "Ring a number", note: "" },
      { id: "back", label: "Close it up", note: "" },
    ]);
  };
  const begin = (id) => {
    s.played.push(id);
    s.wire = Object.assign(listen(parse(CALLS[id], has)), { id });
    s.mode = "wire";
    if (LINES[id].box && PHONES[LINES[id].box]) know(String(LINES[id].box));
  };
  const hangUp = () => {
    const { id, call, heard } = s.wire;
    call.lines.forEach((line, index) => {
      if (line.tags.includes("collar") && heard[index].filter(Boolean).length / line.words.length > 0.7) flags.add("collar");
    });
    s.wire = null;
    if (id === "book1" && !["warned", "recorded", "lockDone"].some((how) => flags.has(how))) {
      flags.add("booked");
      const isCaught = call.lines.some(({ tags }, index) => tags.includes("where") && heard[index].filter(Boolean).length / heard[index].length > 0.7);
      tell(BOOKED[isCaught ? "heard" : "missed"], cabinet);
      return;
    }
    const after = AFTER.find((one) => one.call === id && holds(one.if));
    if (after) flags.add(after.set);
    if (after?.says) tell(after.says, cabinet); else cabinet();
  };
  const react = () => {
    const { wire } = s, to = wire.guest?.who;
    if (!wire.guest?.isOn) return;
    if (!picks(to)) {
      const isOdd = to === "4" && wire.id === "ward2";
      if (!isOdd && wire.now - wire.guest.from > 240) { wire.cut(); note(to === "vera" ? "Engaged." : "It rings and rings."); return; }
      if (!isOdd) return;
    }
    const caught = wire.guestCaught(), all = caught.a + caught.b + caught.c;
    if (!all && !wire.isOver) return;
    const fits = HEARD.filter((rule) => rule.call === wire.id && rule.to === to && !(rule.unless && has(rule.unless)) && (!rule.needs || has(rule.needs)));
    const rule = fits.find((one) => one.if(caught));
    if (rule) {
      know(to);
      wire.cut();
      if (rule.set) flags.add(rule.set);
      if (rule.set === "mended") flags.add("spotEmpty");
      const says = typeof rule.says === "string" ? rule.says : picks("4") ? rule.says.kit : rule.says.empty;
      // Once it has worked there's nothing left to hear. Otherwise the call has gone on in the meantime.
      tell(says, rule.set ? hangUp : () => { s.mode = "wire"; });
      return;
    }
    if (all < (fits.length ? 9 : 2)) return;
    const { bored, who } = PEOPLE[to];
    know(to);
    wire.cut();
    tell(who ? `\n${who}: ${bored[s.night % bored.length]}` : bored[s.night % bored.length], () => { s.mode = "wire"; });
  };
  const ringUp = (to) => {
    if (s.wire) { s.wire.ring(to); s.mode = "wire"; return; }
    if (s.fight) {
      if (to === "3") { settle("rung3"); return; }
      if (to === "4") { know("4"); settle("rung4"); return; }
      if (to === "apex") { tell("Mags: He's not picking up his radio. He'll have the music on.", cabinet); return; }
      s.fight = Math.max(1, s.fight - 240);
    }
    if (!picks(to)) { note(to === "vera" ? "Engaged." : "It rings and rings."); cabinet(); return; }
    know(to);
    tell(PEOPLE[to].who ? `${PEOPLE[to].who}: ${PEOPLE[to].idle[s.night - 1]}` : PEOPLE[to].idle[s.night - 1], cabinet);
  };

  /* On the pavement. */

  const spots = () => {
    const all = [{ kind: "van", x: VAN }];
    for (const [id, phone] of Object.entries(PHONES)) {
      if (phone.street !== s.street) continue;
      const isGone = s.taken.includes(Number(id));
      all.push({ kind: isGone ? "bolts" : "phone", id: Number(id), x: phone.x });
    }
    if (!s.isLast) all.push({ kind: "cabinet", x: STREETS[s.street].cabinet });
    for (const [id, thing] of Object.entries(THINGS)) if (thing.street === s.street) all.push({ kind: "thing", id, x: thing.x });
    return all;
  };
  const near = () => spots().filter((spot) => Math.abs(spot.x - s.x) <= NEAR).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0] ?? null;
  const looks = (spot) => {
    if (!spot) return "";
    if (spot.kind === "phone") return s.isLast ? s.lastly.looks : first(LOOKS[spot.id]) ?? "";
    if (spot.kind === "bolts") return first(BOLTS[spot.id]) ?? "Four bolts.";
    if (spot.kind === "thing") return first(THINGS[spot.id].looks);
    if (spot.kind === "van") return s.isLast ? "Home." : s.tonight.length === 2 ? "Two in the back. That's the sheet done." : `${["None", "One"][s.tonight.length]} in the back. The sheet says two.`;
    const live = calls().length;
    if (s.fight) return "The street cabinet. You could make something ring.";
    return live ? `The street cabinet. ${["", "One lamp", "Two lamps", "Three lamps"][live]} lit.` : "The street cabinet. Nothing on the wires.";
  };
  const take = (id) => {
    s.taken.push(id);
    s.tonight.push(id);
    s.bolts = 0;
    if (s.isLast) { finish(); return; }
    s.carries = id;
    store();
    if (s.fight && id === 3) { settle("grinder"); return; }
    note(`${LEFT[left()]} left.`);
  };
  const unscrew = (id, isHeld) => {
    if (s.ringing) { if (isHeld && !s.held) { const block = s.ringing; s.ringing = null; tell(block, walk); } return; }
    if (s.tonight.length === 2 && !s.isLast) { if (isHeld && !s.held) note("Two's two. There's no room in the van."); return; }
    if (s.isLast && s.lastly.queue) {
      if (isHeld && !s.held && !s.lastDone) { s.lastDone = true; tell(s.lastly.queue, walk); }
      return;
    }
    if (!isHeld) { s.turning = 0; return; }
    s.turning += 1;
    if (s.turning < (s.bolts === 4 ? CUT : BOLT)) return;
    s.turning = 0;
    if (s.bolts === 4) { take(id); return; }
    s.bolts += 1;
    // The cable wants a press of its own, so that nobody cuts one by holding on too long.
    if (s.bolts === 4) s.held = true;
    if (s.bolts !== 3) return;
    if (s.isLast) {
      if (s.lastDone) return;
      s.lastDone = true;
      if (s.lastly.rings) ring(s.lastly.rings);
      else if (s.lastly.after) tell(s.lastly.after, walk);
    } else if (s.asked < s.night) {
      s.asked = s.night;
      s.isSent = true;
      ring(first((flags.has("again") ? ASKED_AGAIN : ASKED)[s.night]) + (s.night === 1 && !flags.has("again") && calls().length ? SENT : ""));
    }
  };
  const vanMenu = () => {
    if (s.isLast) { finish(); return; }
    open("van", [
      ...Object.entries(STREETS).filter(([id]) => id !== s.street).map(([id, street]) => ({ id: `drive ${id}`, label: street.name, note: "" })),
      ...(s.tonight.length === 2 ? [{ id: "home", label: "Home", note: "" }] : []),
      { id: "back", label: "Stay here", note: "" },
    ]);
  };
  const street = (controls) => {
    if (s.fight) {
      s.fight -= 1;
      if (!s.fight) { settle("robbed"); return; }
    }
    if (controls.goto !== undefined && controls.goto !== null) s.goal = Math.max(28, Math.min(WIDE - 20, controls.goto));
    const way = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
    if (way) s.goal = null;
    const to = way || (s.goal === null || Math.abs(s.goal - s.x) < 1.2 ? 0 : Math.sign(s.goal - s.x));
    if (!to) s.goal = null;
    if (to) { s.faces = to; s.x = Math.max(28, Math.min(WIDE - 20, s.x + to * PACE)); }
    s.isWalking = Boolean(to);
    const spot = near();
    if (spot?.kind === "van") s.carries = null;
    if (s.bolts && (spot?.kind !== "phone" || spot.id !== s.at)) {
      s.bolts = 0; s.turning = 0; s.putBack += 1;
      if (s.ringing) { s.ringing = null; if (s.isLast) s.lastDone = false; else s.asked = s.night - 1; }
      note("You put the bolts back.");
    }
    s.at = spot?.kind === "phone" ? spot.id : null;
    if (!controls.use) s.held = false;
    if (!spot) return;
    if (spot.kind === "phone") { unscrew(spot.id, controls.use && !s.held && !to); return; }
    if (!controls.use || s.held) return;
    s.held = true;
    if (spot.kind === "van") vanMenu();
    if (spot.kind === "cabinet") cabinet();
  };

  const pick = (id) => {
    const [what, which] = id.split(" ");
    if (s.mode === "ring") {
      if (what === "back") { if (s.wire) s.mode = "wire"; else cabinet(); } else ringUp(id);
    } else if (what === "back") walk();
    else if (what === "call") begin(which);
    else if (what === "ring") open("ring", numbers(null));
    else if (what === "drive") drive(which);
    else if (what === "home") home();
  };
  const go = () => {
    if (s.mode === "card") {
      const { then } = s;
      s.then = null;
      if (then) then(); else { s.card = null; arrive(s.street); }
    } else if (s.mode === "say") {
      s.say.shift();
      if (s.say.length) hear(s.say[0]);
      else { const { then } = s; s.then = null; then(); }
    }
  };

  if (s.end === "over") finish(); else if (s.end === "last") home(); else { if (!was) evening(); sheet(); }
  return {
    s, has, near, looks, spots, calls, pick, go, numbers, pencil,
    streetOf: (id) => LINES[id].street,
    /** Which box a call is on. */
    boxOf: (id) => LINES[id].box,
    /** Goes straight to somewhere, for whoever wants to look at it. */
    jump: { arrive, begin, home, flags, open: (mode) => (mode === "cabinet" ? cabinet() : open("ring", numbers(null))) },
    step(controls = {}) {
      const { pressed = {} } = controls;
      if (s.note) { s.note.left -= 1; if (!s.note.left) s.note = null; }
      if (controls.pick !== undefined && controls.pick !== null && s.menu.some(({ id, isOff }) => id === controls.pick && !isOff) && ["cabinet", "ring", "van"].includes(s.mode)) {
        pick(controls.pick);
        return;
      }
      if (s.mode === "street") street(controls);
      else if (["card", "say"].includes(s.mode)) { if (pressed.use) go(); }
      else if (s.mode === "wire") {
        const { wire } = s;
        // What was said stays on the paper until it has been read.
        if (wire.isOver) { react(); if (s.mode === "wire" && (pressed.use || pressed.cut || pressed.off)) hangUp(); return; }
        const all = wire.call.hasThird ? ["a", "b", "c"] : ["a", "b"], on = all.indexOf(wire.want);
        if (controls.wire !== undefined) wire.move(controls.wire);
        else if (pressed.up) wire.move(all[Math.max(0, on - 1)]);
        else if (pressed.down) wire.move(on < 0 ? "b" : all[Math.min(all.length - 1, on + 1)]);
        if (pressed.off) wire.move(null);
        if (controls.plug && !wire.guest && numbers(LINES[wire.id].box).some(({ id, isOff }) => id === controls.plug && !isOff)) { ringUp(controls.plug); return; }
        if (pressed.ring && !wire.guest) { open("ring", numbers(LINES[wire.id].box)); return; }
        if (pressed.cut) { if (wire.guest) wire.cut(); else { hangUp(); return; } }
        wire.step();
        react();
      } else if (s.mode === "cabinet" && controls.plug && numbers(null).some(({ id, isOff }) => id === controls.plug && !isOff)) ringUp(controls.plug);
      else if (pressed.cut) pick("back");
    },
  };
};
