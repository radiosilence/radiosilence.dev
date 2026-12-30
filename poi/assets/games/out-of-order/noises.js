// Everything that can be heard. Nothing here is needed to play: whatever makes a sound also shows.

import { RING } from "./crowd.js";
import { hash } from "./light.js";

/** The seven voices that the caller's words are cut from, by the number of the phone each came off. */
const VOICES = { 1: ["sine", 196], 2: ["square", 262], 3: ["triangle", 330], 4: ["sawtooth", 147], 5: ["triangle", 220], 6: ["sine", 392], 7: ["square", 175] };
/** What the van's radio plays, two bars and a bit, over and over. A 0 is a rest. */
const TUNE = [57, 0, 64, 62, 60, 0, 57, 55, 0, 52, 55, 57, 0, 0, 60, 59, 0, 55, 52, 0], BASS = [33, 33, 29, 31, 28];
const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

export const noises = (sound) => {
  const gains = {}, wanted = {};
  let context = null;
  sound.always((audio, out) => {
    context = audio;
    const buffer = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate), all = buffer.getChannelData(0), made = [];
    for (let at = 0; at < all.length; at += 1) all[at] = hash(at, 77) * 2 - 1;
    const bed = (name, type, from, q) => {
      const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
      Object.assign(source, { buffer, loop: true });
      filter.type = type; filter.frequency.value = from; filter.Q.value = q; gain.gain.value = wanted[name] ?? 0;
      source.connect(filter).connect(gain).connect(out);
      source.start(0, made.length * 0.7);
      made.push(source); gains[name] = gain.gain;
    };
    bed("road", "bandpass", 2300, 0.35); bed("roof", "bandpass", 480, 0.9); bed("water", "lowpass", 420, 0.6); bed("line", "bandpass", 1500, 1.4);
    const hum = audio.createGain();
    hum.gain.value = wanted.hum ?? 0;
    hum.connect(out);
    for (const [from, loud] of [[50, 0.7], [100, 0.5], [150, 0.2], [250, 0.07]]) { const one = audio.createOscillator(), level = audio.createGain(); one.frequency.value = from; level.gain.value = loud; one.connect(level).connect(hum); one.start(); made.push(one); }
    gains.hum = hum.gain;
    return () => { made.forEach((one) => one.stop()); context = null; };
  });
  const bed = (levels) => { for (const [name, level] of Object.entries(levels)) if (wanted[name] !== level) { wanted[name] = level; if (context) gains[name].setTargetAtTime(level, context.currentTime, 0.18); } };

  const bell = (loud, pan) => { for (let strike = 0; strike < 10; strike += 1) for (const from of [1046, 1318]) sound.tone({ from: strike % 2 ? from : from * 1.012, shape: "triangle", length: 0.075, loud: loud * (from > 1100 ? 0.6 : 1), at: strike * 0.04, pan }); };
  return {
    /** Rain by what it lands on. `near` says how close she is to each, from 0 to 1. */
    rain(time, place, { box = 0, van = 0, water = 0, bridge = 0 }) {
      const isOut = place === "street";
      bed({ road: isOut ? 0.05 * (1 - bridge * 0.75) : place === "cabinet" ? 0.012 : 0.008, roof: place === "van" ? 0.16 : isOut ? van * 0.05 + bridge * 0.05 : 0.01, water: isOut ? water * 0.13 : 0 });
      if (time % 5 || !isOut && place !== "van") return;
      const roll = hash(time, 91), pan = hash(time, 92) * 1.6 - 0.8;
      if (roll < box * 0.6) sound.noise({ filter: "bandpass", from: 4200 + hash(time, 93) * 2600, q: 9, length: 0.03, loud: 0.05, pan });
      else if (roll < Math.max(van, place === "van" ? 0.8 : 0) * 0.7) sound.noise({ filter: "bandpass", from: 600 + hash(time, 93) * 500, q: 6, length: 0.06, loud: 0.09, pan });
      else if (roll < water * 0.4) sound.tone({ from: 500 + hash(time, 93) * 300, to: 900, length: 0.05, loud: 0.012, pan });
      else if (roll > 0.86) sound.noise({ filter: "highpass", from: 3000, length: 0.02, loud: 0.018, pan });
    },
    /** The mains on the pair that the clip is on. */
    line(isOn) { bed({ hum: isOn ? 0.03 : 0, line: isOn ? 0.012 : 0 }); },
    ring(since, loud, pan = 0) { const beat = since % RING; if (beat === 0 || beat === 36) bell(loud, pan); },
    word(text, who, isLoud) {
      const base = 105 + hash([...who].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) & 0xffff, 5) * 170, parts = Math.max(1, Math.min(4, Math.round(text.length / 3)));
      if (text.startsWith("(")) { sound.noise({ filter: "bandpass", from: base * 5, to: base * 3, q: 2, length: 0.5, loud: 0.09 }); return; }
      for (let part = 0; part < parts; part += 1) {
        const from = base * (1 + (hash(text.length + part, text.charCodeAt(part) || 0) - 0.5) * 0.3) * (/\?$/.test(text) && part === parts - 1 ? 1.3 : 1);
        sound.tone({ from, to: from * 0.93, shape: "triangle", length: 0.1, loud: isLoud ? 0.11 : 0.065, at: part * 0.075, attack: 0.015 });
        sound.tone({ from: from * 4.02, shape: "sine", length: 0.06, loud: 0.014, at: part * 0.075 });
      }
    },
    piece(voice) { const [shape, from] = VOICES[voice]; sound.tone({ from, to: from * 0.97, shape, length: 0.17, loud: shape === "sawtooth" || shape === "square" ? 0.025 : 0.07 }); sound.noise({ filter: "highpass", from: 3000, length: 0.015, loud: 0.05 }); },
    foot(isBad, isWet) { sound.noise({ filter: "lowpass", from: isBad ? 520 : 760, to: 200, length: isBad ? 0.09 : 0.06, loud: isBad ? 0.1 : 0.15 }); if (isWet) sound.noise({ filter: "bandpass", from: 2600, to: 1400, q: 1.5, length: 0.08, loud: 0.03 }); },
    ratchet(turn) { sound.tone({ from: 1500 + turn * 9, to: 700, shape: "square", length: 0.018, loud: 0.03 }); },
    bolt() { sound.tone({ from: 2100, to: 1900, shape: "triangle", length: 0.22, loud: 0.06 }); sound.noise({ filter: "bandpass", from: 3000, q: 5, length: 0.05, loud: 0.12, at: 0.06 }); },
    grind() { sound.noise({ filter: "bandpass", from: 3400, to: 2700, q: 3, length: 0.12, loud: 0.08 }); sound.tone({ from: 118, shape: "sawtooth", length: 0.12, loud: 0.03 }); },
    gone() { sound.noise({ filter: "lowpass", from: 900, to: 90, length: 0.5, loud: 0.3 }); sound.tone({ from: 90, to: 45, length: 0.5, loud: 0.2 }); },
    clip(isOn) { sound.noise({ filter: "highpass", from: isOn ? 2600 : 1700, length: 0.03, loud: 0.12 }); if (isOn) sound.tone({ from: 1250, to: 500, shape: "square", length: 0.02, loud: 0.03 }); },
    plug() { sound.tone({ from: 240, to: 80, shape: "triangle", length: 0.09, loud: 0.16 }); sound.noise({ filter: "bandpass", from: 1500, q: 3, length: 0.05, loud: 0.12 }); },
    door() { sound.noise({ filter: "lowpass", from: 1300, to: 180, length: 0.18, loud: 0.2 }); sound.tone({ from: 160, to: 95, shape: "square", length: 0.08, loud: 0.03 }); },
    /** The wipers, the engine and the wireless. */
    van(time) {
      if (time % 74 === 0) sound.noise({ filter: "bandpass", from: 500, to: 850, q: 2, length: 0.5, loud: 0.05, attack: 0.2 });
      if (time % 24 === 0) sound.tone({ from: 46, to: 47, shape: "sawtooth", length: 0.6, loud: 0.025, attack: 0.15 });
      if (time % 22 === 0) {
        const beat = time / 22, note = TUNE[beat % TUNE.length];
        if (note) { sound.tone({ from: pitch(note), shape: "triangle", length: 0.7, loud: 0.035, pan: -0.3 }); sound.tone({ from: pitch(note) * 2.003, length: 0.35, loud: 0.01, pan: -0.3 }); }
        if (beat % 4 === 0) sound.tone({ from: pitch(BASS[(beat / 4) % BASS.length] + 12), length: 0.9, loud: 0.05, pan: -0.3 });
        if (beat % 2) sound.noise({ filter: "highpass", from: 6000, length: 0.03, loud: 0.012, pan: -0.3 });
      }
    },
    train() { sound.noise({ filter: "lowpass", from: 120, to: 340, length: 4.5, loud: 0.24, attack: 1.8 }); },
  };
};
