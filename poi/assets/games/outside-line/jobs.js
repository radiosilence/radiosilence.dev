// The city's machines, and the jobs. Doors, phones and guards are [floor, x, …], the ground floor is 0, and a building is
// 48 wide. A phone's third number is whoever has it in his pocket, and its fourth is how often it works.

/** `lag` is what a machine adds to every order, and `hold` how long it keeps the trace busy, both in seconds. */
export const HOPS = [
  { id: "dentist", name: "Dentist", lag: 0.2, hold: 12, says: "He never logs out. He never flosses either." },
  { id: "library", name: "Library", lag: 0.3, hold: 16, says: "It asks you to be quiet, in capitals." },
  { id: "carpark", name: "Car park", lag: 0.45, hold: 23, says: "Level 4 has been full since 1998." },
  { id: "bowling", name: "Bowling alley", lag: 0.6, hold: 30, says: "Runs the shoes, the lanes and, for some reason, the lights at the church." },
  { id: "aquarium", name: "Aquarium", lag: 0.85, hold: 44, says: "Slow, because everything has to go round the octopus." },
  { id: "school", name: "School", lag: 0.4, hold: 34, says: "Mr Osei left it on for you. The password's “tuba”.", needs: ({ jobs }) => jobs.brass === "done" },
  { id: "golf", name: "Golf club", lag: 0.25, hold: 32, says: "Mr Pell's a member. It's quick, and it never forgets a name.", needs: ({ jobs }) => jobs.petition === "done", isStubborn: true },
];

const by = (x, floor = 0) => ({ pia }) => pia.floor > floor || (pia.floor === floor && pia.x >= x);

export const JOBS = [
  {
    id: "teeth", name: "Low tide", from: "Mr Lund, groom", pays: 20, word: 1, thing: "teeth", route: ["dentist", "library"],
    wants: "My top teeth are in the lost property at the ferry office, which shut in October. The wedding's on Saturday. There's a buffet.",
    pia: "A groom with no teeth, and a buffet. Go on, then.", done: "He's sent a photograph. You can see all of them.", refused: "He'll have the soup.",
    look: { wall: "#7fb0ab", low: "#4c7f80", body: "#e6ddc6", roof: "#a8483a", kind: "gable", sky: "#1c3346", sign: "FERRIES", sea: true },
    floors: 1, doors: [[0, 13], [0, 27], [0, 42]], phones: [], lights: [], nooks: [], guards: [],
    path: [[0, 1], [0, 35, "work"], [0, 47]],
    things: [[0, 4.5, "notice"], [0, 8.5, "bench"], [0, 17, "window"], [0, 20.5, "counter"], [0, 24.4, "ring"], [0, 30, "shelf"], [0, 32.6, "brollies"], [0, 38.6, "crates"], [0, 45.2, "ring"]],
    coach: [
      [() => true, "That's a door ahead of me, love. It's yours to open. D, then 1."],
      [by(14), "Smooth as you like. D2 next, and say it before I'm there. It takes a moment to arrive."],
      [({ pia }) => pia.got, "Teeth. In a jar. One more door."],
    ],
  },
  {
    id: "umbrella", name: "The umbrella", from: "Miss Farrant, niece", pays: 120, word: 1, thing: "umbrella", route: ["dentist", "library"],
    wants: "Uncle's solicitor has the only copy of the will. It's rolled up in an umbrella, and he's planning to leave it on a train.",
    pia: "I never met a solicitor who could lock a door.", done: "She's got the house. He's got wet.", refused: "He left it on the 7.42 to Leeds.",
    look: { wall: "#c98a5b", low: "#7a4630", body: "#8c3f35", roof: "#3f3a44", kind: "mansard", sky: "#22304c", sign: "PRUDE & PRUDE" },
    floors: 1, doors: [[0, 9], [0, 35]], phones: [[0, 32]], lights: [], nooks: [[0, 18]],
    guards: [[0, 12, 31, 24, -1]],
    path: [[0, 1], [0, 41, "work"], [0, 47]],
    things: [[0, 4.6, "plant"], [0, 13, "portrait"], [0, 14.2, "cabinet"], [0, 22, "desk"], [0, 23.4, "portrait"], [0, 28, "books"], [0, 38, "coats"], [0, 44.4, "portrait"]],
    coach: [
      [() => true, "There's a man in there. Ring something, and he'll go and answer it. P, then 1."],
      [({ guards }) => guards[0].does === "talk", "He's off. He'll have his back turned for as long as he's talking."],
      [by(12), "If I'm about to walk into something, press the space bar and I'll stop. Not for ever. I've got a hip."],
    ],
  },
  {
    id: "overdue", name: "Overdue", from: "A lady who won't say", pays: 1, word: 1, thing: "book", isLeft: true, route: ["dentist", "carpark", "bowling"], shuts: "library",
    wants: "I borrowed “Knots and How to Tie Them” forty-one years ago. The fine is £1,840. Put it back. Third shelf, and look natural.",
    pia: "She's frightened of a library. I like her already.", done: "The library has written to thank her for the donation.", refused: "It's £1,840.25 now.",
    look: { wall: "#a9b98a", low: "#5e7350", body: "#d5c4a0", roof: "#6f7f86", kind: "pediment", sky: "#1f2c44", sign: "LIBRARY" },
    floors: 2, doors: [[0, 12], [0, 31], [1, 26]], phones: [[0, 28], [1, 6]], lights: [], nooks: [[0, 20], [1, 34]],
    guards: [[0, 14, 29, 24, -1], [1, 8, 23, 18, 1]],
    path: [[0, 1], [0, 44], [1, 44], [1, 14, "work"], [1, 3], [0, 3], [0, 1]],
    things: [[0, 7, "notice"], [0, 16, "books"], [0, 24.4, "desk"], [0, 35, "books"], [0, 39.4, "globe"], [1, 39, "window"], [1, 30, "books"], [1, 20.6, "books"], [1, 17, "ladder"], [1, 10.4, "books"], [1, 38, "plant"]],
    coach: [
      [() => true, "Every machine that we go through has your name in it now. Same as a library book."],
      [by(40), "W and a number rubs your name out. The furthest first, or you'll only walk it back in again."],
      [({ pia }) => pia.got, "There. It was never gone. Now rub yourself out before he gets to them."],
    ],
  },
  {
    id: "piano", name: "Two of everything", from: "An auctioneer's bookkeeper", pays: 400, word: 0, thing: "ledger", route: ["library", "carpark", "bowling"],
    wants: "They keep two sets of books. The honest one is upstairs, under the piano, with a pot plant on it.",
    pia: "Auctioneers. They'd sell you your own coat.", done: "Lot 41, a career, was withdrawn from sale.", refused: "The books went in the same sale, as one lot.",
    look: { wall: "#b5626a", low: "#6e3344", body: "#d9cdb4", roof: "#4b5a52", kind: "mansard", sky: "#2a2747", sign: "GOING, GOING & SONS" },
    floors: 2, doors: [[0, 11], [0, 33], [1, 30]], phones: [[0, 14], [1, 8]], lights: [[1, 14, 29]], nooks: [[0, 24], [1, 34]],
    guards: [[0, 13, 31, 28, -1], [1, 10, 28, 12, 1]],
    path: [[0, 1], [0, 44], [1, 44], [1, 20, "work"], [1, 44], [0, 44], [0, 47]],
    things: [[0, 5.5, "vase"], [0, 18, "chairs"], [0, 28.6, "podium"], [0, 37, "portrait"], [0, 39.4, "vase"], [1, 39, "crates"], [1, 25.6, "portrait"], [1, 20, "piano"], [1, 12, "vase"], [1, 4.4, "portrait"], [1, 38, "window"]],
    coach: [
      [by(40), "It's lit up like a birthday cake up there. L, then 1. He can't see out of the light into the dark."],
    ],
  },
  {
    id: "petition", name: "A quiet word", from: "Mr A. Pell, landlord", pays: 900, word: -3, thing: "petition", route: ["dentist"],
    wants: "Some tenants have got up a petition. I'd like it not to be there on Thursday. Nobody guards the hall. It's nine hundred pounds for a walk.",
    pia: "Nine hundred pounds, to rob a cake sale.", done: "The hearing lasted four minutes. Somebody had made a cake for afterwards.",
    refused: "Mr Pell plays golf with whoever owns the car park.",
    look: { wall: "#dd9f8a", low: "#9c5548", body: "#9a5a3c", roof: "#5b4a40", kind: "gable", sky: "#28324a", sign: "TENANTS' HALL" },
    floors: 1, doors: [[0, 10], [0, 40]], phones: [], lights: [], nooks: [], guards: [],
    path: [[0, 1], [0, 33, "work"], [0, 47]],
    things: [[0, 5, "coats"], [0, 14.5, "chairs"], [0, 19, "bunting"], [0, 22.6, "tea"], [0, 28, "drawings"], [0, 33, "table"], [0, 36.6, "plant"], [0, 44, "notice"]],
    coach: [
      [by(12), "There's bunting."],
      [by(20), "There's a plate of biscuits. The note says “help yourself”."],
      [by(29.5), "Two hundred and fourteen names. One of them's a dog."],
      [({ pia }) => pia.got, "I'm not talking to you till Friday."],
    ],
  },
  {
    id: "clinic", name: "Visiting hours", from: "A man who isn't ill", pays: 250, word: 1, thing: "chart", route: ["carpark", "bowling", "aquarium"],
    wants: "They won't discharge me, because I was never admitted. Take my chart, and I can't be anybody's patient. I'd like to go home.",
    pia: "I've been a patient. It's waiting, and then it's jelly.", done: "He's home. He's had some toast.", refused: "They've moved him to a nicer bed.",
    look: { wall: "#9cc4c9", low: "#5f929c", body: "#e9ebe4", roof: "#8fa3a6", kind: "flat", sky: "#1d2d49", sign: "CLINIC" },
    floors: 2, doors: [[0, 8], [0, 24], [0, 40], [1, 26]], phones: [[0, 21], [0, 37], [1, 45]], lights: [[1, 27, 41]], nooks: [[0, 15], [0, 31], [1, 34], [1, 20]],
    guards: [[0, 10, 22, 20, -1], [0, 26, 38, 28, 1], [1, 28, 43, 40, -1]],
    path: [[0, 1], [0, 46], [1, 46], [1, 12, "work"], [1, 2], [0, 2], [0, 1]],
    things: [[0, 5, "notice"], [0, 11.4, "plant"], [0, 18.6, "chairs"], [0, 28, "trolley"], [0, 34.6, "bed"], [0, 43.6, "window"], [1, 41, "trolley"], [1, 37.6, "bed"], [1, 30, "bed"], [1, 23, "window"], [1, 15.6, "cabinet"], [1, 9, "skeleton"], [1, 5.4, "window"]],
    coach: [[() => true, "Three of them. I can talk my way past one. Once."]],
  },
  {
    id: "hotel", name: "Do not disturb", from: "A novelist", pays: 300, word: 0, thing: "chapter", route: ["carpark", "bowling", "aquarium"],
    wants: "I checked out without chapter nine. The night manager found it, and now he rings me up to tell me who did it. He's wrong. Get it back.",
    pia: "Don't tell me who did it. I want to read it.", done: "He's still ringing her. He's sure it's the vicar.", refused: "She's decided that it's the vicar.",
    look: { wall: "#6f7fb5", low: "#434a80", body: "#c9b2a2", roof: "#7a3f58", kind: "flat", sky: "#1b2038", sign: "HOTEL BELVEDERE" },
    floors: 2, doors: [[0, 9], [0, 34], [1, 37], [1, 13]], phones: [[0, 30], [1, 24, 1, 4]], lights: [[1, 14, 24]], nooks: [[0, 20], [1, 29]],
    guards: [[0, 11, 32, 26, -1], [1, 17, 35, 24, 1]],
    path: [[0, 1], [0, 45], [1, 45], [1, 8, "work"], [1, 3], [0, 3], [0, 1]],
    things: [[0, 5, "plant"], [0, 13.6, "sofa"], [0, 24.6, "counter"], [0, 28, "keys"], [0, 38.6, "sofa"], [0, 41.6, "plant"], [1, 41, "window"], [1, 33.6, "numbered"], [1, 25, "numbered"], [1, 17.6, "numbered"], [1, 10.8, "bed"], [1, 5.6, "window"]],
    coach: [[by(38), "The one upstairs has a phone in his pocket. P2 stops him wherever he's standing."]],
  },
  {
    id: "brass", name: "Brass", from: "Mr Osei, music teacher", pays: 0, inKind: "two seats at the front", word: 1, thing: "tuba", isBig: true, route: ["carpark", "bowling", "aquarium"],
    needs: ({ jobs }) => jobs.petition !== "done", lost: "Mr Osei was going to ask you. Then he heard about the petition.",
    wants: "The bailiffs took the school's tuba. It wasn't the school's debt, it was next door's. The concert is on Friday, and Bettina has practised.",
    pia: "How big's a tuba? No, show me with your arms.", done: "Bettina played it. You could hear her from here, which is four miles.", refused: "Bettina played the triangle.",
    look: { wall: "#a3a08c", low: "#6d6a5c", body: "#7b7f88", roof: "#4d5560", kind: "saw", sky: "#26304a", sign: "REPOSSESSIONS" },
    floors: 1, doors: [[0, 10], [0, 31]], phones: [[0, 14], [0, 27]], lights: [[0, 11, 30]], nooks: [[0, 20]],
    guards: [[0, 12, 29, 22, -1]],
    path: [[0, 1], [0, 36, "work"], [0, 1]],
    things: [[0, 5, "crates"], [0, 16.8, "sofa"], [0, 24, "crates"], [0, 40.6, "bath"], [0, 45, "globe"]],
    coach: [
      [() => true, "In and out the same way. Out's the slow part."],
      [({ pia }) => pia.got, "It weighs more than my sister. I'll be slow, and it won't go in a cupboard."],
    ],
  },
  {
    id: "box", name: "Safe hands", from: "Mrs Adeyinka, widow", pays: 0, inKind: "a jar of jam", word: 1, thing: "box", route: ["dentist", "library", "carpark", "bowling", "aquarium"],
    needs: ({ jobs }) => jobs.petition !== "done", lost: "Mrs Adeyinka signed the petition. She hasn't rung.",
    wants: "The bank says that it never had my husband's box. It's on the second floor. I've seen it. I can pay you in jam.",
    pia: "You can't put jam in the bank. That's the best thing about it.", done: "It was full of buttons and one letter. She read it on the stairs. The jam's plum.", refused: "She says not to worry, love.",
    look: { wall: "#a8a4bd", low: "#55506e", body: "#cfc9bb", roof: "#5e6b62", kind: "pediment", sky: "#18233c", sign: "BANK" },
    floors: 3, doors: [[0, 12], [1, 34], [1, 14], [2, 20], [2, 36]], phones: [[0, 30], [1, 31], [1, 7], [2, 42]], lights: [[1, 15, 33], [2, 21, 35]],
    nooks: [[0, 22], [1, 25], [2, 28], [1, 9]],
    guards: [[0, 14, 40, 34, -1], [1, 16, 32, 18, 1], [2, 22, 44, 40, -1]],
    path: [[0, 1], [0, 45], [1, 45], [1, 3], [2, 3], [2, 40, "work"], [2, 45], [1, 45], [0, 45], [0, 47]],
    things: [[0, 6, "plant"], [0, 17, "counter"], [0, 26, "counter"], [0, 37, "clock"], [0, 41.6, "plant"], [1, 40, "window"], [1, 20, "desk"], [1, 28.4, "cabinet"], [1, 18, "portrait"], [1, 11.6, "cabinet"], [2, 8, "window"], [2, 13, "plant"], [2, 24.4, "vault"], [2, 32, "vault"], [2, 38, "shelf"]],
    coach: [[() => true, "Three floors. I'm charging you for the stairs."]],
  },
];

const widow = JOBS.at(-1);
JOBS.push({
  ...widow, id: "pell", name: "Nothing personal", from: "Mr A. Pell, landlord", pays: 2000, inKind: undefined, word: 0,
  needs: ({ jobs }) => jobs.petition === "done", lost: undefined, pia: "I'm putting my coat on, so that I don't say it.",
  wants: "There's a box at the bank. A widow says it's hers. I'd like to have it before she does. You've always been so sensible.",
  done: "Pia gave the box to the widow, and told Mr Pell to whistle for it. She says that you can dock her wages.", refused: "Mr Pell will find somebody. He says that somebody always needs the money.",
  coach: [
    [() => true, "I know who's paying for this one. I'll do it. Mind you, I'll do it my way."],
    [({ pia }) => pia.got, "Got it. I know just where it's going."],
  ],
});

/** The last one. The player walks, and it's Pia who opens the doors. */
export const HOME = {
  id: "home", name: "Outside Line", isHome: true, thing: "cat", route: ["dentist"], bus: 105,
  look: { wall: "#8f9f78", low: "#56664c", body: "#a5533f", roof: "#4a4550", kind: "chimneys", sky: "#1a2238", sign: "" },
  floors: 3, doors: [[2, 18], [1, 14], [1, 33], [0, 32], [0, 12]], phones: [[2, 12], [1, 24], [0, 20]], lights: [[1, 15, 32], [0, 13, 31]],
  nooks: [[2, 13], [1, 28], [0, 25]],
  guards: [[2, 6, 16, 12, -1], [1, 16, 31, 20, 1], [0, 14, 30, 18, 1]],
  path: [[2, 34], [2, 3], [1, 3], [1, 45], [0, 45], [0, 1]],
  things: [[2, 41, "bed"], [2, 36, "panel"], [2, 29, "sofa"], [2, 25, "window"], [2, 21.6, "plant"], [2, 8.6, "pram"], [1, 8, "window"], [1, 11, "plant"], [1, 19.6, "numbered"], [1, 30.6, "numbered"], [1, 38, "pram"], [0, 40, "bikes"], [0, 35.6, "post"], [0, 28.6, "numbered"], [0, 17, "numbered"], [0, 7, "notice"]],
};
