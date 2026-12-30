import { LEVELS, WORLD_H, WORLD_W } from "./levels.js";
import { CHEST } from "./people.js";
import { createRenderer } from "./render.js";
import { ENTRY_STEPS, createState, createTriageDeck, makeRobot, seconds, stepState } from "./sim.js";
import { ENDING, TOLD, paintEnding } from "./story.js";

const SAVE_VERSION = 2;
/** How long the last shot is left to be seen before a card comes up over it. */
const CARD_AFTER = 50;
/** What would have helped, by how they were seen. */
const TIPS = {
  lit: [
    "You were in the light. Guards don’t see far in the dark, so step out of a beam and they lose you.",
    "A dash goes through bullets. The red line shows where the next one will go.",
    "A payphone fetches the two nearest guards. Ring it, and wait in the dark beside a yellow beam.",
  ],
  near: [
    "In the dark a guard sees you at a few steps. Keep away from their footsteps until they are in yellow light.",
    "A dash goes through bullets, and takes you out of their reach.",
    "Hold Q to see the whole floor and where every beam goes.",
  ],
  alarm: [
    "A red camera had found you, and then every guard knows where you are. Dash through red light.",
    "A red lens that has been shot is blind for three and a half seconds.",
    "Every box you flip turns its cameras yellow. A technician will come and turn them back.",
  ],
};
const IDLE = { mx: 0, my: 0, fire: false, dash: false, use: false };

function panFor(x) {
  if (typeof x !== "number") return 0;
  return Math.max(-0.82, Math.min(0.82, (x / WORLD_W) * 2 - 1));
}

function playEvents(state, sound) {
  for (let i = 0; i < state.events.length; i += 1) {
    const ev = state.events[i];
    const pan = panFor(ev.x);
    if (ev.kind === "kneecap") {
      const pitch = 510 * Math.pow(1.11, Math.min(ev.combo - 1, 6));
      sound.noise({ filter: "bandpass", from: 1750, to: 380, length: 0.085, loud: 0.22, pan });
      sound.tone({ from: pitch, to: pitch * 1.26, shape: "triangle", length: 0.11, loud: 0.17, at: 0.02, pan });
    } else if (ev.kind === "dry") {
      sound.tone({ from: ev.red ? 175 : 230, to: 115, shape: "square", length: 0.038, loud: 0.11, pan });
    } else if (ev.kind === "blind") {
      sound.noise({ filter: "highpass", from: 2500, to: 900, length: 0.14, loud: 0.18, pan });
      sound.tone({ from: 920, to: 240, shape: "sawtooth", length: 0.14, loud: 0.11, pan });
    } else if (ev.kind === "flip") {
      sound.tone({ from: 360, to: 540, shape: "triangle", length: 0.11, loud: 0.16, pan });
      sound.tone({ from: 540, to: 760, shape: "triangle", length: 0.15, loud: 0.16, at: 0.075, pan });
    } else if (ev.kind === "phone") {
      sound.tone({ from: 440, to: 440, shape: "sine", length: 0.15, loud: 0.13, pan });
      sound.tone({ from: 480, to: 480, shape: "sine", length: 0.15, loud: 0.13, pan });
      if (ev.heard) {
        sound.tone({ from: 440, to: 440, shape: "sine", length: 0.15, loud: 0.11, at: 0.21, pan });
        sound.tone({ from: 480, to: 480, shape: "sine", length: 0.15, loud: 0.11, at: 0.21, pan });
      } else {
        sound.tone({ from: 300, to: 210, shape: "triangle", length: 0.2, loud: 0.09, at: 0.24, pan });
      }
    } else if (ev.kind === "coffee") {
      sound.noise({ filter: "highpass", from: 3200, to: 1500, length: 0.34, loud: 0.1, pan });
      sound.tone({ from: 260, to: 390, shape: "sine", length: 0.16, loud: 0.12, at: 0.3, pan });
    } else if (ev.kind === "dash") {
      sound.noise({ filter: "bandpass", from: 880, to: 240, length: 0.12, loud: 0.14, pan });
    } else if (ev.kind === "red-tick") {
      sound.tone({ from: 520 + ev.level * 380, shape: "sine", length: 0.042, loud: 0.085, pan });
    } else if (ev.kind === "alarm") {
      sound.tone({ from: 320, to: 215, shape: "sawtooth", length: 0.24, loud: 0.17, pan });
    } else if (ev.kind === "enemy-shot") {
      sound.noise({
        filter: "lowpass",
        from: ev.heavy ? 640 : 980,
        to: 140,
        length: ev.heavy ? 0.15 : 0.09,
        loud: ev.heavy ? 0.22 : 0.16,
        pan,
      });
    } else if (ev.kind === "footstep") {
      sound.noise({ filter: "lowpass", from: 380, to: 120, length: 0.032, loud: 0.055 * (ev.loud ?? 0.6), pan });
    } else if (ev.kind === "brownout-warn") {
      sound.tone({ from: 138, to: 72, shape: "triangle", length: 0.42, loud: 0.13, pan });
    } else if (ev.kind === "player-hit") {
      sound.tone({ from: 155, to: 52, shape: "sawtooth", length: 0.21, loud: 0.23, pan });
    } else if (ev.kind === "reclaimed") {
      sound.tone({ from: 430, to: 205, shape: "square", length: 0.16, loud: 0.13, pan });
    } else if (ev.kind === "prop") {
      sound.noise({ filter: "highpass", from: 1900, to: 580, length: 0.19, loud: 0.19, pan });
    } else if (ev.kind === "cleared") {
      sound.tone({ from: 440, to: 660, shape: "triangle", length: 0.14, loud: 0.15 });
      sound.tone({ from: 660, to: 880, shape: "triangle", length: 0.24, loud: 0.17, at: 0.11 });
    }
  }
}

export const mount = ({ stage, dice, input, sound, save, settings, asked, say }) => {
  // Subtle nocturnal building room tone, only while sound is enabled and unpaused.
  sound.always((ctx, out) => {
    const hum = ctx.createOscillator();
    hum.type = "sine";
    hum.frequency.value = 58;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.024;
    hum.connect(humGain).connect(out);
    hum.start();

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) ch[i] = (Math.random() * 2 - 1) * 0.4;
    const air = ctx.createBufferSource();
    air.buffer = buf;
    air.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.value = 210;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.022;
    air.connect(filt).connect(airGain).connect(out);
    air.start();

    return () => {
      try { hum.stop(); } catch {}
      try { air.stop(); } catch {}
    };
  });

  const wrap = document.createElement("div");
  wrap.className = "da-wrap";

  const topbar = document.createElement("div");
  topbar.className = "da-topbar";

  const leftGroup = document.createElement("div");
  leftGroup.className = "da-group";
  const sectorEl = document.createElement("span");
  sectorEl.className = "da-sector";
  const targetsEl = document.createElement("span");
  targetsEl.className = "da-count";
  const hpEl = document.createElement("span");
  hpEl.className = "da-hp";
  leftGroup.append(sectorEl, targetsEl, hpEl);

  const levelBar = document.createElement("div");
  levelBar.className = "da-levels";

  const rightGroup = document.createElement("div");
  rightGroup.className = "da-group";
  const comboEl = document.createElement("span");
  const timeEl = document.createElement("span");
  timeEl.className = "da-dim";
  rightGroup.append(comboEl, timeEl);

  topbar.append(leftGroup, levelBar, rightGroup);

  const playfield = document.createElement("div");
  playfield.className = "da-playfield";

  const canvas = document.createElement("canvas");
  canvas.className = "da-canvas";

  const tagsEl = document.createElement("div");
  tagsEl.className = "da-tags";

  playfield.append(canvas, tagsEl);

  const botbar = document.createElement("div");
  botbar.className = "da-botbar";
  const promptEl = document.createElement("div");
  promptEl.className = "da-prompt";
  const hintsEl = document.createElement("div");
  hintsEl.className = "da-hints";
  const wideEl = document.createElement("span");
  wideEl.textContent = "V wide";
  hintsEl.append("Shift dash · Q look · ", wideEl, " · R again");
  botbar.append(promptEl, hintsEl);

  const modal = document.createElement("div");
  modal.className = "da-modal";
  modal.hidden = true;

  wrap.append(topbar, playfield, botbar, modal);
  stage.append(wrap);

  const renderer = createRenderer(canvas);

  input.bind({
    left: ["KeyA", "ArrowLeft"],
    right: ["KeyD", "ArrowRight"],
    up: ["KeyW", "ArrowUp"],
    down: ["KeyS", "ArrowDown"],
    fire: ["Pointer", "KeyJ"],
    dash: ["ShiftLeft", "ShiftRight", "Pointer2", "Space"],
    use: ["KeyE", "KeyF"],
    restart: ["KeyR"],
    next: ["Enter"],
    whole: ["KeyQ"],
    wide: ["KeyV"],
  });

  function readProgress(raw) {
    const best = {};
    if (raw && raw.best && typeof raw.best === "object" && !Array.isArray(raw.best)) {
      for (const [k, v] of Object.entries(raw.best)) {
        if (v && typeof v === "object" && Number.isFinite(v.time) && Number.isFinite(v.score)) {
          best[k] = { time: Math.max(0, v.time), score: Math.max(0, v.score) };
        }
      }
    }
    return { best, isWide: raw?.isWide === true };
  }

  const better = (a, b) => (a && b ? { time: Math.min(a.time, b.time), score: Math.max(a.score, b.score) } : a ?? b);
  const progress = readProgress(save.read(SAVE_VERSION));
  save.joins((was, now) => {
    const kept = readProgress(was).best;
    for (const [id, best] of Object.entries(now.best)) kept[id] = better(kept[id], best);
    return { best: kept, isWide: now.isWide };
  });
  const triageBag = createTriageDeck(dice);

  const askedLevel = Number.parseInt(asked.get("level"), 10);
  const isLevelAsked = Number.isInteger(askedLevel) && askedLevel >= 1 && askedLevel <= LEVELS.length;
  const robotStyle = asked.get("robot");
  // The first floor that hasn't been cleared, or the first of all once they have been.
  let levelIndex = isLevelAsked ? askedLevel - 1 : robotStyle ? 0 : Math.max(0, LEVELS.findIndex((lvl) => !progress.best[lvl.id]));
  let robot = robotStyle ? makeRobot(robotStyle) : null;
  let state = createState(levelIndex, dice, triageBag);
  let modalStatus = "playing";
  // What is up over the room: nothing, or a card that Enter takes further.
  let onEnter = null;
  let isClicked = false;
  const deaths = { lit: 0, near: 0, alarm: 0 };
  let ending = null;
  let fieldW = 960;
  let fieldH = 476;
  let lastRatio = 1;

  // Where the room is looked at from: all of it until somebody moves, and then close by.
  let view;
  const seat = () => {
    const at = { x: WORLD_W / 2, y: WORLD_H / 2, near: 0 };
    view = { now: at, was: at };
  };
  seat();
  const moveView = () => {
    const { now } = view;
    const p = state.player;
    const isWhole = state.entry === ENTRY_STEPS || (!robot && (progress.isWide || input.held("whole")));
    const ahead = Math.min(1, Math.hypot(state.aimWorld[0] - p.x, state.aimWorld[1] - p.y) / 240) * 62;
    const x = p.x + Math.cos(p.aim) * ahead;
    const y = p.y - 16 + Math.sin(p.aim) * ahead;
    const near = Math.max(0, Math.min(1, now.near + (isWhole ? -1 : 1) / (settings.calm ? 1 : 34)));
    const pull = settings.calm || now.near < 0.5 ? 1 : 0.085;
    view = { was: now, now: { x: now.x + (x - now.x) * pull, y: now.y + (y - now.y) * pull, near } };
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const lookFrom = (between) => {
    const { was, now } = view;
    const part = (name) => was[name] + (now[name] - was[name]) * between;
    renderer.look(part("x"), part("y"), smooth(part("near")));
  };

  const levelButtons = LEVELS.map((lvl, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "da-lvl";
    btn.textContent = `${lvl.id}`;
    btn.addEventListener("mousedown", (e) => e.preventDefault());
    btn.addEventListener("click", () => loadLevel(idx));
    levelBar.append(btn);
    return btn;
  });

  function updateLevelButtons() {
    levelButtons.forEach((btn, idx) => {
      const lvl = LEVELS[idx];
      const rec = progress.best[lvl.id];
      btn.className = "da-lvl";
      if (rec) {
        btn.classList.add(rec.time <= lvl.par ? "par" : "done");
        btn.title = `${lvl.id} · ${lvl.name} — Best ${rec.time.toFixed(1)}s (Par ${lvl.par}s), Score ${rec.score}`;
      } else {
        btn.title = `${lvl.id} · ${lvl.name} — Par ${lvl.par}s`;
      }
      if (idx === levelIndex) btn.classList.add("now");
    });
  }

  function loadLevel(idx) {
    levelIndex = idx;
    state = createState(levelIndex, dice, triageBag);
    robot = robotStyle ? makeRobot(robotStyle) : null;
    seat();
    modalStatus = "playing";
    putAway();
    updateLevelButtons();
    say(`Sector ${state.level.id}, ${state.level.name}. ${state.level.brief}`);
  }

  function syncPlayfieldSize() {
    fieldW = Math.max(1, playfield.clientWidth || 960);
    fieldH = Math.max(1, playfield.clientHeight || 476);
    renderer.resize(fieldW, fieldH, lastRatio);
  }

  function putAway() {
    onEnter = null;
    ending = null;
    modal.hidden = true;
    modal.className = "da-modal";
    modal.replaceChildren();
  }

  const make = (tag, className, ...inside) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.append(...inside);
    return el;
  };
  const paragraphs = (lines) => lines.map((line) => make("p", "", line));
  const button = (text, act, isQuiet) => {
    const el = make("button", isQuiet ? "da-btn quiet" : "da-btn", text);
    el.type = "button";
    // Enter on a button that has the focus is a click as well, and counts once.
    el.addEventListener("click", () => { isClicked = true; act(); });
    return el;
  };
  const put = (...inside) => {
    modal.hidden = false;
    modal.replaceChildren(...inside);
  };
  const figures = (items) => make("dl", "da-stats", ...items.map(([name, value, isGood]) => make("div", "", make("dt", "", name), make("dd", isGood ? "da-par-hit" : "", value))));

  function showOpening() {
    onEnter = putAway;
    put(make("div", "da-card", make("h2", "", "Corbel House, nine floors"), ...paragraphs(TOLD[0]), make("div", "da-actions", button("Pick it up (Enter)", putAway))));
  }

  function showResult() {
    const { level } = state;
    const again = () => loadLevel(levelIndex);
    if (state.status === "downed") {
      const when = state.shotWhen, tips = TIPS[when];
      put(make("div", "da-card fail", make("h2", "", "They got you"), ...paragraphs([tips[deaths[when] % tips.length]]), make("div", "da-actions", button("Go again (R)", again))));
      deaths[when] += 1;
      return;
    }
    const secs = seconds(state);
    const rec = progress.best[level.id];
    const isLast = levelIndex === LEVELS.length - 1;
    onEnter = isLast ? () => showEnding(0) : () => loadLevel(levelIndex + 1);
    put(make("div", "da-card",
      make("h2", "", `${level.id} · ${level.name} cleared`),
      ...paragraphs(TOLD[level.id]),
      figures([
        ["Time", `${secs.toFixed(1)} s`, secs <= level.par],
        ["Par", `${level.par} s`],
        ["Best time", `${rec.time.toFixed(1)} s`],
        ["Longest chain", `${state.maxCombo}`],
        ["Score", `${state.score}`],
        ["Best score", `${rec.score}`],
      ]),
      make("div", "da-actions", button(isLast ? "Go and look (Enter)" : "Next floor (Enter)", onEnter), button("Again (R)", again, true))));
  }

  function showEnding(page) {
    const isLast = page === ENDING.length - 1;
    const picture = make("canvas", "da-picture");
    const words = make("div", "da-told", ...paragraphs([ENDING[page]]));
    if (isLast) {
      const all = LEVELS.map((lvl) => progress.best[lvl.id]);
      const underPar = LEVELS.filter((lvl, i) => all[i] && all[i].time <= lvl.par).length;
      const cleared = all.filter(Boolean);
      words.append(figures([
        ["Floors cleared", `${cleared.length} of ${LEVELS.length}`],
        ["Under par", `${underPar} of ${LEVELS.length}`, underPar === LEVELS.length],
        ["Best times together", `${cleared.reduce((sum, rec) => sum + rec.time, 0).toFixed(1)} s`],
        ["Knees", `${LEVELS.reduce((sum, lvl, i) => sum + (all[i] ? lvl.enemies.length : 0), 0)}`],
      ]));
      const missing = LEVELS.findIndex((lvl, i) => !all[i]);
      const slow = LEVELS.findIndex((lvl, i) => all[i] && all[i].time > lvl.par);
      const target = missing >= 0 ? missing : Math.max(0, slow);
      onEnter = () => loadLevel(target);
      words.append(make("div", "da-actions", button(`${missing >= 0 ? "A floor you missed" : slow >= 0 ? "Beat a par time" : "From the lobby"} (Enter)`, onEnter)));
    } else {
      onEnter = () => showEnding(page + 1);
      words.append(make("div", "da-actions", button("Go on (Enter)", onEnter)));
    }
    modal.className = "da-modal whole";
    put(picture, words);
    ending = { page, picture, ctx: picture.getContext("2d"), t: 0 };
    say(ENDING[page]);
  }

  function drawEnding(between) {
    const { page, picture, ctx, t } = ending;
    const [w, h] = [Math.round(picture.clientWidth * lastRatio), Math.round(picture.clientHeight * lastRatio)];
    if (!w || !h) return;
    if (picture.width !== w || picture.height !== h) [picture.width, picture.height] = [w, h];
    paintEnding(ctx, page, w, h, t + between, settings.calm);
  }

  function updateHud() {
    const alive = state.enemies.filter((e) => e.alive).length;

    sectorEl.textContent = `${state.level.id} · ${state.level.name}`;
    targetsEl.textContent = alive === 1 ? "1 guard" : `${alive} guards`;

    hpEl.replaceChildren();
    for (let i = 0; i < state.player.maxHp; i += 1) {
      const pip = document.createElement("span");
      pip.className = i < state.player.hp ? "da-pip" : "da-pip off";
      hpEl.append(pip);
    }

    comboEl.className = state.combo > 1 ? "da-sector" : "da-dim";
    comboEl.textContent = state.combo > 1 ? `${state.combo}x chain` : `Score ${state.score}`;
    timeEl.textContent = `${seconds(state).toFixed(1)}s / ${state.level.par}s`;

    if (state.alarmTimer > 0) {
      promptEl.className = "da-prompt warn";
      promptEl.textContent = `A red camera has you. Get out of its light: ${(state.alarmTimer / 60).toFixed(1)}s`;
    } else if (state.nearbyInteract) {
      promptEl.className = "da-prompt";
      promptEl.textContent = state.nearbyInteract.label;
    } else if (state.level.brownout && state.brownoutWarnCam >= 0) {
      promptEl.className = "da-prompt warn";
      promptEl.textContent = `Camera ${state.brownoutWarnCam + 1} is fading. Off in ${(state.brownoutCountdown / 60).toFixed(1)}s`;
    } else if (state.level.brownout && state.brownoutCam >= 0) {
      promptEl.className = "da-prompt warn";
      promptEl.textContent = `Camera ${state.brownoutCam + 1} is off for ${(state.brownoutCountdown / 60).toFixed(1)}s`;
    } else {
      promptEl.className = "da-prompt";
      promptEl.textContent = state.level.brief;
    }

    wideEl.classList.toggle("on", progress.isWide);
    putCaption();
  }

  const caption = make("div", "da-tag");
  // What it's about, and which of the places round that it was put in.
  let told, place;
  function putCaption() {
    const t = state.activeTag;
    if (!t) {
      caption.remove();
      told = null;
      return;
    }
    if (t !== told) {
      [told, place] = [t, 0];
      caption.className = `da-tag ${t.tone}`;
      caption.textContent = t.text;
      tagsEl.append(caption);
    }
    const [w, h] = [caption.offsetWidth / 2, caption.offsetHeight / 2];
    const inside = ([x, y]) => [Math.max(w + 4, Math.min(fieldW - w - 4, x)), Math.max(h + 4, Math.min(fieldH - h - 4, y))];
    const [x, y] = renderer.worldToScreen(t.x, t.y - 44);
    const near = [[0, 0], [0, -44], [0, 104], [-w - 44, 34], [w + 44, 34], [0, -92], [0, 150], [-w - 44, -44], [w + 44, -44], [-w - 44, 104], [w + 44, 104]];
    const places = [...near.map(([dx, dy]) => inside([x + dx, y + dy])), ...[[0, 0], [fieldW, 0], [0, fieldH], [fieldW, fieldH]].map(inside)];
    // Nobody who is about may be under it, nor the sight.
    const kept = [state.player, ...state.enemies.filter((e) => e.alive)].map((who) => {
      const [left, top] = renderer.worldToScreen(who.x - 20, who.y - 58), [right, foot] = renderer.worldToScreen(who.x + 20, who.y + 10);
      return { left, top, right, foot };
    });
    if (!robot) kept.push({ left: input.pointer.x - playfield.offsetLeft - 24, top: input.pointer.y - playfield.offsetTop - 24, right: input.pointer.x - playfield.offsetLeft + 24, foot: input.pointer.y - playfield.offsetTop + 24 });
    const isClear = ([cx, cy]) => kept.every((box) => cx + w < box.left || cx - w > box.right || cy + h < box.top || cy - h > box.foot);
    // It stays where it is for as long as it can, so that it can be read.
    if (!isClear(places[place])) place = Math.max(0, places.findIndex(isClear));
    const [left, top] = places[place];
    caption.style.transform = `translate(${Math.round(left - w)}px, ${Math.round(top - h)}px)`;
    caption.style.opacity = Math.min(1, t.life / 24).toFixed(2);
  }

  updateLevelButtons();
  say(`Sector ${state.level.id}, ${state.level.name}. ${state.level.brief}`);
  if (!robotStyle && !isLevelAsked && !asked.has("at") && !Object.keys(progress.best).length) showOpening();

  return {
    resize(_width, _height, ratio) {
      lastRatio = ratio;
      syncPlayfieldSize();
    },
    step() {
      if (input.pressed("wide")) {
        progress.isWide = !progress.isWide;
        save.write(SAVE_VERSION, progress);
        say(progress.isWide ? "The view stays wide." : "The view follows you closely.");
      }
      if (input.pressed("restart")) {
        loadLevel(levelIndex);
        return;
      }
      const isNext = input.pressed("next") && !isClicked;
      isClicked = false;
      if (onEnter && isNext) {
        onEnter();
        return;
      }
      if (ending) {
        if (ending.page === ENDING.length - 1 && ending.t % 120 === 0 && ending.t < 1200) {
          for (const from of [440, 480]) for (const at of [0, 0.34]) sound.tone({ from, length: 0.24, loud: 0.07, at, pan: -0.6 });
        }
        ending.t += 1;
        return;
      }
      // Nobody can see the room until the browser gives the picture back.
      if (renderer.isLost()) return;
      if (state.status !== "playing") {
        stepState(state, IDLE);
        moveView();
        if (state.after === CARD_AFTER && !robot) showResult();
        return;
      }
      if (!modal.hidden) return;

      let ctrl;
      if (robot) {
        ctrl = robot(state);
      } else {
        const hasPointer = input.pointer.x !== 0 || input.pointer.y !== 0;
        lookFrom(1);
        const [aimX, chestY] = hasPointer
          ? renderer.screenToWorld(input.pointer.x - playfield.offsetLeft, input.pointer.y - playfield.offsetTop)
          : [480, 270 - CHEST];
        const aimY = chestY + CHEST;
        ctrl = {
          mx: (input.held("right") ? 1 : 0) - (input.held("left") ? 1 : 0),
          my: (input.held("down") ? 1 : 0) - (input.held("up") ? 1 : 0),
          aimX,
          aimY,
          fire: input.pressed("fire"),
          dash: input.pressed("dash"),
          use: input.pressed("use"),
        };
      }

      stepState(state, ctrl);
      moveView();
      if (settings.calm) {
        state.hitstop = 0;
        state.shake = 0;
      }
      playEvents(state, sound);

      if (state.status !== modalStatus) {
        modalStatus = state.status;
        if (state.status === "cleared") {
          const secs = Number(seconds(state).toFixed(2));
          if (!robot) {
            progress.best[state.level.id] = better(progress.best[state.level.id], { time: secs, score: state.score });
            progress.best = save.write(SAVE_VERSION, progress).best;
            updateLevelButtons();
          }
          say(`${state.level.name} cleared in ${secs.toFixed(1)} seconds.`);
        } else if (state.status === "downed") {
          say("They got you. Press R to go again.");
        }
      }
    },
    draw(between) {
      if (ending) {
        drawEnding(between);
        return;
      }
      lookFrom(between);
      renderer.draw(state, between, settings.calm);
      updateHud();
    },
    destroy() {
      renderer.destroy();
    },
  };
};
