// Everything between the jobs: the rack of cards, the route, what came of it, and the end.

import { FLOWERS, cards, flowers, friends, machines, refuse, word } from "./campaign.js";
import { building, roofs } from "./city.js";
import { box, disc, group, html, line, svg } from "./draw.js";
import { JOBS } from "./jobs.js";
import { PIA, YOU, figure } from "./people.js";
import { place, thing } from "./place.js";
import { strip } from "./scene.js";
import { RATE, RULES, begin, step } from "./sim.js";

const money = (many) => `£${many.toLocaleString("en-GB")}`;
const fee = (job) => (job.inKind ? job.inKind : money(job.pays));
const key = (text, onclick, of = {}) => html("button", { type: "button", className: "key", textContent: text, onclick, ...of });

/** How long a job takes when every door is open and nobody's in. */
const walk = (job) => {
  const state = begin({ ...job, doors: [], guards: [] }, [], 1);
  while (!state.over) step(state);
  return Math.round(state.tick / RATE);
};

const drawing = (kind, big = 1) => svg("svg", { viewBox: "-22 -36 44 40", class: "thing", "aria-hidden": true }, group({ transform: `scale(${big})` }, ...thing(kind).childNodes));

/** The rack that the cards come in. */
export const rack = (kept, { chosen, choose, take, changed }) => {
  const all = cards(kept), done = JOBS.filter(({ id }) => kept.jobs[id] === "done"), { job, isLost, isDone } = chosen;
  const slot = (one, of, text) => html("button", {
    type: "button", className: `slot ${of}`, onclick: () => choose({ job: one, isLost: of === "lost", isDone: of === "done" }), aria: { pressed: one === job },
  }, html("b", { textContent: one.name }), html("span", { textContent: text }));
  const paper = html("article", { className: `paper ${isLost ? "lost" : ""}` }, html("div", { className: "top" }, html("div", {}, html("h2", { textContent: job.name }), html("p", { className: "from", textContent: job.from })), drawing(job.thing, job.isBig ? 1 : 1.900)),
    html("p", { className: "wants", textContent: isLost ? job.lost : job.wants }),
    ...(isDone ? [html("p", { className: "after", textContent: job.done })] : isLost ? [] : [html("p", { className: "fee" }, "Pays ", html("b", { textContent: fee(job) }))]),
    ...(isLost ? [] : [html("div", { className: "keys" }, key(isDone ? "Do it again, for nothing" : "Take it", () => take(job), { className: "key go" }),
      !isDone && key("Say no", () => { refuse(kept, job); changed(job); }))]));
  return html("div", { className: "desk rack" },
    html("div", { className: "slots" }, ...all.map((one) => slot(one.job, one.isLost ? "lost" : "open", one.isLost ? "Not asking now" : fee(one.job))), ...done.map((one) => slot(one, "done", "Done")), ...Array.from({ length: Math.max(0, 5 - all.length - done.length) }, () => html("i", { className: "slot none" }))),
    paper, html("p", { className: "tin" }, html("b", { textContent: `${money(kept.money)} in the tin.` }), ` ${word(kept)}`));
};

/** Choosing whose machines to go through. */
export const route = (kept, job, { picked, change, ring, back, spent }) => {
  const all = machines(kept, job), hops = picked.map((id) => all.find((one) => one.id === id)), late = hops.reduce((sum, one) => sum + one.lag, 0.2), long = hops.reduce((sum, one) => sum + one.hold, 18), needs = walk(job), most = 190;
  const sky = strip(job, hops), bar = (name, many, text) => html("div", { className: "bar" }, html("span", { textContent: name }), html("i", { className: name === "His climb" ? "his" : "hers" }), html("b", { textContent: text }));
  const [his, hers] = [bar("His climb", long, `${long} s`), bar("Her walk", needs, `${needs} s`)];
  his.querySelector("i").style.width = `${(long / most) * 60}%`;
  hers.querySelector("i").style.width = `${(needs / most) * 60}%`;
  const toggle = (id) => change(picked.includes(id) ? picked.filter((one) => one !== id) : [...picked, id]);
  const shelf = html("div", { className: "shelf" }, ...all.map((one, many) => {
    const order = picked.indexOf(one.id), made = building(one.id, job);
    made.says(order >= 0 ? "lit" : "dark");
    const isOut = one.isShut;
    return html("div", { className: "machine" }, html("button", { type: "button", disabled: isOut, onclick: () => toggle(one.id), title: one.says, aria: { pressed: order >= 0, label: `${one.name}. Orders are ${one.lag} seconds later. The climb is ${one.hold} seconds longer.` } },
      svg("svg", { viewBox: "-42 -76 84 80", "aria-hidden": true }, made.is), html("b", { textContent: `${many + 1} ${one.name}` }), html("span", { textContent: one.isBusy ? "Pia's in it" : isOut ? "Won't have you" : `${one.lag} s late` }), html("span", { className: one.isRead ? "read" : "", textContent: isOut ? "" : one.isRead ? `They know. ${one.hold} s` : `${one.hold} s to climb` }),
      ...(order >= 0 ? [html("em", { textContent: order + 1 })] : [])),
    ...((one.isRead || (one.isShut && !one.isBusy)) && kept.money >= FLOWERS ? [html("button", { type: "button", className: "flowers", textContent: `Send flowers, ${money(FLOWERS)}`, onclick: () => { flowers(kept, one.id); spent(); } })] : []));
  }));
  const is = html("div", { className: "desk route" }, html("div", { className: "glass wire" }, sky.is), shelf,
    html("div", { className: "sums" }, html("p", { className: "late" }, html("b", { textContent: `${late.toFixed(1)} s` }), html("span", { textContent: "before an order arrives" })),
      html("div", { className: "bars" }, his, hers, html("p", { textContent: `He gains ${RULES.gain / RATE} s on every order that he meets.` }))),
    html("div", { className: "keys" }, key("Ring Pia", ring, { className: "key go" }), key("Another card", back)));
  return { is, sky };
};

/** What came of a job, over the wire, so that the building is still there to look at. */
export const letter = (title, lines, buttons) => html("div", { className: "letter" }, html("h2", { textContent: title }), ...lines.filter(Boolean).map((text) => html("p", { textContent: text })),
  html("div", { className: "keys" }, ...buttons.map(([text, does], one) => key(text, does, { className: one ? "key" : "key go" }))));

/** The bus stop, on the last night. */
export const ending = (kept, again) => {
  const { widow, band, isAlone } = friends(kept), home = { floors: 3, path: [], doors: [], things: [], look: { wall: "#8f9f78", low: "#56664c", body: "#a5533f", roof: "#4a4550", kind: "chimneys", sky: "#1a2238", sign: "" } };
  const made = place(home), foot = made.tall, street = 640, everyone = [];
  const stand = (look, x, does, way = 1, size = 1) => { const one = figure(look); one.draw({ does, way, tick: 9, far: 3 }); one.is.setAttribute("transform", `translate(${x} ${foot + 7}) scale(${size})`); everyone.push(one.is); return one; };
  stand(YOU, 596, "held").is.firstChild.append(group({ transform: "translate(5 -14) scale(.8)" }, thing("cat")));
  stand(PIA, 618, "talk", -1);
  if (widow) { stand({ ...PIA, isPia: false, isYou: true, coat: "#6b4a78", trim: "#efe7d2", skin: "#6d4632", hair: "#d8d2c8", stoop: 1.200, hem: 0.2 }, 668, "stand", -1); everyone.push(group({ transform: `translate(661 ${foot - 7})` }, box(-3, -6, 6, 7, "#7a2f55", { rx: 1 }), box(-3.200, -7.200, 6.400, 2, "#efe7d2"))); }
  if (band) stand({ ...YOU, tall: 26, coat: "#c4503f", hair: "#1c1716", skin: "#8a5a42" }, 696, "stand", -1).is.firstChild.append(group({ transform: "translate(1 -9) scale(.85)" }, thing("tuba")));
  const n9 = group({ transform: `translate(${street + 128} ${foot + 23}) scale(1.500)` }, box(-44, -33, 88, 28, "#c4503f", { rx: 3 }), box(-44, -46, 88, 14, "#c4503f", { rx: 3 }), box(-44, -19, 88, 2.500, "#efe7d2"), ...[0, 1, 2, 3, 4].flatMap((one) => [box(-39 + one * 14, -30, 11, 9, "#ffdf9a"), box(-39 + one * 16, -43, 13, 7.500, "#ffdf9a")]), ...[-26, 25].flatMap((x) => [disc(x, -4.500, 5.500, "#141724"), disc(x, -4.500, 2.200, "#7d858c")]), box(36, -44, 7, 5, "#141724"));
  const picture = svg("svg", { viewBox: `470 ${foot - 128} 420 168`, preserveAspectRatio: "xMidYMax slice", "aria-hidden": true }, made.is, roofs(0, 0, "none", 1, 0), n9, ...everyone, line("", "none", 0));
  const said = [
    "The bus was late as well. Pia says that's four fingers' worth of luck.",
    isAlone ? "Nobody else came. The hall is flats now." : widow && band ? "There are two seats at the front, and a jar of plum jam to get through." : widow ? "There's a jar of plum jam to get through before the end of the line." : band ? "You could hear the tuba as far as the bridge." : "The two of you had the top deck.",
    `${money(kept.money)} in the tin. ${kept.nights} jobs. ${kept.money > 2000 ? "Pia counted it, and then she looked out of the window for a while." : "Pia would like you to know that it isn't much, for the knees."}`,
  ];
  return html("div", { className: "desk ending" }, html("div", { className: "glass" }, picture), html("h2", { textContent: "The N9, all stops" }), ...said.map((text) => html("p", { textContent: text })), html("div", { className: "keys" }, key("Start again from the first card", again, { className: "key go" })));
};
