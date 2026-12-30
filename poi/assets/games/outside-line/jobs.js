// The city's machines to go through, and the buildings. Doors, phones and guards are [floor, x, …], the ground floor is 0,
// and a building is 48 wide.

/** `lag` is what a machine adds to every order, and `hold` how long it keeps the trace busy, both in seconds. */
export const HOPS = [
  { id: "dentist", name: "Dentist", lag: 0.2, hold: 16 },
  { id: "library", name: "Library", lag: 0.3, hold: 24 },
  { id: "carpark", name: "Car park", lag: 0.45, hold: 34 },
  { id: "bowling", name: "Bowling alley", lag: 0.6, hold: 46 },
  { id: "aquarium", name: "Aquarium", lag: 0.85, hold: 66 },
];

export const JOBS = [
  {
    id: "teeth", name: "Low tide", wants: "Somebody's dentures are in the lost property of a closed ferry office. He'd like them before the wedding.",
    floors: 1, doors: [[0, 13], [0, 27], [0, 42]], phones: [], lights: [], nooks: [], guards: [],
    path: [[0, 1], [0, 35, "work"], [0, 47]],
  },
  {
    id: "umbrella", name: "The umbrella", wants: "A solicitor has the only copy of a will. It's rolled up in an umbrella, and he's about to lose it on purpose.",
    floors: 1, doors: [[0, 9], [0, 35]], phones: [[0, 32]], lights: [], nooks: [[0, 18]],
    guards: [[0, 12, 31, 24, -1]],
    path: [[0, 1], [0, 41, "work"], [0, 47]],
  },
  {
    id: "piano", name: "Two of everything", wants: "An auction house keeps two sets of books. The honest one is upstairs, under the piano.",
    floors: 2, doors: [[0, 11], [0, 33], [1, 30]], phones: [[0, 14], [1, 8]], lights: [[1, 14, 29]], nooks: [[0, 24], [1, 34]],
    guards: [[0, 13, 31, 28, -1], [1, 10, 28, 12, 1]],
    path: [[0, 1], [0, 44], [1, 44], [1, 20, "work"], [1, 44], [0, 44], [0, 47]],
  },
  {
    id: "clinic", name: "Visiting hours", wants: "A clinic is discharging a man who hasn't been admitted. Take his chart, and he can't be anybody's patient.",
    floors: 2, doors: [[0, 8], [0, 24], [0, 40], [1, 26]], phones: [[0, 21], [0, 37], [1, 45]], lights: [[1, 27, 41]], nooks: [[0, 15], [0, 31], [1, 34], [1, 20]],
    guards: [[0, 10, 22, 20, -1], [0, 26, 38, 28, 1], [1, 28, 43, 40, -1]],
    path: [[0, 1], [0, 46], [1, 46], [1, 12, "work"], [1, 2], [0, 2], [0, 1]],
  },
  {
    id: "bank", name: "Safe hands", wants: "A bank has lost a widow's box. It's on the second floor, where they lost it.",
    floors: 3, doors: [[0, 12], [1, 34], [1, 14], [2, 20], [2, 36]], phones: [[0, 30], [1, 31], [1, 5], [2, 45]], lights: [[1, 15, 33], [2, 21, 35]],
    nooks: [[0, 22], [1, 25], [2, 28], [1, 9]],
    guards: [[0, 14, 40, 34, -1], [1, 16, 32, 18, 1], [2, 22, 44, 40, -1]],
    path: [[0, 1], [0, 45], [1, 45], [1, 3], [2, 3], [2, 40, "work"], [2, 47], [1, 47], [0, 47]],
  },
];
