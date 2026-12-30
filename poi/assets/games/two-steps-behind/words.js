// What the line under the room says, and what is said of a finished one.
import { atDoor, enemy, lit, onLine, open, wound } from "./room.js";

/** From this room on, somebody finds out what to do before they are told. */
export const ALONE = 6;

/** `help` is whether to say what to do next, and without it there may be nothing to say. `press` is what pulls the line. */
export function hint(s, { help = true, press = "Space" } = {}) {
  if (s.lost) return s.lost;
  if (s.won) return s.room.quip;
  if (s.time < s.until) return s.notice;
  if (s.closes) return atDoor(s, s.player) ? "Hold the lift for the porter." : "Get both of you inside before the lift shuts.";
  if (s.index < 2 && s.sweep) return "Hold on to the cake.";
  // Nothing is left to do, though the line is still coming in.
  if (open(s)) return s.room.shutter ? "Get both of you inside before the lift shuts." : s.room.quip;
  if (!help) return "";
  if (s.ice) {
    if (s.index === 1 && onLine(s, s.room.grip)) return `${press} pulls the ice. Can you take the guard too?`;
    return "Pull the blue ring before the porter steps on the ice.";
  }
  if (s.winch) {
    return wound([s.porter, ...s.path], s.winch).turn === 1
      ? `Press ${press} to turn the winch.` : "Walk all the way round, close to the winch, to lift the shutter.";
  }
  if (s.tray) return "Pull the trolley to the porter while he’s on the pad.";
  const left = s.guards.filter((g) => !g.gone);
  if (s.room.linked && left.some((g) => g.age >= 0)) return "Linked guards. Get both white rings on one line.";
  if (s.bell) return "Lead the porter over the bell. Only his boots ring it.";
  if (s.tickets) return "Collect the slips in one pull. Walk from the highest to 1.";
  if (s.room.linked) return "Linked guards. Get both white rings on one line.";
  if (s.index > 1) return left.length > 1 ? "Draw the guards onto your line." : "Draw the guard onto your line.";
  const [g] = left;
  if (g.age < 0) return "Cross the red ring. Keep moving to protect the cake.";
  if (lit(g)) return "He charges when his lamps are out.";
  return onLine(s, enemy(g)) ? `Press ${press} to sweep back through the guard.` : "Keep going. Watch for the white ring.";
}

const many = (n) => `${n} ${n === 1 ? "pull" : "pulls"}`;
export const verdict = (n, target) =>
  `${many(n)}, ${n > target ? `${target} is possible` : n < target ? "fewer than we managed" : "the fewest"}`;
