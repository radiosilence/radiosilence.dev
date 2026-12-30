// A call, as two wires and one ear. Everything is counted in steps of a sixtieth of a second.

/** How long the clip is off both wires on its way from one to the other, and on its way back on to one. */
export const CROSS = 46, CLIP = 14;
/** How long a phone rings before somebody gets to it. */
const RINGS = 100;

const spoken = (word) => 12 + Math.min(word.length, 11) * 2 + (/[.?!]$/.test(word) ? 16 : /[,:]$/.test(word) ? 7 : 0);

/** Turns the text of a call into lines with a time for every word. */
export const parse = (script, has = () => false) => {
  const call = { a: "", b: "", line: "", lines: [], length: 0 };
  let last = null, free = 40, slow = false, cuts = 0;
  for (const raw of script.trim().split("\n")) {
    const [, when, text] = raw.match(/^(?:\{(.+?)\} )?(.*)$/);
    if (when && !when.split(" ").every((flag) => (flag[0] === "!" ? !has(flag.slice(1)) : has(flag)))) continue;
    const head = text.match(/^(line|a|b|slow)(?: (.*))?$/);
    if (head) { if (head[1] === "slow") slow = true; else call[head[1]] = head[2]; continue; }
    const [, end, how, rest] = text.match(/^([ABC])([:~]) (.*)$/), which = end.toLowerCase();
    const tags = [...rest.matchAll(/ #(\w+)/g)].map((found) => found[1]);
    let said = rest.replace(/ #\w+/g, "").trim();
    const isAside = how === "~", isNoise = said.startsWith("(") && said.endsWith(")");
    if (which === "c" && !has("again")) continue;
    // What is said away from the phone runs under the other end's line. After their own, it waits its turn.
    let from = isAside && last && last.side !== which ? last.from + 22 : free;
    // The third pair speaks in pieces, and whose voice each is in goes with the word.
    const pieces = which === "c" ? said.split(" / ").flatMap((piece) => { cuts += 1; return piece.split(" ").map(() => (cuts * 3) % 7 + 1); }) : null;
    if (pieces) { said = said.replaceAll(" / ", " "); call.hasThird = true; }
    const line = { side: which, said, tags, isAside, isNoise, from, words: [] };
    for (const word of isNoise ? [said] : said.split(" ")) {
      const long = isNoise ? 95 : Math.round(spoken(word) * (slow ? 1.25 : 1));
      const voice = pieces?.[line.words.length];
      line.words.push({ word, voice, isLost: Boolean(voice) && !has(`box${voice}`), from, to: from + long });
      from += long;
    }
    line.to = from;
    free = Math.max(free, from + (slow ? 58 : 18));
    call.lines.push(line);
    if (which !== "c") last = line;
  }
  call.length = free + 30;
  return call;
};

/** Listens to it. `at` is the wire that the clip is on: "a", "b", "c" or null, and null while it moves. */
export const listen = (call) => {
  const wire = {
    call, now: 0, want: null, at: null, busy: 0,
    heard: call.lines.map((line) => line.words.map(() => false)),
    guest: null,
    isOver: false,
    turns: 0,
  };
  const share = (caught, index) => caught.filter(Boolean).length / call.lines[index].words.length;
  /** What somebody has made out of the call so far: how many whole lines of each side and of each tag. */
  const sum = (words, over) => {
    const caught = { a: 0, b: 0, c: 0, over };
    for (const line of call.lines) for (const tag of line.tags) caught[tag] = 0;
    call.lines.forEach((line, index) => {
      if (share(words[index], index) < 0.7) return;
      caught[line.side] += 1;
      for (const tag of line.tags) caught[tag] += 1;
    });
    return caught;
  };
  return Object.assign(wire, {
    /** Puts the clip on a wire, or takes it off with null. */
    move(to) {
      if (to === wire.want) return;
      wire.busy = wire.want && to ? CROSS : to ? CLIP : 0;
      wire.want = to;
      wire.at = null;
      wire.turns += 1;
    },
    /** Rings somebody in. From when they answer, they hear what Wren hears. */
    ring(who) {
      wire.guest = { who, from: wire.now + RINGS, isOn: false, heard: call.lines.map((line) => line.words.map(() => false)) };
    },
    cut() { wire.guest = null; },
    caught: () => sum(wire.heard, wire.isOver),
    guestCaught: () => sum(wire.guest.heard, wire.isOver),
    step() {
      if (wire.isOver) return;
      wire.now += 1;
      if (wire.busy) wire.busy -= 1;
      if (!wire.busy) wire.at = wire.want;
      if (wire.guest && wire.now >= wire.guest.from) wire.guest.isOn = true;
      if (wire.at) {
        call.lines.forEach((line, index) => {
          if (line.side !== wire.at || wire.now < line.from || wire.now > line.to) return;
          line.words.forEach((word, which) => {
            // A word is heard by whoever is there for the first half of it.
            if (wire.now !== Math.round((word.from * 2 + word.to) / 3)) return;
            if (word.isLost) return;
            wire.heard[index][which] = true;
            if (wire.guest?.isOn) wire.guest.heard[index][which] = true;
          });
        });
      }
      if (wire.now >= call.length) wire.isOver = true;
    },
  });
};

/** What reached somebody, as text, with a dash for what didn't. */
export const written = (line, heard) => {
  let out = "";
  line.words.forEach(({ word }, index) => {
    if (heard[index]) out += `${out ? " " : ""}${word}`;
    else if (!out.endsWith("—")) out += `${out ? " " : ""}—`;
  });
  return out === "—" ? "" : out;
};
