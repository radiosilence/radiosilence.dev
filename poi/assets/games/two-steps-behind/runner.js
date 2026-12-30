import { rooms } from "./market.js";

// A direction and its duration in steps. Return uses the same control as a live press.
export const runs = rooms.map((room) => room.route);
export const pulls = (plan) => plan.split("S15").length - 1;
/** The fewest pulls that are known to clear each room. */
export const targets = rooms.map((room) => pulls(room.fewest ?? room.route));

const direction = {
  R: { dx: 1 }, L: { dx: -1 }, U: { dy: -1 }, D: { dy: 1 },
  UR: { dx: 1, dy: -1 }, UL: { dx: -1, dy: -1 }, DR: { dx: 1, dy: 1 }, DL: { dx: -1, dy: 1 },
  S: { pull: true },
};

export function* replay(plan) {
  for (const command of plan.split(" ")) {
    const [, name, steps] = command.match(/^([A-Z]+)(\d+)$/);
    const action = direction[name];
    for (let t = 0; t < Number(steps); t++) yield action.pull && t ? {} : action;
  }
}
