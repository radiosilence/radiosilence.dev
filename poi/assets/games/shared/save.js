// What a game remembers, in this browser and nowhere else: one record, with the version of its shape. The page may be open in
// two tabs, so a record is only ever written by a tab that knows what's in it.

const opened = (text) => { try { return JSON.parse(text) ?? {}; } catch { return {}; } };
const recordIn = (text, version) => { const was = opened(text); return was.version === version ? was.record ?? null : null; };
// Milliseconds. What another tab did in its turn can reach this one after the turn itself does, so a tab waits before it looks.
const ARRIVES = 100;

/** `kept` is the browser's storage, or nothing. `failed` is told once if a record couldn't be written there, and `refused` is
 *  told whenever one wasn't written because of what another tab has done. With `locks`, the browser's own, two tabs can't write
 *  or forget at the same time. Without them each does it at once. */
export const save = (name, kept, failed = () => {}, refused = () => {}, locks = undefined) => {
  // `seen` is what the storage had when the game last read or wrote. `own` is what the game has written since, for as long as the
  // storage hasn't got it: until it's this tab's turn, or for good if there's no room.
  let seen, own = null, join, hasFailed = false;
  const stored = () => { try { return kept?.getItem(name) ?? null; } catch { return null; } };
  const whole = (version) => {
    const was = recordIn(stored(), version), now = recordIn(own, version);
    return join && was !== null && now !== null ? join(was, now) : now ?? was;
  };
  /** What another tab has done that leaves this one's game behind: "forgotten", "ahead" or nothing. */
  const behind = () => {
    const now = stored();
    if (seen === undefined || seen === now) return "";
    // A record has the same id for as long as it lasts, so another one means that the first was forgotten.
    if (seen !== null && (now === null || opened(now).id !== opened(seen).id)) return "forgotten";
    return join ? "" : "ahead";
  };

  const waiting = new Set();
  /** Does something when it's this tab's turn, and answers with what came of it. */
  const alone = (does) => new Promise((done) => {
    const once = () => { if (waiting.delete(once)) done(does()); };
    waiting.add(once);
    if (locks) locks.request(name, () => new Promise((over) => setTimeout(() => over(once()), ARRIVES))).catch(once);
    else once();
  });
  const put = () => {
    if (own === null) return;
    // Another tab may have had its turn since the game wrote.
    if (behind()) { own = null; refused(); return; }
    seen = stored();
    const { version } = opened(own), id = seen === null ? crypto.getRandomValues(new Uint32Array(1))[0] : opened(seen).id;
    const text = JSON.stringify({ id, version, record: whole(version) });
    try { kept.setItem(name, text); seen = text; own = null; } catch {
      if (!hasFailed) failed();
      hasFailed = true;
    }
  };

  return {
    /** What a game is given. */
    game: {
      /** The record, or null if there is none or it's from another version. */
      read(version) {
        if (behind()) own = null;
        seen = stored();
        return whole(version);
      },
      /** For best scores: `how(was, now)` makes one record of the one that's kept and the one that's written. */
      joins(how) { join = how; },
      /** Keeps a record, and answers with what is kept. */
      write(version, now) {
        if (behind()) { refused(); return now; }
        const mine = recordIn(own, version);
        own = JSON.stringify({ version, record: join && mine !== null ? join(mine, now) : now });
        const is = join ? whole(version) : now;
        alone(put);
        return is;
      },
    },
    behind,
    /** The next game hasn't read anything yet, though it may still get what the storage hasn't. */
    begin() {
      if (behind()) own = null;
      if (own === null) seen = undefined;
    },
    exists: () => (own ?? stored()) !== null,
    /** Answers whether the record has gone, once it's known. */
    forget: () => alone(() => {
      try {
        kept?.removeItem(name);
        if ((kept?.getItem(name) ?? null) !== null) return false;
      } catch { return false; }
      own = null;
      return true;
    }),
    /** The page is closing, and may not get another turn. */
    hurry() { for (const once of waiting) once(); },
  };
};
