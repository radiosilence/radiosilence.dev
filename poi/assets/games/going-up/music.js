// The music in the lift, made as it is played. It is the same tune all the way up. Every ten floors somebody else joins
// in and everybody goes up a tone, and nothing that happens in the lift stops it for long.
//
// `score` says what is played in one eighth of a bar, and is only numbers. `band` plays it.

const PACE = 60 / 126 / 2, SWING = 0.035;

/** The bass note, and what is held over it. */
const CHORDS = {
  F: [41, 57, 60, 64, 67], Gm: [43, 58, 62, 65, 69], C: [36, 58, 62, 64, 69], C7: [36, 58, 61, 64, 67], Am: [45, 55, 60, 64, 71],
  D: [38, 54, 60, 63, 69], Bb: [46, 57, 62, 65, 69], Bbm: [46, 55, 61, 65, 67], Ab: [44, 56, 59, 62, 65], Cm: [36, 58, 63, 67, 70], F7: [41, 57, 60, 63, 67],
};
const VERSE = ["F", "F", "Gm", "C", "Am", "D", "Gm", "C7"], BRIDGE = ["Bb", "Bbm", "Am", "Ab", "Gm", "C", "F", "F"];
const FORM = [...VERSE, ...VERSE.slice(0, 6), "C", "F", ...BRIDGE, ...VERSE.slice(0, 6), "C7", "F"];
/** The tune, bar by bar: when in the bar, which note, and for how long. */
const FIRST = [
  [[0, 76, 3], [3, 74, 1], [4, 72, 3], [7, 69, 4]], [[4, 72, 2], [6, 74, 2]], [[0, 77, 3], [3, 74, 2], [5, 70, 3]], [[1, 69, 2], [3, 70, 2], [5, 74, 3]],
  [[0, 76, 3], [3, 72, 2], [5, 67, 3]], [[1, 66, 2], [3, 69, 2], [5, 72, 2], [7, 75, 3]], [[2, 74, 3], [5, 70, 2], [7, 69, 3]], [[2, 67, 3], [6, 70, 2]],
];
const HOME = [[[2, 74, 2], [4, 70, 2], [6, 64, 2]], [[0, 65, 5]]];
const OTHER = [[[0, 74, 6], [6, 77, 2]], [[0, 73, 6], [6, 77, 2]], [[0, 72, 4], [4, 76, 4]], [[0, 71, 6], [6, 74, 2]], [[0, 69, 3], [3, 70, 2], [5, 74, 3]], [[0, 69, 3], [3, 67, 2], [5, 64, 3]], [[0, 67, 7]], [[2, 69, 1], [3, 72, 1], [4, 74, 1], [5, 76, 1], [6, 77, 2]]];
const TUNE = [...FIRST, ...FIRST.slice(0, 6), ...HOME, ...OTHER, ...FIRST.slice(0, 6), ...HOME];
/** When a tune of one's own has its notes, for the second time round and every other time after that. */
const TURNS = [[0, 3, 6], [1, 3, 4, 7], [0, 2, 3, 5], [2, 4, 5, 6, 7], [0, 4], [3, 6]];

/** Who is playing by this floor. */
export const PLAYERS = ["vibes", "guitar", "bass", "drums", "brass"];
export const players = (floor) => PLAYERS.slice(0, 2 + Math.min(3, Math.floor((floor - 1) / 10)));
/** How far up everybody has gone. */
export const key = (floor) => Math.min(3, Math.floor((floor - 1) / 10)) * 2;
export const chord = (eighth) => CHORDS[FORM[Math.floor(eighth / 8) % FORM.length]];

/** Chance that is always the same for the same moment, so that the music takes nothing from the game's dice. */
const luck = (n) => { const is = Math.sin(n * 127.1 + 311.7) * 43758.5453; return is - Math.floor(is); };

export const score = (eighth, floor) => {
  const bar = Math.floor(eighth / 8), at = eighth % 8, place = bar % FORM.length, round = Math.floor(bar / FORM.length), isOdd = bar % 2 === 1;
  const here = players(floor), up = key(floor), now = chord(eighth), out = [];
  const play = (who, note, length, loud, kind) => { if (here.includes(who)) out.push({ who, note: note + (kind ? 0 : up), length, loud, kind }); };

  if (round % 2 === 0) for (const [when, note, length] of TUNE[place]) { if (when === at) play("vibes", note, length, 0.9 - (at % 2) * 0.12); }
  else {
    // The second time round it's made up: notes of the chord on the beat, and a step away from one off it.
    const turn = TURNS[Math.floor(luck(bar) * TURNS.length)], nth = turn.indexOf(at);
    if (nth >= 0) {
      const line = [...now.slice(1), ...now.slice(1).map((is) => is + 12)].filter((is) => is > 62 && is < 82), aim = Math.sin(bar * 0.9 + nth * 0.7) * 0.5 + 0.5;
      play("vibes", line[Math.min(line.length - 1, Math.floor(aim * line.length))], (turn[nth + 1] ?? 8) - at, 0.85 - (at % 2) * 0.15);
    }
  }
  // One bar leans forward and the next leans back.
  if ((isOdd ? [1, 4, 7] : [0, 3, 6]).includes(at)) now.slice(1).forEach((note, nth) => play("guitar", note, 1.6, 0.42 - nth * 0.03));
  if (!here.includes("bass") && (at === 0 || at === 4)) play("guitar", now[0] + (at ? 7 : 0) + (now[0] < 40 ? 12 : 0), 2.5, 0.5);
  if ([0, 3, 4, 7].includes(at)) play("bass", at === 0 || at === 3 ? now[0] : at === 7 ? chord(eighth + 1)[0] : now[0] + (now[0] > 43 ? -5 : 7), at % 4 ? 1 : 2.6, at % 4 ? 0.55 : 0.85);
  play("drums", 0, 0, at % 2 ? 0.5 : 0.8, "brush");
  if ((isOdd ? [2, 4] : [0, 3, 6]).includes(at)) play("drums", 0, 0, 0.7, "rim");
  if (at === 0 || at === 4) play("drums", 0, 0, 0.6, "kick");
  if (place % 8 === 7 && at > 4) play("drums", 0, 0, 0.7, "rim");
  // In the gaps, and never over the tune.
  if ((place % 4 === 1 && (at === 1 || at === 2)) || (place % 8 === 7 && at === 4)) now.slice(2).forEach((note) => play("brass", note, at === 4 ? 3 : 0.8, 0.5));
  if (place >= 16 && place < 22 && at === 0) play("brass", now[3], 7, 0.32);
  return out;
};

const hz = (note) => 440 * 2 ** ((note - 69) / 12);

export const band = (sound) => {
  let context, out, bend, room, low, hiss, due = 0, eighth = 0, floor = 1;

  sound.always((made, into) => {
    context = made;
    due = 0;
    out = context.createGain();
    out.gain.value = 0;
    low = context.createBiquadFilter();
    low.frequency.value = 9000;
    out.connect(low).connect(into);
    // A small hard room, which is what a lift is.
    room = context.createDelay(0.2);
    const again = context.createGain(), wet = context.createGain();
    room.delayTime.value = 0.043;
    again.gain.value = 0.42;
    wet.gain.value = 0.35;
    room.connect(again).connect(room);
    room.connect(wet).connect(out);
    bend = context.createConstantSource();
    bend.offset.value = 0;
    bend.start();
    hiss = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const samples = hiss.getChannelData(0);
    for (let at = 0; at < samples.length; at += 1) samples[at] = luck(at) * 2 - 1;
    return () => { bend.stop(); low.disconnect(); context = undefined; };
  });

  const swell = (from, length, loud, attack, pan) => {
    const gain = context.createGain(), side = context.createStereoPanner();
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.linearRampToValueAtTime(loud, from + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + length);
    side.pan.value = pan;
    gain.connect(side);
    side.connect(out);
    side.connect(room);
    return gain;
  };
  const voice = (shape, pitch, from, length, into, cents = 0) => {
    const one = context.createOscillator();
    one.type = shape;
    one.frequency.value = pitch;
    one.detune.value = cents;
    bend.connect(one.detune);
    one.connect(into);
    one.start(from);
    one.stop(from + length + 0.02);
    one.onended = () => bend?.disconnect(one.detune);
  };
  const dull = (kind, from, to, when, length, into, q = 0.7) => {
    const one = context.createBiquadFilter();
    one.type = kind;
    one.Q.value = q;
    one.frequency.setValueAtTime(from, when);
    one.frequency.exponentialRampToValueAtTime(to, when + length);
    one.connect(into);
    return one;
  };
  const rustle = (kind, pitch, from, length, loud, pan) => {
    const one = context.createBufferSource();
    one.buffer = hiss;
    one.connect(dull(kind, pitch, pitch, from, length, swell(from, length, loud, 0.002, pan), 1.2));
    one.start(from, luck(from * 7) * 0.3);
    one.stop(from + length + 0.02);
  };
  const PLAYS = {
    vibes(when, { note, length, loud }) {
      const long = length * PACE + 0.9;
      voice("sine", hz(note), when, long, swell(when, long, loud * 0.3, 0.004, 0.18));
      voice("sine", hz(note) * 4, when, 0.25, swell(when, 0.25, loud * 0.06, 0.002, 0.18));
    },
    guitar(when, { note, length, loud }) {
      const long = length * PACE + 0.25, late = (note % 5) * 0.004;
      voice("triangle", hz(note), when + late, long, dull("lowpass", 2600, 500, when + late, long, swell(when + late, long, loud * 0.24, 0.004, -0.3)));
    },
    bass(when, { note, length, loud }) {
      const long = length * PACE + 0.08, into = dull("lowpass", 700, 220, when, long, swell(when, long, loud * 0.5, 0.008, 0));
      voice("triangle", hz(note), when, long, into);
      voice("sine", hz(note), when, long, into);
    },
    drums(when, { kind, loud }) {
      if (kind === "brush") rustle("highpass", 6500, when, 0.06, loud * 0.05, 0.35);
      else if (kind === "rim") rustle("bandpass", 1900, when, 0.045, loud * 0.4, 0.3);
      else { const into = swell(when, 0.16, loud * 0.4, 0.004, 0); voice("sine", 62, when, 0.16, into); }
    },
    brass(when, { note, length, loud }) {
      const long = length * PACE + 0.1, into = dull("lowpass", 2400, 700, when, long, swell(when, long, loud * 0.11, 0.03, -0.12), 2);
      voice("sawtooth", hz(note), when, long, into, -6);
      voice("sawtooth", hz(note), when, long, into, 6);
    },
  };
  /** Notes over the tune and in its key, now. `kind` is who plays them, whoever has joined in. */
  const over = (who, notes, gap = 0) => { if (context?.state === "running") notes.forEach((is, nth) => PLAYS[who](context.currentTime + 0.01 + nth * gap, is)); };

  return {
    /** Keeps up with the clock that sound has, once a step. `isQuiet` is while there is something to listen for. */
    at(w, isOver) {
      floor = w.floor;
      if (context?.state !== "running") return;
      const now = context.currentTime, isTense = w.cast.some((is) => is.wind) || w.riders.some((is) => is.wind);
      // On the roof they stop, for as long as you have to choose.
      const loud = w.next?.isTop && w.isDrawn && !w.ending ? 0.0001 : isOver ? 0.4 : isTense ? 0.36 : 0.62;
      // Two players are quieter than five, and shouldn't be.
      out.gain.setTargetAtTime(loud * (floor < 11 ? 1.5 : 1), now, 0.12);
      low.frequency.setTargetAtTime(w.duck > 0.5 ? 700 : 9000, now, 0.05);
      if (due < now) due = now + 0.05;
      while (due < now + 0.12) {
        for (const one of score(eighth, floor)) PLAYS[one.who](due + (eighth % 2) * SWING, one);
        eighth += 1;
        due += PACE;
      }
    },
    /** The bell, on a note of whatever is being played. */
    ding() {
      const pitch = hz(chord(eighth)[3] + key(floor) + 24);
      sound.tone({ from: pitch, length: 1.1, loud: 0.13, pan: 0.2 });
      sound.tone({ from: pitch * 2.76, length: 0.35, loud: 0.04, pan: 0.2 });
    },
    /** What somebody says when a beanbag finds them: “ow”, on two trombones. */
    ow() { const [, , third, fifth] = chord(eighth), up = key(floor); over("brass", [fifth, third].map((is) => ({ note: is + up, length: 0.7, loud: 2.6 })), 0.13); },
    sorry() { const top = chord(eighth)[3] + key(floor); over("brass", [0, -1, -2, -3].map((is, nth) => ({ note: top + is, length: nth === 3 ? 4 : 1.1, loud: 2.2 })), 0.24); },
    mend() { over("vibes", chord(eighth).slice(1).map((is) => ({ note: is + key(floor) + 12, length: 1, loud: 0.9 })), 0.07); },
    win() { over("brass", [0, 1, 2, 3, 3].map((is, nth) => ({ note: chord(eighth)[1 + is] + key(floor), length: nth === 4 ? 6 : 1, loud: 2 })), 0.15); },
    /** The lift is hit, and the tape slips. */
    slip() {
      if (context?.state !== "running") return;
      const now = context.currentTime;
      bend.offset.cancelScheduledValues(now);
      bend.offset.setValueAtTime(0, now);
      bend.offset.linearRampToValueAtTime(-420, now + 0.12);
      bend.offset.linearRampToValueAtTime(60, now + 0.7);
      bend.offset.linearRampToValueAtTime(0, now + 0.85);
    },
  };
};
