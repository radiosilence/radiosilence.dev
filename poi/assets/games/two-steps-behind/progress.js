// What is kept between visits. Records without an `edition` are from before these five rooms were rebuilt.
const EDITION = 2;
const rebuilt = new Set([13, 14, 16, 20, 22]);

/** Whatever was kept, as something to go on from: the room to open, the furthest one unlocked and the fewest pulls in each. */
export const recall = (record, count) => {
  const room = (n) => (Number.isInteger(n) && n >= 0 && n < count ? n : 0);
  const level = room(record?.level - 1), best = Array.isArray(record?.best) ? record.best : [];
  return {
    level,
    unlocked: Math.max(level, room(record?.unlocked)),
    best: Array.from({ length: count }, (_, i) => {
      const isOld = record?.edition !== EDITION && rebuilt.has(i);
      return Number.isInteger(best[i]) && best[i] > 0 && !isOld ? best[i] : null;
    }),
  };
};

export const kept = ({ unlocked, best }) => ({ edition: EDITION, level: unlocked + 1, unlocked, best });

/** One record of what two tabs have kept: the furthest room and the fewest pulls of either. */
export const join = (was, now) => {
  const { unlocked, best } = recall(was, now.best.length);
  const fewest = best.map((pulls, i) => Math.min(pulls ?? Infinity, now.best[i] ?? Infinity));
  return kept({ unlocked: Math.max(unlocked, now.unlocked), best: fewest.map((pulls) => (pulls < Infinity ? pulls : null)) });
};
