import { LEVELS } from "./levels.js";
import { createRenderer } from "./render.js";
import { createState, makeRobot, stepState } from "./sim.js";

const SAVE_VERSION = 1;

function playEvents(state, sound) {
  for (let i = 0; i < state.events.length; i += 1) {
    const ev = state.events[i];
    if (ev.kind === "kneecap") {
      const pitch = 520 * Math.pow(1.12, Math.min(ev.combo - 1, 6));
      sound.noise({ filter: "bandpass", from: 1600, to: 420, length: 0.08, loud: 0.22 });
      sound.tone({ from: pitch, to: pitch * 1.25, shape: "triangle", length: 0.11, loud: 0.18, at: 0.02 });
    } else if (ev.kind === "dry") {
      sound.tone({ from: ev.red ? 175 : 220, to: 120, shape: "square", length: 0.04, loud: 0.10 });
    } else if (ev.kind === "blind") {
      sound.noise({ filter: "highpass", from: 2200, to: 900, length: 0.14, loud: 0.18 });
      sound.tone({ from: 880, to: 260, shape: "sawtooth", length: 0.13, loud: 0.12 });
    } else if (ev.kind === "flip") {
      sound.tone({ from: 380, to: 570, shape: "triangle", length: 0.12, loud: 0.16 });
      sound.tone({ from: 570, to: 760, shape: "triangle", length: 0.14, loud: 0.16, at: 0.08 });
    } else if (ev.kind === "phone") {
      sound.tone({ from: 440, to: 440, shape: "sine", length: 0.16, loud: 0.14 });
      sound.tone({ from: 480, to: 480, shape: "sine", length: 0.16, loud: 0.14 });
      sound.tone({ from: 440, to: 440, shape: "sine", length: 0.16, loud: 0.12, at: 0.22 });
      sound.tone({ from: 480, to: 480, shape: "sine", length: 0.16, loud: 0.12, at: 0.22 });
    } else if (ev.kind === "dash") {
      sound.noise({ filter: "bandpass", from: 900, to: 260, length: 0.12, loud: 0.15 });
    } else if (ev.kind === "red-tick") {
      sound.tone({ from: 540 + ev.level * 360, shape: "sine", length: 0.045, loud: 0.09 });
    } else if (ev.kind === "alarm") {
      sound.tone({ from: 310, to: 220, shape: "sawtooth", length: 0.24, loud: 0.18 });
    } else if (ev.kind === "enemy-shot") {
      sound.noise({ filter: "lowpass", from: 950, to: 180, length: 0.09, loud: 0.18 });
    } else if (ev.kind === "player-hit") {
      sound.tone({ from: 150, to: 55, shape: "sawtooth", length: 0.2, loud: 0.24 });
    } else if (ev.kind === "reclaimed") {
      sound.tone({ from: 420, to: 210, shape: "square", length: 0.16, loud: 0.14 });
    } else if (ev.kind === "prop") {
      sound.noise({ filter: "highpass", from: 1800, to: 600, length: 0.18, loud: 0.2 });
    } else if (ev.kind === "cleared") {
      sound.tone({ from: 440, to: 660, shape: "triangle", length: 0.14, loud: 0.16 });
      sound.tone({ from: 660, to: 880, shape: "triangle", length: 0.22, loud: 0.18, at: 0.11 });
    }
  }
}

export const mount = ({ stage, dice, input, sound, save, settings, asked, say }) => {
  const wrap = document.createElement("div");
  wrap.className = "da-wrap";

  const canvas = document.createElement("canvas");
  canvas.className = "da-canvas";

  const tagsEl = document.createElement("div");
  tagsEl.className = "da-tags";

  const hud = document.createElement("div");
  hud.className = "da-hud";

  const top = document.createElement("div");
  top.className = "da-top";

  const leftPill = document.createElement("div");
  leftPill.className = "da-pill";
  const sectorEl = document.createElement("span");
  sectorEl.className = "da-sector";
  const targetsEl = document.createElement("span");
  const conesEl = document.createElement("span");
  const hpEl = document.createElement("span");
  hpEl.className = "da-hp";
  leftPill.append(sectorEl, targetsEl, conesEl, hpEl);

  const levelBar = document.createElement("div");
  levelBar.className = "da-levels";

  const rightPill = document.createElement("div");
  rightPill.className = "da-pill";
  const lockEl = document.createElement("span");
  const comboEl = document.createElement("span");
  const timeEl = document.createElement("span");
  timeEl.className = "da-dim";
  rightPill.append(lockEl, comboEl, timeEl);

  top.append(leftPill, levelBar, rightPill);

  const bottom = document.createElement("div");
  bottom.className = "da-bottom";
  const promptEl = document.createElement("div");
  promptEl.className = "da-prompt";
  const hintEl = document.createElement("div");
  hintEl.className = "da-pill da-dim";
  hintEl.textContent = "LMB shoot · SHIFT/RMB dash · E flip/ring · R retry";
  bottom.append(promptEl, hintEl);

  hud.append(top, bottom);

  const modal = document.createElement("div");
  modal.className = "da-modal";
  modal.hidden = true;

  wrap.append(canvas, tagsEl, hud, modal);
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
  });

  const progress = save.read(SAVE_VERSION) ?? { cleared: [] };
  const askedLevel = Number.parseInt(asked.get("level"), 10);
  let levelIndex = Number.isInteger(askedLevel) && askedLevel >= 1 && askedLevel <= LEVELS.length ? askedLevel - 1 : 0;

  const robotStyle = asked.get("robot");
  let robot = robotStyle ? makeRobot(robotStyle) : null;
  let state = createState(levelIndex, dice);
  let modalStatus = "playing";
  let stageW = 960;
  let stageH = 540;

  const levelButtons = LEVELS.map((lvl, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "da-lvl";
    btn.textContent = `0${lvl.id}`;
    btn.title = lvl.name;
    btn.addEventListener("click", () => loadLevel(idx));
    levelBar.append(btn);
    return btn;
  });

  function updateLevelButtons() {
    levelButtons.forEach((btn, idx) => {
      btn.className = "da-lvl";
      if (progress.cleared.includes(idx)) btn.classList.add("done");
      if (idx === levelIndex) btn.classList.add("now");
    });
  }

  function loadLevel(idx) {
    levelIndex = idx;
    state = createState(levelIndex, dice);
    robot = robotStyle ? makeRobot(robotStyle) : null;
    modalStatus = "playing";
    modal.hidden = true;
    modal.replaceChildren();
    updateLevelButtons();
    say(`${state.level.name}. ${state.level.brief}`);
  }

  function renderModal() {
    modal.hidden = false;
    modal.replaceChildren();
    const card = document.createElement("div");
    card.className = state.status === "downed" ? "da-card fail" : "da-card";

    const h2 = document.createElement("h2");
    const lead = document.createElement("p");
    if (state.status === "cleared") {
      h2.textContent = `${state.level.name} CLEARED`;
      lead.textContent =
        levelIndex === LEVELS.length - 1
          ? "All five sectors cleared. Every camera accounted for."
          : "All hostiles incapacitated cleanly inside friendly vision.";
    } else {
      h2.textContent = "ASSET COMPROMISED";
      lead.textContent = "Caught out of position. Press R to restart immediately.";
    }

    const stats = document.createElement("div");
    stats.className = "da-stats";
    const secs = (state.step / 60).toFixed(1);
    const items = [
      ["TIME", `${secs}s`],
      ["SCORE", `${state.score}`],
      ["CONES FLIPPED", `${state.conesFlipped}`],
      ["MAX COMBO", `${state.maxCombo}x`],
      ["CAMS BLINDED", `${state.camsBlinded}`],
      ["DRY CLICKS", `${state.dryClicks}`],
    ];
    for (const [k, v] of items) {
      const cell = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = v;
      cell.append(`${k}: `, b);
      stats.append(cell);
    }

    const log = document.createElement("ul");
    log.className = "da-log";
    for (const line of state.triageLog.slice(-4)) {
      const li = document.createElement("li");
      li.textContent = `> ${line}`;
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

    sectorEl.textContent = state.level.name;
    targetsEl.textContent = `HOSTILES ${alive}/${state.enemies.length}`;
    conesEl.textContent = `YELLOW CAMS ${yellowCams}/${totalCams}`;

    hpEl.replaceChildren();
    for (let i = 0; i < state.player.maxHp; i += 1) {
      const pip = document.createElement("span");
      pip.className = i < state.player.hp ? "da-pip" : "da-pip off";
      hpEl.append(pip);
    }

    if (state.aimLock && state.aimLock.kind === "enemy") {
      lockEl.className = "da-ok";
      lockEl.textContent = "LOCK // KNEECAP";
    } else if (state.aimLock && state.aimLock.kind === "camera") {
      lockEl.className = "da-ok";
      lockEl.textContent = "LOCK // BLIND CAM";
    } else if (state.aimLock && state.aimLock.kind === "hostile-feed") {
      lockEl.className = "da-warn";
      lockEl.textContent = "HOSTILE FEED";
    } else {
      lockEl.className = "da-dim";
      lockEl.textContent = "NO VISUAL LOCK";
    }

    comboEl.className = state.combo > 1 ? "da-sector" : "da-dim";
    comboEl.textContent = state.combo > 1 ? `${state.combo}x CHAIN` : `SCORE ${state.score}`;
    timeEl.textContent = `${(state.step / 60).toFixed(1)}s`;

    if (state.alarmTimer > 0) {
      promptEl.className = "da-prompt warn";
      promptEl.textContent = `RED LOCK ALARM ${(state.alarmTimer / 60).toFixed(1)}s — BREAK SIGHTLINE`;
    } else if (state.nearbyInteract) {
      promptEl.className = "da-prompt";
      promptEl.textContent = state.nearbyInteract.label;
    } else if (state.level.brownout && state.brownoutCam >= 0) {
      promptEl.className = "da-prompt warn";
      promptEl.textContent = `BROWNOUT: CAM ${state.brownoutCam + 1} OFFLINE (${(state.brownoutCountdown / 60).toFixed(1)}s)`;
    } else if (state.step < 240) {
      promptEl.className = "da-prompt";
      promptEl.textContent = state.level.brief;
    } else {
      promptEl.className = "da-prompt";
      promptEl.textContent = "GUN LOCKS ONLY INSIDE YELLOW CONES. FLIP JUNCTIONS OR RING PAYPHONES.";
    }

    // Sync floating triage tags (clamped inside stage edges so nothing clips)
    tagsEl.replaceChildren();
    const padX = Math.min(115, stageW * 0.22);
    for (let i = 0; i < state.tags.length; i += 1) {
      const t = state.tags[i];
      const [rawX, rawY] = renderer.worldToScreen(t.x, t.y);
      const sx = Math.max(padX, Math.min(stageW - padX, rawX));
      const sy = Math.max(46, Math.min(stageH - 40, rawY));
      const el = document.createElement("div");
      el.className = `da-tag ${t.tone}`;
      el.textContent = t.text;
      el.style.left = `${Math.round(sx)}px`;
      el.style.top = `${Math.round(sy)}px`;
      el.style.opacity = `${Math.min(1, t.life / 25).toFixed(2)}`;
      tagsEl.append(el);
    }
  }

  updateLevelButtons();
  say(`${state.level.name}. ${state.level.brief}`);

  return {
    resize(width, height, ratio) {
      stageW = Math.max(1, width);
      stageH = Math.max(1, height);
      renderer.resize(width, height, ratio);
    },
    step() {
      if (input.pressed("restart")) {
        loadLevel(levelIndex);
        return;
      }
      if (state.status !== "playing") {
        if (state.status === "cleared" && input.pressed("next") && levelIndex < LEVELS.length - 1) {
          loadLevel(levelIndex + 1);
        }
        return;
      }

      let ctrl;
      if (robot) {
        ctrl = robot(state);
      } else {
        const [aimX, aimY] = renderer.screenToWorld(input.pointer.x, input.pointer.y);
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
      if (settings.calm) {
        state.hitstop = 0;
        state.shake = 0;
      }
      playEvents(state, sound);

      if (state.status !== modalStatus) {
        modalStatus = state.status;
        if (state.status === "cleared") {
          if (!progress.cleared.includes(levelIndex)) {
            progress.cleared.push(levelIndex);
            save.write(SAVE_VERSION, progress);
            updateLevelButtons();
          }
          say(`${state.level.name} cleared in ${(state.step / 60).toFixed(1)} seconds.`);
        } else if (state.status === "downed") {
          say("Asset compromised. Press R to restart.");
        }
        if (!robot) renderModal();
      }
    },
    draw(between) {
      renderer.draw(state, between, settings.calm);
      updateHud();
    },
    destroy() {
      renderer.destroy();
    },
  };
};
