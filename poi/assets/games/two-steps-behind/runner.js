import { rooms } from "./market.js";

// A direction and its duration in steps. Return uses the same control as a live press.
export const runs = rooms.map((room) => room.route);

const direction = {
  R: { dx: 1 }, L: { dx: -1 }, U: { dy: -1 }, D: { dy: 1 },
  S: { pull: true },
};

export function* replay(plan) {
  for (const command of plan.split(" ")) {
    const action = direction[command[0]];
    for (let t = 0; t < Number(command.slice(1)); t++) yield action.pull && t ? {} : action;
  }
}
