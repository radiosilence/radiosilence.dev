// Solids: a box, which is a centre and three half-axes, and a tube, which is two ends, a radius at each, and how flat it is.
// What is drawn is these, and what a beanbag hits is these.

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, by = 1) => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const long = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / long, a[1] / long, a[2] / long]; };
export const mix = (a, b, by) => a.map((is, at) => is + (b[at] - is) * by);

/** The axes of something that points along `ahead`: right, up, ahead. */
export const frame = (ahead) => {
  const right = unit(cross(Math.abs(ahead[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], ahead));
  return [right, cross(ahead, right), ahead];
};
export const place = (at, [right, up, ahead], x, y, z) => [
  at[0] + right[0] * x + up[0] * y + ahead[0] * z, at[1] + right[1] * x + up[1] * y + ahead[1] * z, at[2] + right[2] * x + up[2] * y + ahead[2] * z,
];
const LEVEL = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** A box in somebody's or something's own directions. */
export const boxed = (at, axes, [x, y, z, a, b, c]) => {
  const [right, up, ahead] = axes;
  return [...place(at, axes, x, y, z), right[0] * a, right[1] * a, right[2] * a, up[0] * b, up[1] * b, up[2] * b, ahead[0] * c, ahead[1] * c, ahead[2] * c];
};
export const box = (centre, half) => boxed([0, 0, 0], LEVEL, [...centre, ...half]);
/** A tube between two places. `side` is the way in which it is widest, and `flat` how much of that it is the other way. */
export const tube = (a, b, thick, thin = thick, side, flat = 1) => {
  let wide = side;
  if (wide) {
    const along = unit(sub(b, a)), off = dot(wide, along);
    wide = unit([wide[0] - along[0] * off, wide[1] - along[1] * off, wide[2] - along[2] * off]);
  } else [wide] = frame(unit(sub(b, a)));
  return { ends: [...a, thick, ...b, thin, ...wide, flat] };
};

/**
 * A model is a list of parts in its own directions, and this puts it somewhere: `B` is a box, by its centre and half sizes,
 * and `T` a tube, by its ends, its radii, how flat it is, which is less than 0 when it stands on its edge, and whether its ends are cut off square. `ink` says what colour
 * a name is.
 */
export const B = (ink, x, y, z, a, b, c) => ({ ink, box: [x, y, z, a, b, c] });
export const T = (ink, x, y, z, r, X, Y, Z, R = r, flat = 1, cut = false) => ({ ink, tube: [x, y, z, r, X, Y, Z, R, flat], cut });
export const put = (model, at, axes, ink, zone, out = []) => {
  for (const one of model) {
    if (one.box) out.push({ zone, ink: ink(one.ink), glows: one.glows, is: boxed(at, axes, one.box) });
    else {
      const [x, y, z, r, X, Y, Z, R, flat] = one.tube;
      out.push({ zone, ink: ink(one.ink), glows: one.glows, cut: one.cut, ...tube(place(at, axes, x, y, z), place(at, axes, X, Y, Z), r, R, one.wide ?? (flat === 1 ? undefined : axes[flat < 0 ? 1 : 0]), Math.abs(flat)) });
    }
  }
  return out;
};
export const turned = (face) => { const [sin, cos] = [Math.sin(face), Math.cos(face)]; return [[cos, 0, sin], [0, 1, 0], [sin, 0, -cos]]; };

const meetsBox = (from, way, b, wider) => {
  let near = -Infinity, far = Infinity;
  for (let at = 3; at < 12; at += 3) {
    const long = Math.hypot(b[at], b[at + 1], b[at + 2]), size = long + wider;
    const e = ((b[0] - from[0]) * b[at] + (b[1] - from[1]) * b[at + 1] + (b[2] - from[2]) * b[at + 2]) / long;
    const f = (way[0] * b[at] + way[1] * b[at + 1] + way[2] * b[at + 2]) / long;
    if (Math.abs(f) < 1e-9) { if (Math.abs(e) > size) return Infinity; continue; }
    const [a, c] = [(e - size) / f, (e + size) / f];
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
  }
  return near <= far && far > 0 ? Math.max(near, 0) : Infinity;
};
/** By how near the ray comes to the line between the ends, in a space where a flat tube is round. */
const meetsTube = (from, way, t, wider, isCut) => {
  let [p, w, a, b] = [from, way, [t[0], t[1], t[2]], [t[4], t[5], t[6]]];
  const flat = t[11];
  if (flat !== 1) {
    const thin = unit(cross(sub(b, a), [t[8], t[9], t[10]])), more = 1 / flat - 1;
    [p, w, a, b] = [p, w, a, b].map((is) => add(is, thin, dot(is, thin) * more));
  }
  const speed = Math.hypot(...w) || 1, u = w.map((is) => is / speed), v = sub(b, a), off = sub(p, a);
  const long = dot(v, v) || 1e-9, across = dot(u, v), c = dot(u, off), f = dot(v, off), under = long - across * across;
  const s = Math.max(0, Math.min(1, under > 1e-9 ? (f - across * c) / under : 0));
  const near = [a[0] + v[0] * s, a[1] + v[1] * s, a[2] + v[2] * s], at = dot(sub(near, p), u);
  const gap = Math.hypot(...sub(add(p, u, at), near)), size = t[3] + (t[7] - t[3]) * s + wider;
  if (gap > (isCut && (s === 0 || s === 1) ? Math.max(wider, size * 0.4) : size)) return Infinity;
  const far = (at - Math.sqrt(Math.max(0, size * size - gap * gap))) / speed;
  return at > 0 ? Math.max(far, 0) : Infinity;
};
/** How far along a ray it first meets a part, in lengths of `way`, or Infinity. `wider` is added all round. */
export const meet = (from, way, part, wider = 0) => (part.is ? meetsBox(from, way, part.is, wider) : meetsTube(from, way, part.ends, wider, part.cut));
