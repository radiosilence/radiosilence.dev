import { LEVELS, WORLD_H, WORLD_W } from "./levels.js";

export const PLAYER_R = 12;
export const ENEMY_R = 13;
const PLAYER_SPEED = 3.7;
const DASH_SPEED = 10.4;
const DASH_STEPS = 11;
const DASH_CD = 32;
const BLIND_STEPS = 210; // 3.5s tactical crossing window
const CAM_SHOT_RANGE = 285;
const PHONE_CD = 240;
const LOCK_GAIN = 1 / 34; // ~0.57s inside a red cone triggers alarm
const LOCK_DECAY = 1 / 24;
const CELL = 40;
const GRID_W = WORLD_W / CELL; // 24
const GRID_H = WORLD_H / CELL; // 13.5 -> 14 rows

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const wrapAngle = (a) => {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
};

export function rayRectT(ox, oy, dx, dy, rect) {
  const [rx, ry, rw, rh] = rect;
  let tmin = -Infinity;
  let tmax = Infinity;
  if (Math.abs(dx) < 1e-8) {
    if (ox < rx || ox > rx + rw) return null;
  } else {
    const tx1 = (rx - ox) / dx;
    const tx2 = (rx + rw - ox) / dx;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  }
  if (Math.abs(dy) < 1e-8) {
    if (oy < ry || oy > ry + rh) return null;
  } else {
    const ty1 = (ry - oy) / dy;
    const ty2 = (ry + rh - oy) / dy;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));
  }
  if (tmax < Math.max(0, tmin)) return null;
  return tmin >= 0 ? tmin : tmax;
}

export function segmentHitsWalls(ax, ay, bx, by, walls) {
  const dx = bx - ax;
  const dy = by - ay;
  for (let i = 0; i < walls.length; i += 1) {
    const t = rayRectT(ax, ay, dx, dy, walls[i]);
    if (t !== null && t > 0.002 && t < 0.998) return true;
  }
  return false;
}

export function castRay(ox, oy, angle, maxDist, walls) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let best = maxDist;
  for (let i = 0; i < walls.length; i += 1) {
    const t = rayRectT(ox, oy, dx, dy, walls[i]);
    if (t !== null && t >= 0 && t < best) best = t;
  }
  return [ox + dx * best, oy + dy * best];
}

export function resolveCircleWalls(x, y, r, walls) {
  let cx = x;
  let cy = y;
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < walls.length; i += 1) {
      const [rx, ry, rw, rh] = walls[i];
      const nx = clamp(cx, rx, rx + rw);
      const ny = clamp(cy, ry, ry + rh);
      const dx = cx - nx;
      const dy = cy - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        const d = Math.sqrt(d2);
        if (d > 1e-5) {
          const push = r - d;
          cx += (dx / d) * push;
          cy += (dy / d) * push;
        } else {
          // Center inside rect: push out along nearest edge
          const left = cx - rx;
          const right = rx + rw - cx;
          const top = cy - ry;
          const bottom = ry + rh - cy;
          const m = Math.min(left, right, top, bottom);
          if (m === left) cx = rx - r;
          else if (m === right) cx = rx + rw + r;
          else if (m === top) cy = ry - r;
          else cy = ry + rh + r;
        }
      }
    }
  }
  return [clamp(cx, 20 + r, WORLD_W - 20 - r), clamp(cy, 20 + r, WORLD_H - 20 - r)];
}

export function computeVisibilityPoly(cam, walls) {
  const hfov = cam.fov * 0.5;
  const angles = [];
  const samples = 18;
  for (let i = 0; i <= samples; i += 1) {
    angles.push(-hfov + (cam.fov * i) / samples);
  }
  for (let i = 0; i < walls.length; i += 1) {
    const [rx, ry, rw, rh] = walls[i];
    const corners = [
      [rx, ry],
      [rx + rw, ry],
      [rx, ry + rh],
      [rx + rw, ry + rh],
    ];
    for (let c = 0; c < 4; c += 1) {
      const a = wrapAngle(Math.atan2(corners[c][1] - cam.y, corners[c][0] - cam.x) - cam.angle);
      if (a > -hfov && a < hfov) {
        angles.push(a - 0.0009, a, a + 0.0009);
      }
    }
  }
  angles.sort((a, b) => a - b);
  const poly = [cam.x, cam.y];
  for (let i = 0; i < angles.length; i += 1) {
    const [px, py] = castRay(cam.x, cam.y, cam.angle + angles[i], cam.range, walls);
    poly.push(px, py);
  }
  return poly;
}

export function isPointInCam(x, y, cam, walls) {
  if (cam.blind > 0 || cam.brownout) return false;
  const dx = x - cam.x;
  const dy = y - cam.y;
  if (dx * dx + dy * dy > cam.range * cam.range) return false;
  const diff = Math.abs(wrapAngle(Math.atan2(dy, dx) - cam.angle));
  if (diff > cam.fov * 0.5) return false;
  return !segmentHitsWalls(cam.x, cam.y, x, y, walls);
}

export function visionAt(state, x, y) {
  let yellow = false;
  let red = false;
  for (let i = 0; i < state.cameras.length; i += 1) {
    const cam = state.cameras[i];
    if (isPointInCam(x, y, cam, state.walls)) {
      if (cam.side === "yellow") yellow = true;
      else red = true;
    }
  }
  return { yellow, red };
}

function buildNavGrid(walls) {
  const rows = Math.ceil(WORLD_H / CELL);
  const grid = new Uint8Array(GRID_W * rows);
  for (let gy = 0; gy < rows; gy += 1) {
    for (let gx = 0; gx < GRID_W; gx += 1) {
      const cx = gx * CELL + CELL * 0.5;
      const cy = gy * CELL + CELL * 0.5;
      let blocked = false;
      for (let i = 0; i < walls.length; i += 1) {
        const [rx, ry, rw, rh] = walls[i];
        if (cx > rx - 10 && cx < rx + rw + 10 && cy > ry - 10 && cy < ry + rh + 10) {
          blocked = true;
          break;
        }
      }
      grid[gy * GRID_W + gx] = blocked ? 1 : 0;
    }
  }
  return { grid, rows };
}

function findNextWaypoint(nav, sx, sy, tx, ty, walls) {
  if (!segmentHitsWalls(sx, sy, tx, ty, walls)) return [tx, ty];
  const { grid, rows } = nav;
  const sgx = clamp(Math.floor(sx / CELL), 0, GRID_W - 1);
  const sgy = clamp(Math.floor(sy / CELL), 0, rows - 1);
  const tgx = clamp(Math.floor(tx / CELL), 0, GRID_W - 1);
  const tgy = clamp(Math.floor(ty / CELL), 0, rows - 1);
  const start = sgy * GRID_W + sgx;
  const goal = tgy * GRID_W + tgx;
  if (start === goal) return [tx, ty];

  const parent = new Int16Array(GRID_W * rows).fill(-1);
  const queue = [start];
  parent[start] = start;
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, 1], [1, -1], [-1, -1],
  ];
  let found = false;
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    if (cur === goal) {
      found = true;
      break;
    }
    const cx = cur % GRID_W;
    const cy = Math.floor(cur / GRID_W);
    for (let d = 0; d < dirs.length; d += 1) {
      const nx = cx + dirs[d][0];
      const ny = cy + dirs[d][1];
      if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= rows) continue;
      const idx = ny * GRID_W + nx;
      if (parent[idx] !== -1) continue;
      if (grid[idx] === 1 && idx !== goal) continue;
      if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
        if (grid[cy * GRID_W + nx] === 1 || grid[ny * GRID_W + cx] === 1) continue;
      }
      parent[idx] = cur;
      queue.push(idx);
    }
  }
  if (!found) return [tx, ty];
  let step = goal;
  while (parent[step] !== start && parent[step] !== step) {
    step = parent[step];
  }
  return [(step % GRID_W) * CELL + CELL * 0.5, Math.floor(step / GRID_W) * CELL + CELL * 0.5];
}

const COMBO_TAGS = [
  "PATELLA: REARRANGED",
  "MENISCUS: RECOVERABLE",
  "PROGNOSIS: SIX WEEKS IN A BOOT",
  "ORTHOPAEDIC GROUP DISCOUNT",
  "BILLING CODE: 99-KNEE",
  "FREQUENT PATIENT MILES",
  "ANATOMICALLY POLITE",
];

function pickTriageTag(state, enemy, combo) {
  if (enemy.investigateReason === "phone") return "WRONG NUMBER";
  if (enemy.kind === "enforcer" && enemy.windup > 0) return "MOMENTUM: CANCELLED";
  if (enemy.kind === "tech" && enemy.repairing) return "WARRANTY: VOID";
  if (combo >= 2 && combo <= COMBO_TAGS.length) return COMBO_TAGS[combo - 1];
  return COMBO_TAGS[state.triageIndex++ % COMBO_TAGS.length];
}

export function createState(levelIndex, dice) {
  const idx = clamp(levelIndex, 0, LEVELS.length - 1);
  const def = LEVELS[idx];
  const walls = def.walls.map((w) => [...w]);
  const nav = buildNavGrid(walls);
  const cameras = def.cameras.map((c) => ({
    ...c,
    initialSide: c.side,
    angle: c.base + Math.sin(c.phase) * c.sweep,
    blind: 0,
    brownout: false,
    poly: [],
  }));
  const state = {
    levelIndex: idx,
    level: def,
    walls,
    nav,
    dice,
    step: 0,
    status: "playing", // playing | cleared | downed
    player: {
      x: def.spawn[0],
      y: def.spawn[1],
      prevX: def.spawn[0],
      prevY: def.spawn[1],
      aim: 0,
      hp: 2,
      maxHp: 2,
      invuln: 0,
      dash: 0,
      dashCd: 0,
      dashDx: 1,
      dashDy: 0,
      fireCd: 0,
      footTimer: 0,
      redLock: 0,
    },
    cameras,
    junctions: def.junctions.map((j) => ({ ...j, flipped: false })),
    phones: def.phones.map((p) => ({ ...p, cd: 0, ringTimer: 0 })),
    props: def.props.map((p) => ({ ...p, broken: false })),
    enemies: def.enemies.map((e, i) => ({
      id: i + 1,
      kind: e.kind,
      x: e.x,
      y: e.y,
      prevX: e.x,
      prevY: e.y,
      facing: 0,
      alive: true,
      route: e.route,
      wp: 1 % e.route.length,
      wait: 0,
      footTimer: (i * 7) % 20,
      alert: 0,
      windup: 0,
      windupMax: e.kind === "enforcer" ? 44 : 36,
      shootCd: 20,
      aimAngle: 0,
      investigate: null,
      investigateTimer: 0,
      investigateReason: null,
      repairTarget: null,
      repairing: 0,
      seenYellow: false,
      seenRed: false,
      vx: 0,
      vy: 0,
    })),
    bullets: [],
    rings: [],
    tracers: [],
    tags: [],
    triageLog: [],
    triageIndex: 0,
    events: [],
    alarmTimer: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    score: 0,
    conesFlipped: 0,
    camsBlinded: 0,
    phonesRung: 0,
    dryClicks: 0,
    shotsTaken: 0,
    hitstop: 0,
    shake: 0,
    aimLock: null,
    nearbyInteract: null,
    brownoutCam: -1,
    brownoutCountdown: 0,
  };
  for (let i = 0; i < state.cameras.length; i += 1) {
    state.cameras[i].poly = computeVisibilityPoly(state.cameras[i], state.walls);
  }
  return state;
}

function addTag(state, x, y, text, tone = "yellow", life = 115) {
  state.tags.push({ x, y, text, tone, life, maxLife: life });
  if (state.tags.length > 10) state.tags.shift();
}

function addRing(state, x, y, maxR, tone, life = 34) {
  state.rings.push({ x, y, r: 4, maxR, tone, life, maxLife: life });
}

function alertNearby(state, x, y, radius, reason = "noise") {
  let attracted = 0;
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.alive || e.alert > 0) continue;
    const d = dist(e.x, e.y, x, y);
    if (d <= radius) {
      e.investigate = [x, y];
      e.investigateTimer = reason === "phone" ? 300 : 210;
      e.investigateReason = reason;
      attracted += 1;
      if (reason === "phone" && attracted >= 2) break;
    }
  }
}

function pointToRayDist(px, py, ox, oy, dx, dy, maxDist) {
  const vx = px - ox;
  const vy = py - oy;
  const proj = vx * dx + vy * dy;
  if (proj < 0 || proj > maxDist) return Infinity;
  const perpX = vx - dx * proj;
  const perpY = vy - dy * proj;
  return Math.hypot(perpX, perpY);
}

export function resolveAimLock(state, aimX, aimY) {
  const p = state.player;
  const ang = Math.atan2(aimY - p.y, aimX - p.x);
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);

  // 1. Enemy inside a friendly YELLOW cone with clear LOS
  let bestEnemy = null;
  let bestScore = Infinity;
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.alive || !e.seenYellow) continue;
    const dCursor = dist(aimX, aimY, e.x, e.y);
    const dRay = pointToRayDist(e.x, e.y, p.x, p.y, dx, dy, 700);
    if (dCursor > 40 && dRay > 28) continue;
    if (segmentHitsWalls(p.x, p.y, e.x, e.y, state.walls)) continue;
    const score = Math.min(dCursor, dRay * 1.15);
    if (score < bestScore) {
      bestScore = score;
      bestEnemy = e;
    }
  }
  if (bestEnemy) return { kind: "enemy", target: bestEnemy };

  // 2. Active RED camera lens within tactical range and clear LOS
  let bestCam = null;
  let bestCamScore = Infinity;
  for (let i = 0; i < state.cameras.length; i += 1) {
    const cam = state.cameras[i];
    if (cam.side !== "red" || cam.blind > 0 || cam.brownout) continue;
    if (dist(p.x, p.y, cam.x, cam.y) > CAM_SHOT_RANGE) continue;
    const dCursor = dist(aimX, aimY, cam.x, cam.y);
    const dRay = pointToRayDist(cam.x, cam.y, p.x, p.y, dx, dy, CAM_SHOT_RANGE);
    if (dCursor > 36 && dRay > 24) continue;
    if (segmentHitsWalls(p.x, p.y, cam.x, cam.y, state.walls)) continue;
    const score = Math.min(dCursor, dRay);
    if (score < bestCamScore) {
      bestCamScore = score;
      bestCam = cam;
    }
  }
  if (bestCam) return { kind: "camera", target: bestCam };

  // 3. Breakable comedy prop (espresso machine) with clear LOS
  for (let i = 0; i < state.props.length; i += 1) {
    const prop = state.props[i];
    if (prop.broken) continue;
    const dCursor = dist(aimX, aimY, prop.x, prop.y);
    const dRay = pointToRayDist(prop.x, prop.y, p.x, p.y, dx, dy, 520);
    if ((dCursor <= 26 || dRay <= 18) && !segmentHitsWalls(p.x, p.y, prop.x, prop.y, state.walls)) {
      return { kind: "prop", target: prop };
    }
  }

  // 4. Check if player is aiming at an enemy in a RED cone (for clear HUD feedback!)
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.alive || !e.seenRed) continue;
    const dCursor = dist(aimX, aimY, e.x, e.y);
    const dRay = pointToRayDist(e.x, e.y, p.x, p.y, dx, dy, 650);
    if ((dCursor <= 36 || dRay <= 24) && !segmentHitsWalls(p.x, p.y, e.x, e.y, state.walls)) {
      return { kind: "hostile-feed", target: e };
    }
  }

  return null;
}

function findNearbyInteract(state) {
  const p = state.player;
  for (let i = 0; i < state.junctions.length; i += 1) {
    const j = state.junctions[i];
    const hasRed = state.cameras.some((c) => c.junction === j.id && c.side === "red");
    if (hasRed && dist(p.x, p.y, j.x, j.y) <= 62) {
      return { kind: "junction", target: j, label: `[E] FLIP ${j.label}` };
    }
  }
  for (let i = 0; i < state.phones.length; i += 1) {
    const ph = state.phones[i];
    if (ph.cd <= 0 && dist(p.x, p.y, ph.x, ph.y) <= 62) {
      return { kind: "phone", target: ph, label: "[E] RING PAYPHONE" };
    }
  }
  return null;
}

export function stepState(state, ctrl) {
  state.events.length = 0;
  if (state.status !== "playing") return;

  if (state.hitstop > 0) {
    state.hitstop -= 1;
    return;
  }

  state.step += 1;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 0.55);
  if (state.alarmTimer > 0) state.alarmTimer -= 1;
  if (state.comboTimer > 0) {
    state.comboTimer -= 1;
    if (state.comboTimer === 0) state.combo = 0;
  }

  // Rolling brownout on Sector 5
  const br = state.level.brownout;
  if (br) {
    const cycle = Math.floor(state.step / br.period);
    const inCycle = state.step % br.period;
    const targetIdx = cycle % state.cameras.length;
    const isOff = inCycle >= br.period - br.offFor;
    state.brownoutCam = isOff ? targetIdx : -1;
    state.brownoutCountdown = isOff ? br.period - inCycle : br.period - br.offFor - inCycle;
    for (let i = 0; i < state.cameras.length; i += 1) {
      state.cameras[i].brownout = isOff && i === targetIdx;
    }
  }

  // Update cameras and recompute exact visibility polygons
  const tSec = state.step / 60;
  for (let i = 0; i < state.cameras.length; i += 1) {
    const cam = state.cameras[i];
    if (cam.blind > 0) cam.blind -= 1;
    cam.angle = cam.base + Math.sin(tSec * cam.speed + cam.phase) * cam.sweep;
    cam.poly = cam.blind > 0 || cam.brownout ? [] : computeVisibilityPoly(cam, state.walls);
  }

  // Update phones
  for (let i = 0; i < state.phones.length; i += 1) {
    const ph = state.phones[i];
    if (ph.cd > 0) ph.cd -= 1;
    if (ph.ringTimer > 0) {
      ph.ringTimer -= 1;
      if (ph.ringTimer % 28 === 0) addRing(state, ph.x, ph.y, ph.range * 0.42, "blue", 30);
    }
  }

  // Player movement and dash
  const p = state.player;
  p.prevX = p.x;
  p.prevY = p.y;
  if (p.invuln > 0) p.invuln -= 1;
  if (p.dashCd > 0) p.dashCd -= 1;
  if (p.fireCd > 0) p.fireCd -= 1;

  let mx = clamp(ctrl.mx || 0, -1, 1);
  let my = clamp(ctrl.my || 0, -1, 1);
  const mLen = Math.hypot(mx, my);
  if (mLen > 1) {
    mx /= mLen;
    my /= mLen;
  }

  const aimX = ctrl.aimX ?? p.x + Math.cos(p.aim) * 100;
  const aimY = ctrl.aimY ?? p.y + Math.sin(p.aim) * 100;
  p.aim = Math.atan2(aimY - p.y, aimX - p.x);

  if (ctrl.dash && p.dash <= 0 && p.dashCd <= 0) {
    p.dash = DASH_STEPS;
    p.dashCd = DASH_CD;
    if (mLen > 0.1) {
      p.dashDx = mx;
      p.dashDy = my;
    } else {
      p.dashDx = Math.cos(p.aim);
      p.dashDy = Math.sin(p.aim);
    }
    state.events.push({ kind: "dash" });
    addRing(state, p.x, p.y, 165, "white", 24);
    alertNearby(state, p.x, p.y, 165, "dash");
  }

  let nextX = p.x;
  let nextY = p.y;
  if (p.dash > 0) {
    p.dash -= 1;
    nextX += p.dashDx * DASH_SPEED;
    nextY += p.dashDy * DASH_SPEED;
  } else if (mLen > 0.01) {
    nextX += mx * PLAYER_SPEED;
    nextY += my * PLAYER_SPEED;
    p.footTimer += 1;
    if (p.footTimer >= 22) {
      p.footTimer = 0;
      addRing(state, p.x, p.y, 44, "white", 20);
    }
  }
  [p.x, p.y] = resolveCircleWalls(nextX, nextY, PLAYER_R, state.walls);

  // Player red-cone lock-on check
  const pVis = visionAt(state, p.x, p.y);
  if (pVis.red && p.dash <= 0) {
    p.redLock = Math.min(1, p.redLock + LOCK_GAIN);
    if (state.step % 10 === 0) state.events.push({ kind: "red-tick", level: p.redLock });
    if (p.redLock >= 1) {
      p.redLock = 0.65;
      state.alarmTimer = 210;
      state.events.push({ kind: "alarm" });
      addTag(state, p.x, p.y - 22, "HOSTILE LOCK // INTERCEPT", "red", 85);
      addRing(state, p.x, p.y, 260, "red", 36);
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.alive) continue;
        e.alert = Math.max(e.alert, 210);
        e.investigate = [p.x, p.y];
        e.investigateTimer = 210;
      }
    }
  } else {
    p.redLock = Math.max(0, p.redLock - LOCK_DECAY);
  }

  // Update enemy visibility BEFORE resolving aim lock
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.alive) continue;
    const vis = visionAt(state, e.x, e.y);
    e.seenYellow = vis.yellow;
    e.seenRed = vis.red;
  }

  // Interact with Junction Box or Payphone
  state.nearbyInteract = findNearbyInteract(state);
  if (ctrl.use && state.nearbyInteract) {
    if (state.nearbyInteract.kind === "junction") {
      const j = state.nearbyInteract.target;
      j.flipped = true;
      let flippedCount = 0;
      for (let i = 0; i < state.cameras.length; i += 1) {
        const c = state.cameras[i];
        if (c.junction === j.id && c.side === "red") {
          c.side = "yellow";
          c.blind = 0;
          flippedCount += 1;
        }
      }
      state.conesFlipped += flippedCount;
      state.score += 150 * flippedCount;
      addTag(state, j.x, j.y - 18, "FEED: REASSIGNED", "yellow", 95);
      addRing(state, j.x, j.y, 170, "yellow", 30);
      state.events.push({ kind: "flip" });
      // Notify any alive Relay Tech to come reset this junction
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (e.alive && e.kind === "tech" && !e.repairTarget) {
          e.repairTarget = j.id;
        }
      }
    } else if (state.nearbyInteract.kind === "phone") {
      const ph = state.nearbyInteract.target;
      ph.cd = PHONE_CD;
      ph.ringTimer = 95;
      state.phonesRung += 1;
      addTag(state, ph.x, ph.y - 18, "INCOMING CALL", "blue", 95);
      addRing(state, ph.x, ph.y, ph.range, "blue", 44);
      state.events.push({ kind: "phone" });
      alertNearby(state, ph.x, ph.y, ph.range, "phone");
    }
  }

  // Resolve current aim lock and firing
  state.aimLock = resolveAimLock(state, aimX, aimY);
  if (ctrl.fire && p.fireCd <= 0) {
    p.fireCd = 11;
    if (state.aimLock && state.aimLock.kind === "enemy") {
      const e = state.aimLock.target;
      e.alive = false;
      state.shotsTaken += 1;
      state.combo += 1;
      state.comboTimer = 210;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      state.score += 200 * state.combo;
      const tag = pickTriageTag(state, e, state.combo);
      state.triageLog.push(tag);
      addTag(state, e.x, e.y - 18, tag, "yellow", 130);
      state.tracers.push({ ax: p.x, ay: p.y, bx: e.x, by: e.y, tone: "yellow", life: 12, maxLife: 12 });
      addRing(state, e.x, e.y, 190, "yellow", 28);
      state.hitstop = 3;
      state.shake = 4.2;
      state.events.push({ kind: "kneecap", combo: state.combo, tag });
      alertNearby(state, e.x, e.y, 200, "shot");
    } else if (state.aimLock && state.aimLock.kind === "camera") {
      const cam = state.aimLock.target;
      cam.blind = BLIND_STEPS;
      cam.poly = [];
      state.camsBlinded += 1;
      state.shotsTaken += 1;
      state.score += 50;
      addTag(state, cam.x, cam.y + 20, "OPTIC NERVE: SUSPENDED", "blue", 100);
      state.tracers.push({ ax: p.x, ay: p.y, bx: cam.x, by: cam.y, tone: "blue", life: 11, maxLife: 11 });
      addRing(state, cam.x, cam.y, 210, "blue", 30);
      state.shake = 2.4;
      state.events.push({ kind: "blind" });
      alertNearby(state, cam.x, cam.y, 210, "camera");
    } else if (state.aimLock && state.aimLock.kind === "prop") {
      const prop = state.aimLock.target;
      prop.broken = true;
      state.shotsTaken += 1;
      state.score = Math.max(0, state.score - 100);
      const tag = "ESPRESSO MACHINE: NON-RECOVERABLE";
      state.triageLog.push(tag);
      addTag(state, prop.x, prop.y - 16, tag, "red", 135);
      state.tracers.push({ ax: p.x, ay: p.y, bx: prop.x, by: prop.y, tone: "red", life: 10, maxLife: 10 });
      addRing(state, prop.x, prop.y, 220, "white", 30);
      state.events.push({ kind: "prop" });
      alertNearby(state, prop.x, prop.y, 220, "prop");
    } else {
      // Strictly useless in the dark or inside a red cone!
      state.dryClicks += 1;
      const isRed = state.aimLock && state.aimLock.kind === "hostile-feed";
      addTag(
        state,
        p.x,
        p.y - 22,
        isRed ? "HOSTILE FEED // FLIP JUNCTION" : "NO VISUAL LOCK",
        isRed ? "red" : "dim",
        65,
      );
      state.events.push({ kind: "dry", red: isRed });
    }
  }

  // Update enemies
  let aliveCount = 0;
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.alive) continue;
    aliveCount += 1;
    e.prevX = e.x;
    e.prevY = e.y;
    e.vx = 0;
    e.vy = 0;
    if (e.shootCd > 0) e.shootCd -= 1;
    if (e.alert > 0) e.alert -= 1;

    const dPlayer = dist(e.x, e.y, p.x, p.y);
    const sightRange = e.kind === "enforcer" ? 215 : e.kind === "tech" ? 200 : 230;
    const canSeePlayer =
      (dPlayer <= sightRange || state.alarmTimer > 0) &&
      !segmentHitsWalls(e.x, e.y, p.x, p.y, state.walls);

    if (canSeePlayer) {
      e.alert = Math.max(e.alert, 140);
      e.investigate = [p.x, p.y];
      e.investigateTimer = 160;
      e.investigateReason = "player";
    }

    // Firing windup
    if (e.windup > 0) {
      e.windup -= 1;
      e.facing = e.aimAngle;
      if (e.windup === 0) {
        if (e.kind === "enforcer") {
          for (const spread of [-0.17, 0, 0.17]) {
            state.bullets.push({
              x: e.x + Math.cos(e.aimAngle + spread) * 14,
              y: e.y + Math.sin(e.aimAngle + spread) * 14,
              vx: Math.cos(e.aimAngle + spread) * 6.2,
              vy: Math.sin(e.aimAngle + spread) * 6.2,
              life: 90,
            });
          }
          e.shootCd = 78;
        } else {
          state.bullets.push({
            x: e.x + Math.cos(e.aimAngle) * 14,
            y: e.y + Math.sin(e.aimAngle) * 14,
            vx: Math.cos(e.aimAngle) * 6.8,
            vy: Math.sin(e.aimAngle) * 6.8,
            life: 95,
          });
          e.shootCd = 58;
        }
        addRing(state, e.x, e.y, 130, "red", 24);
        state.events.push({ kind: "enemy-shot" });
      }
      continue;
    }

    // Start windup if player visible and in range
    const fireRange = e.kind === "enforcer" ? 210 : 280;
    if (canSeePlayer && dPlayer <= fireRange && e.shootCd <= 0) {
      e.aimAngle = Math.atan2(p.y - e.y, p.x - e.x);
      e.windup = e.windupMax;
      e.repairing = 0;
      continue;
    }

    // Relay Tech junction repair priority
    let goalX = null;
    let goalY = null;
    let speed = e.kind === "enforcer" ? 1.75 : e.kind === "tech" ? 2.25 : 1.95;

    if (e.kind === "tech") {
      if (!e.repairTarget) {
        const flippedJ = state.junctions.find((j) =>
          state.cameras.some((c) => c.junction === j.id && c.side === "yellow"),
        );
        if (flippedJ) e.repairTarget = flippedJ.id;
      }
      if (e.repairTarget) {
        const j = state.junctions.find((item) => item.id === e.repairTarget);
        const stillYellow = j && state.cameras.some((c) => c.junction === j.id && c.side === "yellow");
        if (!stillYellow) {
          e.repairTarget = null;
          e.repairing = 0;
        } else if (dist(e.x, e.y, j.x, j.y) <= 36) {
          e.repairing += 1;
          if (e.repairing % 18 === 0) addRing(state, j.x, j.y, 90, "red", 22);
          if (e.repairing >= 58) {
            e.repairing = 0;
            e.repairTarget = null;
            j.flipped = false;
            for (let c = 0; c < state.cameras.length; c += 1) {
              if (state.cameras[c].junction === j.id) state.cameras[c].side = "red";
            }
            addTag(state, j.x, j.y - 18, "FEED: RECLAIMED", "red", 95);
            state.events.push({ kind: "reclaimed" });
          }
          continue;
        } else {
          goalX = j.x;
          goalY = j.y;
          speed = 2.45;
        }
      }
    }

    if (goalX === null && e.investigate && e.investigateTimer > 0) {
      e.investigateTimer -= 1;
      if (dist(e.x, e.y, e.investigate[0], e.investigate[1]) <= 22) {
        if (e.investigateTimer > 55) e.investigateTimer = 55;
      } else {
        goalX = e.investigate[0];
        goalY = e.investigate[1];
        speed *= 1.12;
      }
      if (e.investigateTimer <= 0) {
        e.investigate = null;
        e.investigateReason = null;
      }
    }

    if (goalX === null) {
      const targetWp = e.route[e.wp];
      if (dist(e.x, e.y, targetWp[0], targetWp[1]) <= 14) {
        e.wait += 1;
        if (e.wait >= 35) {
          e.wait = 0;
          e.wp = (e.wp + 1) % e.route.length;
        }
      } else {
        goalX = targetWp[0];
        goalY = targetWp[1];
      }
    }

    if (goalX !== null) {
      const [wx, wy] = findNextWaypoint(state.nav, e.x, e.y, goalX, goalY, state.walls);
      const ang = Math.atan2(wy - e.y, wx - e.x);
      e.facing = ang;
      e.vx = Math.cos(ang) * speed;
      e.vy = Math.sin(ang) * speed;
      [e.x, e.y] = resolveCircleWalls(e.x + e.vx, e.y + e.vy, ENEMY_R, state.walls);
      e.footTimer += 1;
      if (e.footTimer >= 22) {
        e.footTimer = 0;
        addRing(state, e.x, e.y, 46, e.seenYellow ? "yellow" : e.seenRed ? "red" : "foot", 30);
      }
    }
  }

  // Update bullets
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    const nx = b.x + b.vx;
    const ny = b.y + b.vy;
    b.life -= 1;
    if (b.life <= 0 || segmentHitsWalls(b.x, b.y, nx, ny, state.walls)) {
      state.bullets.splice(i, 1);
      continue;
    }
    b.x = nx;
    b.y = ny;
    if (p.dash <= 0 && p.invuln <= 0 && dist(b.x, b.y, p.x, p.y) <= PLAYER_R + 4) {
      state.bullets.splice(i, 1);
      p.hp -= 1;
      p.invuln = 42;
      state.shake = 5.5;
      state.events.push({ kind: "player-hit", hp: p.hp });
      if (p.hp <= 0) {
        state.status = "downed";
        addTag(state, p.x, p.y - 20, "ASSET: COMPROMISED", "red", 140);
      } else {
        addTag(state, p.x, p.y - 20, "KEVLAR: SPENT", "red", 95);
      }
    }
  }

  // Decay rings, tracers, tags
  for (let i = state.rings.length - 1; i >= 0; i -= 1) {
    const r = state.rings[i];
    r.life -= 1;
    r.r = r.maxR * (1 - r.life / r.maxLife);
    if (r.life <= 0) state.rings.splice(i, 1);
  }
  for (let i = state.tracers.length - 1; i >= 0; i -= 1) {
    state.tracers[i].life -= 1;
    if (state.tracers[i].life <= 0) state.tracers.splice(i, 1);
  }
  for (let i = state.tags.length - 1; i >= 0; i -= 1) {
    state.tags[i].life -= 1;
    state.tags[i].y -= 0.16;
    if (state.tags[i].life <= 0) state.tags.splice(i, 1);
  }

  if (aliveCount === 0 && state.status === "playing") {
    state.status = "cleared";
    state.events.push({ kind: "cleared" });
  }
}

// Built-in simulated players for automated verification and `?robot=` demonstrations.
export function makeRobot(style = "tactical") {
  let strafeSign = 1;
  let seenAt = new Map();
  let lastFire = -999;
  const isHuman = style === "human";
  const reactDelay = isHuman ? 18 : 0; // 300ms human reaction time
  const fireInterval = isHuman ? 22 : 0;
  return (state) => {
    const p = state.player;
    const ctrl = { mx: 0, my: 0, aimX: p.x + 80, aimY: p.y, fire: false, dash: false, use: false };
    if (state.status !== "playing") return ctrl;
    if (state.step % 90 === 0) strafeSign = -strafeSign;

    const alive = state.enemies.filter((e) => e.alive);
    if (!alive.length) return ctrl;

    for (let i = 0; i < alive.length; i += 1) {
      const e = alive[i];
      if (e.seenYellow) {
        if (!seenAt.has(e.id)) seenAt.set(e.id, state.step);
      } else {
        seenAt.delete(e.id);
      }
    }

    // Bullet evasion for tactical/human/cautious
    if (style !== "naive") {
      for (let i = 0; i < state.bullets.length; i += 1) {
        const b = state.bullets[i];
        const d = dist(b.x, b.y, p.x, p.y);
        if (d < (isHuman ? 76 : 92)) {
          const approaching = (p.x - b.x) * b.vx + (p.y - b.y) * b.vy > 0;
          if (approaching) {
            const perpX = -b.vy;
            const perpY = b.vx;
            const l = Math.hypot(perpX, perpY) || 1;
            ctrl.mx = (perpX / l) * strafeSign;
            ctrl.my = (perpY / l) * strafeSign;
            ctrl.dash = true;
            return ctrl;
          }
        }
      }
    }

    if (style === "naive") {
      // Ignores cameras completely: runs straight at nearest enemy and shoots blindly in the dark.
      const target = alive.reduce((a, b) => (dist(p.x, p.y, a.x, a.y) < dist(p.x, p.y, b.x, b.y) ? a : b));
      const [wx, wy] = findNextWaypoint(state.nav, p.x, p.y, target.x, target.y, state.walls);
      const ang = Math.atan2(wy - p.y, wx - p.x);
      if (dist(p.x, p.y, target.x, target.y) > 120) {
        ctrl.mx = Math.cos(ang);
        ctrl.my = Math.sin(ang);
      }
      ctrl.aimX = target.x;
      ctrl.aimY = target.y;
      ctrl.fire = !segmentHitsWalls(p.x, p.y, target.x, target.y, state.walls);
      return ctrl;
    }

    // Immediate yellow-cone takedown (respecting human reaction delay when style === "human")
    const yellowEnemies = alive.filter((e) => e.seenYellow);
    for (let i = 0; i < yellowEnemies.length; i += 1) {
      const e = yellowEnemies[i];
      if (!segmentHitsWalls(p.x, p.y, e.x, e.y, state.walls)) {
        ctrl.aimX = e.x;
        ctrl.aimY = e.y;
        const reacted = state.step - (seenAt.get(e.id) ?? state.step) >= reactDelay;
        if (reacted && state.step - lastFire >= fireInterval) {
          ctrl.fire = true;
          lastFire = state.step;
        }
        const perp = Math.atan2(e.y - p.y, e.x - p.x) + Math.PI * 0.5 * strafeSign;
        ctrl.mx = Math.cos(perp) * 0.7;
        ctrl.my = Math.sin(perp) * 0.7;
        return ctrl;
      }
    }

    // If an enemy is inside a yellow cone behind a wall, move to get LOS
    if (yellowEnemies.length) {
      const e = yellowEnemies[0];
      const [wx, wy] = findNextWaypoint(state.nav, p.x, p.y, e.x, e.y, state.walls);
      const ang = Math.atan2(wy - p.y, wx - p.x);
      ctrl.mx = Math.cos(ang);
      ctrl.my = Math.sin(ang);
      ctrl.aimX = e.x;
      ctrl.aimY = e.y;
      return ctrl;
    }

    if (style === "cautious") {
      // Never flips junctions; camps near first yellow cone and rings nearest payphone.
      const phone = state.phones[0];
      if (phone) {
        if (dist(p.x, p.y, phone.x, phone.y) > 42) {
          const [wx, wy] = findNextWaypoint(state.nav, p.x, p.y, phone.x, phone.y, state.walls);
          const ang = Math.atan2(wy - p.y, wx - p.x);
          ctrl.mx = Math.cos(ang);
          ctrl.my = Math.sin(ang);
        } else if (phone.cd <= 0) {
          ctrl.use = true;
        }
      }
      ctrl.aimX = alive[0].x;
      ctrl.aimY = alive[0].y;
      return ctrl;
    }

    // TACTICAL ROBOT: fights for cones!
    // 1. If standing in a red cone with lock building, blind that red camera or dash out!
    if (p.redLock > 0.25) {
      const threatCam = state.cameras.find((c) => c.side === "red" && isPointInCam(p.x, p.y, c, state.walls));
      if (threatCam && !segmentHitsWalls(p.x, p.y, threatCam.x, threatCam.y, state.walls)) {
        ctrl.aimX = threatCam.x;
        ctrl.aimY = threatCam.y;
        ctrl.fire = true;
      }
      if (p.redLock > 0.55) ctrl.dash = true;
    }

    // 2. If there is an unflipped junction, push to flip it (blinding red cams along the way)
    const unflipped = state.junctions
      .filter((j) => state.cameras.some((c) => c.junction === j.id && c.side === "red"))
      .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y));

    if (unflipped.length) {
      const j = unflipped[0];
      if (dist(p.x, p.y, j.x, j.y) <= 56) {
        ctrl.use = true;
        return ctrl;
      }
      // Blind any active red camera within tactical range while advancing
      const redCam = state.cameras.find(
        (c) =>
          c.side === "red" &&
          c.blind <= 0 &&
          !c.brownout &&
          dist(p.x, p.y, c.x, c.y) < CAM_SHOT_RANGE - 10 &&
          !segmentHitsWalls(p.x, p.y, c.x, c.y, state.walls),
      );
      if (redCam) {
        ctrl.aimX = redCam.x;
        ctrl.aimY = redCam.y;
        ctrl.fire = true;
      }
      const [wx, wy] = findNextWaypoint(state.nav, p.x, p.y, j.x, j.y, state.walls);
      const ang = Math.atan2(wy - p.y, wx - p.x);
      ctrl.mx = Math.cos(ang);
      ctrl.my = Math.sin(ang);
      if (p.redLock > 0.4) ctrl.dash = true;
      return ctrl;
    }

    // 3. All junctions flipped: ring a ready payphone or lure remaining enemies into yellow cones!
    const readyPhone = state.phones
      .filter((ph) => ph.cd <= 0)
      .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
    if (readyPhone) {
      if (dist(p.x, p.y, readyPhone.x, readyPhone.y) <= 54) {
        ctrl.use = true;
        return ctrl;
      }
      const [wx, wy] = findNextWaypoint(state.nav, p.x, p.y, readyPhone.x, readyPhone.y, state.walls);
      const ang = Math.atan2(wy - p.y, wx - p.x);
      ctrl.mx = Math.cos(ang);
      ctrl.my = Math.sin(ang);
      return ctrl;
    }

    // 4. Bait remaining guards toward nearest yellow cone by dashing near them then retreating into yellow!
    const yellowCam = state.cameras.find((c) => c.side === "yellow" && !c.brownout);
    const target = alive[0];
    if (yellowCam) {
      const baitX = yellowCam.x + Math.cos(yellowCam.base) * Math.min(180, yellowCam.range * 0.5);
      const baitY = yellowCam.y + Math.sin(yellowCam.base) * Math.min(180, yellowCam.range * 0.5);
      const goal = state.step % 150 < 75 ? [target.x, target.y] : [baitX, baitY];
      const [wx, wy] = findNextWaypoint(state.nav, p.x, p.y, goal[0], goal[1], state.walls);
      const ang = Math.atan2(wy - p.y, wx - p.x);
      ctrl.mx = Math.cos(ang);
      ctrl.my = Math.sin(ang);
      if (dist(p.x, p.y, target.x, target.y) < 160 && p.dashCd <= 0) ctrl.dash = true;
      ctrl.aimX = target.x;
      ctrl.aimY = target.y;
    }
    return ctrl;
  };
}
