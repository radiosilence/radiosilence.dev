// What a game remembers, in this browser and nowhere else: one record, with the version of its shape. The page may be open in
// two tabs, so a record is only ever written by a tab that knows what's in it.

const opened = (text) => { try { return JSON.parse(text) ?? {}; } catch { return {}; } };
const recordIn = (text, version) => { const was = opened(text); return was.version === version ? was.record ?? null : null; };

/** `kept` is the browser's storage, or nothing. `failed` is told once if a record couldn't be written there, and `refused` is
 *  told whenever one wasn't written because of what another tab has done. */
export const save = (name, kept, failed = () => {}, refused = () => {}) => {
  // `seen` is the text that the game last read or wrote, once it has done either, and `own` is what the storage wouldn't take.
  let seen, own = null, join, isOwn = false, hasFailed = false;
  const look = () => {
    if (isOwn) return own;
    try { return kept?.getItem(name) ?? null; } catch { return null; }
  };
  /** What another tab has done that leaves this one's game behind: "forgotten", "ahead" or nothing. */
  const behind = () => {
    const now = look();
    if (seen === undefined || seen === now) return "";
    // A record has the same id for as long as it lasts, so another one means that the first was forgotten.
    if (seen !== null && (now === null || opened(now).id !== opened(seen).id)) return "forgotten";
    return join ? "" : "ahead";
  };
  return {
    /** What a game is given. */
    game: {
      /** The record, or null if there is none or it's from another version. */
      read(version) {
        seen = look();
        return recordIn(seen, version);
      },
      /** For best scores: `how(was, now)` makes one record of the one that's kept and the one that's written. */
      joins(how) { join = how; },
      /** Keeps a record, and answers with what was kept. */
      write(version, now) {
        if (behind()) { refused(); return now; }
        const text = look(), was = join ? recordIn(text, version) : null, record = was === null ? now : join(was, now);
        const id = text === null ? crypto.getRandomValues(new Uint32Array(1))[0] : opened(text).id;
        seen = JSON.stringify({ id, version, record });
        try { kept.setItem(name, seen); isOwn = false; } catch {
          own = seen;
          isOwn = true;
          if (!hasFailed) failed();
          hasFailed = true;
        }
        return record;
      },
    },
    behind,
    /** The next game hasn't read anything yet. */
    begin() { seen = join = undefined; },
    exists: () => look() !== null,
    forget() {
      isOwn = false;
      own = null;
      try { kept?.removeItem(name); } catch { /* It was never there. */ }
    },
  };
};
