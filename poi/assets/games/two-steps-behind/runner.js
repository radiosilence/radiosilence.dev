// A direction and its duration in steps. Return uses the same control as a live press.
export const runs = [
  "R122 S15 R250",
  "R82 S15 R92 U40 R96 S15 R240",
  "R124 S15 R54 D36 R96 S15 R240",
  "R81 E11 D14 W11 L25 S15 R40 D30 R240",
  "R75 S15 R92 U38 R42 S15 U38 R240",
];

const direction = {
  R: { dx: 1 }, L: { dx: -1 }, U: { dy: -1 }, D: { dy: 1 },
  E: { dx: 1, dy: 1 }, W: { dx: -1, dy: 1 }, S: { pull: true },
};

export function* replay(plan) {
  for (const command of plan.split(" ")) {
    const action = direction[command[0]];
    for (let t = 0; t < Number(command.slice(1)); t++) yield action.pull && t ? {} : action;
  }
}
