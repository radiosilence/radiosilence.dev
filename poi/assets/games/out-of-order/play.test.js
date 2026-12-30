import assert from "node:assert/strict";
import { test } from "node:test";
import { lines, mend, play } from "./play.js";
import { EARS } from "./robot.js";
import { ASKED, ASKED_AGAIN, CALLS, HEARD, LAST, SENT } from "./script.js";
import { listen, parse } from "./wire.js";

const everyFlag = (name) => name === "box3";
const hear = (id, ear) => {
  const wire = listen(parse(CALLS[id], everyFlag));
  while (!wire.isOver) {
    const want = ear(wire);
    if (want !== undefined) wire.move(want);
    wire.step();
  }
  const words = wire.heard.flat();
  return { wire, share: words.filter(Boolean).length / words.length };
};
const average = (make) => Object.keys(CALLS).reduce((sum, id) => sum + hear(id, make()).share, 0) / Object.keys(CALLS).length;

test("a call reads the same to the page as it does in the script", () => {
  for (const [id, text] of Object.entries(CALLS)) {
    const call = parse(text, everyFlag);
    assert.ok(call.a && call.b && call.line && call.lines.length > 7, id);
    assert.ok(call.length < 75 * 60, `${id} is ${Math.round(call.length / 60)} seconds long`);
    for (const line of call.lines) assert.ok(!/[#{}~]/.test(line.said), `${id}: ${line.said}`);
  }
});

test("one wire is half of it, and watching what is coming hears more than running after it", () => {
  const [stays, slow, quick, looks] = [average(EARS.stay), average(() => EARS.chase(30)), average(() => EARS.chase(12)), average(EARS.ahead)];
  assert.ok(stays < 0.55, `staying hears ${stays}`);
  assert.ok(slow < quick && quick < looks - 0.15, `chasing hears ${slow} and ${quick}, looking ahead ${looks}`);
  assert.ok(looks < 0.95, `nobody hears it all: ${looks}`);
});

test("the last thing on the wires says one thing on one of them, and another on both", () => {
  const { wire } = hear("self3", EARS.stay());
  const said = (which) => wire.call.lines.filter((_, index) => which(index)).map(({ said: text }) => text).join(" ");
  assert.equal(said((index) => wire.heard[index].every(Boolean)), "Please do not Hang up There is nobody I need Help");
  assert.equal(hear("self3", EARS.ahead()).share, 1);
});

/** Presses through whatever is being said, and gives up after a while. */
const until = (game, done, does = () => ({}), most = 6000) => {
  for (let step = 0; step < most; step += 1) {
    if (done(game.s)) return;
    game.step(["say", "card"].includes(game.s.mode) ? { pressed: { use: true } } : does(game));
  }
  assert.fail(`stuck: ${JSON.stringify({ ...game.s, menu: game.s.menu.length, wire: null })}`);
};
const go = (game, kind, id) => {
  const at = () => game.spots().find((spot) => spot.kind === kind && (id === undefined || spot.id === id));
  until(game, (s) => s.mode === "street" && Math.abs(s.x - at().x) < 2, () => ({ goto: at().x }));
};
const drive = (game, to) => {
  go(game, "van");
  game.step({});
  until(game, (s) => s.mode === "van", () => ({ use: true }));
  game.step({ pick: to });
};
const take = (game, id) => {
  const { street } = { 1: "cutler", 2: "cutler", 3: "basin", 4: "basin", 5: "approach", 6: "approach", 7: "approach" }[id] ? { street: ["", "cutler", "cutler", "basin", "basin", "approach", "approach", "approach"][id] } : {};
  until(game, (s) => s.mode === "street");
  if (game.s.street !== street) { drive(game, `drive ${street}`); until(game, (s) => s.mode === "street"); }
  go(game, "phone", id);
  until(game, (s) => s.taken.includes(id), (now) => ({ use: !now.s.held }));
};

test("whichever six she takes there is a way home, and something at the last one", () => {
  const seven = [1, 2, 3, 4, 5, 6, 7];
  const pairs = (from) => from.flatMap((a, index) => from.slice(index + 1).map((b) => [a, b]));
  for (const one of pairs(seven)) for (const two of pairs(seven.filter((id) => !one.includes(id)))) {
    const rest = seven.filter((id) => ![...one, ...two].includes(id));
    // The third night has the same rules as the second, so one of its three pairs will do for each of these.
    const three = pairs(rest)[(one[0] + two[1]) % 3];
    const game = play();
    for (const night of [one, two, three]) {
      for (const id of night) take(game, id);
      drive(game, "home");
    }
    until(game, (s) => s.mode === "street");
    assert.equal(game.s.taken.length, 6);
    assert.ok(game.s.lastly.looks);
    go(game, "van");
    until(game, (s) => s.isOver, (now) => ({ use: !now.s.held }));
  }
});

test("everybody can be helped by somebody who has listened, whichever phones went first", () => {
  const works = (call, flags, taken) => HEARD.some((rule) => rule.call === call && rule.set && rule.to !== "x" && !flags.includes(rule.unless)
    && (Number.isNaN(Number(rule.to)) || !taken.includes(Number(rule.to))));
  for (let a = 1; a <= 7; a += 1) for (let b = a + 1; b <= 7; b += 1) {
    // Only somebody who left the driver to it and then took both of the nearest phones has made it impossible, or nearly.
    assert.ok(works("kettle2", [], [a, b]), `nobody to send with ${a} and ${b} gone`);
    assert.ok(works("ward2", [], [a, b]), `nobody at the lock with ${a} and ${b} gone`);
  }
});

test("everything that can come of ringing somebody in can be brought about by somebody who listens for it", () => {
  const listeners = [EARS.ahead(), EARS.stay(), () => "b", EARS.editor(["warm", "key"], ["harm"]), EARS.editor(["len", "ask"]), EARS.editor(["harm"])];
  const brings = (rule, was, isEmpty) => {
    const says = typeof rule.says === "string" ? rule.says : isEmpty ? rule.says.empty : rule.says.kit ?? rule.says;
    const first = lines(says)[0].text;
    for (const ear of listeners) for (const after of [1, 200, 500, 900, 1300]) {
      const game = play({ was });
      game.jump.begin(rule.call);
      for (let step = 0; step < 6000 && game.s.mode !== "say" && game.s.wire && !(game.s.wire.isOver && !game.s.wire.guest); step += 1) {
        if (game.s.mode === "ring") { game.step({ pick: rule.to }); continue; }
        if (!game.s.wire.guest && step === after) { game.step({ pressed: { ring: true } }); continue; }
        const { wire } = game.s, want = ear(wire);
        game.step(want === undefined ? {} : { wire: want });
      }
      if (game.s.mode === "say" && game.s.say[0].text === first) return true;
    }
    return false;
  };
  const missed = [];
  for (const rule of HEARD) {
    const night = Number(rule.call.at(-1)), hasTwin = HEARD.some((one) => one.unless && one !== rule && one.call === rule.call && one.to === rule.to);
    const was = { night, taken: rule.call === "ward2" ? [3] : [], flags: [...(hasTwin ? ["robbed"] : []), ...(rule.to === "vera" && night > 1 ? ["veraUp"] : []), ...(rule.to === "x" || rule.needs ? ["again"] : [])], known: [] };
    if (!brings(rule, was)) missed.push(`${rule.call} to ${rule.to}: ${lines(typeof rule.says === "string" ? rule.says : rule.says.kit ?? rule.says[rule.call])[0].text}`);
    if (rule.says.empty && !brings(rule, { ...was, flags: ["mended"] }, true)) missed.push(`${rule.call} to ${rule.to}, with nobody there`);
  }
  assert.deepEqual(missed, []);
});

test("each last phone has its own endings, and each of those can be the one", () => {
  for (const [last, endings] of Object.entries(LAST)) for (const [when, ending] of endings) {
    const flags = ["lockDone", ...when.split(" ").filter((flag) => flag && flag !== "helped"), ...(when ? [] : ["robbed"])];
    const game = play({ was: { night: 3, taken: [1, 2, 3, 4, 5, 6, 7].filter((id) => id !== Number(last)), flags, known: [] } });
    game.jump.home();
    // Box 2 has an ending of its own for a driver who was never robbed.
    if (last === "2" && !when) game.jump.flags.delete("robbed"), game.jump.home();
    assert.equal(game.s.lastly, ending, `Box ${last}, ${when}`);
  }
});

test("the same call to the same person hurts, does nothing or helps, by what she lets them hear", () => {
  const ends = (ear) => {
    const game = play({ was: { night: 2, taken: [], flags: ["lockDone"], known: [] } });
    game.jump.begin("bo2");
    game.s.wire.ring("spot");
    for (let step = 0; step < 6000 && game.s.mode === "wire"; step += 1) {
      const want = ear(game.s.wire);
      game.step(want === undefined ? {} : { wire: want });
    }
    return ["mended", "noBo"].find(game.has);
  };
  assert.equal(ends(EARS.ahead()), "noBo");
  assert.equal(ends(EARS.stay()), undefined);
  assert.equal(ends(EARS.editor(["warm", "key"], ["harm"])), "mended");
});

test("a damaged save costs only the part of it that is damaged", () => {
  const clean = { night: 1, end: "", taken: [], flags: [], known: [], street: "cutler", played: [], drives: 0, asked: 0 };
  assert.equal(mend(null), null);
  assert.deepEqual(mend({ night: 2, taken: null, flags: ["robbed"], known: ["1", "elvis"] }), { ...clean, night: 2, flags: ["robbed"], known: ["1"] });
  assert.deepEqual(mend({ night: 9, taken: [1, 1, "2", 8], flags: {}, known: 3, street: "elm", played: ["len1", "elvis", 4], drives: -2, asked: "3" }), { ...clean, taken: [1], played: ["len1"] });
  // Never so many gone that there would be no last one, or more than two in a night.
  assert.deepEqual(mend({ night: 1, taken: [1, 2, 3], end: "over" }), { ...clean, taken: [1, 2] });
  assert.deepEqual(mend({ night: 3, taken: [1, 2, 3, 4, 5, 6, 7], end: "last" }).taken, [1, 2, 3, 4, 5, 6]);
  for (const record of [{}, [], "no", { night: 3, taken: "all" }]) play({ was: mend(record) }).step({ pressed: { use: true } });
});

test("a night is kept as it goes, from each phone to the next", () => {
  let kept = null;
  const keep = (record) => { kept = JSON.stringify(record); };
  /** Shuts the page, comes back, and gets into the van. */
  const back = () => { const game = play({ was: mend(JSON.parse(kept)), keep }); until(game, (s) => s.mode === "street"); return game; };
  let game = play({ keep });
  take(game, 5);
  game = back();
  assert.deepEqual([game.s.night, game.s.taken, game.s.tonight, game.s.street], [1, [5], [5], "approach"]);
  // What has been heard stays heard, and the caller doesn't ring twice about the same thing.
  game.jump.begin("ray1");
  until(game, (s) => s.mode === "cabinet", () => ({ pressed: { cut: true } }));
  game.step({ pressed: { cut: true } });
  game = back();
  assert.ok(!game.calls().includes("ray1") && game.s.asked === 1);
  take(game, 6);
  drive(game, "home");
  // "Five left", and nobody has gone home yet.
  assert.equal(game.s.mode, "card");
  game = back();
  assert.deepEqual([game.s.night, game.s.taken, game.s.tonight, game.s.played], [2, [5, 6], [], []]);
  for (const id of [1, 2]) take(game, id);
  drive(game, "home");
  game = back();
  for (const id of [3, 4]) take(game, id);
  game.jump.flags.add("veraUp");
  drive(game, "home");
  until(game, (s) => s.mode === "street");
  game = back();
  assert.ok(game.s.isLast && game.s.last === 7);
  go(game, "phone", 7);
  until(game, (s) => s.ringing, (now) => ({ use: !now.s.held }));
  until(game, (s) => s.mode === "say", (now) => ({ use: !now.s.held }));
  until(game, (s) => s.mode === "street");
  game = back();
  assert.ok(game.s.isLast && game.s.last === 7, "after its last call as well");
  go(game, "van");
  until(game, (s) => s.isOver, (now) => ({ use: !now.s.held }));
  // The note is still there to be read tomorrow, and after it comes Thursday.
  game = play({ was: mend(JSON.parse(kept)), keep });
  assert.ok(game.s.isOver);
  until(game, (s) => s.card?.isList);
  until(game, (s) => s.mode === "street");
  assert.deepEqual([game.s.night, game.s.taken, game.s.flags, game.s.asked], [1, [], ["again"], 0]);
});

test("the caller knows what has already happened", () => {
  const asks = (night, flags) => {
    const id = 7, game = play({ was: { night, taken: [], flags, known: [] } });
    until(game, (s) => s.mode === "street");
    drive(game, "drive approach");
    until(game, (s) => s.mode === "street");
    go(game, "phone", id);
    until(game, (s) => s.ringing, (now) => ({ use: !now.s.held }));
    return game.s.ringing.replace(SENT, "");
  };
  for (const [all, more] of [[ASKED, []], [ASKED_AGAIN, ["again"]]]) {
    const [settled, robbed, warns] = all[1].map(([, block]) => block);
    assert.equal(asks(1, [...more, "lockDone", "rung3"]), settled);
    assert.equal(asks(1, [...more, "lockDone", "robbed"]), robbed);
    assert.equal(asks(1, more), warns);
    assert.equal(asks(2, [...more, "lockDone", "veraUp"]), all[2][0][1]);
    assert.equal(asks(2, [...more, "lockDone"]), all[2][1][1]);
  }
});

test("a cable is never cut by holding on after the last bolt", () => {
  const game = play({ was: { night: 3, taken: [1, 2, 4, 5, 6, 7], end: "last", flags: ["lockDone", "nellTold"], known: [] } });
  go(game, "phone", 3);
  game.step({});
  for (let step = 0; step < 2000; step += 1) game.step({ use: true });
  assert.ok(game.s.bolts === 4 && !game.s.isOver);
  game.step({});
  until(game, (s) => s.isOver, () => ({ use: true }));
});

test("on the last night there's somebody to hear on every street, whichever four have gone", () => {
  for (let bits = 0; bits < 128; bits += 1) {
    const taken = [1, 2, 3, 4, 5, 6, 7].filter((id) => bits & (1 << (id - 1)));
    if (taken.length !== 4) continue;
    for (const flags of [["lockDone"], ["lockDone", "robbed", "nellTold", "mended", "veraUp", "lenVera"], ["lockDone", "robbed", "ashaFound", "noBo", "lenCaller"]]) {
      const game = play({ was: { night: 3, taken, flags, known: [] } });
      for (const street of ["cutler", "basin", "approach"]) {
        game.jump.arrive(street);
        assert.ok(game.calls().length > 0 && game.calls().length < 4, `${street}, with ${taken} gone`);
      }
    }
  }
});

test("the first call sends her to the cabinet, and the booking there sends her to the lock", () => {
  for (const ear of [EARS.stay(), () => null]) {
    const game = play();
    go(game, "phone", 2);
    until(game, (s) => s.ringing, (now) => ({ use: !now.s.held }));
    assert.ok(game.s.ringing.includes("lamp lit on the street cabinet") && game.s.isSent);
    until(game, (s) => s.mode === "say", (now) => ({ use: !now.s.held }));
    until(game, (s) => s.mode === "street");
    go(game, "cabinet");
    until(game, (s) => s.mode === "cabinet", (now) => ({ use: !now.s.held }));
    assert.ok(!game.s.isSent && game.pencil() === "");
    game.step({ pick: "call book1" });
    until(game, (s) => s.mode === "say", ({ s }) => (s.wire.isOver ? { pressed: { use: true } } : { wire: ear(s.wire) }));
    assert.ok(game.s.say.some(({ text }) => text.includes("Barge Lock, 11.15, Sunny")));
    assert.ok(game.pencil().includes("Barge Lock"));
    until(game, (s) => s.mode === "cabinet");
    game.jump.flags.add("lockDone");
    assert.equal(game.pencil(), "", "nobody needs it once it's over");
  }
});
