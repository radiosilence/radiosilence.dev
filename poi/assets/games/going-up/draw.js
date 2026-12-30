// Solids and one hard light. A surface is lit or it isn't, as on a poster, and what it is in shade is its own colour
// multiplied by the shade of the floor, so that everything on a floor belongs to it.

const HEAD = "#version 300 es\nprecision highp float; precision highp sampler2DShadow;\n";
const VERTEX = `${HEAD}
layout(location=0) in vec4 at; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; layout(location=4) in vec4 i3;
uniform bool isTube, isShadow; uniform vec3 eye, lens; uniform float mirror; uniform mat4 sunny;
out vec3 where_, out_, ink; out vec4 cast_; flat out float glow;
void main() {
  vec3 p, n; float code = i3.w; bool isCut = code >= 4.0; if (isCut) code -= 4.0;
  if (isTube) {
    vec3 along = i1.xyz - i0.xyz; float far = length(along); along = far > 1e-5 ? along / far : vec3(0, 1, 0);
    vec3 side = i2.xyz, deep = cross(along, side); float flat_ = i2.w, end = at.z, r = mix(i0.w, i1.w, end), way = end * 2.0 - 1.0;
    vec3 round_ = side * at.x + deep * at.y * flat_, normal = normalize(side * at.x * flat_ + deep * at.y);
    if (isCut) {
      p = mix(i0.xyz, i1.xyz, end) + round_ * r * (at.w < 0.0 ? 1.0 : cos(at.w * 1.5708));
      n = at.w < 0.0 ? normalize(normal + along * (i0.w - i1.w) / max(far, 0.02)) : along * way;
    } else {
      // Two balls and what is stretched round them: the side touches each where it leaves it.
      float tilt = asin(clamp((i0.w - i1.w) / max(far, 1e-5), -1.0, 1.0)) * way, turn = at.w < 0.0 ? tilt : mix(tilt, 1.5708, at.w);
      p = mix(i0.xyz, i1.xyz, end) + (round_ * cos(turn) + along * way * sin(turn)) * r;
      n = normalize(normal * cos(turn) + along * way * sin(turn) + 1e-5);
    }
  } else {
    vec3 a = vec3(i0.w, i1.xy), b = vec3(i1.zw, i2.x), c = i2.yzw; float which = abs(at.w);
    p = i0.xyz + a * at.x + b * at.y + c * at.z;
    n = normalize(which < 1.5 ? a : which < 2.5 ? b : c) * sign(at.w);
  }
  where_ = p; ink = i3.rgb; glow = code; out_ = n;
  // What only casts a shadow isn't drawn, and the room itself casts none.
  if (isShadow ? code == 1.0 || code == 2.0 : code == 3.0) { gl_Position = vec4(2, 2, 2, 1); return; }
  if (isShadow) { gl_Position = sunny * vec4(p, 1); return; }
  cast_ = sunny * vec4(p + n * 0.018, 1); cast_.xyz = cast_.xyz * 0.5 + 0.5;
  if (mirror > 0.0) p.z = 2.0 * mirror - p.z;
  vec3 v = p - eye;
  gl_Position = vec4(v.x / lens.x, (v.y + lens.z * v.z) / lens.y, v.z * 1.0025 - 0.1, v.z);
}`;
const FRAGMENT = `${HEAD}
in vec3 where_, out_, ink; in vec4 cast_; flat in float glow; out vec4 colour;
uniform bool isShadow, isOut; uniform vec3 sun, dim, spill; uniform float light, mirror, gap; uniform vec4 veil; uniform sampler2DShadow shade; uniform vec3 sheen;
void main() {
  if (isShadow) return;
  vec3 n = normalize(out_); float facing = dot(n, sun), soft = fwidth(facing) * 0.8 + 0.003, lit = smoothstep(-soft, soft, facing - 0.02);
  vec3 is;
  if (mirror > 0.0) {
    // In the lift there is a lamp above, and whatever comes in between the doors.
    float at = where_.x + (0.0 - where_.x) * (mirror - where_.z) / (7.0 - where_.z), edge = fwidth(at) + 0.004;
    float comes = gap > 0.0 ? smoothstep(edge, -edge, abs(at) - gap) * smoothstep(0.0, 0.1, n.z + 0.15) : 0.0;
    is = ink * mix(dim, vec3(1), lit) + (ink * 0.8 + 0.1) * spill * comes;
  } else {
    vec2 px = vec2(1.0 / 2048.0) * 0.75; float seen = 0.0;
    if (isOut && lit > 0.0) { for (int i = 0; i < 4; i++) seen += texture(shade, vec3(cast_.xy + px * vec2(i % 2 == 0 ? -1 : 1, i < 2 ? -1 : 1), cast_.z)); lit *= smoothstep(0.2, 0.8, seen * 0.25); }
    is = ink * mix(dim, vec3(1), lit);
  }
  is = glow == 1.0 ? ink : is * light;
  is = mix(is, veil.rgb, veil.a);
  if (sheen.z > 0.0) { float s = mod((gl_FragCoord.x - sheen.x + gl_FragCoord.y * 0.55) / sheen.y, 1.0); is += sheen.z * (step(0.30, s) - step(0.46, s) + step(0.50, s) - step(0.53, s)); }
  colour = vec4(is, 1);
}`;

const FACES = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].flatMap(([n, u, v]) => [-1, 1].flatMap((side) => (
  [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([p, q]) => {
    const at = [0, 0, 0, side * (n + 1)];
    at[n] = side; at[u] = p; at[v] = q;
    return at;
  }))));
const [ROUND, RINGS] = [28, 5];
const TUBE = (() => {
  const out = [], spin = (at) => [Math.cos((at / ROUND) * Math.PI * 2), Math.sin((at / ROUND) * Math.PI * 2)];
  const four = (a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let at = 0; at < ROUND; at += 1) {
    const [p, q] = [spin(at), spin(at + 1)];
    four([...p, 0, -1], [...q, 0, -1], [...q, 1, -1], [...p, 1, -1]);
    for (const end of [0, 1]) for (let ring = 0; ring < RINGS; ring += 1) four([...p, end, ring / RINGS], [...q, end, ring / RINGS], [...q, end, (ring + 1) / RINGS], [...p, end, (ring + 1) / RINGS]);
  }
  return out;
})();
const [EACH, MOST, SHADE] = [16, 1600, 2048];
const minus = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const long = (a) => { const is = Math.hypot(...a); return a.map((one) => one / is); };

/** Draws on the canvas until the browser takes the graphics away, and again once it gives them back, which `back` is told of. */
export const painter = (canvas, back) => {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) throw new Error("this browser has no WebGL 2");
  let is = brush(gl, canvas), isLost = false, isDropped = false;
  canvas.addEventListener("webglcontextlost", (event) => { if (!isDropped) event.preventDefault(); isLost = true; });
  canvas.addEventListener("webglcontextrestored", () => { is = brush(gl, canvas); isLost = false; back(); });
  return {
    get isLost() { return isLost; },
    paint(all, how) { if (!isLost) is.paint(all, how); },
    size(width, height) { canvas.width = width; canvas.height = height; gl.viewport(0, 0, width, height); },
    drop() { isDropped = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
};

const brush = (gl, canvas) => {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u = Object.fromEntries(["isTube", "isShadow", "eye", "lens", "mirror", "sunny", "sun", "dim", "spill", "light", "gap", "isOut", "veil", "shade", "sheen"].map((name) => [name, gl.getUniformLocation(program, name)]));

  const kinds = [FACES, TUBE].map((mesh, isTube) => {
    const array = gl.createVertexArray(), each = gl.createBuffer(), many = new Float32Array(EACH * MOST);
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, each);
    gl.bufferData(gl.ARRAY_BUFFER, many.byteLength, gl.DYNAMIC_DRAW);
    for (let at = 0; at < 4; at += 1) {
      gl.enableVertexAttribArray(1 + at);
      gl.vertexAttribPointer(1 + at, 4, gl.FLOAT, false, EACH * 4, at * 16);
      gl.vertexAttribDivisor(1 + at, 1);
    }
    return { array, each, many, isTube, count: 0, corners: mesh.length / 4 };
  });
  const shade = gl.createTexture(), dark = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, shade);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADE, SHADE);
  for (const [name, is] of [["MIN_FILTER", gl.LINEAR], ["MAG_FILTER", gl.LINEAR], ["WRAP_S", gl.CLAMP_TO_EDGE], ["WRAP_T", gl.CLAMP_TO_EDGE], ["COMPARE_MODE", gl.COMPARE_REF_TO_TEXTURE], ["COMPARE_FUNC", gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${name}`], is);
  gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.enable(gl.DEPTH_TEST);
  gl.viewport(0, 0, canvas.width, canvas.height);

  const load = (all) => {
    for (const kind of kinds) kind.count = 0;
    for (const { is, ends, ink, cut, glows, isRoom, isGobo } of all) {
      const kind = kinds[ends ? 1 : 0], at = kind.count * EACH;
      if (kind.count >= MOST) continue;
      kind.many.set(ends ?? is, at);
      kind.many.set(ink, at + 12);
      kind.many[at + 15] = (glows ? 1 : isRoom ? 2 : isGobo ? 3 : 0) + (cut ? 4 : 0);
      kind.count += 1;
    }
    for (const { each, many, count } of kinds) { gl.bindBuffer(gl.ARRAY_BUFFER, each); gl.bufferSubData(gl.ARRAY_BUFFER, 0, many.subarray(0, count * EACH)); }
  };
  const draw = () => {
    for (const { array, isTube, corners, count } of kinds) if (count) {
      gl.uniform1i(u.isTube, isTube);
      gl.bindVertexArray(array);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, corners, count);
    }
  };
  /** Where the sun sees everything from: a box around the room, along its own direction. */
  const sees = (sun) => {
    const back = long(sun), right = long(minus([0, 1, 0.001], back)), up = minus(back, right), [mx, my, mz] = [0, 1.4, 4.6], [wide, high, deep] = [7.6, 6.2, 16];
    const row = (axis, size) => [axis[0] / size, axis[1] / size, axis[2] / size, -(axis[0] * mx + axis[1] * my + axis[2] * mz) / size];
    const [a, b, c] = [row(right, wide), row(up, high), row(back.map((is) => -is), deep)];
    return new Float32Array([a[0], b[0], c[0], 0, a[1], b[1], c[1], 0, a[2], b[2], c[2], 0, a[3], b[3], c[3], 1]);
  };

  return {
    /** Draws solids in one part of the stage: `within` is left, bottom, width and height in the canvas's own pixels. */
    paint(all, { within, cam, view, back, sun = [0.3, 1, -0.6], dim = [0.4, 0.4, 0.4], lit = 1, mirror = 0, gap = 0, spill = [0, 0, 0], wash = [0, 0, 0, 0], sheen = [0, 1, 0], hasShade }) {
      if (within[2] <= 0 || within[3] <= 0) return;
      if (all.length) load(all);
      if (hasShade) {
        gl.uniformMatrix4fv(u.sunny, false, sees(sun));
        gl.uniform1i(u.isShadow, 1);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
        gl.viewport(0, 0, SHADE, SHADE);
        gl.disable(gl.SCISSOR_TEST);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.5, 3);
        draw();
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, shade);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1i(u.isShadow, 0);
      }
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(...within);
      gl.clearColor(...back, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!all.length) return;
      gl.uniform3f(u.eye, ...cam);
      gl.uniform3f(u.lens, view.wide, view.high, view.shift);
      gl.uniform1f(u.mirror, mirror);
      gl.uniform3f(u.sun, ...long(sun));
      gl.uniform3f(u.dim, ...dim);
      gl.uniform3f(u.spill, ...spill);
      gl.uniform1f(u.light, lit);
      gl.uniform1f(u.gap, gap);
      gl.uniform1i(u.isOut, hasShade ? 1 : 0);
      gl.uniform4f(u.veil, ...wash);
      gl.uniform3f(u.sheen, ...sheen);
      draw();
    },
  };
};
