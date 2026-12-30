import { LEVELS, WORLD_H, WORLD_W } from "./levels.js";
import { CHEST } from "./people.js";
import { createRenderer } from "./render.js";
import { ENTRY_STEPS, createState, createTriageDeck, makeRobot, stepState } from "./sim.js";

const SAVE_VERSION = 2;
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
      sound.tone({ from: 440, to: 440, shape: "sine", length: 0.15, loud: 0.11, at: 0.21, pan });
      sound.tone({ from: 480, to: 480, shape: "sine", length: 0.15, loud: 0.11, at: 0.21, pan });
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

  // Top telemetry bar — strictly outside the playable floor
  const topbar = document.createElement("div");
  topbar.className = "da-topbar";

  const leftGroup = document.createElement("div");
  leftGroup.className = "da-group";
  const sectorEl = document.createElement("span");
  sectorEl.className = "da-sector";
  const targetsEl = document.createElement("span");
  const conesEl = document.createElement("span");
  const hpEl = document.createElement("span");
  hpEl.className = "da-hp";
  leftGroup.append(sectorEl, targetsEl, conesEl, hpEl);

  const levelBar = document.createElement("div");
  levelBar.className = "da-levels";

  const rightGroup = document.createElement("div");
  rightGroup.className = "da-group";
  const lockEl = document.createElement("span");
  const comboEl = document.createElement("span");
  const timeEl = document.createElement("span");
  timeEl.className = "da-dim";
  rightGroup.append(lockEl, comboEl, timeEl);

  topbar.append(leftGroup, levelBar, rightGroup);

  // Unobstructed playfield canvas + single non-overlapping tag layer
  const playfield = document.createElement("div");
  playfield.className = "da-playfield";

  const canvas = document.createElement("canvas");
  canvas.className = "da-canvas";

  const tagsEl = document.createElement("div");
  tagsEl.className = "da-tags";

  playfield.append(canvas, tagsEl);

  // Bottom status bar — strictly outside the playable floor
  const botbar = document.createElement("div");
  botbar.className = "da-botbar";
  const promptEl = document.createElement("div");
  promptEl.className = "da-prompt";
  const hintsEl = document.createElement("div");
  hintsEl.className = "da-hints";
  hintsEl.textContent = "Shift dash · Q whole floor · R again";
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
  });

  function readProgress() {
    const raw = save.read(SAVE_VERSION);
    const best = {};
    if (raw && raw.best && typeof raw.best === "object" && !Array.isArray(raw.best)) {
      for (const [k, v] of Object.entries(raw.best)) {
        if (v && typeof v === "object" && Number.isFinite(v.time) && Number.isFinite(v.score)) {
          best[k] = { time: Math.max(0, v.time), score: Math.max(0, v.score) };
        }
      }
    }
    return { best };
  }

  const progress = readProgress();
  const triageBag = createTriageDeck(dice);

  const askedLevel = Number.parseInt(asked.get("level"), 10);
  let levelIndex = Number.isInteger(askedLevel) && askedLevel >= 1 && askedLevel <= LEVELS.length ? askedLevel - 1 : 0;

  const robotStyle = asked.get("robot");
  let robot = robotStyle ? makeRobot(robotStyle) : null;
  let state = createState(levelIndex, dice, triageBag);
  let modalStatus = "playing";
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
    const isWhole = state.entry === ENTRY_STEPS || (!robot && input.held("whole"));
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
    modal.hidden = true;
    modal.replaceChildren();
    updateLevelButtons();
    say(`Sector ${state.level.id}, ${state.level.name}. ${state.level.brief}`);
  }

  function syncPlayfieldSize() {
    fieldW = Math.max(1, playfield.clientWidth || 960);
    fieldH = Math.max(1, playfield.clientHeight || 476);
    renderer.resize(fieldW, fieldH, lastRatio);
  }

  function renderModal() {
    modal.hidden = false;
    modal.replaceChildren();
    const card = document.createElement("div");
    card.className = state.status === "downed" ? "da-card fail" : "da-card";

    const h2 = document.createElement("h2");
    const lead = document.createElement("p");
    const secs = state.step / 60;
    const underPar = secs <= state.level.par;
    const rec = progress.best[state.level.id];

    if (state.status === "cleared") {
      h2.textContent = `${state.level.id} · ${state.level.name} cleared`;
      if (levelIndex === LEVELS.length - 1) {
        lead.textContent = underPar
          ? "All nine sectors cleared under par. Every camera accounted for."
          : "All nine sectors cleared. Replay any sector to beat its par time.";
      } else {
        lead.textContent = underPar
          ? `Clean sweep under ${state.level.par}s par (+500 bonus).`
          : `All hostiles incapacitated inside friendly vision. Beat ${state.level.par}s for par.`;
      }
    } else {
      h2.textContent = "Asset compromised";
      lead.textContent = "Caught out of position. Press R to restart immediately.";
    }

    const stats = document.createElement("div");
    stats.className = "da-stats";
    const items = [
      ["TIME", `${secs.toFixed(1)}s / ${state.level.par}s par`, state.status === "cleared" && underPar],
      ["SCORE", `${state.score}`, false],
      ["BEST TIME", rec ? `${rec.time.toFixed(1)}s` : "—", false],
      ["BEST SCORE", rec ? `${rec.score}` : "—", false],
      ["CONES FLIPPED", `${state.conesFlipped}`, false],
      ["MAX COMBO", `${state.maxCombo}x`, false],
    ];
    for (const [k, v, hi] of items) {
      const cell = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = v;
      if (hi) b.className = "da-par-hit";
      cell.append(`${k}: `, b);
      stats.append(cell);
    }

    const log = document.createElement("ul");
    log.className = "da-log";
    for (const line of state.triageLog.slice(-4)) {
      const li = document.createElement("li");
      li.textContent = line;
      log.append(li);
    }

    const actions = document.createElement("div");
    actions.className = "da-actions";

    if (state.status === "cleared" && levelIndex < LEVELS.length - 1) {
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "da-btn";
      nextBtn.textContent = "Next sector (Enter)";
      nextBtn.addEventListener("click", () => loadLevel(levelIndex + 1));
      actions.append(nextBtn);
    }

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = state.status === "downed" || levelIndex === LEVELS.length - 1 ? "da-btn" : "da-btn quiet";
    retryBtn.textContent = "Replay sector (R)";
    retryBtn.addEventListener("click", () => loadLevel(levelIndex));
    actions.append(retryBtn);

    card.append(h2, lead, stats);
    if (state.triageLog.length) card.append(log);
    card.append(actions);
    modal.append(card);
  }

  function updateHud() {
    const alive = state.enemies.filter((e) => e.alive).length;
    const yellowCams = state.cameras.filter((c) => c.side === "yellow" && c.blind <= 0 && !c.brownout).length;
    const totalCams = state.cameras.length;
    const rec = progress.best[state.level.id];

    sectorEl.textContent = `${state.level.id} · ${state.level.name}`;
    targetsEl.textContent = `Hostiles ${alive}/${state.enemies.length}`;
    conesEl.textContent = `Yellow ${yellowCams}/${totalCams}`;

    hpEl.replaceChildren();
    for (let i = 0; i < state.player.maxHp; i += 1) {
      const pip = document.createElement("span");
      pip.className = i < state.player.hp ? "da-pip" : "da-pip off";
      hpEl.append(pip);
    }

    if (state.aimLock && state.aimLock.kind === "enemy") {
      lockEl.className = "da-ok";
      lockEl.textContent = state.player.fireCd > 0 ? "Cycling" : "Lock: kneecap";
    } else if (state.aimLock && state.aimLock.kind === "camera") {
      lockEl.className = "da-ok";
      lockEl.textContent = "Lock: blind lens";
    } else if (state.aimLock && state.aimLock.kind === "hostile-feed") {
      lockEl.className = "da-warn";
      lockEl.textContent = "Hostile feed";
    } else {
      lockEl.className = "da-dim";
      lockEl.textContent = "No lock";
    }

    comboEl.className = state.combo > 1 ? "da-sector" : "da-dim";
    comboEl.textContent = state.combo > 1 ? `${state.combo}x chain` : `Score ${state.score}`;
    const bestLabel = rec ? ` · Best ${rec.time.toFixed(1)}s` : "";
    timeEl.textContent = `${(state.step / 60).toFixed(1)}s / ${state.level.par}s${bestLabel}`;

    if (state.alarmTimer > 0) {
      promptEl.className = "da-prompt warn";
      promptEl.textContent = `Red lock alarm ${(state.alarmTimer / 60).toFixed(1)}s — break sightline`;
    } else if (state.nearbyInteract) {
      promptEl.className = "da-prompt";
      promptEl.textContent = state.nearbyInteract.label;
    } else if (state.level.brownout && state.brownoutWarnCam >= 0) {
      promptEl.className = "da-prompt warn";
      promptEl.textContent = `Power dip on camera ${state.brownoutWarnCam + 1} — offline in ${(state.brownoutCountdown / 60).toFixed(1)}s`;
    } else if (state.level.brownout && state.brownoutCam >= 0) {
      promptEl.className = "da-prompt warn";
      promptEl.textContent = `Camera ${state.brownoutCam + 1} offline (${(state.brownoutCountdown / 60).toFixed(1)}s)`;
    } else {
      promptEl.className = "da-prompt";
      promptEl.textContent = state.level.brief;
    }

    // Single floating tag at a time, pushed clear of the operative so it never blocks vision
    tagsEl.replaceChildren();
    if (state.activeTag) {
      const t = state.activeTag;
      let [tx, ty] = renderer.worldToScreen(t.x, t.y - 44);
      // It goes over what it is about, or clear above or below if there is somebody there.
      const people = [state.player, ...state.enemies.filter((e) => e.alive && (e.seenYellow || e.seenRed || e.windup > 0))];
      const isClear = (y) => people.every((who) => {
        const [wx, wy] = renderer.worldToScreen(who.x, who.y - 26);
        return Math.abs(wx - tx) > 116 || Math.abs(wy - y) > 62;
      });
      ty = [ty, ty - 58, ty + 96, ty - 104, ty + 140].find(isClear) ?? ty - 58;
      const padX = Math.min(170, fieldW * 0.3);
      const sx = Math.max(padX, Math.min(fieldW - padX, tx));
      const sy = Math.max(18, Math.min(fieldH - 18, ty));
      const el = document.createElement("div");
      el.className = `da-tag ${t.tone}`;
      el.textContent = t.text;
      el.style.left = `${Math.round(sx)}px`;
      el.style.top = `${Math.round(sy)}px`;
      el.style.opacity = `${Math.min(1, t.life / 24).toFixed(2)}`;
      tagsEl.append(el);
    }
  }

  updateLevelButtons();
  say(`Sector ${state.level.id}, ${state.level.name}. ${state.level.brief}`);

  return {
    resize(_width, _height, ratio) {
      lastRatio = ratio;
      syncPlayfieldSize();
    },
    step() {
      if (input.pressed("restart")) {
        loadLevel(levelIndex);
        return;
      }
      if (state.status !== "playing") {
        stepState(state, IDLE);
        moveView();
        if (state.status === "cleared" && input.pressed("next") && levelIndex < LEVELS.length - 1) {
          loadLevel(levelIndex + 1);
        }
        return;
      }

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
          const secs = Number((state.step / 60).toFixed(2));
          if (!robot) {
            const prev = progress.best[state.level.id];
            progress.best[state.level.id] = {
              time: prev ? Math.min(prev.time, secs) : secs,
              score: prev ? Math.max(prev.score, state.score) : state.score,
            };
            save.write(SAVE_VERSION, progress);
            updateLevelButtons();
          }
          say(`${state.level.name} cleared in ${secs.toFixed(1)} seconds.`);
        } else if (state.status === "downed") {
          say("Asset compromised. Press R to restart.");
        }
        if (!robot) renderModal();
      }
    },
    draw(between) {
      lookFrom(between);
      renderer.draw(state, between, settings.calm);
      updateHud();
    },
    destroy() {
      renderer.destroy();
    },
  };
};
