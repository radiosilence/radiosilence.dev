// A direction and its duration in steps. Return uses the same control as a live press.
export const runs = [
  "R80 D57 S15 R24 D43 R240",
  "R122 S15 R59 U40 R220",
  "R88 D45 S15 R41 D36 R220",
  "R86 D24 L24 S15 R46 D24 R220",
  "R75 S15 R92 U34 R33 S15 R20 U39 R220",
];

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
