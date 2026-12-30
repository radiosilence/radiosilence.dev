// Sound, made as it is played. There is none until somebody asks for it, and none while the game is paused.

export const sound = () => {
  let context, limiter, bus, hiss;
  let isOn = false, isHeld = true, lasting = [];

  const settle = () => { if (isOn && !isHeld) context.resume(); else context?.suspend(); };
  const start = (one) => { one.stop = one.build(context, bus); };
  const plug = () => { bus = context.createGain(); bus.connect(limiter); };
  const wake = () => {
    if (context) return;
    context = new AudioContext();
    limiter = context.createDynamicsCompressor();
    const loud = context.createGain();
    loud.gain.value = 0.7;
    limiter.connect(loud).connect(context.destination);
    hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = hiss.getChannelData(0);
    for (let at = 0; at < samples.length; at += 1) samples[at] = Math.random() * 2 - 1;
    plug();
    lasting.forEach(start);
  };

  /** What starts `at` seconds from now, `length` long, is as `loud` as that and comes from as far left or right as `pan`. */
  const shaped = ({ at = 0, length = 0.1, loud = 0.2, attack = 0.005, pan = 0 }) => {
    const from = context.currentTime + at, to = from + length;
    const gain = context.createGain(), side = context.createStereoPanner();
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.linearRampToValueAtTime(Math.max(loud, 0.0001), from + Math.min(attack, length / 2));
    gain.gain.exponentialRampToValueAtTime(0.0001, to);
    side.pan.value = pan;
    gain.connect(side).connect(bus);
    return { from, to, gain };
  };
  const slide = (param, a, b, { from, to }) => {
    param.setValueAtTime(a, from);
    if (b !== a) param.exponentialRampToValueAtTime(b, to);
  };
  const play = (source, { from, to }) => { source.start(from); source.stop(to + 0.02); };

  return {
    /** What a game is given. Each of these does nothing while the sound is off. */
    game: {
      /** A note, or a slide from one frequency to another. */
      tone({ from = 440, to = from, shape = "sine", ...rest } = {}) {
        if (!isOn) return;
        const when = shaped(rest), source = context.createOscillator();
        source.type = shape;
        slide(source.frequency, from, to, when);
        source.connect(when.gain);
        play(source, when);
      },
      /** Noise through a filter, which can slide too. */
      noise({ filter = "lowpass", from = 1200, to = from, q = 0.7, ...rest } = {}) {
        if (!isOn) return;
        const when = shaped(rest), source = context.createBufferSource(), through = context.createBiquadFilter();
        source.buffer = hiss;
        source.loop = true;
        through.type = filter;
        through.Q.value = q;
        slide(through.frequency, from, to, when);
        source.connect(through).connect(when.gain);
        play(source, when);
      },
      /**
       * Anything else, such as rain or music: `build(context, out)` is called once there is sound, now or later, and
       * gives back what stops it.
       */
      always(build) {
        const one = { build };
        lasting.push(one);
        if (context) start(one);
      },
    },
    turn(on) { isOn = on; if (on) wake(); settle(); },
    hold(is) { isHeld = is; settle(); },
    /** Everything that the last game left playing stops, and the next one has silence. */
    empty() {
      lasting.forEach((one) => one.stop?.());
      lasting = [];
      bus?.disconnect();
      if (context) plug();
    },
  };
};
