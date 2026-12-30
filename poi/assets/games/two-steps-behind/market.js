const point = (x, y) => ({ x, y });
const box = (x, y, w, h) => ({ x, y, w, h });
const pin = (x, y, from, wait = 24) => ({ x, y, from, wait });
const tray = (x, y, pad) => ({ x, y, pad, home: { x, y } });
const ice = (x, y) => ({ ice: box(x - 34, y - 40, 68, 80), grip: point(x, y) });
const tickets = (...pairs) => pairs.map(([x, y]) => point(x, y));

export const floors = ["Fish auction", "Cold store", "Packing hall", "Lost property", "Customs", "The party"];

// The route is a demonstration made with the same controls. It also sets a target for the fewest pulls.
export const rooms = [
  {
    name: "The scales", start: point(58, 107), pins: [pin(298, 179, 64)],
    walls: [box(313, 52, 53, 138), box(160, 157, 75, 151)],
    route: "R80 D57 S15", quip: "He asked you to save the cake. You saved him as well.",
  },
  {
    name: "Thin ice", start: point(58, 234), ...ice(249, 234), pins: [pin(320, 230, 66, 13)],
    walls: [box(210, 52, 78, 134), box(210, 281, 78, 27), box(393, 156, 42, 152)],
    route: "R122 S15", quip: "His shoes have less grip than the fish.",
  },
  {
    name: "Counterweight", start: point(58, 127), tray: tray(308, 127, box(113, 90, 94, 74)),
    pins: [pin(323, 205, 67, 5)], walls: [box(370, 52, 36, 137)],
    route: "R88 D45 S15", quip: "The trolley was due back in March.",
  },
  {
    name: "Hairpin", start: point(58, 144), linked: true,
    pins: [pin(290, 144, 64), pin(290, 217, 296, 9)], walls: [box(14, 164, 283, 32)],
    route: "R86 D24 L24 S15", quip: "Two men down. One cherry slightly off centre.",
  },

  {
    name: "Freight lift", start: point(58, 235), ...ice(212, 235),
    walls: [box(170, 52, 84, 138), box(170, 284, 84, 24), box(353, 155, 36, 50)],
    pins: [pin(333, 226, 296), pin(390, 135, 64, 8)], shutter: 300, exit: 120,
    route: "R75 S15 R92 U34 R33 S15 R8 U39 R220", quip: "He presses every button. He likes the noise.",
  },
  {
    name: "Collection slips", start: point(52, 120), tickets: tickets([470, 210], [370, 210]),
    pins: [pin(187, 120, 290)], walls: [box(250, 52, 48, 110), box(400, 250, 96, 58)],
    route: "R110 S15 D30 R145 S15", quip: "One cake. Two receipts. One of them says cod.",
  },
  {
    name: "Back order", start: point(575, 244), tickets: tickets([180, 216], [180, 112], [261, 112]),
    walls: [box(222, 154, 130, 68)], pins: [pin(482, 243, 63, 15)],
    route: "L80 S15 U44 L132 D42 S15", quip: "Someone has signed for two hundred birthday candles.",
  },
  {
    name: "The thaw", start: point(52, 121), ...ice(196, 121),
    pins: [pin(386, 239, 64), pin(513, 239, 66, 8)], linked: true,
    walls: [box(248, 52, 60, 137), box(330, 275, 190, 33)],
    route: "R88 S15 R52 D39 R128 S15", quip: "One candle missing. Check the fish.",
  },

  {
    name: "Gents only", start: point(61, 224), bell: point(190, 224),
    pins: [pin(443, 125, 292)], walls: [box(340, 166, 48, 142)],
    route: "R78 U33 R85 S15", quip: "The porter weighs exactly one porter more than you.",
  },
  {
    name: "Night shift", start: point(571, 109), bell: point(458, 109),
    tray: tray(177, 220, box(289, 179, 110, 84)), pins: [pin(137, 220, 64, 8)],
    walls: [box(250, 52, 117, 92)],
    route: "L60 D37 L111 S15", quip: "The trolley has now worked longer than either of you.",
  },
  {
    name: "Staff entrance", start: point(52, 235), bell: point(265, 109),
    pins: [pin(492, 229, 64, 12)], ...ice(238, 235),
    walls: [box(14, 153, 191, 42), box(322, 163, 100, 145)],
    route: "R90 S15 R71 U42 R145 D40 S15", quip: "He has a key. It’s in his other apron.",
  },
  {
    name: "Service bell", start: point(52, 110), bell: point(200, 218),
    tickets: tickets([504, 110], [411, 110], [411, 206]),
    walls: [box(14, 147, 131, 38), box(270, 52, 95, 121)], pins: [pin(200, 110, 64)],
    route: "R112 S15 R27 D36 R70 U36 R38 S15", quip: "He rings twice. Nobody has ever come the first time.",
  },

  {
    name: "Left luggage", start: point(571, 222), tray: tray(410, 222, box(487, 182, 96, 80)),
    pins: [pin(201, 211, 66), pin(201, 118, 65, 8)], linked: true,
    walls: [box(180, 148, 115, 30)],
    route: "L105 S15 L124 U35 R45 S15", quip: "A suitcase full of eels. Somebody will be back for it.",
  },
  {
    name: "The long way", start: point(52, 114), ...ice(352, 230),
    pins: [pin(153, 114, 280), pin(527, 114, 285)], walls: [box(262, 52, 45, 134), box(423, 52, 42, 134)],
    route: "R98 S15 R41 D39 R60 S15 D28 R89 S15 R50 U39 R57 S15", quip: "He insists the cake enjoyed the detour.",
  },
  {
    name: "One careful owner", start: point(565, 115), bell: point(409, 220),
    tickets: tickets([115, 104], [202, 104], [202, 201]), pins: [pin(484, 115, 64, 12)],
    walls: [box(244, 52, 114, 120), box(80, 254, 128, 54)],
    route: "L82 S15 L52 D35 L69 U39 L35 S15", quip: "His first sale was this very cake stand. In 1986.",
  },
  {
    name: "Going down", start: point(61, 124), ...ice(214, 124),
    tray: tray(341, 235, box(120, 198, 142, 74)), pins: [pin(394, 235, 70, 6)],
    walls: [box(264, 52, 56, 138), box(466, 163, 38, 145)], shutter: 335, exit: 105,
    route: "R80 S15 R40 D37 R90 S15 R71 U43 R210", quip: "A sign says no food in the lift. He covers its eyes.",
  },

  {
    name: "Declarations", start: point(52, 235), ...ice(202, 235),
    tickets: tickets([446, 105], [349, 105]), bell: point(271, 235),
    pins: [pin(559, 240, 64, 15)], walls: [box(330, 163, 137, 145)],
    route: "R86 S15 R73 U43 R66 S15 R97 S15 R54 D45 S15", quip: "He declares the cake. It has nothing to add.",
  },
  {
    name: "Under seal", start: point(571, 228), bell: point(458, 228), linked: true,
    pins: [pin(255, 215, 296), pin(255, 137, 65, 7)], walls: [box(247, 155, 379, 40)],
    tickets: tickets([473, 115], [362, 115]),
    route: "L120 U30 R29 S15 L95 U36 R113 S15", quip: "Nobody questions the man holding a knife and six paper plates.",
  },
  {
    name: "Contraband", start: point(55, 103), ...ice(186, 103),
    tickets: tickets([460, 113], [460, 221], [366, 221]), tray: tray(263, 221, box(105, 181, 115, 82)),
    pins: [pin(556, 235, 65, 9)], walls: [box(246, 52, 148, 112)],
    route: "R70 S15 R33 D39 R82 S15 R89 U36 S15 R95 S15 R75 S15", quip: "The icing contains a file. A very small one.",
  },
  {
    name: "Cold chain", start: point(61, 230), bell: point(169, 116), ...ice(448, 230),
    pins: [pin(272, 116, 287), pin(526, 230, 65, 11)], walls: [box(225, 162, 89, 146)],
    shutter: 318, exit: 120,
    route: "R36 U38 R79 S15 R11 U24 R101 S15 R72 D38 R71 S15 U36 R205", quip: "The porter ate the evidence. He thought it was marzipan.",
  },

  {
    name: "Party supplies", start: point(569, 105), tray: tray(395, 105, box(466, 65, 120, 80)),
    tickets: tickets([163, 227], [254, 227], [254, 127]), pins: [pin(96, 105, 282)],
    walls: [box(291, 148, 184, 91)],
    route: "L106 S15 L92 D41 L35 S15 L60 D41 L42 S15 L51 U45 S15", quip: "Three invitations. All addressed to the same man.",
  },
  {
    name: "Surprise", start: point(52, 119), ...ice(245, 119), bell: point(210, 241),
    pins: [pin(394, 236, 295), pin(395, 151, 64, 8)], linked: true,
    walls: [box(271, 176, 135, 32), box(14, 164, 125, 45)],
    route: "R91 S15 R52 D41 R77 U30 L29 S15", quip: "The guests were told to hide. Two picked the same cupboard.",
  },
  {
    name: "No candles", start: point(571, 240), bell: point(471, 113),
    tickets: tickets([217, 111], [310, 111]), ...ice(333, 239),
    pins: [pin(113, 230, 65, 13)], walls: [box(272, 151, 112, 43)],
    route: "L81 S15 L34 U42 L100 S15 L96 S15 L62 D39 L57 S15", quip: "He found the last candle. It was keeping a door open.",
  },
  {
    name: "Many happy returns", start: point(58, 229), bell: point(160, 120),
    ...ice(213, 229), tray: tray(331, 120, box(107, 78, 124, 84)), linked: true,
    pins: [pin(463, 134, 65), pin(464, 231, 295, 9)], walls: [box(250, 166, 217, 31)],
    shutter: 265, exit: 242,
    route: "R84 S15 R34 U36 R92 S15 R104 D34 L28 S15 R96 D41 R125",
    quip: "It’s his birthday. Nobody’s ever walked him home before.",
  },
];
