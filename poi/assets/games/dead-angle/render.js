import { WORLD_H, WORLD_W } from "./levels.js";
import { ABOVE, SHARP, SHEET_H, SHELF, SIZES, THING, THINGS, THING_FOOT, paintFloor, paintSet } from "./paint.js";
import { CELL, CHEST, FOOT, paint } from "./people.js";
import { FIRE_CD_MAX, castRay, isPointInCam } from "./sim.js";

const VISION_W = 1280;
const VISION_H = 720;
const MEN = 10;
const PANES = 8;
const COLUMNS = 4;
const ROWS = 3;
const ROOM_H = WORLD_H + ABOVE;

const YELLOW = [0.96, 0.9, 0.3];
const RED = [1, 0.31, 0.25];
const BLUE = [0.38, 0.74, 1];
const PALE = [0.8, 0.87, 0.95];
const INK = [0.03, 0.035, 0.055];

const HEAD = `#version 300 es
precision highp float;
`;

const FLAT_VS = `${HEAD}
in vec2 aPos;
uniform vec4 uXform;
out vec2 vWorld;
void main() {
  vWorld = aPos;
  gl_Position = vec4(aPos * uXform.xy + uXform.zw, 0.0, 1.0);
}`;

// What the cameras see: yellow in red, red in green, the heart of the beam in blue, and in alpha how much of the
// light somebody standing in it keeps off the floor.
const CONE_FS = `${HEAD}
in vec2 vWorld;
uniform vec2 uOrigin;
uniform vec2 uDir;
uniform float uRange;
uniform float uHalfFov;
uniform vec2 uChannel;
uniform float uDim;
uniform vec4 uMen[${MEN}];
out vec4 outColor;

// The shadow of a person: two legs, a coat, shoulders and a head, longer the further they are from the lamp.
float shadow(vec4 man) {
  vec2 v = man.xy - uOrigin;
  float away = max(length(v), 1.0);
  vec2 n = v / away;
  vec2 q = vWorld - man.xy;
  float tall = clamp(away * 0.95, 34.0, 190.0) * man.w;
  float t = dot(q, n) / tall;
  if (man.z <= 0.0 || t < -0.05 || t > 1.05) return 0.0;
  float side = abs(q.x * n.y - q.y * n.x) / (1.0 + t * 0.75);
  float soft = 1.0 + 3.4 * t;
  float legs = 1.0 - smoothstep(2.6, 2.6 + soft, abs(side - 3.6));
  float coat = 1.0 - smoothstep(man.z * 0.78, man.z * 0.78 + soft, side);
  float shoulders = 1.0 - smoothstep(man.z, man.z + soft, side);
  float body = mix(legs, coat, smoothstep(0.24, 0.32, t));
  body = mix(body, shoulders, smoothstep(0.55, 0.66, t)) * (1.0 - smoothstep(0.74, 0.79, t));
  float head = 1.0 - smoothstep(5.2, 5.2 + soft, length(vec2(side, (t - 0.87) * tall * 0.52)));
  return max(body, head) * (1.0 - 0.4 * t) * smoothstep(-0.05, 0.02, t);
}

void main() {
  vec2 d = vWorld - uOrigin;
  float dist = length(d);
  float frac = clamp(dist / max(uRange, 1.0), 0.0, 1.0);
  float radial = (1.0 - smoothstep(0.58, 1.0, frac)) * (0.64 + 0.42 * (1.0 - frac));
  vec2 nd = dist > 0.001 ? d / dist : uDir;
  float ang = acos(clamp(dot(nd, uDir), -1.0, 1.0));
  float edge = 1.0 - smoothstep(uHalfFov * 0.90, uHalfFov, ang);
  float strength = clamp(radial * edge * uDim, 0.0, 1.0);
  float hotspot = clamp((1.0 - smoothstep(0.0, 0.5, frac)) * edge * uDim, 0.0, 1.0);
  float kept = 0.0;
  for (int i = 0; i < ${MEN}; i++) kept = max(kept, shadow(uMen[i]));
  outColor = vec4(uChannel * strength, hotspot, strength * kept);
}`;

const BAKE_FS = `${HEAD}
in vec2 vWorld;
uniform vec2 uWorld;
uniform sampler2D uPainted;
uniform int uTheme;
out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise2(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 edgeD = min(vWorld, uWorld - vWorld);
  // Painted architectural floor beneath the searchlights
  vec3 albedo = vec3(0.32);
  float sheen = 0.0;

  if (uTheme == 0) {
    // Theme 0: Atrium / Exchange Hall — Honed limestone slabs, delicate mineral veins, brass & obsidian cabochons
    vec2 tileId = floor(vWorld / 64.0);
    vec2 tileUv = fract(vWorld / 64.0);
    float tileSeed = hash21(tileId);
    vec2 grout = abs(tileUv - 0.5);
    float seam = smoothstep(0.475, 0.496, max(grout.x, grout.y));
    float stoneVar = fbm(vWorld * 0.022 + vec2(tileSeed * 4.7, tileSeed * 2.3));
    // Fine hair-thin mineral veining (not blobby camo!)
    float warp = fbm(vWorld * 0.018 + vec2(tileSeed * 7.0));
    float veinLine = 1.0 - smoothstep(0.0, 0.065, abs(sin((vWorld.x * 0.022 + vWorld.y * 0.016) + warp * 4.8)));
    vec3 warmCream = vec3(0.60, 0.54, 0.43);
    vec3 coolTaupe = vec3(0.46, 0.42, 0.35);
    albedo = mix(coolTaupe, warmCream, tileSeed * 0.48 + stoneVar * 0.52);
    albedo = mix(albedo, vec3(0.34, 0.30, 0.25), veinLine * 0.22);
    // Subtle dark-slate diamond cabochons at slab corners
    vec2 cornerD = abs(fract(vWorld / 64.0 + 0.5) - 0.5) * 64.0;
    float diamond = 1.0 - smoothstep(5.0, 6.5, cornerD.x + cornerD.y);
    albedo = mix(albedo, vec3(0.18, 0.21, 0.24), diamond * 0.88);
    // Architectural brass perimeter & central nave inlay
    float bX = min(abs(vWorld.x - 64.0), abs(vWorld.x - (uWorld.x - 64.0)));
    float bY = min(abs(vWorld.y - 64.0), abs(vWorld.y - (uWorld.y - 64.0)));
    float inBox = step(60.0, vWorld.x) * step(vWorld.x, uWorld.x - 60.0) * step(60.0, vWorld.y) * step(vWorld.y, uWorld.y - 60.0);
    float brass = inBox * (1.0 - smoothstep(1.2, 2.8, min(bX, bY)));
    albedo = mix(albedo, vec3(0.86, 0.73, 0.38), brass * 0.9);
    albedo = mix(albedo, vec3(0.16, 0.14, 0.12), seam * 0.55);
    sheen = 0.24 + brass * 0.45;
  } else if (uTheme == 1) {
    // Theme 1: Courtyard / Concourse — Wet running-bond slate flagstones & luminous rain puddles
    float row = floor(vWorld.y / 32.0);
    vec2 p = vec2(vWorld.x + mod(row, 2.0) * 32.0, vWorld.y);
    vec2 id = floor(p / vec2(64.0, 32.0));
    vec2 f = fract(p / vec2(64.0, 32.0));
    float h = hash21(id);
    float seam = max(smoothstep(0.465, 0.495, abs(f.x - 0.5)), smoothstep(0.435, 0.49, abs(f.y - 0.5)));
    float tex = fbm(vWorld * 0.055);
    vec3 slate = mix(vec3(0.24, 0.29, 0.35), vec3(0.41, 0.45, 0.49), h * 0.5 + tex * 0.5);
    slate = mix(slate, vec3(0.30, 0.35, 0.26), smoothstep(0.58, 0.80, fbm(vWorld * 0.018)) * 0.36);
    float puddle = smoothstep(0.52, 0.66, fbm(vWorld * 0.014 + vec2(3.2, 1.7)));
    float ripple = sin(vWorld.x * 0.15 + vWorld.y * 0.10 + 0.0) * 0.025 * puddle;
    albedo = mix(slate, slate * 0.62 + vec3(0.08, 0.13, 0.18), puddle * 0.78) + ripple;
    albedo = mix(albedo, vec3(0.10, 0.12, 0.15), seam * 0.72);
    sheen = 0.15 + puddle * 0.68;
  } else if (uTheme == 2) {
    // Theme 2: Loading Dock — Troweled industrial concrete, oil patina, painted amber hazard bays
    vec2 f = fract(vWorld / 80.0);
    float seam = smoothstep(0.48, 0.498, max(abs(f.x - 0.5), abs(f.y - 0.5)));
    float grit = fbm(vWorld * 0.085);
    float oil = smoothstep(0.60, 0.76, fbm(vWorld * 0.022 + vec2(9.0, 2.0)));
    albedo = mix(vec3(0.32, 0.33, 0.32), vec3(0.46, 0.45, 0.42), grit);
    albedo = mix(albedo, vec3(0.17, 0.17, 0.16), oil * 0.52);
    float band = (1.0 - smoothstep(6.0, 8.0, abs(vWorld.y - 68.0))) + (1.0 - smoothstep(6.0, 8.0, abs(vWorld.y - 472.0)));
    float diag = step(0.5, fract((vWorld.x + vWorld.y) / 28.0));
    vec3 hazard = mix(vec3(0.15, 0.15, 0.15), vec3(0.80, 0.64, 0.18), diag);
    albedo = mix(albedo, hazard, clamp(band, 0.0, 1.0) * 0.75 * (0.7 + 0.3 * grit));
    albedo = mix(albedo, vec3(0.12, 0.13, 0.13), seam * 0.68);
    sheen = 0.12 + oil * 0.28;
  } else if (uTheme == 3) {
    // Theme 3: Server Floor / Dispatch — Brushed steel raised access tiles & perforated airflow vents
    vec2 id = floor(vWorld / 48.0);
    vec2 f = fract(vWorld / 48.0);
    float h = hash21(id);
    float seam = smoothstep(0.46, 0.495, max(abs(f.x - 0.5), abs(f.y - 0.5)));
    float brush = noise2(vec2(vWorld.x * 0.45, vWorld.y * 0.06));
    albedo = mix(vec3(0.24, 0.29, 0.34), vec3(0.36, 0.42, 0.47), h * 0.35 + brush * 0.65);
    float isVent = step(0.5, mod(id.x, 3.0)) * step(0.15, f.x) * step(f.x, 0.85) * step(0.15, f.y) * step(f.y, 0.85);
    float holes = step(0.55, fract(vWorld.x * 0.25)) * step(0.55, fract(vWorld.y * 0.25));
    albedo = mix(albedo, vec3(0.11, 0.15, 0.19), isVent * holes * 0.55);
    vec2 cDist = abs(f - 0.5);
    float bolt = step(0.37, cDist.x) * step(cDist.x, 0.43) * step(0.37, cDist.y) * step(cDist.y, 0.43);
    albedo = mix(albedo, vec3(0.58, 0.64, 0.70), bolt * 0.55);
    albedo = mix(albedo, vec3(0.09, 0.11, 0.14), seam * 0.78);
    sheen = 0.28;
  } else {
    // Theme 4: Archive Vault / Blackout Suite — Warm herringbone walnut parquet & inlaid slate/gold gallery
    vec2 cell = floor(vWorld / 36.0);
    vec2 f = fract(vWorld / 36.0);
    float parity = mod(cell.x + cell.y, 2.0);
    vec2 plankUv = parity < 0.5 ? vec2(f.x * 3.0, f.y) : vec2(f.y * 3.0, f.x);
    float plankIdx = floor(plankUv.x);
    float plankF = fract(plankUv.x);
    float woodSeed = hash21(cell * 3.1 + vec2(plankIdx, parity));
    float woodGrain = noise2(vec2(plankUv.y * 14.0 + woodSeed * 10.0, plankUv.x * 3.0));
    vec3 walnut = mix(vec3(0.33, 0.21, 0.13), vec3(0.54, 0.36, 0.21), woodSeed * 0.58 + woodGrain * 0.42);
    float plankSeam = smoothstep(0.45, 0.5, abs(plankF - 0.5));
    albedo = mix(walnut, vec3(0.14, 0.08, 0.05), plankSeam * 0.58);
    float gallery = 1.0 - step(52.0, min(edgeD.x, edgeD.y));
    float goldTrim = 1.0 - smoothstep(1.0, 2.6, abs(min(edgeD.x, edgeD.y) - 52.0));
    albedo = mix(albedo, vec3(0.20, 0.22, 0.25), gallery * 0.75);
    albedo = mix(albedo, vec3(0.86, 0.71, 0.34), goldTrim * 0.88);
    sheen = 0.28 + goldTrim * 0.4;
  }

  // Worn paler where people walk, and dirtier where they don't.
  float worn = fbm(vWorld * 0.011 + vec2(4.0, 8.0));
  albedo *= 0.86 + 0.3 * worn;
  vec4 over = texture(uPainted, vec2(vWorld.x / uWorld.x, (vWorld.y + ${ABOVE}.0) / ${SHEET_H}.0));
  outColor = vec4(albedo * (1.0 - over.a) + over.rgb, sheen * (1.0 - over.a * 0.85));
}`;

const LIGHT = `
uniform sampler2D uVision;
uniform vec2 uWorld;
vec4 look(vec2 ground) {
  return texture(uVision, vec2(ground.x / uWorld.x, 1.0 - ground.y / uWorld.y));
}
vec3 inMoon(vec3 paint, float level) {
  float lum = dot(paint, vec3(0.3, 0.59, 0.11));
  return mix(vec3(lum), paint, 0.52) * vec3(0.52, 0.72, 1.16) * level;
}
vec3 inYellow(vec3 paint, float level) {
  // Lamplight takes the blue out of slate and steel.
  float lum = dot(paint, vec3(0.3, 0.59, 0.11));
  float cold = clamp((paint.b - max(paint.r, paint.g)) * 12.0, 0.0, 0.8);
  return mix(paint, vec3(lum) * vec3(1.2, 1.0, 0.78), cold) * vec3(1.28, 1.08, 0.74) * level;
}
vec3 inRed(vec3 paint, float level) {
  float lum = dot(paint, vec3(0.3, 0.59, 0.11));
  return mix(vec3(lum), paint, 0.46) * vec3(1.26, 0.35, 0.31) * level;
}`;

const FLOOR_FS = `${HEAD}
in vec2 vWorld;
uniform sampler2D uFloor;
uniform vec2 uPanes[${PANES}];
uniform float uTime;
out vec4 outColor;
${LIGHT}
void main() {
  vec4 floorTex = texture(uFloor, vec2(vWorld.x / uWorld.x, (vWorld.y + ${ABOVE}.0) / ${ROOM_H}.0));
  vec3 paint = floorTex.rgb;
  float sheen = floorTex.a;
  bool isWall = vWorld.y < 20.0;
  vec2 ground = isWall ? vec2(vWorld.x, 28.0) : vWorld;
  vec4 seen = look(ground);
  float up = isWall ? 0.74 - 0.44 * clamp((20.0 - vWorld.y) / 54.0, 0.0, 1.0) : 1.0;
  float y = clamp(seen.r, 0.0, 1.0);
  float r = clamp(seen.g, 0.0, 1.0);
  float open = 1.0 - 0.86 * clamp(seen.a / max(seen.r + seen.g, 0.02), 0.0, 1.0);

  // Moonlight through the windows lies on the floor in panes.
  float pool = 0.0;
  float glass = 0.0;
  for (int i = 0; i < ${PANES}; i++) {
    vec2 pane = uPanes[i];
    if (pane.y <= 0.0) continue;
    float down = vWorld.y - 26.0;
    float x = vWorld.x - pane.x - down * 0.42;
    float soft = 1.5 + down * 0.035;
    float inside = (1.0 - smoothstep(pane.y - soft, pane.y + soft, abs(x))) * smoothstep(0.0, 7.0, down) * (1.0 - smoothstep(150.0, 215.0, down));
    float bars = smoothstep(0.8, 1.6 + soft, abs(x)) * smoothstep(1.0, 2.2 + soft, abs(down - 84.0));
    pool = max(pool, inside * bars);
    glass = max(glass, step(abs(vWorld.x - pane.x), 26.5) * step(-31.0, vWorld.y) * step(vWorld.y, 0.0));
  }
  float edge = smoothstep(0.0, 90.0, min(min(vWorld.x - 20.0, 940.0 - vWorld.x), min(vWorld.y - 6.0, 520.0 - vWorld.y)));
  vec3 col = inMoon(paint * 0.9 + 0.045, 0.36 + 0.12 * edge);
  col += (paint * vec3(0.36, 0.54, 0.88) * 0.62 + vec3(0.08, 0.14, 0.24) * sheen * 0.55) * pool;
  if (glass > 0.0) col = paint * vec3(0.66, 0.8, 1.0);

  float glint = seen.b * sheen;
  vec3 yellowLit = inYellow(paint, (0.5 + 0.78 * y) * up * open) + vec3(0.4, 0.33, 0.13) * glint * open;
  vec3 redLit = inRed(paint, (0.44 + 0.7 * r) * up * open) + vec3(0.34, 0.06, 0.05) * glint * open;
  // Rain keeps the wet floors moving a little.
  float ring = sheen > 0.5 ? sin(vWorld.x * 0.21 + sin(vWorld.y * 0.13 + uTime) * 2.0 + uTime * 0.9) * 0.035 * sheen : 0.0;
  yellowLit += ring * y;
  redLit += vec3(ring, 0.0, 0.0) * r;

  float inR = smoothstep(0.015, 0.13, r);
  float inY = smoothstep(0.015, 0.13, y);
  col = mix(col, redLit, inR);
  col = mix(col, yellowLit, inY);

  // The edge of a beam is a rule of the game, so it is drawn as one.
  if (!isWall) {
    vec2 px = 1.6 / uWorld;
    vec2 uv = vec2(vWorld.x / uWorld.x, 1.0 - vWorld.y / uWorld.y);
    vec2 across = abs(texture(uVision, uv + vec2(px.x, 0.0)).rg - texture(uVision, uv - vec2(px.x, 0.0)).rg);
    vec2 along = abs(texture(uVision, uv + vec2(0.0, px.y)).rg - texture(uVision, uv - vec2(0.0, px.y)).rg);
    vec2 rim = clamp((across + along) * 2.2, 0.0, 1.0);
    col += vec3(0.96, 0.88, 0.4) * rim.x * 0.38 * smoothstep(0.02, 0.18, y);
    col += vec3(1.0, 0.26, 0.2) * rim.y * 0.42 * smoothstep(0.02, 0.18, r) * (1.0 - inY);
  }
  outColor = vec4(col, 1.0);
}`;

const SPRITE_VS = `${HEAD}
in vec2 aPos;
in vec2 aUv;
in vec4 aRect;
in vec4 aLamp;
in vec4 aKind;
uniform vec4 uXform;
out vec2 vWorld;
out vec2 vUv;
flat out vec4 vRect;
flat out vec4 vLamp;
flat out vec4 vKind;
void main() {
  vWorld = aPos;
  vUv = aUv;
  vRect = aRect;
  vLamp = aLamp;
  vKind = aKind;
  gl_Position = vec4(aPos * uXform.xy + uXform.zw, 0.0, 1.0);
}`;

// kind.x: 0 furniture, 1 a person, 2 a person's reflection. kind.y: how much of it is there with no light at all.
// kind.z: how tall furniture is, or who a person's outline says they are. lamp: which way the light is, and its colour.
const SPRITE_FS = `${HEAD}
in vec2 vWorld;
in vec2 vUv;
flat in vec4 vRect;
flat in vec4 vLamp;
flat in vec4 vKind;
uniform sampler2D uSet;
uniform sampler2D uPeople;
uniform sampler2D uFloor;
uniform vec2 uCell;
out vec4 outColor;
${LIGHT}
vec3 lit(vec3 paint, vec4 seen, float moon, float open) {
  vec3 col = inMoon(paint, moon);
  col = mix(col, inRed(paint, (0.46 + 0.7 * seen.g) * open), smoothstep(0.015, 0.13, seen.g));
  return mix(col, inYellow(paint, (0.52 + 0.76 * seen.r) * open), smoothstep(0.015, 0.13, seen.r));
}
void main() {
  if (vKind.x < 0.5) {
    vec4 t = textureLod(uSet, vUv, 0.0);
    if (t.a < 0.01) discard;
    vec3 paint = t.rgb / t.a;
    float base = vRect.y + vRect.w;
    float tall = vKind.z;
    vec4 seen;
    float level = 1.0;
    if (vWorld.y > base - tall) {
      seen = look(vec2(clamp(vWorld.x, vRect.x, vRect.x + vRect.z), base + 4.0));
      level = 1.0 - 0.3 * (base - vWorld.y) / tall;
    } else {
      // The top catches what light there is past each of its edges.
      vec2 p = vec2(clamp(vWorld.x, vRect.x, vRect.x + vRect.z), clamp(vWorld.y + tall, vRect.y, base));
      vec4 a = look(vec2(vRect.x - 4.0, p.y)) * exp(-(p.x - vRect.x) / 26.0);
      vec4 b = look(vec2(vRect.x + vRect.z + 4.0, p.y)) * exp(-(vRect.x + vRect.z - p.x) / 26.0);
      vec4 c = look(vec2(p.x, vRect.y - 4.0)) * exp(-(p.y - vRect.y) / 26.0);
      vec4 d = look(vec2(p.x, base + 4.0)) * exp(-(base - p.y) / 26.0);
      seen = max(max(a, b), max(c, d));
    }
    vec3 col = lit(paint, seen, 0.56 + vKind.y, level * 0.92);
    // Lamps and signs on the fittings shine by themselves.
    float vivid = max(paint.r, max(paint.g, paint.b)) - min(paint.r, min(paint.g, paint.b));
    col = mix(col, paint, smoothstep(0.5, 0.62, vivid) * step(0.3, vKind.y) * 0.9);
    outColor = vec4(col * t.a, t.a);
    return;
  }
  vec4 t = textureLod(uPeople, vUv, 0.0);
  vec4 seen = look(vec2(vWorld.x, vRect.y));
  float there = max(smoothstep(0.03, 0.14, max(seen.r, seen.g)), vKind.y);
  if (vKind.x > 1.5) {
    float wet = texture(uFloor, vec2(vWorld.x / uWorld.x, (vWorld.y + ${ABOVE}.0) / ${ROOM_H}.0)).a;
    float fade = (1.0 - clamp((vWorld.y - vRect.y) / 46.0, 0.0, 1.0)) * smoothstep(0.16, 0.75, wet) * 0.62;
    vec3 col = t.a > 0.01 ? lit(t.rgb / t.a, seen, 0.6, 1.0) : vec3(0.0);
    outColor = vec4(col * t.a, t.a) * fade * there;
    return;
  }
  vec2 px = uCell * 1.05;
  float round = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854;
    round = max(round, textureLod(uPeople, vUv + vec2(cos(a), sin(a)) * px, 0.0).a);
  }
  float line = clamp(round - t.a, 0.0, 1.0);
  vec3 col = vec3(0.0);
  if (t.a > 0.01) {
    vec3 paint = t.rgb / t.a;
    float lum = dot(paint, vec3(0.3, 0.59, 0.11));
    // People stay easier to see than the room is.
    vec3 dark = mix(vec3(lum), paint, 0.72) * vec3(0.72, 0.86, 1.12) * 0.86;
    col = mix(dark, mix(vec3(lum), paint, 0.66) * vec3(1.42, 0.74, 0.66) * (0.9 + 0.3 * seen.g), smoothstep(0.03, 0.14, seen.g));
    col = mix(col, paint * vec3(1.2, 1.08, 0.86) * (0.86 + 0.34 * seen.r), smoothstep(0.03, 0.14, seen.r));
    float rim = clamp(t.a - textureLod(uPeople, vUv + vLamp.xy * uCell * 2.3, 0.0).a, 0.0, 1.0);
    col += (vLamp.w > 0.5 ? vec3(1.0, 0.34, 0.26) : vec3(1.0, 0.86, 0.48)) * rim * vLamp.z;
  }
  vec3 outline = vKind.z > 1.5 ? vec3(1.0, 0.36, 0.28) : vKind.z > 0.5 ? vec3(0.56, 0.86, 1.0) : vec3(1.0, 0.94, 0.85);
  outColor = vec4(col * t.a + outline * line * 0.95, max(t.a, line * 0.95)) * there * vKind.w;
}`;

const PRIM_VS = `${HEAD}
in vec2 aPos;
in vec4 aCol;
uniform vec4 uXform;
out vec4 vCol;
void main() {
  vCol = aCol;
  gl_Position = vec4(aPos * uXform.xy + uXform.zw, 0.0, 1.0);
}`;

const PRIM_FS = `${HEAD}
in vec4 vCol;
out vec4 outColor;
void main() { outColor = vec4(vCol.rgb * vCol.a, vCol.a); }`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "a shader didn't compile");
  return shader;
}

/** A program, with its uniforms by name. */
function link(gl, vs, fs) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "a program didn't link");
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i += 1) {
    const { name } = gl.getActiveUniform(program, i);
    at[name.replace("[0]", "")] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

const PRIM_VERTS = 40_000;
const SPRITE_FLOATS = 16;
const SPRITES = 90;

/** What has to be made again if the browser takes the graphics away and gives them back. */
function build(gl) {
  const cone = link(gl, FLAT_VS, CONE_FS);
  const bake = link(gl, FLAT_VS, BAKE_FS);
  const floor = link(gl, FLAT_VS, FLOOR_FS);
  const sprite = link(gl, SPRITE_VS, SPRITE_FS);
  const prim = link(gl, PRIM_VS, PRIM_FS);

  const texture = (filter) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };
  const target = (made, width, height) => {
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return fbo;
  };
  const visionTex = texture(gl.LINEAR);
  const visionFbo = target(visionTex, VISION_W, VISION_H);
  const floorTex = texture(gl.LINEAR_MIPMAP_LINEAR);
  const floorFbo = target(floorTex, WORLD_W * SHARP, ROOM_H * SHARP);
  const paintedTex = texture(gl.LINEAR);
  const setTex = texture(gl.LINEAR);
  const peopleTex = texture(gl.LINEAR);

  const array = ({ program }, bytes, stride, fields) => {
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (bytes) gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW);
    let offset = 0;
    for (const [name, size] of fields) {
      const place = gl.getAttribLocation(program, name);
      if (place >= 0) {
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride * 4, offset * 4);
      }
      offset += size;
    }
    gl.bindVertexArray(null);
    return { vao, buffer };
  };
  const room = new Float32Array([0, -ABOVE, WORLD_W, -ABOVE, 0, WORLD_H, WORLD_W, -ABOVE, WORLD_W, WORLD_H, 0, WORLD_H]);
  const quad = (which) => {
    const made = array(which, 0, 2, [["aPos", 2]]);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, room, gl.STATIC_DRAW);
    return made;
  };
  return {
    cone, bake, floor, sprite, prim,
    visionTex, visionFbo, floorTex, floorFbo, paintedTex, setTex, peopleTex,
    coneArray: array(cone, 0, 2, [["aPos", 2]]),
    bakeArray: quad(bake),
    floorArray: quad(floor),
    spriteArray: array(sprite, SPRITES * 6 * SPRITE_FLOATS * 4, SPRITE_FLOATS, [["aPos", 2], ["aUv", 2], ["aRect", 4], ["aLamp", 4], ["aKind", 4]]),
    primArray: array(prim, PRIM_VERTS * 24, 6, [["aPos", 2], ["aCol", 4]]),
  };
}

export function createRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error("Dead Angle needs WebGL 2.");
  let own = build(gl);
  let painted;
  const onLost = (event) => { event.preventDefault(); canvas.style.visibility = "hidden"; };
  let drawn;
  const onRestored = () => {
    own = build(gl);
    painted = undefined;
    canvas.style.visibility = "";
    // Nothing else asks for a picture while the game is paused.
    if (drawn) renderer.draw(...drawn);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const sheet = document.createElement("canvas");
  const pen = sheet.getContext("2d");
  let sharp = 0;

  let cssW = WORLD_W;
  let cssH = WORLD_H;
  let ratio = 1;
  let scale = 1;
  let offX = 0;
  let offY = 0;

  const verts = new Float32Array(PRIM_VERTS * 6);
  let count = 0;
  const sprites = new Float32Array(SPRITES * 6 * SPRITE_FLOATS);
  let spriteCount = 0;

  const vert = (x, y, [r, g, b], a) => {
    if (count >= PRIM_VERTS) return;
    verts.set([x, y, r, g, b, a], count * 6);
    count += 1;
  };
  const triangle = (ax, ay, bx, by, cx, cy, tone, a) => { vert(ax, ay, tone, a); vert(bx, by, tone, a); vert(cx, cy, tone, a); };
  const line = (ax, ay, bx, by, thick, tone, a, end = a) => {
    const l = Math.hypot(bx - ax, by - ay);
    if (l < 0.001) return;
    const nx = (-(by - ay) / l) * thick * 0.5;
    const ny = ((bx - ax) / l) * thick * 0.5;
    vert(ax + nx, ay + ny, tone, a); vert(bx + nx, by + ny, tone, end); vert(bx - nx, by - ny, tone, end);
    vert(ax + nx, ay + ny, tone, a); vert(bx - nx, by - ny, tone, end); vert(ax - nx, ay - ny, tone, a);
  };
  const oval = (cx, cy, rx, ry, tone, a, rim = a, segments = 20) => {
    for (let i = 0; i < segments; i += 1) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      vert(cx, cy, tone, a);
      vert(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, tone, rim);
      vert(cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry, tone, rim);
    }
  };
  const arc = (cx, cy, r, thick, from, to, tone, a, flat = 1) => {
    const segments = Math.max(6, Math.ceil((Math.abs(to - from) * Math.sqrt(r) * scale) / 2.4));
    for (let i = 0; i < segments; i += 1) {
      const a0 = from + ((to - from) * i) / segments;
      const a1 = from + ((to - from) * (i + 1)) / segments;
      line(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r * flat, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r * flat, thick, tone, a);
    }
  };
  const ring = (cx, cy, r, thick, tone, a, flat = 1) => arc(cx, cy, r, thick, 0, Math.PI * 2, tone, a, flat);
  const dashed = (ax, ay, bx, by, dash, gap, thick, tone, a) => {
    const total = Math.hypot(bx - ax, by - ay);
    if (total < 1) return;
    const ux = (bx - ax) / total;
    const uy = (by - ay) / total;
    for (let d = 0; d < total; d += dash + gap) {
      const end = Math.min(total, d + dash);
      line(ax + ux * d, ay + uy * d, ax + ux * end, ay + uy * end, thick, tone, a);
    }
  };
  const bracket = (cx, cy, w, h, arm, thick, tone, a) => {
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [x, y] = [cx + sx * w, cy + sy * h];
      line(x, y - sy * arm, x, y + (sy * thick) / 2, thick, tone, a);
      line(x - sx * arm, y, x, y, thick, tone, a);
    }
  };

  const sprite = (x, y, w, h, [u0, v0, u1, v1], rect, lamp, kind) => {
    if (spriteCount >= SPRITES) return;
    const corners = [[x, y, u0, v0], [x + w, y, u1, v0], [x, y + h, u0, v1], [x + w, y, u1, v0], [x + w, y + h, u1, v1], [x, y + h, u0, v1]];
    corners.forEach((corner, i) => sprites.set([...corner, ...rect, ...lamp, ...kind], (spriteCount * 6 + i) * SPRITE_FLOATS));
    spriteCount += 1;
  };
  const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
  const upload = (tex, picture) => {
    bind(5, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  };
  const flush = (xform) => {
    if (!count) return;
    gl.useProgram(own.prim.program);
    gl.uniform4fv(own.prim.at.uXform, xform);
    gl.bindVertexArray(own.primArray.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, own.primArray.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts.subarray(0, count * 6));
    gl.drawArrays(gl.TRIANGLES, 0, count);
    count = 0;
  };

  const paintRoom = (level) => {
    painted = level;
    upload(own.paintedTex, paintFloor(level));
    upload(own.setTex, paintSet(level));
    gl.bindFramebuffer(gl.FRAMEBUFFER, own.floorFbo);
    gl.viewport(0, 0, WORLD_W * SHARP, ROOM_H * SHARP);
    gl.disable(gl.BLEND);
    gl.useProgram(own.bake.program);
    bind(0, own.paintedTex);
    gl.uniform1i(own.bake.at.uPainted, 0);
    gl.uniform2f(own.bake.at.uWorld, WORLD_W, WORLD_H);
    gl.uniform1i(own.bake.at.uTheme, level.theme);
    // Its top row is the top of the room, as in the pictures.
    gl.uniform4f(own.bake.at.uXform, 2 / WORLD_W, 2 / ROOM_H, -1, (2 * ABOVE) / ROOM_H - 1);
    gl.bindVertexArray(own.bakeArray.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    bind(0, own.floorTex);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  /** Which way the strongest lamp on somebody is, on the screen. */
  const lampOn = (state, x, y) => {
    let best = [0, 0, 0, 0];
    for (const cam of state.cameras) {
      if (!isPointInCam(x, y, cam, state.walls)) continue;
      const strength = 0.55 + 0.45 * (1 - Math.hypot(cam.x - x, cam.y - y) / cam.range);
      if (strength < best[2]) continue;
      const [dx, dy] = [cam.x - x, (cam.y - y) * 0.6 - 26];
      const l = Math.hypot(dx, dy) || 1;
      best = [dx / l, dy / l, strength, cam.side === "red" ? 1 : 0];
    }
    return best;
  };

  const renderer = {
    isLost: () => gl.isContextLost(),
    resize(width, height, dpr) {
      cssW = Math.max(1, width);
      cssH = Math.max(1, height);
      ratio = dpr;
      canvas.width = Math.max(1, Math.round(cssW * ratio));
      canvas.height = Math.max(1, Math.round(cssH * ratio));
    },
    /** Looks at the whole room for a `near` of 0, and at some of it, round x and y, for 1. */
    look(x, y, near) {
      const whole = Math.min(cssW / (WORLD_W + 8), cssH / (ROOM_H + 2));
      const close = Math.max(whole, Math.min(cssH / 400, cssW / 665));
      scale = whole * (close / whole) ** near;
      const hold = (at, size, from, to) => {
        const half = size / scale / 2;
        return to - from <= half * 2 ? (from + to) / 2 : Math.max(from + half, Math.min(to - half, at));
      };
      offX = cssW / 2 - hold(x, cssW, -6, WORLD_W + 6) * scale;
      offY = cssH / 2 - hold(y, cssH, -ABOVE - 2, WORLD_H + 6) * scale;
      const want = Math.min(4, Math.max(1.5, Math.round(close * ratio * 4) / 4));
      if (want !== sharp) {
        sharp = want;
        sheet.width = Math.round(COLUMNS * CELL * sharp);
        sheet.height = Math.round(ROWS * CELL * sharp);
      }
    },
    screenToWorld: (sx, sy) => [(sx - offX) / scale, (sy - offY) / scale],
    worldToScreen: (wx, wy) => [wx * scale + offX, wy * scale + offY],
    draw(state, between, calm) {
      drawn = [state, between, calm];
      if (gl.isContextLost()) return;
      if (painted !== state.level) paintRoom(state.level);
      const shaken = !calm && state.shake > 0.1;
      const sx = shaken ? Math.sin(state.step * 2.7) * state.shake * 0.7 : 0;
      const sy = shaken ? Math.cos(state.step * 3.3) * state.shake * 0.7 : 0;
      const slide = (who) => [who.prevX + (who.x - who.prevX) * between, who.prevY + (who.y - who.prevY) * between];
      const p = state.player;
      const [px, py] = slide(p);
      const clock = calm ? 0 : state.clock;

      // What the cameras see.
      gl.bindFramebuffer(gl.FRAMEBUFFER, own.visionFbo);
      gl.viewport(0, 0, VISION_W, VISION_H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(own.cone.program);
      gl.uniform4f(own.cone.at.uXform, 2 / WORLD_W, -2 / WORLD_H, -1, 1);
      const men = new Float32Array(MEN * 4);
      const cast = [[px, py, 9.5, p.dash > 0 ? 0.7 : 1]];
      for (const e of state.enemies) cast.push([...slide(e), e.kind === "enforcer" ? 12.5 : 9, e.alive ? 1 : Math.max(0.42, 1 - e.fell * 0.03)]);
      cast.slice(0, MEN).forEach((man, i) => men.set(man, i * 4));
      gl.uniform4fv(own.cone.at.uMen, men);
      gl.bindVertexArray(own.coneArray.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, own.coneArray.buffer);
      for (const cam of state.cameras) {
        if (cam.poly.length < 6) continue;
        gl.uniform2f(own.cone.at.uOrigin, cam.x, cam.y);
        gl.uniform2f(own.cone.at.uDir, Math.cos(cam.angle), Math.sin(cam.angle));
        gl.uniform1f(own.cone.at.uRange, cam.range);
        gl.uniform1f(own.cone.at.uHalfFov, cam.fov * 0.5);
        gl.uniform2f(own.cone.at.uChannel, cam.side === "yellow" ? 1 : 0, cam.side === "red" ? 1 : 0);
        gl.uniform1f(own.cone.at.uDim, 1 - cam.brownoutWarn * 0.62);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cam.poly), gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLE_FAN, 0, cam.poly.length / 2);
      }

      // The room.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.02, 0.026, 0.042, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const xform = [(2 * scale) / cssW, (-2 * scale) / cssH, (2 * (offX + sx * scale)) / cssW - 1, 1 - (2 * (offY + sy * scale)) / cssH];
      const light = ({ at }) => {
        bind(0, own.visionTex);
        bind(1, own.floorTex);
        gl.uniform1i(at.uVision, 0);
        gl.uniform1i(at.uFloor, 1);
        gl.uniform2f(at.uWorld, WORLD_W, WORLD_H);
        gl.uniform4fv(at.uXform, xform);
      };
      gl.useProgram(own.floor.program);
      light(own.floor);
      gl.uniform1f(own.floor.at.uTime, clock / 60);
      const panes = new Float32Array(PANES * 2);
      (state.level.back ?? []).filter(([kind]) => kind === "window").slice(0, PANES).forEach(([, x], i) => panes.set([x, 25], i * 2));
      gl.uniform2fv(own.floor.at.uPanes, panes);
      gl.bindVertexArray(own.floorArray.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      drawGround(state, px, py, slide);
      flush(xform);
      drawStanding(state, px, py, slide, clock, calm);
      gl.useProgram(own.sprite.program);
      light(own.sprite);
      bind(2, own.setTex);
      bind(3, own.peopleTex);
      gl.uniform1i(own.sprite.at.uSet, 2);
      gl.uniform1i(own.sprite.at.uPeople, 3);
      gl.uniform2f(own.sprite.at.uCell, 1 / (COLUMNS * CELL), 1 / (ROWS * CELL));
      gl.bindVertexArray(own.spriteArray.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, own.spriteArray.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sprites.subarray(0, spriteCount * 6 * SPRITE_FLOATS));
      gl.drawArrays(gl.TRIANGLES, 0, spriteCount * 6);
      spriteCount = 0;

      drawSigns(state, px, py, slide, calm);
      flush(xform);
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      // A browser allows only so many contexts, and a new one is made each time the game starts again.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
  return renderer;

  // On the floor, under everybody's feet.
  function drawGround(state, px, py, slide) {
    for (const cam of state.cameras) {
      const box = cam.junction && state.junctions.find((j) => j.id === cam.junction);
      if (!box) continue;
      const tone = cam.side === "yellow" ? YELLOW : RED;
      dashed(box.x, box.y, cam.x, box.y, 7, 6, 1.6, tone, 0.36);
      dashed(cam.x, box.y, cam.x, cam.y, 7, 6, 1.6, tone, 0.36);
    }
    for (const r of state.rings) {
      const left = r.life / r.maxLife;
      const tone = { yellow: YELLOW, red: RED, blue: BLUE }[r.tone] ?? PALE;
      ring(r.x, r.y, r.r, r.tone === "foot" ? 1.9 : 2.2, tone, left * (r.tone === "foot" ? 0.8 : 0.72));
      if (r.angle === undefined) continue;
      // A shoe, on the side that came down.
      const [c, s] = [Math.cos(r.angle), Math.sin(r.angle)];
      const [fx, fy] = [r.x - s * 4.4 * r.side, r.y + c * 4.4 * r.side];
      line(fx - c * 1.5, fy - s * 1.5, fx + c * 4.6, fy + s * 4.6, 4.4, tone, Math.min(1, left * 1.5));
      line(fx - c * 5.4, fy - s * 5.4, fx - c * 3, fy - s * 3, 3.6, tone, Math.min(1, left * 1.5));
    }
    const at = state.nearbyInteract?.target;
    if (at) ring(at.x, at.y, 21, 2, state.nearbyInteract.kind === "junction" ? YELLOW : BLUE, 0.85, 0.56);
    const p = state.player;
    oval(px + 2, py + 1, 15, 7.5, INK, 0.6, 0);
    ring(px, py, 14, 1.7, BLUE, 0.85, 0.56);
    if (p.dashCd > 0) arc(px, py, 18, 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dashCd / 32), BLUE, 0.7, 0.56);
    if (p.redLock > 0.02) ring(px, py, 17 + (1 - p.redLock) * 30, 2.8, RED, 0.45 + p.redLock * 0.55, 0.56);
    for (const e of state.enemies) {
      if (!e.seenYellow && !e.seenRed && e.alive && e.windup <= 0) continue;
      const [x, y] = slide(e);
      oval(x + 2, y + 1, e.kind === "enforcer" ? 19 : 15, e.kind === "enforcer" ? 9 : 7.5, INK, 0.62, 0);
      if (e.repairing > 0) arc(x, y, 24, 2.8, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * e.repairing) / 58, RED, 0.92, 0.56);
    }
  }

  // Whoever and whatever stands up, from the back of the room to the front.
  function drawStanding(state, px, py, slide, clock, calm) {
    const standing = [];
    const { walls, level } = state;
    for (let i = 4; i < walls.length; i += 1) {
      const [x, y, w, h] = walls[i];
      const kind = level.pieces?.[i - 4] ?? "wall";
      const [tall, from] = SIZES[kind];
      standing.push([y + h, () => {
        const [a, b, c, d] = [x - 9, y - from, x + w + 9, y + h + 3];
        sprite(a, b, c - a, d - b, [a / WORLD_W, (b + ABOVE) / SHEET_H, c / WORLD_W, (d + ABOVE) / SHEET_H], [x, y, w, h], [0, 0, 0, 0], [0, 0, tall, 1]);
      }]);
    }
    const thing = (index, x, y, glow, w = THING) => standing.push([y, () => {
      const v0 = SHELF / SHEET_H;
      sprite(x - THING_FOOT[0], y - THING_FOOT[1], w, THING, [(index * THING) / WORLD_W, v0, ((index + 1) * THING) / WORLD_W, 1], [x - 12, y - 6, 24, 6], [0, 0, 0, 0], [0, glow, 44, 1]);
    }]);
    for (const j of state.junctions) thing(state.cameras.some((c) => c.junction === j.id && c.side === "red") ? THINGS.breakerRed : THINGS.breakerYellow, j.x, j.y + 5, 0.5);
    for (const ph of state.phones) thing(ph.ringTimer > 0 ? THINGS.ringing : THINGS.phone, ph.x + (ph.ringTimer > 0 && !calm ? Math.sin(ph.ringTimer * 1.9) * 0.9 : 0), ph.y + 5, ph.cd > 0 ? 0.12 : 0.55);
    for (const cup of state.props) thing(cup.broken ? THINGS.broken : THINGS.coffee, cup.x, cup.y + 6, 0.2);

    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, sheet.width, sheet.height);
    let cell = 0;
    const person = (who, x, y, outline, show, alpha = 1) => {
      if (cell >= COLUMNS * ROWS) return;
      const [column, row] = [cell % COLUMNS, Math.floor(cell / COLUMNS)];
      cell += 1;
      pen.setTransform(sharp, 0, 0, sharp, (column * CELL + FOOT[0]) * sharp, (row * CELL + FOOT[1]) * sharp);
      paint(pen, who);
      const uv = [column / COLUMNS, row / ROWS, (column + 1) / COLUMNS, (row + 1) / ROWS];
      const lamp = lampOn(state, x, y);
      const rect = [x - 10, y, 20, 1];
      if (level.theme < 2) sprite(x - FOOT[0], y + 3 + FOOT[1], CELL, -CELL, uv, rect, lamp, [2, show, 0, 1]);
      standing.push([y, () => sprite(x - FOOT[0], y - FOOT[1], CELL, CELL, uv, rect, lamp, [1, show, outline, alpha])]);
    };
    const p = state.player;
    person({
      kind: "ida", face: 0, facing: p.aim, stride: p.stride, moving: p.moving, clock, still: calm,
      aim: state.status === "playing" ? Math.min(1, 0.35 + p.recoil * 0.2 + (state.aimLock ? 0.65 : 0)) : 0,
      recoil: p.recoil, dash: p.dash > 0 ? Math.min(1, (12 - p.dash) / 3, p.dash / 3) : 0, swayX: p.swayX, swayY: p.swayY,
      fell: state.status === "downed" ? state.after : -1,
    }, px, py, 1, 1, p.invuln > 0 && state.status === "playing" && (calm || state.step % 6 < 3) ? 0.55 : 1);
    for (const e of state.enemies) {
      const isAiming = e.alive && e.windup > 0;
      const isSeen = e.seenYellow || e.seenRed;
      if (e.alive && !isSeen && !isAiming) continue;
      const [x, y] = slide(e);
      person({
        kind: e.kind, face: e.face, facing: e.facing, stride: e.stride, moving: e.vx || e.vy ? 1 : 0, clock, still: calm,
        aim: isAiming ? Math.min(1, (e.windupMax - e.windup) / 9) : e.shootCd > e.cooled ? Math.min(1, (e.shootCd - e.cooled) / 10) : 0,
        recoil: Math.max(0, e.shootCd - e.cooled - 14), fell: e.alive ? -1 : e.fell,
      }, x, y, isAiming && !isSeen ? 2 : 0, e.alive ? (isAiming ? 1 : 0) : 0.62);
    }
    upload(own.peopleTex, sheet);
    standing.sort((a, b) => a[0] - b[0]);
    for (const [, draw] of standing) draw();
  }

  // Whatever the game has to say, over all of it.
  function drawSigns(state, px, py, slide, calm) {
    const p = state.player;
    for (const cam of state.cameras) {
      const isOff = cam.blind > 0 || cam.brownout;
      const tone = isOff ? [0.4, 0.46, 0.53] : cam.side === "yellow" ? YELLOW : RED;
      const y = cam.y - CHEST;
      // A lamp on a post, with its lens where it looks.
      line(cam.x, cam.y, cam.x, y, 3.6, INK, 1);
      line(cam.x, cam.y, cam.x, y, 1.8, [0.34, 0.39, 0.46], 1);
      oval(cam.x, cam.y, 5.4, 2.8, INK, 1);
      const [c, s] = [Math.cos(cam.angle), Math.sin(cam.angle) * 0.7];
      line(cam.x - c * 9, y - s * 9, cam.x + c * 10, y + s * 10, 13, INK, 1);
      line(cam.x - c * 7.6, y - s * 7.6, cam.x + c * 8.4, y + s * 8.4, 10, isOff ? [0.24, 0.27, 0.32] : [0.52, 0.58, 0.66], 1);
      line(cam.x - c * 7.6, y - s * 7.6 - 2.6, cam.x + c * 8.4, y + s * 8.4 - 2.6, 3, isOff ? [0.32, 0.36, 0.42] : [0.76, 0.82, 0.88], 1);
      oval(cam.x + c * 10, y + s * 10, 5.6, 5.6, INK, 1);
      if (!isOff) oval(cam.x + c * 11, y + s * 11, 17, 17, tone, 0.42 * (1 - cam.brownoutWarn * 0.7), 0);
      oval(cam.x + c * 10, y + s * 10, 4, 4, tone, 1 - cam.brownoutWarn * 0.55);
      if (!isOff) oval(cam.x + c * 10 - 1, y + s * 10 - 1.2, 1.4, 1.4, [1, 1, 1], 0.9);
      if (cam.brownoutWarn > 0) arc(cam.x, y, 19, 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - cam.brownoutWarn), [1, 0.72, 0.22], 0.95);
      if (cam.blind > 0) arc(cam.x, y, 19, 3, -Math.PI / 2, (-Math.PI / 2) + (Math.PI * 2 * cam.blind) / 210, BLUE, 0.95);
      if (state.aimLock?.kind === "camera" && state.aimLock.target === cam) bracket(cam.x, y, 19, 19, 7, 2.6, BLUE, 1);
    }

    const [left, top] = [(0 - offX) / scale, (0 - offY) / scale];
    const [right, bottom] = [(cssW - offX) / scale, (cssH - offY) / scale];
    const unit = 1 / scale;
    /** Points to something that is out of the picture. */
    const point = (x, y, tone, size) => {
      const inset = 20 * unit;
      const cx = Math.max(left + inset, Math.min(right - inset, x));
      const cy = Math.max(top + inset, Math.min(bottom - inset, y));
      if (cx === x && cy === y) return;
      const a = Math.atan2(y - cy, x - cx);
      const tri = (r, colour) => triangle(
        cx + Math.cos(a) * r, cy + Math.sin(a) * r,
        cx + Math.cos(a + 2.35) * r, cy + Math.sin(a + 2.35) * r,
        cx + Math.cos(a - 2.35) * r, cy + Math.sin(a - 2.35) * r, colour, 1);
      tri((size + 4) * unit, INK);
      tri(size * unit, tone);
    };
    for (const j of state.junctions) if (state.cameras.some((c) => c.junction === j.id && c.side === "red")) point(j.x, j.y - 16, [1, 0.62, 0.3], 9);
    if (state.level.isLensShown && !state.camsBlinded) {
      const lenses = state.cameras.filter((cam) => cam.side === "red").sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
      if (lenses.length) point(lenses[0].x, lenses[0].y - CHEST, BLUE, 12);
    }

    for (const e of state.enemies) {
      if (!e.alive) continue;
      const [ex, ey] = slide(e);
      const [w, h] = e.kind === "enforcer" ? [21, 31] : [17, 30];
      if (e.seenYellow) {
        const isLocked = state.aimLock?.kind === "enemy" && state.aimLock.target === e;
        bracket(ex, ey - 24, w + (isLocked ? 3 : 0), h + (isLocked ? 2 : 0), isLocked ? 9 : 6, isLocked ? 3 : 1.9, YELLOW, isLocked ? 1 : 0.85);
      } else if (e.seenRed) {
        // Seen by the wrong side: a lock with a bar through it.
        const y = ey - 62;
        ring(ex, y, 5.6, 4.2, INK, 1);
        line(ex - 4, y - 4, ex + 4, y + 4, 4, INK, 1);
        ring(ex, y, 5.6, 2, RED, 1);
        line(ex - 4, y - 4, ex + 4, y + 4, 2, RED, 1);
      }
      if (e.windup > 0) {
        const done = 1 - e.windup / e.windupMax;
        const reach = e.kind === "enforcer" ? 210 : 280;
        for (const spread of e.kind === "enforcer" ? [-0.17, 0, 0.17] : [0]) {
          const a = e.aimAngle + spread;
          const [hx, hy] = castRay(ex, ey, a, reach, state.walls);
          const [mx, my] = [ex + Math.cos(a) * 18, ey + Math.sin(a) * 18];
          line(mx, my - CHEST, hx, hy - CHEST, 1.6 + done * 2.4, RED, 0.5 + done * 0.5, 0.18 + done * 0.5);
        }
        point(ex, ey - 24, RED, 13);
      }
      if (!calm && e.shootCd > e.cooled + 21) {
        const [mx, my] = [ex + Math.cos(e.facing) * 24, ey + Math.sin(e.facing) * 24 - CHEST];
        oval(mx, my, 13, 13, [1, 0.62, 0.32], 0.7, 0);
        oval(mx, my, 4.6, 4.6, [1, 0.94, 0.8], 1);
      }
    }

    const lock = state.aimLock?.kind;
    const tone = lock === "enemy" ? YELLOW : lock === "camera" ? BLUE : lock === "hostile-feed" ? RED : PALE;
    const [ax, ay] = [state.aimWorld[0], state.aimWorld[1] - CHEST];
    if (state.status === "playing") {
      const target = state.aimLock?.target;
      const far = target ? Math.hypot(target.x - px, target.y - py) - 10 : Math.min(120, Math.hypot(ax - px, ay + CHEST - py));
      const [c, s] = [Math.cos(p.aim), Math.sin(p.aim)];
      if (far > 30) dashed(px + c * 30, py + s * 30 - CHEST, px + c * far, py + s * far - CHEST, 5, 6, lock === "enemy" ? 2.4 : 1.5, tone, lock ? 0.8 : 0.32);
    }
    if (!calm && p.recoil >= 5) {
      const [mx, my] = [px + Math.cos(p.aim) * 31, py + Math.sin(p.aim) * 31 - CHEST];
      oval(mx, my, 15, 15, [1, 0.9, 0.5], 0.6, 0);
      oval(mx, my, 5, 5, [1, 0.98, 0.8], 0.95);
    }
    for (const b of state.bullets) {
      oval(b.x, b.y, 4, 2, INK, 0.5);
      line(b.x - b.vx * 2.6, b.y - b.vy * 2.6 - CHEST, b.x, b.y - CHEST, 5.6, RED, 0, 0.95);
      oval(b.x, b.y - CHEST, 4.2, 4.2, [1, 0.92, 0.78], 1);
    }
    for (const t of state.tracers) {
      const a = t.life / t.maxLife;
      line(t.ax, t.ay - CHEST, t.bx, t.by - CHEST, 3.4 * a + 1, t.tone === "yellow" ? YELLOW : t.tone === "blue" ? BLUE : RED, a);
    }

    if (state.status !== "playing") return;
    // The sight keeps its size however near the view is.
    const k = 1.25 * unit;
    if (p.fireCd > 0) {
      arc(ax, ay, 14 * k, 3 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.fireCd / FIRE_CD_MAX), tone, 0.95);
      if (p.fireBuffer > 0) oval(ax, ay, 3.4 * k, 3.4 * k, YELLOW, 0.95);
    } else if (lock === "enemy" || lock === "camera") {
      bracket(ax, ay, 12 * k, 12 * k, 5 * k, 2.6 * k, tone, 1);
      oval(ax, ay, 2.6 * k, 2.6 * k, tone, 1);
    } else if (lock === "hostile-feed") {
      for (const s of [-1, 1]) line(ax - 7 * k, ay - 7 * k * s, ax + 7 * k, ay + 7 * k * s, 2.6 * k, RED, 1);
    } else {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) line(ax + dx * 4 * k, ay + dy * 4 * k, ax + dx * 11 * k, ay + dy * 11 * k, 2.2 * k, PALE, 0.9);
    }
  }
}
