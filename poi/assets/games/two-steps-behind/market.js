const point = (x, y) => ({ x, y });
const box = (x, y, w, h) => ({ x, y, w, h });
// Three lamps give the longest warning before a charge, and one the shortest.
const pin = (x, y, from, lamps = 3) => ({ x, y, from, lamps });
const tray = (x, y, pad) => ({ x, y, pad, home: { x, y } });
const ice = (x, y) => ({ ice: box(x - 34, y - 40, 68, 80), grip: point(x, y) });
// A shutter across the gap in a wall from the ceiling to the floor. The winch lifts it.
const shutter = (x, top, bottom) => ({
  gate: box(x + 5, top, 20, bottom - top), walls: [box(x, 52, 30, top - 52), box(x, bottom, 30, 308 - bottom)],
});
const tickets = (...pairs) => pairs.map(([x, y]) => point(x, y));

export const floors = ["Fish auction", "Cold store", "Packing hall", "Lost property", "Customs", "The party"];

// `route` is a demonstration made with the same controls. Where a room can be done in fewer pulls, `fewest` shows how, and
// sets the target. `teaches` keeps the hint up in a room with a new rule.
export const rooms = [
  {
    name: "The scales", start: point(58, 107), pins: [pin(298, 179, 64)],
    walls: [box(313, 52, 53, 138), box(160, 157, 75, 151)],
    route: "R80 D57 S15", quip: "He asked you to save the cake. You saved him as well.",
  },
  {
    name: "Thin ice", start: point(58, 234), ...ice(249, 234), pins: [pin(320, 230, 66, 2)],
    walls: [box(210, 52, 78, 134), box(210, 281, 78, 27), box(393, 156, 42, 152)],
    route: "R122 S15", quip: "His shoes have less grip than the fish.",
  },
  {
    name: "Counterweight", start: point(58, 127), tray: tray(308, 127, box(113, 90, 94, 74)),
    pins: [pin(323, 205, 67, 1)], walls: [box(370, 52, 36, 137)],
    route: "R88 D45 S15", quip: "The trolley was due back in March.",
  },
  {
    name: "Hairpin", start: point(58, 144), linked: true,
    pins: [pin(302, 132, 64), pin(290, 214, 296, 1)], walls: [box(14, 163, 271, 22)],
    route: "R92 D23 L38 S15", quip: "Two men down. One cherry slightly off centre.",
  },

  {
    name: "Freight lift", start: point(58, 235), ...ice(212, 235),
    walls: [box(170, 52, 84, 138), box(170, 284, 84, 24), box(353, 155, 36, 50)],
    pins: [pin(333, 226, 296), pin(390, 135, 64, 1)], shutter: 300, exit: 120,
    route: "R75 S15 R92 U34 R33 S15 R8 U39 R220", quip: "He presses every button. He likes the noise.",
  },
  {
    name: "Collection slips", start: point(52, 120), tickets: tickets([450, 210], [355, 210]),
    pins: [pin(187, 120, 290)], walls: [box(250, 52, 48, 110), box(400, 250, 96, 58)],
    fewest: "DR10 R44 DR28 R51 S15",
    route: "R110 S15 D30 R145 S15", quip: "One cake. Two receipts. One of them says cod.",
  },
  {
    name: "Back order", start: point(575, 244), tickets: tickets([180, 216], [180, 112], [261, 112]),
    walls: [box(222, 154, 130, 68)], pins: [pin(482, 243, 63, 2)],
    route: "L80 S15 U44 L132 D42 S15", quip: "Someone has signed for two hundred birthday candles.",
  },
  {
    name: "The thaw", start: point(52, 121), ...ice(196, 121),
    pins: [pin(386, 239, 64), pin(513, 239, 66, 1)], linked: true,
    walls: [box(248, 52, 60, 137), box(330, 275, 190, 33)],
    route: "R88 S15 R52 D39 R128 S15", quip: "One candle missing. Check the fish.",
  },

  {
    name: "Heavy boots", teaches: true, start: point(61, 224), bell: point(190, 224),
    pins: [pin(443, 125, 292)], walls: [box(340, 166, 48, 142)],
    route: "R78 U33 R85 S15", quip: "Only his steel toe caps ring the bell. He sleeps in them.",
  },
  {
    name: "Night shift", start: point(571, 109), bell: point(458, 109),
    tray: tray(177, 220, box(289, 179, 110, 84)), pins: [pin(137, 220, 64, 1)],
    walls: [box(250, 52, 117, 92)],
    route: "L60 D37 L111 S15", quip: "The trolley has now worked longer than either of you.",
  },
  {
    name: "Staff entrance", start: point(52, 235), bell: point(265, 109),
    pins: [pin(492, 229, 64, 2)], ...ice(238, 235),
    walls: [box(14, 153, 191, 42), box(322, 163, 100, 145)],
    route: "R90 S15 R71 U42 R75 D40 R35 S15", quip: "He has a key. It’s in his other apron.",
  },
  {
    name: "Service bell", start: point(52, 110), bell: point(200, 218),
    tickets: tickets([504, 110], [411, 110], [411, 206]),
    walls: [box(14, 147, 131, 38), box(270, 52, 95, 121)], pins: [pin(200, 110, 64)],
    route: "R112 S15 R27 D36 R70 U36 R38 S15", quip: "He rings twice. Nobody has ever come the first time.",
  },

  {
    name: "Left luggage", start: point(571, 222), tray: tray(410, 222, box(487, 182, 96, 80)),
    pins: [pin(187, 201, 296), pin(205, 118, 65, 1)], linked: true,
    walls: [box(192, 157, 103, 21)],
    route: "L107 S15 L121 U33 R50 S15", quip: "A suitcase full of eels. Somebody will be back for it.",
  },
  {
    name: "The long way", teaches: true, start: point(58, 180), winch: point(190, 180), ...shutter(316, 148, 212),
    pins: [pin(470, 180, 64)],
    route: "R30 D9 R28 U18 L28 D7 S15 D9 R40 U9 R125 S15", quip: "He insists the cake enjoyed the detour.",
  },
  {
    name: "One careful owner", start: point(565, 115), winch: point(430, 180), ...shutter(240, 152, 216),
    pins: [pin(388, 214, 296)], tickets: tickets([176, 110], [92, 110], [92, 220]),
    route: "L36 D31 L18 U18 R18 D7 S15 L58 D20 L62 D8 U32 R20 S15", quip: "His first sale was this very cake stand. In 1986.",
  },
  {
    name: "Going down", start: point(61, 124), ...ice(214, 124),
    tray: tray(341, 235, box(120, 198, 142, 74)), pins: [pin(394, 235, 70, 1)],
    walls: [box(264, 52, 56, 138), box(466, 163, 38, 145)], shutter: 335, exit: 105,
    fewest: "DR36 R80 DR2 L44 UL18 U4 DR12 D4 DR16 R27 DR5 S15 R24 UR33 R218",
    route: "R80 S15 R40 D37 R90 S15 R71 U43 R210", quip: "A sign says no food in the lift. He covers its eyes.",
  },

  {
    name: "Declarations", start: point(52, 235), ...ice(190, 235), winch: point(330, 180), ...shutter(446, 144, 216),
    tickets: tickets([276, 180], [330, 126], [384, 180], [342, 234]), pins: [pin(545, 180, 64, 2)],
    fewest: "UR36 R58 D14 R16 U14 L18 DL44 S15 R105 S15",
    route: "R70 S15 R70 U9 R32 U18 L18 D8 S15 R40 U14 R78 S15", quip: "He declares the cake. It has nothing to add.",
  },
  {
    name: "Under seal", start: point(571, 228), bell: point(458, 228), linked: true,
    pins: [pin(229, 200, 296), pin(271, 139, 65, 1)], walls: [box(268, 170, 358, 22)],
    tickets: tickets([500, 115], [370, 115]),
    route: "L121 U31 R46 S15 L102 U36 R168 S15", quip: "Nobody questions the man holding a knife and six paper plates.",
  },
  {
    name: "Contraband", start: point(55, 103), ...ice(186, 103),
    tickets: tickets([460, 113], [460, 221], [366, 221]), tray: tray(263, 221, box(105, 181, 115, 82)),
    pins: [pin(556, 235, 65, 1)], walls: [box(246, 52, 148, 112)],
    fewest: "DR61 R21 UL10 U9 UL28 S15 DR11 R125 UL32 S15",
    route: "R70 S15 R33 D39 R82 S15 R102 U30 S15 R92 D16 R43 S15", quip: "The icing contains a file. A very small one.",
  },
  {
    name: "Cold chain", start: point(61, 230), bell: point(169, 116), ...ice(448, 230),
    pins: [pin(272, 116, 287), pin(526, 230, 65, 1)], walls: [box(225, 162, 89, 146)],
    shutter: 318, exit: 120,
    route: "R36 U38 R79 S15 U11 R76 D38 R60 S15 U13 R220", quip: "The porter ate the evidence. He thought it was marzipan.",
  },

  {
    name: "Party supplies", start: point(569, 148), winch: point(410, 175), ...shutter(262, 142, 214),
    tray: tray(362, 215, box(450, 108, 135, 80)), pins: [pin(150, 180, 64, 1)],
    tickets: tickets([190, 240], [90, 240]),
    route: "L62 D18 R18 U12 S15 L43 D11 L97 D20 R25 S15", quip: "Three invitations. All addressed to the same man.",
  },
  {
    name: "Surprise", start: point(52, 119), ...ice(245, 119), bell: point(210, 241),
    pins: [pin(424, 235, 295, 2), pin(425, 167, 64)], linked: true,
    walls: [box(252, 171, 130, 26), box(14, 158, 125, 45)],
    fewest: "DR4 R20 DR70 R42 U41 L17 UL11 L25 S15",
    route: "R80 S15 R52 D42 R72 U29 L31 S15", quip: "The guests were told to hide. Two picked the same cupboard.",
  },
  {
    name: "No candles", start: point(571, 215), ...ice(395, 180), winch: point(440, 180), ...shutter(282, 140, 220),
    bell: point(170, 110), pins: [pin(100, 180, 64)], tickets: tickets([165, 250], [95, 250]),
    route: "L52 U20 R17 D8 S15 L50 U10 L76 U20 L24 D42 R21 S15", quip: "He found the last candle. It was keeping a door open.",
  },
  {
    name: "Many happy returns", start: point(58, 229), bell: point(160, 120),
    ...ice(213, 229), tray: tray(331, 120, box(107, 78, 124, 84)), linked: true,
    pins: [pin(481, 152, 65, 2), pin(483, 216, 295)], walls: [box(252, 169, 192, 20)],
    shutter: 306, exit: 242,
    fewest: "UR40 R56 L38 D22 S15 DR20 D3 DR9 R84 UL54 S15 R209",
    route: "R84 S15 R32 U37 R94 S15 R105 D34 L41 S15 R103 D37 R139",
    quip: "It’s his birthday. Nobody’s ever walked him home before.",
  },
];
