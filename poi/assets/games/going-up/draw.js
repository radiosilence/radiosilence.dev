// Boxes, and two lights' worth of shade on them. Everything on the stage but the words is one kind of box, drawn many times.

const VERTEX = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec3 out_;
layout(location=2) in vec3 c; layout(location=3) in vec3 a; layout(location=4) in vec3 b; layout(location=5) in vec3 d; layout(location=6) in vec4 ink;
uniform vec3 eye; uniform vec3 lens; uniform float mirror; uniform float light;
out vec4 shade;
void main() {
  vec3 p = c + a * at.x + b * at.y + d * at.z;
  vec3 n = normalize(a) * out_.x + normalize(b) * out_.y + normalize(d) * out_.z;
  if (mirror > 0.0) { p.z = 2.0 * mirror - p.z; n.z = -n.z; }
  vec3 v = p - eye;
  gl_Position = vec4(v.x / lens.x, (v.y + lens.z * v.z) / lens.y, v.z * 1.0025 - 0.1, v.z);
  float lit = n.y > 0.6 ? 1.12 : n.y < -0.6 ? 0.55 : n.x > 0.5 ? 0.72 : n.x < -0.5 ? 0.86 : 1.0;
  shade = vec4(ink.rgb * mix(lit * light, 1.0, ink.a), 1.0);
}`;
const FRAGMENT = `#version 300 es
precision mediump float; in vec4 shade; out vec4 colour; uniform vec4 veil;
void main() { colour = vec4(mix(shade.rgb, veil.rgb, veil.a), 1.0); }`;

const FACES = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].flatMap(([n, u, v]) => [-1, 1].flatMap((side) => (
  [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([p, q]) => {
    const at = [0, 0, 0], out = [0, 0, 0];
    at[n] = side; at[u] = p; at[v] = q; out[n] = side;
    return [...at, ...out];
  }))));
const [EACH, MOST] = [16, 900];

export const painter = (canvas) => {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) throw new Error("this browser has no WebGL 2");
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const where = (name) => gl.getUniformLocation(program, name);
  const [eye, lens, mirror, light, veil] = ["eye", "lens", "mirror", "light", "veil"].map(where);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(FACES), gl.STATIC_DRAW);
  for (const at of [0, 1]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 24, at * 12); }
  const many = new Float32Array(EACH * MOST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, many.byteLength, gl.DYNAMIC_DRAW);
  for (let at = 0; at < 5; at += 1) {
    gl.enableVertexAttribArray(2 + at);
    gl.vertexAttribPointer(2 + at, at < 4 ? 3 : 4, gl.FLOAT, false, EACH * 4, at * 12);
    gl.vertexAttribDivisor(2 + at, 1);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.SCISSOR_TEST);

  return {
    /** Draws boxes in one part of the stage: `within` is left, bottom, width and height in the canvas's own pixels. */
    paint(all, { within, cam, view, back, isMirror = 0, lit = 1, wash = [0, 0, 0, 0] }) {
      if (within[2] <= 0 || within[3] <= 0) return;
      gl.scissor(...within);
      gl.clearColor(...back, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const count = Math.min(all.length, MOST);
      for (let at = 0; at < count; at += 1) {
        const { is, tone, ink, glows } = all[at];
        many.set(is, at * EACH);
        many.set(ink ?? [tone, tone, tone], at * EACH + 12);
        many[at * EACH + 15] = glows ? 1 : 0;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, many.subarray(0, count * EACH));
      gl.uniform3f(eye, ...cam);
      gl.uniform3f(lens, view.wide, view.high, view.shift);
      gl.uniform1f(mirror, isMirror);
      gl.uniform1f(light, lit);
      gl.uniform4f(veil, ...wash);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
    },
    size(width, height) { canvas.width = width; canvas.height = height; gl.viewport(0, 0, width, height); },
    drop() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
};
