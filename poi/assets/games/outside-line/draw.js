// The few things that everything drawn here is made with.

const SVG = "http://www.w3.org/2000/svg";

/** An SVG element, with its attributes and what goes in it. */
export const svg = (kind, of = {}, ...within) => {
  const is = document.createElementNS(SVG, kind);
  for (const [name, value] of Object.entries(of)) is.setAttribute(name, value);
  is.append(...within);
  return is;
};
export const html = (kind, of = {}, ...within) => {
  const { data, aria, ...rest } = of;
  const is = Object.assign(document.createElement(kind), rest);
  Object.assign(is.dataset, data);
  for (const [name, value] of Object.entries(aria ?? {})) is.setAttribute(`aria-${name}`, value);
  is.append(...within.filter((one) => one !== undefined && one !== false));
  return is;
};
export const move = (is, of) => {
  for (const [name, value] of Object.entries(of)) if (is.getAttribute(name) !== String(value)) is.setAttribute(name, value);
};
export const path = (d, fill, of = {}) => svg("path", { d, fill, ...of });
export const line = (d, stroke, width, of = {}) => svg("path", {
  d, stroke, "stroke-width": width, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...of,
});
export const box = (x, y, width, height, fill, of = {}) => svg("rect", { x, y, width, height, fill, ...of });
export const disc = (cx, cy, r, fill, of = {}) => svg("circle", { cx, cy, r, fill, ...of });
export const group = (of, ...within) => svg("g", of, ...within);

const parts = (colour) => [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16));
/** A colour that is `share` of the way from one to another. */
export const mix = (from, to, share) => {
  const [a, b] = [parts(from), parts(to)];
  return `#${a.map((one, at) => Math.round(one + (b[at] - one) * share).toString(16).padStart(2, "0")).join("")}`;
};
/** Short numbers, since there are a lot of them. */
export const at = (...all) => all.map((one) => Math.round(one * 100) / 100).join(" ");
