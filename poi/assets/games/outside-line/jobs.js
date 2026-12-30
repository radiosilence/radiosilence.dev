// The city's machines to go through, and the buildings. Doors, phones and guards are [floor, x, …], the ground floor is 0,
// and a building is 48 wide.

/** `lag` is what a machine adds to every order, and `hold` how long it keeps the trace busy, both in seconds. */
export const HOPS = [
  { id: "dentist", name: "Dentist", lag: 0.2, hold: 12 },
  { id: "library", name: "Library", lag: 0.3, hold: 16 },
  { id: "carpark", name: "Car park", lag: 0.45, hold: 23 },
  { id: "bowling", name: "Bowling alley", lag: 0.6, hold: 30 },
  { id: "aquarium", name: "Aquarium", lag: 0.85, hold: 44 },
];

export const JOBS = [
  {
    id: "teeth", name: "Low tide", wants: "Somebody's dentures are in the lost property of a closed ferry office. He'd like them before the wedding.",
    how: "Press D and a door's number. It opens when the order gets there, and shuts three seconds later. The hollow woman is where Pia will be when an order that you give now arrives.",
    floors: 1, doors: [[0, 13], [0, 27], [0, 42]], phones: [], lights: [], nooks: [], guards: [],
    path: [[0, 1], [0, 35, "work"], [0, 47]],
  },
  {
    id: "umbrella", name: "The umbrella", wants: "A solicitor has the only copy of a will. It's rolled up in an umbrella, and he's about to lose it on purpose.",
    how: "P and a number rings a phone. Whoever's nearest goes and talks, with his back turned. Every order leaves your name on the machines that it goes through: W and a number wipes one, if the trace hasn't read it. The space bar stops Pia at once, for a little while. In a cupboard, for as long as you like.",
    floors: 1, doors: [[0, 9], [0, 35]], phones: [[0, 32]], lights: [], nooks: [[0, 18]],
    guards: [[0, 12, 31, 24, -1]],
    path: [[0, 1], [0, 41, "work"], [0, 47]],
  },
  {
    id: "piano", name: "Two of everything", wants: "An auction house keeps two sets of books. The honest one is upstairs, under the piano.",
    how: "L and a number puts lights out for five seconds. A man in the light can't see into the dark. If you're lost, F freezes everything, to look at.",
    floors: 2, doors: [[0, 11], [0, 33], [1, 30]], phones: [[0, 14], [1, 8]], lights: [[1, 14, 29]], nooks: [[0, 24], [1, 34]],
    guards: [[0, 13, 31, 28, -1], [1, 10, 28, 12, 1]],
    path: [[0, 1], [0, 44], [1, 44], [1, 20, "work"], [1, 44], [0, 44], [0, 47]],
  },
  {
    id: "clinic", name: "Visiting hours", wants: "A clinic is discharging a man who hasn't been admitted. Take his chart, and he can't be anybody's patient.",
    how: "Three guards. Pia gets to talk her way past one of them, once.",
    floors: 2, doors: [[0, 8], [0, 24], [0, 40], [1, 26]], phones: [[0, 21], [0, 37], [1, 45]], lights: [[1, 27, 41]], nooks: [[0, 15], [0, 31], [1, 34], [1, 20]],
    guards: [[0, 10, 22, 20, -1], [0, 26, 38, 28, 1], [1, 28, 43, 40, -1]],
    path: [[0, 1], [0, 46], [1, 46], [1, 12, "work"], [1, 2], [0, 2], [0, 1]],
  },
  {
    id: "bank", name: "Safe hands", wants: "A bank has lost a widow's box. It's on the second floor, where they lost it.",
    how: "The walk is so long that you'll want nearly every machine in town, and then every order is more than two seconds late.",
    floors: 3, doors: [[0, 12], [1, 34], [1, 14], [2, 20], [2, 36]], phones: [[0, 30], [1, 31], [1, 5], [2, 45]], lights: [[1, 15, 33], [2, 21, 35]],
    nooks: [[0, 22], [1, 25], [2, 28], [1, 9]],
    guards: [[0, 14, 40, 34, -1], [1, 16, 32, 18, 1], [2, 22, 44, 40, -1]],
    path: [[0, 1], [0, 45], [1, 45], [1, 3], [2, 3], [2, 40, "work"], [2, 47], [1, 47], [0, 47]],
  },
];
