// Five hand-authored sectors in a 960x540 tactical floorplan.
// Every wall is [x, y, w, h]. Angles are in radians (0 = +x, PI/2 = +y).

export const WORLD_W = 960;
export const WORLD_H = 540;

const D = Math.PI / 180;

export const LEVELS = [
  {
    id: 1,
    name: "01 // ATRIUM",
    brief: "One friendly cam in the northwest, two hostile sweepers on the main floor. Bait or flip.",
    spawn: [110, 445],
    walls: [
      // Outer boundary
      [0, 0, 960, 20],
      [0, 520, 960, 20],
      [0, 20, 20, 500],
      [940, 20, 20, 500],
      // West alcove baffle (partial cover near spawn & payphone)
      [220, 320, 26, 125],
      // Central column
      [435, 225, 90, 90],
      // North divider
      [465, 20, 26, 115],
      // East junction screen
      [710, 155, 26, 145],
      // South-east cover bench
      [635, 395, 130, 26],
    ],
    cameras: [
      { id: "c1", x: 52, y: 52, side: "yellow", base: 36 * D, sweep: 14 * D, speed: 0.45, fov: 56 * D, range: 390, phase: 0 },
      { id: "c2", x: 520, y: 44, side: "red", base: 82 * D, sweep: 38 * D, speed: 0.65, fov: 46 * D, range: 430, phase: 0.4, junction: "j1" },
      { id: "c3", x: 912, y: 470, side: "red", base: -146 * D, sweep: 32 * D, speed: 0.55, fov: 48 * D, range: 440, phase: 2.1, junction: "j1" },
    ],
    junctions: [
      { id: "j1", x: 770, y: 225, label: "EAST JUNCTION" },
    ],
    phones: [
      { id: "p1", x: 248, y: 172, range: 360 },
    ],
    props: [
      { id: "coffee1", kind: "espresso", x: 72, y: 315, r: 14 },
    ],
    enemies: [
      { kind: "guard", x: 350, y: 170, route: [[350, 170], [350, 345], [565, 345], [565, 170]] },
      { kind: "guard", x: 640, y: 130, route: [[640, 130], [845, 130], [845, 315], [640, 315]] },
      { kind: "guard", x: 590, y: 445, route: [[590, 445], [345, 445]] },
      { kind: "guard", x: 840, y: 440, route: [[840, 440], [840, 290]] },
    ],
    brownout: null,
  },
  {
    id: 2,
    name: "02 // LOADING DOCK",
    brief: "Two junctions, five hostiles including heavy enforcers. Do not trade shots with a shotgun in the dark.",
    spawn: [95, 270],
    walls: [
      [0, 0, 960, 20],
      [0, 520, 960, 20],
      [0, 20, 20, 500],
      [940, 20, 20, 500],
      // Entry bay pillars
      [215, 115, 34, 100],
      [215, 325, 34, 100],
      // Freight crates
      [410, 165, 120, 46],
      [410, 330, 120, 46],
      // East loading divider
      [690, 85, 32, 130],
      [690, 325, 32, 130],
    ],
    cameras: [
      { id: "c1", x: 50, y: 60, side: "yellow", base: 42 * D, sweep: 20 * D, speed: 0.55, fov: 50 * D, range: 360, phase: 0 },
      { id: "c2", x: 470, y: 42, side: "red", base: 90 * D, sweep: 44 * D, speed: 0.7, fov: 46 * D, range: 430, phase: 0.8, junction: "j1" },
      { id: "c3", x: 470, y: 498, side: "red", base: -90 * D, sweep: 44 * D, speed: 0.65, fov: 46 * D, range: 430, phase: 3.1, junction: "j2" },
      { id: "c4", x: 912, y: 270, side: "red", base: 180 * D, sweep: 34 * D, speed: 0.6, fov: 50 * D, range: 420, phase: 1.5, junction: "j2" },
    ],
    junctions: [
      { id: "j1", x: 590, y: 95, label: "NORTH BREAKER" },
      { id: "j2", x: 760, y: 445, label: "SOUTH BREAKER" },
    ],
    phones: [
      { id: "p1", x: 180, y: 155, range: 370 },
    ],
    props: [
      { id: "coffee2", kind: "espresso", x: 865, y: 80, r: 14 },
    ],
    enemies: [
      { kind: "guard", x: 335, y: 110, route: [[335, 110], [600, 110], [600, 265], [335, 265]] },
      { kind: "enforcer", x: 575, y: 270, route: [[575, 270], [345, 270]] },
      { kind: "guard", x: 350, y: 445, route: [[350, 445], [610, 445]] },
      { kind: "enforcer", x: 800, y: 175, route: [[800, 175], [800, 365]] },
      { kind: "guard", x: 635, y: 405, route: [[635, 405], [835, 405]] },
    ],
    brownout: null,
  },
  {
    id: 3,
    name: "03 // SERVER FLOOR",
    brief: "Relay techs reset hijacked junctions. Flip a lane, then cut off whoever comes running for the breaker.",
    spawn: [90, 465],
    walls: [
      [0, 0, 960, 20],
      [0, 520, 960, 20],
      [0, 20, 20, 500],
      [940, 20, 20, 500],
      // Server racks (4 vertical banks)
      [210, 110, 36, 270],
      [395, 160, 36, 270],
      [580, 110, 36, 270],
      [765, 160, 36, 270],
    ],
    cameras: [
      { id: "c1", x: 56, y: 260, side: "yellow", base: 14 * D, sweep: 28 * D, speed: 0.5, fov: 50 * D, range: 350, phase: 0 },
      { id: "c2", x: 315, y: 42, side: "red", base: 90 * D, sweep: 30 * D, speed: 0.72, fov: 44 * D, range: 460, phase: 0.2, junction: "j1" },
      { id: "c3", x: 500, y: 498, side: "red", base: -90 * D, sweep: 30 * D, speed: 0.68, fov: 44 * D, range: 460, phase: 2.0, junction: "j1" },
      { id: "c4", x: 690, y: 42, side: "red", base: 90 * D, sweep: 32 * D, speed: 0.75, fov: 46 * D, range: 460, phase: 1.1, junction: "j2" },
    ],
    junctions: [
      { id: "j1", x: 320, y: 460, label: "AISLE B RACK" },
      { id: "j2", x: 865, y: 110, label: "CORE SWITCH" },
    ],
    phones: [
      { id: "p1", x: 145, y: 295, range: 380 },
      { id: "p2", x: 505, y: 95, range: 380 },
    ],
    props: [
      { id: "coffee3", kind: "espresso", x: 875, y: 465, r: 14 },
    ],
    enemies: [
      { kind: "guard", x: 315, y: 170, route: [[315, 170], [315, 425]] },
      { kind: "tech", x: 505, y: 390, route: [[505, 390], [505, 130]] },
      { kind: "guard", x: 505, y: 185, route: [[505, 185], [690, 185], [690, 415]] },
      { kind: "enforcer", x: 690, y: 350, route: [[690, 350], [690, 145]] },
      { kind: "tech", x: 865, y: 345, route: [[865, 345], [865, 175]] },
      { kind: "guard", x: 865, y: 220, route: [[865, 220], [700, 465]] },
    ],
    brownout: null,
  },
  {
    id: 4,
    name: "04 // CONCOURSE",
    brief: "Zero friendly cameras at start. Blind a sweeper or dash across the open floor to claim your first junction.",
    spawn: [95, 270],
    walls: [
      [0, 0, 960, 20],
      [0, 520, 960, 20],
      [0, 20, 20, 500],
      [940, 20, 20, 500],
      // Ticket kiosks
      [250, 145, 76, 46],
      [250, 350, 76, 46],
      // Central concourse island
      [445, 230, 84, 80],
      // East escalators
      [660, 130, 74, 44],
      [660, 366, 74, 44],
    ],
    cameras: [
      { id: "c1", x: 295, y: 42, side: "red", base: 86 * D, sweep: 42 * D, speed: 0.78, fov: 46 * D, range: 430, phase: 0.0, junction: "j1" },
      { id: "c2", x: 295, y: 498, side: "red", base: -86 * D, sweep: 42 * D, speed: 0.72, fov: 46 * D, range: 430, phase: 2.2, junction: "j1" },
      { id: "c3", x: 700, y: 42, side: "red", base: 98 * D, sweep: 44 * D, speed: 0.8, fov: 48 * D, range: 440, phase: 1.0, junction: "j2" },
      { id: "c4", x: 912, y: 472, side: "red", base: -145 * D, sweep: 36 * D, speed: 0.7, fov: 48 * D, range: 450, phase: 3.6, junction: "j2" },
    ],
    junctions: [
      { id: "j1", x: 375, y: 270, label: "WEST KIOSK" },
      { id: "j2", x: 840, y: 270, label: "EAST GATE" },
    ],
    phones: [
      { id: "p1", x: 580, y: 270, range: 400 },
    ],
    props: [
      { id: "coffee4", kind: "espresso", x: 100, y: 90, r: 14 },
    ],
    enemies: [
      { kind: "guard", x: 375, y: 110, route: [[375, 110], [565, 110], [565, 200]] },
      { kind: "guard", x: 375, y: 430, route: [[375, 430], [565, 430], [565, 340]] },
      { kind: "tech", x: 590, y: 185, route: [[590, 185], [590, 355]] },
      { kind: "enforcer", x: 760, y: 215, route: [[760, 215], [760, 330]] },
      { kind: "tech", x: 845, y: 115, route: [[845, 115], [845, 425]] },
      { kind: "enforcer", x: 870, y: 385, route: [[870, 385], [645, 455]] },
    ],
    brownout: null,
  },
  {
    id: 5,
    name: "05 // BLACKOUT SUITE",
    brief: "Rolling power drops kill one camera every nine seconds. Track footsteps through the dark and strike on the cycle.",
    spawn: [95, 455],
    walls: [
      [0, 0, 960, 20],
      [0, 520, 960, 20],
      [0, 20, 20, 500],
      [940, 20, 20, 500],
      // Conference glass/concrete baffles
      [215, 290, 110, 26],
      [240, 105, 26, 120],
      [445, 145, 76, 76],
      [445, 335, 76, 76],
      [660, 115, 26, 155],
      [660, 340, 125, 26],
    ],
    cameras: [
      { id: "c1", x: 52, y: 60, side: "yellow", base: 42 * D, sweep: 24 * D, speed: 0.62, fov: 50 * D, range: 390, phase: 0 },
      { id: "c2", x: 485, y: 42, side: "red", base: 90 * D, sweep: 48 * D, speed: 0.82, fov: 48 * D, range: 450, phase: 0.5, junction: "j1" },
      { id: "c3", x: 912, y: 65, side: "red", base: 140 * D, sweep: 36 * D, speed: 0.78, fov: 50 * D, range: 460, phase: 1.9, junction: "j2" },
      { id: "c4", x: 485, y: 498, side: "red", base: -90 * D, sweep: 46 * D, speed: 0.76, fov: 48 * D, range: 440, phase: 3.0, junction: "j1" },
    ],
    junctions: [
      { id: "j1", x: 375, y: 270, label: "SUITE PANEL A" },
      { id: "j2", x: 775, y: 235, label: "SUITE PANEL B" },
    ],
    phones: [
      { id: "p1", x: 185, y: 180, range: 390 },
      { id: "p2", x: 590, y: 275, range: 390 },
    ],
    props: [
      { id: "coffee5", kind: "espresso", x: 870, y: 455, r: 14 },
    ],
    enemies: [
      { kind: "guard", x: 340, y: 110, route: [[340, 110], [340, 240], [585, 240]] },
      { kind: "enforcer", x: 365, y: 425, route: [[365, 425], [585, 425]] },
      { kind: "tech", x: 595, y: 140, route: [[595, 140], [595, 395]] },
      { kind: "guard", x: 745, y: 115, route: [[745, 115], [870, 115], [870, 285]] },
      { kind: "enforcer", x: 810, y: 285, route: [[810, 285], [585, 285]] },
      { kind: "tech", x: 865, y: 390, route: [[865, 390], [600, 455]] },
      { kind: "guard", x: 730, y: 445, route: [[730, 445], [545, 445]] },
    ],
    brownout: { period: 540, offFor: 180 },
  },
];
