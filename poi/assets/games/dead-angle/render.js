import { WORLD_H, WORLD_W } from "./levels.js";
import { ENEMY_R, FIRE_CD_MAX, PLAYER_R, castRay } from "./sim.js";

const VISION_W = 640;
const VISION_H = 360;

const CONE_VS = `#version 300 es
precision mediump float;
in vec2 aPos;
uniform vec2 uWorld;
out vec2 vWorld;
void main() {
  vWorld = aPos;
  vec2 ndc = (aPos / uWorld) * 2.0 - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}`;

// Encodes: R = yellow beam, G = red beam, B = spotlight hotspot + side-edge intensity (no far-arc halo), A = 1
const CONE_FS = `#version 300 es
precision mediump float;
in vec2 vWorld;
uniform vec2 uOrigin;
uniform vec2 uDir;
uniform float uRange;
uniform float uHalfFov;
uniform vec2 uChannel;
uniform float uDim;
out vec4 outColor;
void main() {
  vec2 d = vWorld - uOrigin;
  float dist = length(d);
  float frac = clamp(dist / max(uRange, 1.0), 0.0, 1.0);
  // Natural optical falloff: bright warm lamp near camera, soft painterly fade at max range
  float radial = (1.0 - smoothstep(0.58, 1.0, frac)) * (0.64 + 0.42 * (1.0 - frac));
  vec2 nd = dist > 0.001 ? d / dist : uDir;
  float ang = acos(clamp(dot(nd, uDir), -1.0, 1.0));
  float edge = 1.0 - smoothstep(uHalfFov * 0.90, uHalfFov, ang);
  // Subtle optical beam-ray striations radiating from lens
  float rays = 0.94 + 0.06 * sin(ang * 26.0);
  float strength = clamp(radial * edge * rays * uDim, 0.0, 1.0);
  // Lamp hotspot + crisp angular edge (zero far-range ring)
  float sideRim = smoothstep(uHalfFov * 0.84, uHalfFov * 0.98, ang) * (1.0 - smoothstep(0.68, 0.98, frac));
  float hotspot = clamp(((1.0 - smoothstep(0.0, 0.46, frac)) * 0.85 + sideRim * 0.55) * edge * uDim, 0.0, 1.0);
  outColor = vec4(uChannel * strength, hotspot, 1.0);
}`;

const FLOOR_VS = `#version 300 es
precision mediump float;
in vec2 aPos;
uniform vec4 uXform;
out vec2 vWorld;
void main() {
  vWorld = aPos;
  gl_Position = vec4(aPos.x * uXform.x + uXform.z, aPos.y * uXform.y + uXform.w, 0.0, 1.0);
}`;

// Procedural painterly architectural surfaces revealed inside searchlight cones; monochrome blueprint outside.
const FLOOR_FS = `#version 300 es
precision highp float;
in vec2 vWorld;
uniform vec2 uWorld;
uniform sampler2D uVision;
uniform int uTheme;
uniform float uTime;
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
  vec2 uv = vec2(vWorld.x / uWorld.x, 1.0 - vWorld.y / uWorld.y);
  vec3 vis = texture(uVision, uv).rgb;
  float y = clamp(vis.r, 0.0, 1.0);
  float r = clamp(vis.g, 0.0, 1.0);
  float spot = clamp(vis.b, 0.0, 1.0);

  // Screen-space vision gradient detects crisp shadow/FOV edges without lighting up soft far-range fade
  vec2 px = vec2(1.5 / uWorld.x, 1.5 / uWorld.y);
  float yGrad = abs(texture(uVision, uv + vec2(px.x, 0.0)).r - texture(uVision, uv - vec2(px.x, 0.0)).r)
              + abs(texture(uVision, uv + vec2(0.0, px.y)).r - texture(uVision, uv - vec2(0.0, px.y)).r);
  float rGrad = abs(texture(uVision, uv + vec2(px.x, 0.0)).g - texture(uVision, uv - vec2(px.x, 0.0)).g)
              + abs(texture(uVision, uv + vec2(0.0, px.y)).g - texture(uVision, uv - vec2(0.0, px.y)).g);

  // Architectural blueprint in the dark (strictly monochrome, zero chroma)
  vec2 g40 = abs(fract(vWorld / 40.0 - 0.5) - 0.5) * 40.0;
  float line40 = 1.0 - smoothstep(0.45, 1.2, min(g40.x, g40.y));
  vec2 g160 = abs(fract(vWorld / 160.0 - 0.5) - 0.5) * 160.0;
  float line160 = 1.0 - smoothstep(0.6, 1.55, min(g160.x, g160.y));
  float crossTick = (1.0 - smoothstep(0.8, 1.6, g160.x)) * (1.0 - smoothstep(4.0, 6.0, g160.y))
                  + (1.0 - smoothstep(0.8, 1.6, g160.y)) * (1.0 - smoothstep(4.0, 6.0, g160.x));
  float grain = (noise2(vWorld * 0.16) - 0.5) * 0.015;
  vec2 edgeD = min(vWorld, uWorld - vWorld);
  float roomAO = smoothstep(18.0, 72.0, min(edgeD.x, edgeD.y));
  float lum = (0.044 + line40 * 0.022 + line160 * 0.030 + clamp(crossTick, 0.0, 1.0) * 0.055 + grain) * (0.76 + 0.24 * roomAO);
  vec3 mono = vec3(lum * 0.92, lum * 1.00, lum * 1.13);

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
    // Deep teal-slate architectural runner carpet in the west & central hall
    float runner = step(140.0, vWorld.y) * step(vWorld.y, 400.0) * step(110.0, vWorld.x) * step(vWorld.x, 380.0);
    float runnerEdge = runner * (1.0 - step(148.0, vWorld.y) * step(vWorld.y, 392.0) * step(118.0, vWorld.x) * step(vWorld.x, 372.0));
    float weave = noise2(vWorld * 0.45) * 0.08;
    albedo = mix(albedo, vec3(0.19, 0.28, 0.30) + weave, runner * 0.72);
    albedo = mix(albedo, vec3(0.76, 0.63, 0.32), runnerEdge * 0.85);
    albedo = mix(albedo, vec3(0.86, 0.73, 0.38), brass * 0.9);
    albedo = mix(albedo, vec3(0.16, 0.14, 0.12), seam * 0.55 * (1.0 - runner * 0.8));
    sheen = 0.24 + brass * 0.45 - runner * 0.16;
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
    float ripple = sin(vWorld.x * 0.15 + vWorld.y * 0.10 + uTime * 1.3) * 0.025 * puddle;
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

  // Subtle volumetric dust motes inside searchlight beam (static when calm)
  float dust = smoothstep(0.68, 0.94, noise2(vWorld * 0.045 + vec2(uTime * 0.42, -uTime * 0.22))) * 0.11;
  float scan = 0.975 + 0.025 * sin(vWorld.y * 2.4);

  // Searchlights sweeping over the painting: luminous warm tungsten-gold vs tense noir crimson
  vec3 yellowLit = albedo * vec3(1.24, 1.13, 0.82) * (0.52 + 0.64 * y) + vec3(0.36, 0.32, 0.12) * (spot * sheen + dust * y);
  vec3 redLit = albedo * vec3(1.22, 0.44, 0.39) * (0.50 + 0.62 * r) + vec3(0.30, 0.07, 0.06) * (spot * sheen + dust * r);
  yellowLit *= scan * (0.80 + 0.20 * roomAO);
  redLit *= scan * (0.80 + 0.20 * roomAO);

  // Strict vision masking: monochrome blueprint outside all cones
  float rMask = smoothstep(0.015, 0.14, r);
  float yMask = smoothstep(0.015, 0.14, y);
  vec3 col = mono;
  col = mix(col, redLit, rMask);
  col = mix(col, yellowLit, yMask);

  // Razor-sharp optical edge line ONLY along wall shadows and FOV edges (via gradient), never a fuzzy arc at max range
  float yEdge = clamp(yGrad * 2.4, 0.0, 1.0) * smoothstep(0.02, 0.18, y);
  float rEdge = clamp(rGrad * 2.4, 0.0, 1.0) * smoothstep(0.02, 0.18, r) * (1.0 - yMask);
  col += vec3(0.96, 0.92, 0.36) * yEdge * 0.42;
  col += vec3(1.00, 0.28, 0.22) * rEdge * 0.38;

  outColor = vec4(col, 1.0);
}`;

const PRIM_VS = `#version 300 es
precision mediump float;
in vec2 aPos;
in vec4 aCol;
uniform vec4 uXform;
out vec4 vCol;
out vec2 vWorld;
void main() {
  vCol = aCol;
  vWorld = aPos;
  gl_Position = vec4(aPos.x * uXform.x + uXform.z, aPos.y * uXform.y + uXform.w, 0.0, 1.0);
}`;

const PRIM_FS = `#version 300 es
precision mediump float;
in vec4 vCol;
in vec2 vWorld;
uniform vec2 uWorld;
uniform sampler2D uVision;
uniform int uMaskMode; // 0 = always visible, 1 = vision-masked enemy, 2 = vision-shaded architecture
out vec4 outColor;
void main() {
  if (uMaskMode == 0) {
    outColor = vCol;
    return;
  }
  vec2 uv = vec2(vWorld.x / uWorld.x, 1.0 - vWorld.y / uWorld.y);
  vec3 vis = texture(uVision, uv).rgb;
  float y = clamp(vis.r, 0.0, 1.0);
  float r = clamp(vis.g, 0.0, 1.0);
  if (uMaskMode == 1) {
    float seen = max(y, r);
    if (seen < 0.05) discard;
    vec3 tint = y > 0.05 ? vec3(1.08, 1.04, 0.90) : vec3(1.12, 0.84, 0.82);
    outColor = vec4(vCol.rgb * tint, vCol.a * smoothstep(0.05, 0.16, seen));
    return;
  }
  float lum = dot(vCol.rgb, vec3(0.299, 0.587, 0.114));
  vec3 mono = vec3(lum * 0.86, lum * 0.96, lum * 1.12);
  vec3 litY = vCol.rgb * vec3(1.48, 1.34, 0.96) + vec3(0.04, 0.036, 0.012);
  vec3 litR = vCol.rgb * vec3(1.38, 0.72, 0.68) + vec3(0.04, 0.01, 0.01);
  vec3 col = mix(mono, litR, smoothstep(0.06, 0.30, r));
  col = mix(col, litY, smoothstep(0.06, 0.30, y));
  outColor = vec4(col, vCol.a);
}`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || "shader compile error");
  }
  return sh;
}

function link(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || "program link error");
  }
  return p;
}

export function createRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error("WebGL2 is required for Dead Angle");

  const coneProg = link(gl, CONE_VS, CONE_FS);
  const floorProg = link(gl, FLOOR_VS, FLOOR_FS);
  const primProg = link(gl, PRIM_VS, PRIM_FS);

  const visionTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, visionTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, VISION_W, VISION_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const visionFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, visionFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, visionTex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const coneVao = gl.createVertexArray();
  const coneBuf = gl.createBuffer();
  gl.bindVertexArray(coneVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, coneBuf);
  const conePosLoc = gl.getAttribLocation(coneProg, "aPos");
  gl.enableVertexAttribArray(conePosLoc);
  gl.vertexAttribPointer(conePosLoc, 2, gl.FLOAT, false, 0, 0);

  const floorVao = gl.createVertexArray();
  const floorBuf = gl.createBuffer();
  gl.bindVertexArray(floorVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, floorBuf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, WORLD_W, 0, 0, WORLD_H, WORLD_W, 0, WORLD_W, WORLD_H, 0, WORLD_H]),
    gl.STATIC_DRAW,
  );
  const floorPosLoc = gl.getAttribLocation(floorProg, "aPos");
  gl.enableVertexAttribArray(floorPosLoc);
  gl.vertexAttribPointer(floorPosLoc, 2, gl.FLOAT, false, 0, 0);

  const MAX_VERTS = 32768;
  const vertData = new Float32Array(MAX_VERTS * 6);
  let vertCount = 0;
  // People are drawn this much larger than the circles they collide as, about their own middle.
  const FIGURE = 1.22;
  let figure = 1;
  let figureX = 0;
  let figureY = 0;

  const primVao = gl.createVertexArray();
  const primBuf = gl.createBuffer();
  gl.bindVertexArray(primVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, primBuf);
  gl.bufferData(gl.ARRAY_BUFFER, vertData.byteLength, gl.DYNAMIC_DRAW);
  const pPosLoc = gl.getAttribLocation(primProg, "aPos");
  const pColLoc = gl.getAttribLocation(primProg, "aCol");
  gl.enableVertexAttribArray(pPosLoc);
  gl.vertexAttribPointer(pPosLoc, 2, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(pColLoc);
  gl.vertexAttribPointer(pColLoc, 4, gl.FLOAT, false, 24, 8);
  gl.bindVertexArray(null);

  const uCone = {
    world: gl.getUniformLocation(coneProg, "uWorld"),
    origin: gl.getUniformLocation(coneProg, "uOrigin"),
    dir: gl.getUniformLocation(coneProg, "uDir"),
    range: gl.getUniformLocation(coneProg, "uRange"),
    halfFov: gl.getUniformLocation(coneProg, "uHalfFov"),
    channel: gl.getUniformLocation(coneProg, "uChannel"),
    dim: gl.getUniformLocation(coneProg, "uDim"),
  };
  const uFloor = {
    xform: gl.getUniformLocation(floorProg, "uXform"),
    world: gl.getUniformLocation(floorProg, "uWorld"),
    vision: gl.getUniformLocation(floorProg, "uVision"),
    theme: gl.getUniformLocation(floorProg, "uTheme"),
    time: gl.getUniformLocation(floorProg, "uTime"),
  };
  const uPrim = {
    xform: gl.getUniformLocation(primProg, "uXform"),
    world: gl.getUniformLocation(primProg, "uWorld"),
    vision: gl.getUniformLocation(primProg, "uVision"),
    maskMode: gl.getUniformLocation(primProg, "uMaskMode"),
  };

  let cssW = WORLD_W;
  let cssH = WORLD_H;
  let pixelW = WORLD_W;
  let pixelH = WORLD_H;
  let scale = 1;
  let offX = 0;
  let offY = 0;

  const pushVert = (x, y, r, g, b, a) => {
    if (vertCount >= MAX_VERTS) return;
    const o = vertCount * 6;
    vertData[o] = figureX + (x - figureX) * figure;
    vertData[o + 1] = figureY + (y - figureY) * figure;
    vertData[o + 2] = r;
    vertData[o + 3] = g;
    vertData[o + 4] = b;
    vertData[o + 5] = a;
    vertCount += 1;
  };

  const pushRect = (x, y, w, h, r, g, b, a) => {
    pushVert(x, y, r, g, b, a);
    pushVert(x + w, y, r, g, b, a);
    pushVert(x, y + h, r, g, b, a);
    pushVert(x + w, y, r, g, b, a);
    pushVert(x + w, y + h, r, g, b, a);
    pushVert(x, y + h, r, g, b, a);
  };

  const pushQuad = (ax, ay, bx, by, cx, cy, dx, dy, r, g, b, a) => {
    pushVert(ax, ay, r, g, b, a);
    pushVert(bx, by, r, g, b, a);
    pushVert(cx, cy, r, g, b, a);
    pushVert(ax, ay, r, g, b, a);
    pushVert(cx, cy, r, g, b, a);
    pushVert(dx, dy, r, g, b, a);
  };

  const pushRotRect = (cx, cy, lx, ly, w, h, ang, r, g, b, a) => {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const hw = w * 0.5;
    const hh = h * 0.5;
    const xf = (x, y) => [cx + x * c - y * s, cy + x * s + y * c];
    const [ax, ay] = xf(lx - hw, ly - hh);
    const [bx, by] = xf(lx + hw, ly - hh);
    const [cx2, cy2] = xf(lx + hw, ly + hh);
    const [dx, dy] = xf(lx - hw, ly + hh);
    pushQuad(ax, ay, bx, by, cx2, cy2, dx, dy, r, g, b, a);
  };

  const pushLine = (ax, ay, bx, by, thick, r, g, b, a) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l = Math.hypot(dx, dy);
    if (l < 0.001) return;
    const nx = (-dy / l) * (thick * 0.5);
    const ny = (dx / l) * (thick * 0.5);
    pushQuad(ax + nx, ay + ny, bx + nx, by + ny, bx - nx, by - ny, ax - nx, ay - ny, r, g, b, a);
  };

  const pushCircle = (cx, cy, rad, segs, r, g, b, a) => {
    for (let i = 0; i < segs; i += 1) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      pushVert(cx, cy, r, g, b, a);
      pushVert(cx + Math.cos(a0) * rad, cy + Math.sin(a0) * rad, r, g, b, a);
      pushVert(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad, r, g, b, a);
    }
  };

  const pushEllipse = (cx, cy, rx, ry, ang, segs, r, g, b, a) => {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    for (let i = 0; i < segs; i += 1) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const x0 = Math.cos(a0) * rx;
      const y0 = Math.sin(a0) * ry;
      const x1 = Math.cos(a1) * rx;
      const y1 = Math.sin(a1) * ry;
      pushVert(cx, cy, r, g, b, a);
      pushVert(cx + x0 * c - y0 * s, cy + x0 * s + y0 * c, r, g, b, a);
      pushVert(cx + x1 * c - y1 * s, cy + x1 * s + y1 * c, r, g, b, a);
    }
  };

  const pushRing = (cx, cy, rad, thick, segs, r, g, b, a) => {
    const r0 = Math.max(0, rad - thick * 0.5);
    const r1 = rad + thick * 0.5;
    for (let i = 0; i < segs; i += 1) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      pushQuad(
        cx + c0 * r0, cy + s0 * r0,
        cx + c1 * r0, cy + s1 * r0,
        cx + c1 * r1, cy + s1 * r1,
        cx + c0 * r1, cy + s0 * r1,
        r, g, b, a,
      );
    }
  };

  const pushArc = (cx, cy, rad, thick, startAng, endAng, segs, r, g, b, a) => {
    const r0 = Math.max(0, rad - thick * 0.5);
    const r1 = rad + thick * 0.5;
    for (let i = 0; i < segs; i += 1) {
      const a0 = startAng + ((endAng - startAng) * i) / segs;
      const a1 = startAng + ((endAng - startAng) * (i + 1)) / segs;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      pushQuad(
        cx + c0 * r0, cy + s0 * r0,
        cx + c1 * r0, cy + s1 * r0,
        cx + c1 * r1, cy + s1 * r1,
        cx + c0 * r1, cy + s0 * r1,
        r, g, b, a,
      );
    }
  };

  const pushBracket = (cx, cy, half, arm, thick, r, g, b, a) => {
    const l = cx - half;
    const ri = cx + half;
    const t = cy - half;
    const bo = cy + half;
    pushLine(l, t + arm, l, t, thick, r, g, b, a);
    pushLine(l, t, l + arm, t, thick, r, g, b, a);
    pushLine(ri - arm, t, ri, t, thick, r, g, b, a);
    pushLine(ri, t, ri, t + arm, thick, r, g, b, a);
    pushLine(ri, bo - arm, ri, bo, thick, r, g, b, a);
    pushLine(ri, bo, ri - arm, bo, thick, r, g, b, a);
    pushLine(l + arm, bo, l, bo, thick, r, g, b, a);
    pushLine(l, bo, l, bo - arm, thick, r, g, b, a);
  };

  const pushDashed = (ax, ay, bx, by, dash, gap, thick, r, g, b, a) => {
    const dx = bx - ax;
    const dy = by - ay;
    const total = Math.hypot(dx, dy);
    if (total < 1) return;
    const ux = dx / total;
    const uy = dy / total;
    for (let d = 0; d < total; d += dash + gap) {
      const end = Math.min(total, d + dash);
      pushLine(ax + ux * d, ay + uy * d, ax + ux * end, ay + uy * end, thick, r, g, b, a);
    }
  };

  const flush = (xform, maskMode) => {
    if (!vertCount) return;
    gl.useProgram(primProg);
    gl.uniform4fv(uPrim.xform, xform);
    gl.uniform2f(uPrim.world, WORLD_W, WORLD_H);
    gl.uniform1i(uPrim.vision, 0);
    gl.uniform1i(uPrim.maskMode, maskMode);
    gl.bindVertexArray(primVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, primBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertData.subarray(0, vertCount * 6));
    gl.drawArrays(gl.TRIANGLES, 0, vertCount);
    vertCount = 0;
  };

  const scaleAbout = (x, y, by) => {
    figureX = x;
    figureY = y;
    figure = by;
  };

  // Distinct high-contrast top-down human silhouettes, with a pale rim that holds them off a floor of any colour
  const drawEnemyFigure = (e, ex, ey) => {
    const ang = e.facing;
    const sway = Math.sin(e.stride) * 1.5;
    const [rimX, rimY] = e.kind === "enforcer" ? [14.4, 22.4] : e.kind === "tech" ? [10.9, 16.1] : [11.9, 17.7];
    pushCircle(ex + 2, ey + 4, rimY, 14, 0.02, 0.03, 0.04, 0.62);
    pushEllipse(ex, ey, rimX, rimY, ang, 18, 1.0, 0.94, 0.86, 1);

    if (e.kind === "enforcer") {
      // Heavy Enforcer: massive armored shoulders, bright amber pauldrons, gloved hands on heavy pump shotgun
      pushEllipse(ex, ey, 12.5, 20.5, ang, 14, 0.22, 0.12, 0.11, 1);
      pushRotRect(ex, ey, -2, -15 + sway * 0.5, 12, 8, ang, 0.96, 0.44, 0.22, 1);
      pushRotRect(ex, ey, -2, 15 - sway * 0.5, 12, 8, ang, 0.96, 0.44, 0.22, 1);
      pushRotRect(ex, ey, -1, 0, 13, 22, ang, 0.68, 0.24, 0.18, 1);
      // Two-handed heavy shotgun
      pushRotRect(ex, ey, 9, -6, 9, 4.5, ang, 0.28, 0.20, 0.18, 1);
      pushRotRect(ex, ey, 12, 5, 17, 5.2, ang, 0.14, 0.16, 0.18, 1);
      pushRotRect(ex, ey, 21, 5, 9, 3.4, ang, 0.80, 0.74, 0.64, 1);
      // Heavy helmet + amber ballistic visor
      pushCircle(ex, ey, 8.6, 12, 0.14, 0.15, 0.18, 1);
      pushRotRect(ex, ey, 5.8, 0, 4.0, 9.6, ang, 1.0, 0.78, 0.26, 1);
    } else if (e.kind === "tech") {
      // Relay Tech: slim coat + unmistakable glowing cyan relay backpack + twin stub antennas + tablet
      pushRotRect(ex, ey, -10.5, 0, 9, 17, ang, 0.30, 0.74, 1.0, 1);
      pushRotRect(ex, ey, -15, -5.5, 6, 2.0, ang, 0.86, 0.96, 1.0, 1);
      pushRotRect(ex, ey, -15, 5.5, 6, 2.0, ang, 0.86, 0.96, 1.0, 1);
      pushEllipse(ex, ey, 9.0, 14.2, ang, 14, 0.20, 0.34, 0.46, 1);
      pushRotRect(ex, ey, 1, -11.5 + sway, 7, 5.2, ang, 0.46, 0.82, 1.0, 1);
      pushRotRect(ex, ey, 1, 11.5 - sway, 7, 5.2, ang, 0.46, 0.82, 1.0, 1);
      pushRotRect(ex, ey, 12, 0, 7.2, 10.5, ang, 0.14, 0.18, 0.24, 1);
      pushRotRect(ex, ey, 12.5, 0, 4.4, 7.4, ang, 0.54, 0.92, 1.0, 1);
      // Head + headset band
      pushCircle(ex + Math.cos(ang) * 2.2, ey + Math.sin(ang) * 2.2, 5.8, 12, 0.86, 0.72, 0.60, 1);
      pushCircle(ex - Math.cos(ang) * 0.8, ey - Math.sin(ang) * 0.8, 6.2, 12, 0.16, 0.19, 0.24, 1);
      pushRotRect(ex, ey, 0.5, 0, 2.6, 11, ang, 0.84, 0.92, 0.98, 0.92);
    } else {
      // Security Guard: crisp crimson shoulder flashes over dark coat, extended arms & sidearm, peaked cap
      pushEllipse(ex, ey, 10.0, 15.8, ang, 14, 0.15, 0.17, 0.24, 1);
      pushRotRect(ex, ey, 0, -12.2 + sway, 9, 5.8, ang, 0.96, 0.34, 0.28, 1);
      pushRotRect(ex, ey, 0, 12.2 - sway, 9, 5.8, ang, 0.96, 0.34, 0.28, 1);
      pushRotRect(ex, ey, 9.5, 5, 11, 4.6, ang, 0.26, 0.18, 0.18, 1);
      pushCircle(ex + Math.cos(ang) * 13.5 - Math.sin(ang) * 5, ey + Math.sin(ang) * 13.5 + Math.cos(ang) * 5, 2.4, 8, 0.88, 0.74, 0.60, 1);
      pushRotRect(ex, ey, 18, 5, 9.5, 3.0, ang, 0.92, 0.88, 0.84, 1);
      // Head + peaked security cap
      pushCircle(ex + Math.cos(ang) * 2.0, ey + Math.sin(ang) * 2.0, 5.6, 12, 0.88, 0.74, 0.60, 1);
      pushCircle(ex - Math.cos(ang) * 0.5, ey - Math.sin(ang) * 0.5, 6.4, 12, 0.13, 0.14, 0.18, 1);
      pushRotRect(ex, ey, 6.0, 0, 4.2, 8.2, ang, 0.22, 0.24, 0.28, 1);
    }
  };

  const drawDownedFigure = (e) => {
    const ang = e.facing;
    pushEllipse(e.x, e.y, 12, 7.5, ang + 0.5, 10, 0.28, 0.27, 0.29, 0.82);
    pushCircle(e.x + Math.cos(ang) * 6.5, e.y + Math.sin(ang) * 6.5, 4.8, 8, 0.15, 0.16, 0.19, 0.88);
    pushLine(e.x - 4.5, e.y, e.x + 4.5, e.y, 2.2, 0.96, 0.92, 0.28, 0.9);
    pushLine(e.x, e.y - 4.5, e.x, e.y + 4.5, 2.2, 0.96, 0.92, 0.28, 0.9);
  };

  // Operative: tailored light-slate trenchcoat shoulders, natural brow & hand, suppressed sidearm
  const drawOperative = (p, px, py, invulnDim) => {
    const a = invulnDim ? 0.52 : 1.0;
    const ang = p.aim;
    const recoilOff = p.recoil * 0.7;
    const sway = Math.sin(p.stride) * 1.5;

    pushCircle(px + 2, py + 4, PLAYER_R + 2, 16, 0.02, 0.03, 0.05, 0.55);
    pushRing(px, py, PLAYER_R + 6.0, 1.8, 22, 0.44, 0.78, 1.0, 0.82 * a);

    // Tailored steel-slate trenchcoat shoulders & dark suit lapels
    pushEllipse(px, py, 9.6, 15.8, ang, 16, 0.74, 0.80, 0.87, a);
    pushRotRect(px, py, -1.5, -12.0 + sway, 9, 5.4, ang, 0.86, 0.90, 0.95, a);
    pushRotRect(px, py, -1.5, 12.0 - sway, 9, 5.4, ang, 0.86, 0.90, 0.95, a);
    pushRotRect(px, py, 3.0, 0, 7.0, 9.0, ang, 0.14, 0.18, 0.24, a);
    // Support left arm + extended firing right sleeve, hand, and long suppressed pistol
    pushRotRect(px, py, 6.5, -7.5 + sway * 0.4, 8, 4.2, ang, 0.68, 0.75, 0.82, a);
    pushRotRect(px, py, 10 - recoilOff, 5.8, 10.5, 4.6, ang, 0.76, 0.82, 0.88, a);
    const hx = px + Math.cos(ang) * (14 - recoilOff) - Math.sin(ang) * 5.8;
    const hy = py + Math.sin(ang) * (14 - recoilOff) + Math.cos(ang) * 5.8;
    pushCircle(hx, hy, 2.6, 8, 0.90, 0.76, 0.63, a);
    pushRotRect(px, py, 19.5 - recoilOff, 5.8, 12.5, 3.0, ang, 0.95, 0.92, 0.28, a);
    // Head: natural brow peeking forward + sleek dark hair crown
    pushCircle(px + Math.cos(ang) * 2.2, py + Math.sin(ang) * 2.2, 5.8, 12, 0.90, 0.76, 0.63, a);
    pushCircle(px - Math.cos(ang) * 1.0, py - Math.sin(ang) * 1.0, 6.4, 14, 0.14, 0.17, 0.22, a);
  };

  return {
    resize(width, height, ratio) {
      cssW = Math.max(1, width);
      cssH = Math.max(1, height);
      pixelW = Math.max(1, Math.round(cssW * ratio));
      pixelH = Math.max(1, Math.round(cssH * ratio));
      canvas.width = pixelW;
      canvas.height = pixelH;
      scale = Math.min(cssW / WORLD_W, cssH / WORLD_H);
      offX = (cssW - WORLD_W * scale) * 0.5;
      offY = (cssH - WORLD_H * scale) * 0.5;
    },
    screenToWorld(sx, sy) {
      return [(sx - offX) / scale, (sy - offY) / scale];
    },
    worldToScreen(wx, wy) {
      return [wx * scale + offX, wy * scale + offY];
    },
    draw(state, between, calm) {
      let sx = 0;
      let sy = 0;
      if (!calm && state.shake > 0.1) {
        sx = Math.sin(state.step * 2.7) * state.shake;
        sy = Math.cos(state.step * 3.3) * state.shake;
      }

      // Pass 1: Render exact camera searchlight polygons into Vision FBO
      gl.bindFramebuffer(gl.FRAMEBUFFER, visionFbo);
      gl.viewport(0, 0, VISION_W, VISION_H);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(coneProg);
      gl.uniform2f(uCone.world, WORLD_W, WORLD_H);
      gl.bindVertexArray(coneVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, coneBuf);

      for (let i = 0; i < state.cameras.length; i += 1) {
        const cam = state.cameras[i];
        if (!cam.poly || cam.poly.length < 6) continue;
        const dim = cam.brownoutWarn > 0 ? 1 - cam.brownoutWarn * 0.62 : 1.0;
        gl.uniform2f(uCone.origin, cam.x, cam.y);
        gl.uniform2f(uCone.dir, Math.cos(cam.angle), Math.sin(cam.angle));
        gl.uniform1f(uCone.range, cam.range);
        gl.uniform1f(uCone.halfFov, cam.fov * 0.5);
        gl.uniform2f(uCone.channel, cam.side === "yellow" ? 1 : 0, cam.side === "red" ? 1 : 0);
        gl.uniform1f(uCone.dim, dim);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cam.poly), gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLE_FAN, 0, cam.poly.length / 2);
      }

      // Pass 2: Painterly Floor + Blueprint/Searchlight Lighting
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, pixelW, pixelH);
      gl.clearColor(0.024, 0.033, 0.048, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      const ndcScaleX = (scale / cssW) * 2;
      const ndcScaleY = (-scale / cssH) * 2;
      const ndcOffX = ((offX + sx * scale) / cssW) * 2 - 1;
      const ndcOffY = 1 - ((offY + sy * scale) / cssH) * 2;
      const xform = new Float32Array([ndcScaleX, ndcScaleY, ndcOffX, ndcOffY]);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, visionTex);

      gl.useProgram(floorProg);
      gl.uniform4fv(uFloor.xform, xform);
      gl.uniform2f(uFloor.world, WORLD_W, WORLD_H);
      gl.uniform1i(uFloor.vision, 0);
      gl.uniform1i(uFloor.theme, state.level.theme ?? 0);
      gl.uniform1f(uFloor.time, calm ? 0 : state.step / 60);
      gl.bindVertexArray(floorVao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Pass 3a: Wall contact shadows + orthogonal floor conduits
      for (let i = 4; i < state.walls.length; i += 1) {
        const [wx, wy, ww, wh] = state.walls[i];
        pushRect(wx + 6, wy + 10, ww, wh + 6, 0.02, 0.03, 0.045, 0.48);
        pushRect(wx - 2, wy + wh - 2, ww + 6, 12, 0.02, 0.03, 0.045, 0.36);
      }

      for (let i = 0; i < state.cameras.length; i += 1) {
        const cam = state.cameras[i];
        if (!cam.junction) continue;
        const j = state.junctions.find((item) => item.id === cam.junction);
        if (!j) continue;
        const isY = cam.side === "yellow";
        const cr = isY ? 0.95 : 0.96;
        const cg = isY ? 0.91 : 0.30;
        const cb = isY ? 0.26 : 0.26;
        const elbowX = cam.x;
        const elbowY = j.y;
        pushDashed(j.x, j.y, elbowX, elbowY, 9, 7, 1.8, cr, cg, cb, 0.32);
        pushDashed(elbowX, elbowY, cam.x, cam.y, 9, 7, 1.8, cr, cg, cb, 0.32);
        pushCircle(elbowX, elbowY, 2.8, 8, cr, cg, cb, 0.44);
      }
      flush(xform, 0);

      // Pass 3b: Multi-layered 2.5D Architectural Walls with theme-specific craft (Vision-shaded maskMode = 2)
      const theme = state.level.theme ?? 0;
      const wallBase =
        theme === 0 ? [0.24, 0.21, 0.18] :
        theme === 1 ? [0.17, 0.21, 0.24] :
        theme === 2 ? [0.21, 0.20, 0.18] :
        theme === 3 ? [0.15, 0.19, 0.24] :
        [0.27, 0.18, 0.13];
      const wallTop = [wallBase[0] * 1.38, wallBase[1] * 1.38, wallBase[2] * 1.38];
      const wallTrim = [wallBase[0] * 2.15, wallBase[1] * 2.15, wallBase[2] * 2.15];
      const lift = 12;

      for (let i = 0; i < state.walls.length; i += 1) {
        const [wx, wy, ww, wh] = state.walls[i];
        const ty = wy - lift * 0.45;
        pushRect(wx, wy + wh - 2, ww, lift, wallBase[0] * 0.50, wallBase[1] * 0.50, wallBase[2] * 0.54, 1);
        if (i >= 4 && ww >= 46) {
          for (let rx = wx + 20; rx < wx + ww - 8; rx += 22) {
            pushLine(rx, wy + wh - 1, rx, wy + wh + lift - 3, 1.2, wallBase[0] * 0.28, wallBase[1] * 0.28, wallBase[2] * 0.32, 0.85);
          }
        }
        pushRect(wx, ty, ww, wh, wallTop[0], wallTop[1], wallTop[2], 1);
        if (i >= 4 && ww > 20 && wh > 20) {
          pushRect(wx + 5, ty + 5, ww - 10, wh - 10, wallBase[0] * 0.94, wallBase[1] * 0.94, wallBase[2] * 0.96, 1);
          if (theme === 0 && ww >= 56 && wh >= 56) {
            // Marble column brass cap inlay
            pushRect(wx + 12, ty + 12, ww - 24, wh - 24, 0.32, 0.29, 0.24, 1);
            pushLine(wx + 12, ty + 12, wx + ww - 12, ty + 12, 1.6, 0.78, 0.65, 0.34, 0.85);
            pushLine(wx + 12, ty + wh - 12, wx + ww - 12, ty + wh - 12, 1.6, 0.78, 0.65, 0.34, 0.85);
          } else if (theme === 1 && ww >= 70 && wh <= 60) {
            // Courtyard planter box foliage strip
            pushRect(wx + 8, ty + 8, ww - 16, wh - 16, 0.16, 0.29, 0.21, 1);
            pushCircle(wx + 24, ty + wh * 0.5, 9, 8, 0.22, 0.38, 0.25, 0.9);
            pushCircle(wx + ww - 24, ty + wh * 0.5, 10, 8, 0.18, 0.34, 0.22, 0.9);
          } else if (theme === 2 && ww >= 80 && wh <= 60) {
            // Freight crate cross slats
            pushLine(wx + 8, ty + 8, wx + ww - 8, ty + wh - 8, 2.2, 0.42, 0.36, 0.24, 0.75);
            pushLine(wx + ww - 8, ty + 8, wx + 8, ty + wh - 8, 2.2, 0.42, 0.36, 0.24, 0.75);
          } else if (theme === 3 && wh > ww * 1.8) {
            // Server rack bay lights
            for (let ly = ty + 16; ly < ty + wh - 14; ly += 22) {
              pushRect(wx + ww * 0.5 - 6, ly, 12, 3.2, 0.26, 0.62, 0.84, 0.85);
            }
          } else if (theme === 4 && (ww > 100 || wh > 100)) {
            // Archive walnut shelf bays with gilded trim lines
            pushLine(wx + 8, ty + wh * 0.5, wx + ww - 8, ty + wh * 0.5, 1.8, 0.68, 0.54, 0.28, 0.7);
          }
        }
        pushLine(wx, ty, wx + ww, ty, 2.0, wallTrim[0], wallTrim[1], wallTrim[2], 1);
        pushLine(wx, ty, wx, ty + wh, 1.8, wallTrim[0] * 0.88, wallTrim[1] * 0.88, wallTrim[2] * 0.88, 1);
        pushLine(wx, ty + wh, wx + ww, ty + wh, 1.6, wallBase[0] * 0.45, wallBase[1] * 0.45, wallBase[2] * 0.5, 1);
        pushLine(wx + ww, ty, wx + ww, ty + wh, 1.6, wallBase[0] * 0.55, wallBase[1] * 0.55, wallBase[2] * 0.6, 1);
      }
      flush(xform, 2);

      // Pass 3c: Enemies (STRICTLY VISION-MASKED!)
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.alive) {
          drawDownedFigure(e);
          continue;
        }
        const ex = e.prevX + (e.x - e.prevX) * between;
        const ey = e.prevY + (e.y - e.prevY) * between;
        scaleAbout(ex, ey, FIGURE);
        drawEnemyFigure(e, ex, ey);
        scaleAbout(0, 0, 1);
      }
      flush(xform, 1);

      // Whoever is taking aim is seen, wherever they stand
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.alive || e.windup <= 0 || e.seenYellow || e.seenRed) continue;
        scaleAbout(e.x, e.y, FIGURE);
        drawEnemyFigure(e, e.x, e.y);
        scaleAbout(0, 0, 1);
      }

      // Pass 3d: Always-visible tactical layer
      for (let i = 0; i < state.rings.length; i += 1) {
        const ring = state.rings[i];
        const frac = ring.life / ring.maxLife;
        const alpha = frac * (ring.tone === "foot" ? 0.82 : 0.78);
        let col = [0.78, 0.85, 0.92];
        if (ring.tone === "yellow") col = [0.95, 0.91, 0.26];
        else if (ring.tone === "red") col = [1.0, 0.32, 0.28];
        else if (ring.tone === "blue") col = [0.36, 0.72, 1.0];
        pushRing(ring.x, ring.y, ring.r, ring.tone === "foot" ? 2.3 : 2.4, 24, col[0], col[1], col[2], alpha);
        if (ring.tone === "foot" && frac > 0.48) {
          pushCircle(ring.x, ring.y, 3.0, 8, col[0], col[1], col[2], (frac - 0.48) * 1.45);
        }
      }

      // Junction Breaker Boxes
      for (let i = 0; i < state.junctions.length; i += 1) {
        const j = state.junctions[i];
        const hasRed = state.cameras.some((c) => c.junction === j.id && c.side === "red");
        const col = hasRed ? [1.0, 0.31, 0.26] : [0.95, 0.91, 0.25];
        const near = state.nearbyInteract && state.nearbyInteract.target === j;
        if (near) pushRing(j.x, j.y, 25, 2.0, 20, col[0], col[1], col[2], 0.75);
        pushRect(j.x - 14, j.y - 13, 28, 26, 0.09, 0.11, 0.14, 1);
        pushRect(j.x - 11, j.y - 10, 22, 20, 0.17, 0.20, 0.24, 1);
        pushBracket(j.x, j.y, 16, 6, 2.2, col[0], col[1], col[2], 0.95);
        pushRect(j.x - 7, j.y - 6, 14, 4, col[0], col[1], col[2], 0.95);
        pushRect(j.x - 7, j.y + 1, 8, 4, 0.28, 0.33, 0.38, 1);
        pushCircle(j.x + 5, j.y + 3, 2.5, 8, col[0], col[1], col[2], 1);
      }

      // Payphone Booths
      for (let i = 0; i < state.phones.length; i += 1) {
        const ph = state.phones[i];
        const ready = ph.cd <= 0;
        const near = state.nearbyInteract && state.nearbyInteract.target === ph;
        const col = ready ? [0.36, 0.74, 1.0] : [0.38, 0.46, 0.54];
        if (near) pushRing(ph.x, ph.y, 25, 2.0, 20, 0.36, 0.74, 1.0, 0.78);
        pushRect(ph.x - 11, ph.y - 15, 22, 30, 0.09, 0.17, 0.27, 1);
        pushRect(ph.x - 8, ph.y - 12, 16, 5, col[0], col[1], col[2], 0.95);
        pushRect(ph.x - 5, ph.y - 4, 11, 14, 0.68, 0.76, 0.84, 0.92);
        pushRect(ph.x - 2, ph.y + 2, 5, 5, 0.10, 0.14, 0.20, 1);
        pushLine(ph.x - 8, ph.y - 5, ph.x - 8, ph.y + 9, 3.8, 0.06, 0.09, 0.13, 1);
        pushCircle(ph.x - 7, ph.y - 5, 3.4, 8, col[0], col[1], col[2], 1);
        pushCircle(ph.x - 7, ph.y + 9, 3.4, 8, col[0], col[1], col[2], 1);
        pushBracket(ph.x, ph.y, 18, 5, 1.8, col[0], col[1], col[2], 0.88);
      }

      // Espresso Machines
      for (let i = 0; i < state.props.length; i += 1) {
        const pr = state.props[i];
        if (pr.broken) {
          pushEllipse(pr.x + 2, pr.y + 3, 15, 10, 0.3, 12, 0.22, 0.12, 0.07, 0.85);
          pushRotRect(pr.x, pr.y, 0, 0, 18, 12, 0.25, 0.50, 0.30, 0.18, 1);
          pushLine(pr.x - 7, pr.y - 6, pr.x + 7, pr.y + 6, 2, 0.85, 0.58, 0.34, 0.75);
          pushLine(pr.x + 7, pr.y - 6, pr.x - 7, pr.y + 6, 2, 0.85, 0.58, 0.34, 0.75);
        } else {
          pushRect(pr.x - 14, pr.y - 10, 28, 20, 0.20, 0.13, 0.09, 1);
          pushRect(pr.x - 11, pr.y - 8, 22, 11, 0.80, 0.50, 0.24, 1);
          pushRect(pr.x - 9, pr.y - 6, 18, 4, 0.96, 0.74, 0.46, 0.92);
          pushRect(pr.x - 10, pr.y + 3, 20, 5, 0.64, 0.68, 0.72, 1);
          pushCircle(pr.x - 4.5, pr.y + 5.5, 2.5, 8, 0.97, 0.97, 0.95, 1);
          pushCircle(pr.x + 4.5, pr.y + 5.5, 2.5, 8, 0.97, 0.97, 0.95, 1);
          const drift = calm ? 0 : Math.sin(state.step * 0.05) * 2.2;
          pushCircle(pr.x - 3 + drift * 0.5, pr.y - 13, 3.0, 8, 0.92, 0.90, 0.86, 0.25);
          pushCircle(pr.x + 4 - drift * 0.5, pr.y - 16, 2.4, 8, 0.92, 0.90, 0.86, 0.19);
        }
      }

      // Security Camera Housings
      for (let i = 0; i < state.cameras.length; i += 1) {
        const cam = state.cameras[i];
        const disabled = cam.blind > 0 || cam.brownout;
        const col = disabled ? [0.36, 0.42, 0.48] : cam.side === "yellow" ? [0.96, 0.92, 0.28] : [1.0, 0.29, 0.25];
        pushCircle(cam.x, cam.y, 7.5, 12, 0.10, 0.13, 0.17, 1);
        pushRing(cam.x, cam.y, 8, 1.8, 12, col[0], col[1], col[2], disabled ? 0.5 : 0.88);
        pushRotRect(cam.x, cam.y, 5, 0, 15, 9, cam.angle, 0.17, 0.21, 0.26, 1);
        pushRotRect(cam.x, cam.y, 12.5, 0, 4.5, 10.5, cam.angle, 0.09, 0.11, 0.14, 1);
        if (!disabled) {
          const lx = cam.x + Math.cos(cam.angle) * 14.5;
          const ly = cam.y + Math.sin(cam.angle) * 14.5;
          const dim = cam.brownoutWarn > 0 ? 1 - cam.brownoutWarn * 0.55 : 1;
          pushCircle(lx, ly, 3.2, 10, col[0], col[1], col[2], dim);
          pushCircle(lx, ly, 6.4, 12, col[0], col[1], col[2], 0.22 * dim);
        }
        if (cam.brownoutWarn > 0) {
          const rem = 1 - cam.brownoutWarn;
          pushArc(cam.x, cam.y, 16, 2.8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * rem, 18, 1.0, 0.72, 0.22, 0.92);
        }
        if (cam.blind > 0) {
          const frac = cam.blind / 210;
          pushArc(cam.x, cam.y, 15, 2.4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac, 16, 0.36, 0.70, 1.0, 0.92);
        }
      }

      // Enemy predictive brackets & firing telegraphs
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.alive) continue;
        const ex = e.prevX + (e.x - e.prevX) * between;
        const ey = e.prevY + (e.y - e.prevY) * between;

        if (e.seenYellow) {
          pushDashed(ex, ey, ex + e.vx * 36, ey + e.vy * 36, 5, 4, 1.8, 0.96, 0.92, 0.28, 0.78);
          const locked = state.aimLock && state.aimLock.kind === "enemy" && state.aimLock.target === e;
          pushBracket(ex, ey, locked ? 24 : 21, locked ? 8 : 6, locked ? 2.8 : 2.0, 0.96, 0.92, 0.28, 1);
        } else if (e.seenRed) {
          const r = 22;
          pushLine(ex, ey - r, ex + r * 0.9, ey + r * 0.75, 1.8, 1.0, 0.30, 0.25, 0.88);
          pushLine(ex + r * 0.9, ey + r * 0.75, ex - r * 0.9, ey + r * 0.75, 1.8, 1.0, 0.30, 0.25, 0.88);
          pushLine(ex - r * 0.9, ey + r * 0.75, ex, ey - r, 1.8, 1.0, 0.30, 0.25, 0.88);
        }

        if (e.repairing > 0) {
          const pct = e.repairing / 58;
          pushArc(ex, ey, 24, 2.8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct, 18, 1.0, 0.30, 0.26, 0.92);
        }

        if (e.windup > 0) {
          const pct = 1 - e.windup / e.windupMax;
          const len = e.kind === "enforcer" ? 210 : 280;
          const spreads = e.kind === "enforcer" ? [-0.17, 0, 0.17] : [0];
          for (let s = 0; s < spreads.length; s += 1) {
            const a = e.aimAngle + spreads[s];
            const [hx, hy] = castRay(ex, ey, a, len, state.walls);
            pushLine(ex, ey, hx, hy, 1.4 + pct * 2.2, 1.0, 0.30, 0.24, 0.36 + pct * 0.56);
          }
        }
      }

      if (state.aimLock && state.aimLock.kind === "camera") {
        const cam = state.aimLock.target;
        pushBracket(cam.x, cam.y, 18, 6, 2.5, 0.36, 0.72, 1.0, 1);
      }

      // Operative (ALWAYS VISIBLE)
      const p = state.player;
      const px = p.prevX + (p.x - p.prevX) * between;
      const py = p.prevY + (p.y - p.prevY) * between;
      const lockCol =
        state.aimLock && state.aimLock.kind === "enemy"
          ? [0.96, 0.92, 0.28]
          : state.aimLock && state.aimLock.kind === "camera"
            ? [0.36, 0.74, 1.0]
            : state.aimLock && state.aimLock.kind === "hostile-feed"
              ? [1.0, 0.32, 0.28]
              : [0.58, 0.67, 0.76];

      const aimLen = state.aimLock && state.aimLock.target
        ? Math.hypot(state.aimLock.target.x - px, state.aimLock.target.y - py)
        : Math.min(130, Math.hypot(state.aimWorld[0] - px, state.aimWorld[1] - py));
      pushDashed(
        px, py,
        px + Math.cos(p.aim) * aimLen, py + Math.sin(p.aim) * aimLen,
        6, 6, state.aimLock && state.aimLock.kind === "enemy" ? 2.2 : 1.3,
        lockCol[0], lockCol[1], lockCol[2], state.aimLock ? 0.78 : 0.30,
      );

      if (p.dash > 0) {
        pushCircle(px - p.dashDx * 16, py - p.dashDy * 16, PLAYER_R, 14, 0.40, 0.76, 1.0, 0.38);
        pushCircle(px - p.dashDx * 28, py - p.dashDy * 28, PLAYER_R * 0.8, 12, 0.40, 0.76, 1.0, 0.18);
      }
      scaleAbout(px, py, FIGURE);
      drawOperative(p, px, py, p.invuln > 0 && (calm || state.step % 6 < 3));
      scaleAbout(0, 0, 1);

      if (!calm && p.recoil >= 5) {
        const mx = px + Math.cos(p.aim) * 32;
        const my = py + Math.sin(p.aim) * 32;
        pushCircle(mx, my, 5.2, 8, 1.0, 0.96, 0.56, 0.88);
      }

      if (p.dashCd > 0) {
        const ready = 1 - p.dashCd / 32;
        pushArc(px, py, PLAYER_R + 10, 2.0, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ready, 16, 0.40, 0.76, 1.0, 0.74);
      }

      if (p.redLock > 0.02) {
        const lockR = PLAYER_R + 6 + (1 - p.redLock) * 26;
        pushRing(px, py, lockR, 2.6, 22, 1.0, 0.26, 0.22, 0.45 + p.redLock * 0.55);
      }

      // Tactical Aim Reticle + Chamber Cycle Arc
      const ax = state.aimWorld[0];
      const ay = state.aimWorld[1];
      if (p.fireCd > 0) {
        const ready = 1 - p.fireCd / FIRE_CD_MAX;
        pushArc(ax, ay, 13, 2.2, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ready, 16, lockCol[0], lockCol[1], lockCol[2], 0.94);
        if (p.fireBuffer > 0) pushCircle(ax, ay, 3.0, 8, 0.96, 0.92, 0.28, 0.92);
      } else if (state.aimLock && (state.aimLock.kind === "enemy" || state.aimLock.kind === "camera")) {
        pushBracket(ax, ay, 11, 4.5, 2.2, lockCol[0], lockCol[1], lockCol[2], 0.96);
        pushCircle(ax, ay, 2.2, 8, lockCol[0], lockCol[1], lockCol[2], 1);
      } else if (state.aimLock && state.aimLock.kind === "hostile-feed") {
        pushLine(ax - 6, ay - 6, ax + 6, ay + 6, 2.0, 1.0, 0.32, 0.28, 0.92);
        pushLine(ax + 6, ay - 6, ax - 6, ay + 6, 2.0, 1.0, 0.32, 0.28, 0.92);
      } else {
        pushLine(ax - 8, ay, ax - 3, ay, 1.6, 0.80, 0.87, 0.94, 0.74);
        pushLine(ax + 3, ay, ax + 8, ay, 1.6, 0.80, 0.87, 0.94, 0.74);
        pushLine(ax, ay - 8, ax, ay - 3, 1.6, 0.80, 0.87, 0.94, 0.74);
        pushLine(ax, ay + 3, ax, ay + 8, 1.6, 0.80, 0.87, 0.94, 0.74);
      }

      // Enemy bullets
      for (let i = 0; i < state.bullets.length; i += 1) {
        const b = state.bullets[i];
        pushLine(b.x - b.vx * 1.5, b.y - b.vy * 1.5, b.x, b.y, 4.4, 1.0, 0.36, 0.26, 0.95);
        pushCircle(b.x, b.y, 3.6, 8, 1.0, 0.90, 0.74, 1);
      }

      // Player shot tracers
      for (let i = 0; i < state.tracers.length; i += 1) {
        const tr = state.tracers[i];
        const a = tr.life / tr.maxLife;
        const col = tr.tone === "yellow" ? [0.96, 0.92, 0.28] : tr.tone === "blue" ? [0.36, 0.74, 1.0] : [1.0, 0.35, 0.30];
        pushLine(tr.ax, tr.ay, tr.bx, tr.by, 3.4 * a + 1.0, col[0], col[1], col[2], a);
      }

      flush(xform, 0);
    },
    destroy() {
      gl.deleteBuffer(coneBuf);
      gl.deleteBuffer(floorBuf);
      gl.deleteBuffer(primBuf);
      gl.deleteVertexArray(coneVao);
      gl.deleteVertexArray(floorVao);
      gl.deleteVertexArray(primVao);
      gl.deleteTexture(visionTex);
      gl.deleteFramebuffer(visionFbo);
      gl.deleteProgram(coneProg);
      gl.deleteProgram(floorProg);
      gl.deleteProgram(primProg);
      // A browser allows only so many contexts, and a new one is made each time the game starts again.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
