// What goes on between jobs: who asks, who has stopped asking, which machines can be used, and what's in the tin.

import { HOME, HOPS, JOBS } from "./jobs.js";

export const FLOWERS = 60;
/** How many cards have to be dealt with, one way or the other, before the next one comes. */
const COMES = { teeth: 0, umbrella: 1, overdue: 1, piano: 2, petition: 3, clinic: 4, hotel: 4, brass: 5, box: 6, pell: 6 };

export const fresh = () => ({ nights: 0, word: 0, money: 0, jobs: {}, due: {}, shut: {}, isOver: false });
/** What was saved, without whatever in it isn't what a campaign is made of. */
export const restored = (record) => {
  const was = record ?? {}, kept = fresh(), ids = (all) => all.map(({ id }) => id);
  const only = (of, all, may) => Object.fromEntries(ids(all).filter((id) => may(was[of]?.[id])).map((id) => [id, was[of][id]]));
  for (const many of ["nights", "word", "money"]) if (Number.isFinite(was[many])) kept[many] = was[many];
  return {
    ...kept, isOver: was.isOver === true,
    jobs: only("jobs", JOBS, (is) => is === "done" || is === "refused"), due: only("due", HOPS, Number.isFinite), shut: only("shut", HOPS, (is) => is === true),
  };
};
const settled = ({ jobs }) => Object.keys(jobs).length;
const isWilling = (kept, { needs }) => !needs || needs(kept);

/** The cards in the rack. One that's lost would have been there if it weren't for something that the player did. */
export const cards = (kept) => JOBS.filter(({ id }) => COMES[id] <= settled(kept) && !kept.jobs[id])
  .map((job) => ({ job, isLost: !isWilling(kept, job) })).filter(({ job, isLost }) => !isLost || job.lost)
  .sort((a, b) => a.isLost - b.isLost);
/** It's time for the last job when nobody has anything else to ask. */
export const isLast = (kept) => !kept.isOver && !cards(kept).some(({ isLost }) => !isLost);

export const machines = (kept, job) => HOPS.filter((hop) => isWilling(kept, hop)).map((hop) => {
  const isRead = kept.due[hop.id] === kept.nights;
  return { ...hop, isRead, isShut: Boolean(kept.shut[hop.id]) || job.shuts === hop.id, isBusy: job.shuts === hop.id, hold: isRead ? hop.hold / 2 : hop.hold };
});

/** A job that's done. `names` are the machines that still have the player's name. */
export const settle = (kept, job, names) => {
  if (job.id === HOME.id) { kept.isOver = true; return; }
  if (kept.jobs[job.id] === "done") return;
  kept.jobs[job.id] = "done";
  kept.nights += 1;
  kept.word += job.word;
  kept.money += job.pays;
  for (const id of names) kept.due[id] = kept.nights + 1;
};
export const refuse = (kept, job) => {
  kept.jobs[job.id] = "refused";
  if (job.id === "petition") { kept.word += 1; kept.shut.carpark = true; }
};
export const flowers = (kept, id) => {
  if (kept.money < FLOWERS) return false;
  kept.money -= FLOWERS;
  delete kept.due[id];
  delete kept.shut[id];
  return true;
};

export const word = ({ word: is }) => {
  if (is <= -2) return "People cross the road when they see you.";
  if (is <= 1) return "Hardly anybody knows that you do this.";
  if (is <= 4) return "People say that you're all right.";
  return "People have started leaving jam.";
};

/** Whoever the player has helped turns up on the last night, and whoever they haven't doesn't. */
export const friends = ({ jobs }) => ({ widow: jobs.box === "done" || jobs.pell === "done", band: jobs.brass === "done", isAlone: jobs.petition === "done" });
export const homeFor = (kept) => {
  const { widow, band, isAlone } = friends(kept), job = { ...HOME, friends: { widow, band } };
  return isAlone ? { ...job, guards: [...job.guards, [1, 34, 44, 40, 1]] } : job;
};
