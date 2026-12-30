import { WORLD_H, WORLD_W } from "./levels.js";
import { ENEMY_R, PLAYER_R, castRay } from "./sim.js";

const VISION_W = 480;
const VISION_H = 270;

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

const CONE_FS = `#version 300 es
precision mediump float;
in vec2 vWorld;
uniform vec2 uOrigin;
uniform vec2 uDir;
uniform float uRange;
uniform float uHalfFov;
uniform vec2 uChannel;
out vec4 outColor;
void main() {
  vec2 d = vWorld - uOrigin;
  float dist = length(d);
  float radial = 1.0 - smoothstep(uRange * 0.68, uRange, dist);
  vec2 nd = dist > 0.001 ? d / dist : uDir;
  float ang = acos(clamp(dot(nd, uDir), -1.0, 1.0));
  float edge = 1.0 - smoothstep(uHalfFov * 0.88, uHalfFov, ang);
  float rim = smoothstep(uHalfFov * 0.80, uHalfFov * 0.96, ang) * 0.25;
  float strength = clamp(radial * edge + rim * radial, 0.0, 1.0);
  outColor = vec4(uChannel * strength, 0.0, 1.0);
}`;

const FLOOR_VS = `#version 300 es
precision mediump float;
in vec2 aPos;
uniform vec4 uXform; // scaleX, scaleY, offsetX, offsetY in NDC
out vec2 vWorld;
void main() {
  vWorld = aPos;
  gl_Position = vec4(aPos.x * uXform.x + uXform.z, aPos.y * uXform.y + uXform.w, 0.0, 1.0);
}`;

const FLOOR_FS = `#version 300 es
precision mediump float;
in vec2 vWorld;
uniform vec2 uWorld;
uniform sampler2D uVision;
out vec4 outColor;
void main() {
  vec2 uv = vec2(vWorld.x / uWorld.x, 1.0 - vWorld.y / uWorld.y);
  vec2 vis = texture(uVision, uv).rg;
  float y = clamp(vis.r, 0.0, 1.0);
  float r = clamp(vis.g, 0.0, 1.0);

  // Blueprint monochrome outside all camera cones (zero colour)
  vec2 g40 = abs(fract(vWorld / 40.0 - 0.5) - 0.5) * 40.0;
  float line40 = 1.0 - smoothstep(0.6, 1.4, min(g40.x, g40.y));
  vec2 g160 = abs(fract(vWorld / 160.0 - 0.5) - 0.5) * 160.0;
  float line160 = 1.0 - smoothstep(0.8, 1.8, min(g160.x, g160.y));

  float lum = 0.048 + line40 * 0.032 + line160 * 0.040;
  vec3 mono = vec3(lum, lum * 1.03, lum * 1.08);

  // Full colour inside live camera cones
  vec3 yellowFloor = vec3(0.22, 0.195, 0.12) + vec3(0.11, 0.10, 0.035) * line40 + vec3(0.20, 0.19, 0.03) * y;
  vec3 redFloor = vec3(0.20, 0.095, 0.105) + vec3(0.09, 0.04, 0.04) * line40 + vec3(0.20, 0.04, 0.04) * r;

  vec3 col = mono;
  col = mix(col, redFloor, clamp(r * 1.15, 0.0, 1.0));
  col = mix(col, yellowFloor, clamp(y * 1.25, 0.0, 1.0));

  // Crisp cone boundary rim
  float yRim = smoothstep(0.04, 0.12, y) * (1.0 - smoothstep(0.12, 0.24, y));
  float rRim = smoothstep(0.04, 0.12, r) * (1.0 - smoothstep(0.12, 0.24, r));
  col += vec3(0.93, 0.91, 0.24) * yRim * 0.55;
  col += vec3(1.0, 0.25, 0.20) * rRim * 0.50;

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
uniform int uMaskMode; // 0 = always visible, 1 = enemy cone-masked, 2 = wall blueprint/lit
out vec4 outColor;
void main() {
  if (uMaskMode == 0) {
    outColor = vCol;
    return;
  }
  vec2 uv = vec2(vWorld.x / uWorld.x, 1.0 - vWorld.y / uWorld.y);
  vec2 vis = texture(uVision, uv).rg;
  float y = clamp(vis.r, 0.0, 1.0);
  float r = clamp(vis.g, 0.0, 1.0);
  if (uMaskMode == 1) {
    float seen = max(y, r);
    if (seen < 0.07) discard;
    vec3 tint = y > 0.07 ? vec3(1.0, 0.96, 0.72) : vec3(1.0, 0.72, 0.72);
    outColor = vec4(vCol.rgb * tint, vCol.a * smoothstep(0.07, 0.22, seen));
    return;
  }
  // Wall dual-tone: monochrome blueprint outside cones, warm/crimson inside
  vec3 mono = vCol.rgb;
  vec3 litY = mono * vec3(1.85, 1.65, 1.05) + vec3(0.08, 0.07, 0.02);
  vec3 litR = mono * vec3(1.75, 0.95, 1.00) + vec3(0.08, 0.02, 0.02);
  vec3 col = mix(mono, litR, clamp(r * 1.1, 0.0, 1.0));
  col = mix(col, litY, clamp(y * 1.2, 0.0, 1.0));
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

  // Vision FBO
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

  // Cone buffer + VAO
  const coneVao = gl.createVertexArray();
  const coneBuf = gl.createBuffer();
  gl.bindVertexArray(coneVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, coneBuf);
  const conePosLoc = gl.getAttribLocation(coneProg, "aPos");
  gl.enableVertexAttribArray(conePosLoc);
  gl.vertexAttribPointer(conePosLoc, 2, gl.FLOAT, false, 0, 0);

  // Floor quad VAO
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

  // Dynamic primitive buffer + VAO (interleaved: x, y, r, g, b, a)
  const MAX_VERTS = 16384;
  const vertData = new Float32Array(MAX_VERTS * 6);
  let vertCount = 0;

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
  };
  const uFloor = {
    xform: gl.getUniformLocation(floorProg, "uXform"),
    world: gl.getUniformLocation(floorProg, "uWorld"),
    vision: gl.getUniformLocation(floorProg, "uVision"),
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
    vertData[o] = x;
    vertData[o + 1] = y;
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
      // Deterministic camera shake (disabled in calm mode)
      let sx = 0;
      let sy = 0;
      if (!calm && state.shake > 0.1) {
        sx = Math.sin(state.step * 2.7) * state.shake;
        sy = Math.cos(state.step * 3.3) * state.shake;
      }

      // Pass 1: Render exact camera visibility polygons into offscreen Vision FBO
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
        gl.uniform2f(uCone.origin, cam.x, cam.y);
        gl.uniform2f(uCone.dir, Math.cos(cam.angle), Math.sin(cam.angle));
        gl.uniform1f(uCone.range, cam.range);
        gl.uniform1f(uCone.halfFov, cam.fov * 0.5);
        gl.uniform2f(uCone.channel, cam.side === "yellow" ? 1 : 0, cam.side === "red" ? 1 : 0);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cam.poly), gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLE_FAN, 0, cam.poly.length / 2);
      }

      // Pass 2: Main screen floor + blueprint/cone lighting
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, pixelW, pixelH);
      gl.clearColor(0.035, 0.045, 0.058, 1);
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
      gl.bindVertexArray(floorVao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Pass 3a: Floor conduit lines connecting junctions to cameras (always visible)
      for (let i = 0; i < state.cameras.length; i += 1) {
        const cam = state.cameras[i];
        if (!cam.junction) continue;
        const j = state.junctions.find((item) => item.id === cam.junction);
        if (!j) continue;
        const isY = cam.side === "yellow";
        pushDashed(
          j.x, j.y, cam.x, cam.y, 10, 8, 1.8,
          isY ? 0.93 : 0.95, isY ? 0.91 : 0.28, isY ? 0.24 : 0.25, 0.32,
        );
      }
      flush(xform, 0);

      // Pass 3b: Walls with crisp 2.5D vertical lift, shaded by vision FBO (maskMode = 2)
      const lift = 10;
      for (let i = 0; i < state.walls.length; i += 1) {
        const [wx, wy, ww, wh] = state.walls[i];
        // Front vertical drop face
        pushRect(wx, wy + wh - 2, ww, lift, 0.06, 0.08, 0.10, 1);
        // Wall top slab
        pushRect(wx, wy - lift * 0.4, ww, wh, 0.11, 0.145, 0.185, 1);
        // Architectural outline rim
        const ty = wy - lift * 0.4;
        pushLine(wx, ty, wx + ww, ty, 1.8, 0.24, 0.31, 0.38, 1);
        pushLine(wx, ty + wh, wx + ww, ty + wh, 1.8, 0.24, 0.31, 0.38, 1);
        pushLine(wx, ty, wx, ty + wh, 1.8, 0.24, 0.31, 0.38, 1);
        pushLine(wx + ww, ty, wx + ww, ty + wh, 1.8, 0.24, 0.31, 0.38, 1);
      }
      flush(xform, 2);

      // Pass 3c: Enemies (STRICTLY VISION-MASKED! Invisible outside cones!)
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.alive) {
          // Subtle downed marker inside lit cones so cleared spots tell the story
          pushCircle(e.x, e.y, 7, 10, 0.35, 0.38, 0.40, 0.55);
          pushLine(e.x - 5, e.y - 5, e.x + 5, e.y + 5, 2.0, 0.93, 0.91, 0.24, 0.7);
          pushLine(e.x + 5, e.y - 5, e.x - 5, e.y + 5, 2.0, 0.93, 0.91, 0.24, 0.7);
          continue;
        }
        const ex = e.prevX + (e.x - e.prevX) * between;
        const ey = e.prevY + (e.y - e.prevY) * between;
        if (e.kind === "enforcer") {
          pushCircle(ex, ey, ENEMY_R + 3, 8, 0.96, 0.36, 0.22, 1);
          pushCircle(ex, ey, ENEMY_R - 2, 8, 0.14, 0.10, 0.10, 1);
        } else if (e.kind === "tech") {
          // Diamond shape for Relay Tech
          const r = ENEMY_R + 2;
          pushQuad(ex, ey - r, ex + r, ey, ex, ey + r, ex - r, ey, 0.36, 0.68, 1.0, 1);
          pushCircle(ex, ey, 5, 10, 0.08, 0.12, 0.16, 1);
        } else {
          pushCircle(ex, ey, ENEMY_R, 16, 0.95, 0.30, 0.28, 1);
          pushCircle(ex, ey, ENEMY_R - 5, 12, 0.13, 0.12, 0.14, 1);
        }
        // Facing nose pip
        pushLine(
          ex, ey, ex + Math.cos(e.facing) * (ENEMY_R + 6), ey + Math.sin(e.facing) * (ENEMY_R + 6),
          3.2, 0.98, 0.95, 0.92, 1,
        );
      }
      flush(xform, 1);

      // Pass 3d: Always-visible tactical layer (rings, fixtures, brackets, telegraphs, player, bullets)
      // Acoustic & footstep rings
      for (let i = 0; i < state.rings.length; i += 1) {
        const ring = state.rings[i];
        const frac = ring.life / ring.maxLife;
        const alpha = frac * (ring.tone === "foot" ? 0.80 : 0.78);
        let col = [0.78, 0.85, 0.92];
        if (ring.tone === "yellow") col = [0.93, 0.91, 0.24];
        else if (ring.tone === "red") col = [1.0, 0.32, 0.28];
        else if (ring.tone === "blue") col = [0.36, 0.68, 1.0];
        pushRing(ring.x, ring.y, ring.r, ring.tone === "foot" ? 2.4 : 2.5, 24, col[0], col[1], col[2], alpha);
        if (ring.tone === "foot" && frac > 0.45) {
          pushCircle(ring.x, ring.y, 3.2, 8, col[0], col[1], col[2], (frac - 0.45) * 1.4);
        }
      }

      // Junction boxes
      for (let i = 0; i < state.junctions.length; i += 1) {
        const j = state.junctions[i];
        const hasRed = state.cameras.some((c) => c.junction === j.id && c.side === "red");
        const col = hasRed ? [1.0, 0.30, 0.26] : [0.93, 0.91, 0.24];
        pushRect(j.x - 12, j.y - 12, 24, 24, 0.08, 0.11, 0.14, 1);
        pushBracket(j.x, j.y, 14, 6, 2.2, col[0], col[1], col[2], 1);
        pushRect(j.x - 5, j.y - 5, 10, 10, col[0], col[1], col[2], hasRed ? 0.9 : 0.45);
      }

      // Payphones
      for (let i = 0; i < state.phones.length; i += 1) {
        const ph = state.phones[i];
        const ready = ph.cd <= 0;
        const col = ready ? [0.36, 0.68, 1.0] : [0.36, 0.44, 0.50];
        pushRect(ph.x - 9, ph.y - 13, 18, 26, 0.08, 0.12, 0.16, 1);
        pushBracket(ph.x, ph.y, 15, 5, 2.0, col[0], col[1], col[2], 0.95);
        pushCircle(ph.x, ph.y, 4.5, 10, col[0], col[1], col[2], 1);
      }

      // Breakable espresso machine props
      for (let i = 0; i < state.props.length; i += 1) {
        const pr = state.props[i];
        if (pr.broken) {
          pushLine(pr.x - 8, pr.y - 8, pr.x + 8, pr.y + 8, 2, 0.45, 0.48, 0.52, 0.7);
          pushLine(pr.x + 8, pr.y - 8, pr.x - 8, pr.y + 8, 2, 0.45, 0.48, 0.52, 0.7);
        } else {
          pushRect(pr.x - 10, pr.y - 10, 20, 20, 0.34, 0.30, 0.26, 1);
          pushRect(pr.x - 6, pr.y - 6, 12, 6, 0.72, 0.68, 0.62, 1);
        }
      }

      // Camera housings
      for (let i = 0; i < state.cameras.length; i += 1) {
        const cam = state.cameras[i];
        const disabled = cam.blind > 0 || cam.brownout;
        const col = disabled ? [0.35, 0.40, 0.46] : cam.side === "yellow" ? [0.93, 0.91, 0.24] : [1.0, 0.28, 0.25];
        pushCircle(cam.x, cam.y, 9, 14, 0.08, 0.10, 0.13, 1);
        pushRing(cam.x, cam.y, 9, 2.2, 14, col[0], col[1], col[2], 1);
        if (!disabled) {
          pushLine(cam.x, cam.y, cam.x + Math.cos(cam.angle) * 14, cam.y + Math.sin(cam.angle) * 14, 3, col[0], col[1], col[2], 1);
        }
        // Blind recovery countdown arc (shows exact remaining blind window)
        if (cam.blind > 0) {
          const frac = cam.blind / 210;
          pushArc(cam.x, cam.y, 14, 2.4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac, 16, 0.36, 0.68, 1.0, 0.9);
        }
      }

      // Enemy predictive brackets (yellow cone) & firing telegraphs (always visible warning!)
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.alive) continue;
        const ex = e.prevX + (e.x - e.prevX) * between;
        const ey = e.prevY + (e.y - e.prevY) * between;

        if (e.seenYellow) {
          // Predictive 0.6s trajectory line + Machine yellow bracket
          pushDashed(ex, ey, ex + e.vx * 36, ey + e.vy * 36, 5, 4, 1.8, 0.93, 0.91, 0.24, 0.78);
          const locked = state.aimLock && state.aimLock.kind === "enemy" && state.aimLock.target === e;
          pushBracket(ex, ey, locked ? 22 : 19, locked ? 8 : 6, locked ? 2.8 : 2.0, 0.93, 0.91, 0.24, 1);
        } else if (e.seenRed) {
          // Hostile triangle bracket
          const r = 20;
          pushLine(ex, ey - r, ex + r * 0.9, ey + r * 0.75, 1.8, 1.0, 0.28, 0.25, 0.85);
          pushLine(ex + r * 0.9, ey + r * 0.75, ex - r * 0.9, ey + r * 0.75, 1.8, 1.0, 0.28, 0.25, 0.85);
          pushLine(ex - r * 0.9, ey + r * 0.75, ex, ey - r, 1.8, 1.0, 0.28, 0.25, 0.85);
        }

        // Tech repairing progress ring
        if (e.repairing > 0) {
          pushRing(ex, ey, 22, 2.5, 16, 1.0, 0.30, 0.26, 0.85);
        }

        // Clear enemy firing telegraph clipped cleanly against walls
        if (e.windup > 0) {
          const pct = 1 - e.windup / e.windupMax;
          const len = e.kind === "enforcer" ? 210 : 280;
          const spreads = e.kind === "enforcer" ? [-0.17, 0, 0.17] : [0];
          for (let s = 0; s < spreads.length; s += 1) {
            const a = e.aimAngle + spreads[s];
            const [hx, hy] = castRay(ex, ey, a, len, state.walls);
            pushLine(ex, ey, hx, hy, 1.4 + pct * 2.0, 1.0, 0.30, 0.24, 0.35 + pct * 0.55);
          }
        }
      }

      // Camera lens lock bracket when aiming at a red camera
      if (state.aimLock && state.aimLock.kind === "camera") {
        const cam = state.aimLock.target;
        pushBracket(cam.x, cam.y, 17, 6, 2.5, 0.36, 0.68, 1.0, 1);
      }

      // Player (ALWAYS VISIBLE!)
      const p = state.player;
      const px = p.prevX + (p.x - p.prevX) * between;
      const py = p.prevY + (p.y - p.prevY) * between;
      const lockCol =
        state.aimLock && state.aimLock.kind === "enemy"
          ? [0.93, 0.91, 0.24]
          : state.aimLock && state.aimLock.kind === "camera"
            ? [0.36, 0.68, 1.0]
            : [0.55, 0.62, 0.70];

      // Aim guide line from operative
      const aimLen = state.aimLock && state.aimLock.target
        ? Math.hypot(state.aimLock.target.x - px, state.aimLock.target.y - py)
        : 120;
      pushDashed(
        px, py,
        px + Math.cos(p.aim) * aimLen, py + Math.sin(p.aim) * aimLen,
        6, 6, state.aimLock && state.aimLock.kind === "enemy" ? 2.2 : 1.3,
        lockCol[0], lockCol[1], lockCol[2], state.aimLock ? 0.8 : 0.32,
      );

      // Dash ghost & player silhouette
      if (p.dash > 0) {
        pushCircle(px - p.dashDx * 14, py - p.dashDy * 14, PLAYER_R, 14, 0.36, 0.68, 1.0, 0.4);
      }
      pushCircle(px, py, PLAYER_R, 18, 0.95, 0.97, 0.96, p.invuln > 0 && state.step % 6 < 3 ? 0.5 : 1);
      pushRing(px, py, PLAYER_R + 2, 2.2, 18, 0.36, 0.68, 1.0, 0.95);
      pushLine(px, py, px + Math.cos(p.aim) * (PLAYER_R + 8), py + Math.sin(p.aim) * (PLAYER_R + 8), 3.2, 0.93, 0.91, 0.24, 1);

      // Dash cooldown arc right under operative (no need to glance at HUD)
      if (p.dashCd > 0) {
        const ready = 1 - p.dashCd / 32;
        pushArc(px, py, PLAYER_R + 7, 2.0, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ready, 14, 0.36, 0.68, 1.0, 0.72);
      }

      // Closing red detection ring around player when exposed to a red cone
      if (p.redLock > 0.02) {
        const lockR = PLAYER_R + 4 + (1 - p.redLock) * 26;
        pushRing(px, py, lockR, 2.6, 20, 1.0, 0.25, 0.22, 0.45 + p.redLock * 0.55);
      }

      // Enemy bullets
      for (let i = 0; i < state.bullets.length; i += 1) {
        const b = state.bullets[i];
        pushLine(b.x - b.vx * 1.4, b.y - b.vy * 1.4, b.x, b.y, 4.2, 1.0, 0.36, 0.26, 0.95);
        pushCircle(b.x, b.y, 3.6, 8, 1.0, 0.88, 0.72, 1);
      }

      // Player shot tracers
      for (let i = 0; i < state.tracers.length; i += 1) {
        const tr = state.tracers[i];
        const a = tr.life / tr.maxLife;
        const col = tr.tone === "yellow" ? [0.93, 0.91, 0.24] : tr.tone === "blue" ? [0.36, 0.68, 1.0] : [1.0, 0.35, 0.30];
        pushLine(tr.ax, tr.ay, tr.bx, tr.by, 3.2 * a + 1.0, col[0], col[1], col[2], a);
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
    },
  };
}
