// The sound. The bass walks when Pia does, one note to a step, so the game has a tune for as long as she gets anywhere.
// The man on the wire is a second tone beside the line's own, and the nearer he gets the closer they are.

const D = 73.42;
const note = (half) => D * 2 ** (half / 12);
const WALK = [0, 3, 7, 10, 9, 5, 3, 0, 2, 5, 8, 12, 11, 7, 5, 2, 0, 7, 3, 7, 5, 9, 12, 9, 10, 8, 5, 2, 1, 4, 7, 11];

export const tune = (sound) => {
  let at = 0, line;
  sound.always((context, out) => {
    const [own, his, much, mine] = [context.createOscillator(), context.createOscillator(), context.createGain(), context.createGain()];
    own.frequency.value = his.frequency.value = D * 2;
    much.gain.value = mine.gain.value = 0;
    own.connect(mine).connect(out);
    his.connect(much).connect(out);
    own.start();
    his.start();
    line = { context, own, his, much, mine };
    return () => { own.stop(); his.stop(); };
  });
  const clunk = (low, loud = 0.16) => {
    sound.tone({ from: low * 2, to: low, length: 0.05, shape: "square", loud: loud * 0.6 });
    sound.noise({ filter: "bandpass", from: low * 9, q: 1.6, length: 0.035, loud });
  };
  const bell = (from) => { for (let one = 0; one < 8; one += 1) sound.tone({ from: one % 2 ? 1175 : 988, length: 0.07, at: from + one * 0.045, loud: 0.05, shape: "triangle" }); };

  return {
    /** A footstep. */
    step(isBig, isHome) {
      const half = WALK[at % WALK.length];
      at += 1;
      if (isBig) sound.tone({ from: note(half - 5) * 1.02, to: note(half - 5), length: 0.3, shape: "sawtooth", loud: 0.07, attack: 0.03 });
      else sound.tone({ from: note(half + (isHome ? 12 : 0)) * 1.03, to: note(half + (isHome ? 12 : 0)), length: 0.34, shape: "triangle", loud: 0.2 });
      sound.noise({ filter: "highpass", from: 5200, length: at % 2 ? 0.03 : 0.08, loud: at % 2 ? 0.012 : 0.028 });
    },
    /** How near he is, from 0 to 1, or nothing if nobody's on the wire. */
    trace(near) {
      if (!line) return;
      const now = line.context.currentTime, isOn = near !== undefined;
      line.mine.gain.setTargetAtTime(isOn ? 0.014 : 0, now, 0.2);
      line.much.gain.setTargetAtTime(isOn ? 0.008 + near * 0.02 : 0, now, 0.2);
      line.his.frequency.setTargetAtTime(D * 2 * (1 + (1 - Math.min(1, near ?? 0)) * 0.335), now, 0.1);
    },
    hear(kind, about = "") {
      if (kind === "sent") clunk(180, 0.1);
      if (kind === "key") clunk(420, 0.09);
      if (kind === "pulled") sound.tone({ from: 620, to: 310, length: 0.07, shape: "triangle", loud: 0.09 });
      if (kind === "landed") {
        if (about[0] === "p") { bell(0); bell(0.55); } else clunk(about[0] === "d" ? 95 : 60, 0.26);
        if (about[0] === "l") sound.tone({ from: 240, to: 60, length: 0.4, loud: 0.07 });
      }
      if (kind === "wiped") for (const one of [0, 1, 2]) sound.noise({ filter: "bandpass", from: 2600, to: 3800, q: 2, length: 0.09, at: one * 0.11, loud: 0.09 });
      if (kind === "met") sound.tone({ from: 1240, to: 1660, length: 0.09, shape: "triangle", loud: 0.05 });
      if (kind === "picks") for (const one of [0, 0.16, 0.4]) sound.noise({ filter: "bandpass", from: 3300, q: 6, length: 0.03, at: one, loud: 0.16 });
      if (kind === "excuse") [10, 13, 16].forEach((half, one) => sound.tone({ from: note(half + 12), length: 0.5, at: one * 0.02, shape: "sawtooth", loud: 0.035, attack: 0.02 }));
      if (kind === "answered") sound.noise({ filter: "bandpass", from: 1500, q: 3, length: 0.06, loud: 0.12 });
      if (kind === "got") [12, 15, 19, 24].forEach((half, one) => sound.tone({ from: note(half), length: 0.24, at: one * 0.09, shape: "triangle", loud: 0.1 }));
      if (kind === "out") [24, 22, 19, 15, 14, 12].forEach((half, one) => sound.tone({ from: note(half), length: one === 5 ? 0.9 : 0.2, at: one * 0.13, shape: "triangle", loud: 0.13 }));
      if (["caught", "traced", "missed"].includes(kind)) [15, 14, 13, 12].forEach((half, one) => sound.tone({ from: note(half), to: note(half - (one === 3 ? 2 : 0.4)), length: one === 3 ? 1.1 : 0.3, at: one * 0.32, shape: "sawtooth", loud: 0.06, attack: 0.04 }));
    },
  };
};
