// What a game remembers, in this browser and nowhere else: one record, with the version of its shape.

/** `kept` is the browser's storage, or nothing. `failed` is told once if a record couldn't be written there. */
export const save = (name, kept, failed = () => {}) => {
  let record = null, hasFailed = false;
  try { record = kept?.getItem(name) ?? null; } catch { /* There's nothing to go on from, then. */ }
  return {
    /** What a game is given. */
    game: {
      /** The record, or null if there is none or it's from another version. */
      read(version) {
        try {
          const was = JSON.parse(record);
          return was?.version === version ? was.record : null;
        } catch { return null; }
      },
      write(version, now) {
        record = JSON.stringify({ version, record: now });
        try { kept.setItem(name, record); } catch {
          if (!hasFailed) failed();
          hasFailed = true;
        }
      },
    },
    exists: () => record !== null,
    forget() {
      record = null;
      try { kept?.removeItem(name); } catch { /* It was never there. */ }
    },
  };
};
