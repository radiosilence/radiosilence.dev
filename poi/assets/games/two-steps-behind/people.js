// Each row is a pair of pixels high. The boots move independently of the upper body.
const palette = {
  k: "#0b1522", b: "#17293b", s: "#355064", l: "#608697",
  f: "#f6b477", a: "#c27552", h: "#ffdd9c", p: "#824536",
  w: "#fffae9", i: "#a9ced8", d: "#58829d", r: "#e24239", R: "#ff7552",
  y: "#ffce40", Y: "#ffe779", o: "#c76b28", n: "#773c28", t: "#594938",
  m: "#ff94a0", u: "#ae3042",
};
const runner = [
  ".....kkkkkk.....",
  "...kkssbbbbkk...",
  "..kbsllsbbbbbkk.",
  "..kbsbbbbbbbbbk.",
  ".kbbbbbkkbbbbk..",
  ".kkbbkkhhkkfk...",
  "..kbkfhhffhfk...",
  "..kafbfkffkfk...",
  "...kpafhffafk...",
  "....kpaaffak....",
  "..kkwwkrrrkkk...",
  ".kwiwwirruwwik..",
  "kwwiwwwwruwwwik.",
  "kiikwwwwwwiwiik.",
  "kddkwiwwwwiiddk.",
  "kafkwiwwwwwkaak.",
  ".kkkwiwwwiikkk..",
  "...kdiwwiiidk...",
  "...kkkkkkkkkk...",
];
const porter = [
  ".....kkkkkk.....",
  "....kYYYYyyk....",
  "...kYYYyyyyok...",
  "..kyyyyyyyyook..",
  ".kYYYYYYYYyyook.",
  ".kooyyyyyyyyook.",
  "..kbnffaaffnk...",
  "..kpfhkffkhfk...",
  "...kafaaafapk...",
  "...kpawwwwapk...",
  "..kkkpaffapkkk..",
  ".kYYyknnnnkyyok.",
  "kYYyooooooyYyok.",
  "kyykkoyyyooyook.",
  "kofakyYkyyykaak.",
  ".kkkyyYYYYyokk..",
  "...koyyyyyook...",
  "...knooooonnk...",
  "...kkkkkkkkkk...",
];
const guard = [
  "....kkkkkkkk....",
  "...kbbssbbbbk...",
  "..kbssbbbbbbbk..",
  "..kbkkkkkkkkbk..",
  ".kkrrRRRRrrrukk.",
  ".kuurrrrrrrruuk.",
  "..kafhhffhhfpk..",
  "..kkkiskkkiskk..",
  "..kakkkffkkkak..",
  "...kpttaattpk...",
  "..kkkpttttpkkk..",
  ".kRRrbkkkkbrRrk.",
  "kRrrksbbbbskrruk",
  "krrukbsbbsbkuruk",
  "kuukkbbbbbbkkuuk",
  "kbbkksbbbbskkbbk",
  ".kkkrrukkurukkk.",
  "...kbbbbbbbbk...",
  "...kkkkkkkkkk...",
];
const cake = [
  ".......Y.......",
  "......Yy.......",
  ".......o.......",
  "....r..w..r....",
  "..kuRuwmwuRuk..",
  ".kwwwwwwwwwwwk.",
  ".kmmwwmmmwwmmk.",
  ".kowmwmwmwmwok.",
  ".koyyyyyyyyyok.",
  ".kmmmmmmmmmmmk.",
  "kwwwwwwwwwwwwwk",
  ".kdddddddddddk.",
  "..kkkkkkkkkkk..",
];

function stamp(c, rows, left, top) {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    for (let j = 0; j < row.length; j++) {
      if (row[j] === ".") continue;
      c.fillStyle = palette[row[j]];
      c.fillRect(left + 2 * j, top + 2 * i, 2, 2);
    }
  }
}

export function person(c, kind, point, { stride = 0, lift = 0, angle = 0, wobble = 0, drop = 0, party = false } = {}) {
  c.save();
  c.translate(Math.round(point.x), Math.round(point.y));
  c.fillStyle = "#05111d69";
  c.fillRect(-17, 8, 34, 6);
  c.fillRect(-12, 6, 24, 10);
  c.translate(0, -lift);
  c.rotate(angle);
  for (const side of [-1, 1]) {
    c.fillStyle = palette.k;
    c.fillRect(6 * side - 5, side * stride, 10, 12);
    c.fillStyle = palette.s;
    c.fillRect(6 * side - 3, 5 + side * stride, 6, 3);
  }
  stamp(c, kind === "porter" ? porter : kind === "guard" ? guard : runner, -16, -32 - Math.abs(stride) / 2);
  if (kind === "porter") {
    c.translate(14 + drop, -8 - wobble + drop * 0.7);
    c.rotate(drop / 17 + wobble / 65);
    if (party) c.rotate(Math.PI / 2);
    stamp(c, cake, -14, -16);
  }
  c.restore();
}
