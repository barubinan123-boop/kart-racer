// data.js — every named thing in SLIPSTREAM BANK: 12 circuits, 96 named corners,
// 12 drivers in 12 karts, 8 items, 6 surfaces, 5 weathers, 36 medals.
export const SURFACES = ["asphalt", "cobble", "packed sand", "wet clay", "ice sheet", "volcanic grit"];
export const WEATHERS = ["clear noon", "golden dusk", "sea fog", "monsoon rain", "snow flurry"];

// Each circuit: seed + shape recipe builds its centreline; corners are the 8 named
// bends pinned to fractions of the lap, shown on the HUD as you approach them.
export const CIRCUITS = [
  { name: "Harbour Loop", place: "Port Sable", surface: 0, weather: 0, seed: 11, lobes: 5, wobble: 0.16, width: 118, laps: 3, hue: 205,
    corners: ["Crane Bend", "Fishmarket Hairpin", "Salt Warehouse Sweep", "Lighthouse Kink", "Net-Mender's Elbow", "Breakwater Chicane", "Customs House Curve", "Ferry Slip"] },
  { name: "Terraced Rice Bowl", place: "Sawah Tinggi", surface: 3, weather: 3, seed: 23, lobes: 6, wobble: 0.20, width: 108, laps: 3, hue: 120,
    corners: ["First Terrace", "Buffalo Gate", "Irrigation S", "Scarecrow Bend", "Mud Wall Hairpin", "Rain Drum Curve", "Harvest Steps", "Granary Straight-End"] },
  { name: "Cinder Caldera", place: "Mount Vesskar", surface: 5, weather: 1, seed: 37, lobes: 4, wobble: 0.24, width: 112, laps: 3, hue: 18,
    corners: ["Ashfall Descent", "Sulphur Vents", "Obsidian Teeth", "Lava Tube Mouth", "Crater Rim", "Pumice Slide", "Ember Chicane", "Caldera Gate"] },
  { name: "Frozen Canal Ring", place: "Nordaaven", surface: 4, weather: 4, seed: 41, lobes: 5, wobble: 0.14, width: 122, laps: 3, hue: 195,
    corners: ["Skater's Folly", "Drawbridge Dip", "Windmill Turn", "Ice Market Bend", "Frozen Lock", "Reed Bed Sweep", "Bell Tower Kink", "Thaw Corner"] },
  { name: "Dune Sea Circuit", place: "Erg Amara", surface: 2, weather: 0, seed: 53, lobes: 7, wobble: 0.18, width: 126, laps: 3, hue: 38,
    corners: ["Crest Blind", "Camel Bone Bend", "Oasis Hairpin", "Salt Pan Sweep", "Mirage Kink", "Dune Spine", "Caravan Elbow", "Wellhead Curve"] },
  { name: "Old Town Cobbles", place: "Vieux Pont", surface: 1, weather: 2, seed: 67, lobes: 8, wobble: 0.22, width: 100, laps: 4, hue: 262,
    corners: ["Baker's Alley", "Cathedral Steps", "Fountain Roundabout", "Tanner's Lane", "Clocktower Hairpin", "Market Cross", "Guildhall Bend", "River Gate"] },
  { name: "Bamboo Gorge", place: "Kiri Valley", surface: 3, weather: 2, seed: 71, lobes: 6, wobble: 0.26, width: 104, laps: 3, hue: 145,
    corners: ["Waterfall Mist", "Bamboo Tunnel", "Monkey Bridge", "Stone Lantern Bend", "Gorge Lip", "Fern Gully S", "Ropeway Crossing", "Temple Gate"] },
  { name: "Salt Flat Speedway", place: "Salar Blanco", surface: 2, weather: 0, seed: 83, lobes: 3, wobble: 0.10, width: 140, laps: 3, hue: 48,
    corners: ["Mirror Straight-End", "Brine Pool Bend", "Flamingo Flats", "Hexagon Field", "Wind Shadow", "Crystal Teeth", "Horizon Kink", "Salt Hotel Curve"] },
  { name: "Night Market Dash", place: "Pasar Malam", surface: 0, weather: 1, seed: 97, lobes: 7, wobble: 0.21, width: 106, laps: 4, hue: 318,
    corners: ["Lantern Row", "Satay Smoke Bend", "Noodle Stall Chicane", "Rickshaw Alley", "Neon Arch", "Spice Sack Hairpin", "Drum Tower Curve", "Midnight Gate"] },
  { name: "Glacier Tongue", place: "Isbre Fjord", surface: 4, weather: 2, seed: 103, lobes: 5, wobble: 0.19, width: 116, laps: 3, hue: 186,
    corners: ["Crevasse Jump", "Blue Ice Bend", "Moraine Teeth", "Meltwater S", "Serac Field", "Fjord View Sweep", "Ice Cave Mouth", "Terminus Hairpin"] },
  { name: "Coffee Highlands", place: "Kintamani Ridge", surface: 5, weather: 0, seed: 113, lobes: 6, wobble: 0.17, width: 110, laps: 3, hue: 96,
    corners: ["Roastery Bend", "Cherry Terrace", "Mist Ridge", "Volcano View", "Drying Beds", "Clove Grove S", "Summit Kink", "Estate Gate"] },
  { name: "Tidal Causeway", place: "Lowmarsh Reach", surface: 1, weather: 3, seed: 127, lobes: 4, wobble: 0.15, width: 120, laps: 3, hue: 222,
    corners: ["High-Water Mark", "Oyster Beds", "Causeway Narrows", "Tide Bell Bend", "Marsh Grass Sweep", "Flood Gate", "Wrecker's Elbow", "Harbour Light"] },
];

export const DRIVERS = [
  { name: "Sari Wulandari", kart: "Sambal Rocket", color: "#e63b2e", accent: "#ffd23f", top: 1.00, accel: 1.05, grip: 0.96, bank: 1.10, skill: 0.92 },
  { name: "Bimo Prasetyo", kart: "Garuda Cub", color: "#f59e0b", accent: "#1e3a8a", top: 1.02, accel: 0.98, grip: 0.98, bank: 1.00, skill: 0.90 },
  { name: "Mina Okafor", kart: "Harmattan", color: "#8b5cf6", accent: "#fde68a", top: 0.99, accel: 1.08, grip: 1.02, bank: 1.15, skill: 0.94 },
  { name: "Tomas Lindqvist", kart: "Fjord Fox", color: "#0ea5e9", accent: "#f8fafc", top: 1.03, accel: 0.95, grip: 1.00, bank: 0.95, skill: 0.91 },
  { name: "Yuki Tanaka", kart: "Sakura Slip", color: "#ec4899", accent: "#fff1f2", top: 0.98, accel: 1.10, grip: 1.06, bank: 1.20, skill: 0.95 },
  { name: "Diego Fuentes", kart: "Condorito", color: "#22c55e", accent: "#fef08a", top: 1.04, accel: 0.94, grip: 0.94, bank: 0.90, skill: 0.88 },
  { name: "Anya Petrova", kart: "Taiga Bolt", color: "#64748b", accent: "#38bdf8", top: 1.01, accel: 1.00, grip: 1.04, bank: 1.05, skill: 0.93 },
  { name: "Kofi Mensah", kart: "Drumbeat", color: "#a16207", accent: "#dc2626", top: 1.00, accel: 1.06, grip: 0.97, bank: 1.12, skill: 0.89 },
  { name: "Lena Fischer", kart: "Alpenwind", color: "#14b8a6", accent: "#134e4a", top: 1.02, accel: 0.99, grip: 1.03, bank: 1.00, skill: 0.92 },
  { name: "Ravi Chandran", kart: "Monsoon Myna", color: "#6366f1", accent: "#fbbf24", top: 0.99, accel: 1.04, grip: 1.01, bank: 1.18, skill: 0.90 },
  { name: "Clara Dubois", kart: "Veloce Petit", color: "#f43f5e", accent: "#1f2937", top: 1.01, accel: 1.02, grip: 1.05, bank: 1.08, skill: 0.91 },
  { name: "Jasper Cole", kart: "Dust Devil", color: "#78716c", accent: "#f97316", top: 1.05, accel: 0.92, grip: 0.92, bank: 0.88, skill: 0.86 },
];

// 8 items. `weight` is the base roulette weight; the draw is re-weighted by race
// position (leaders draw defence, trailers draw comebacks) in items.js.
export const ITEMS = [
  { id: "boost", name: "Chili Boost", icon: "▲", color: "#f97316", weight: 22, blurb: "+46 km/h for 2.2 s" },
  { id: "shell", name: "Coconut Shell", icon: "●", color: "#16a34a", weight: 20, blurb: "fires ahead, spins one kart" },
  { id: "banana", name: "Banana Peel", icon: "◐", color: "#eab308", weight: 16, blurb: "dropped behind you" },
  { id: "shield", name: "Turtle Shield", icon: "⬢", color: "#06b6d4", weight: 14, blurb: "blocks one hit, 8 s" },
  { id: "magnet", name: "Slip Magnet", icon: "🧲", color: "#db2777", weight: 10, blurb: "bank fills twice as fast, 6 s" },
  { id: "triple", name: "Triple Chili", icon: "▲▲▲", color: "#dc2626", weight: 8, blurb: "three boosts in a row" },
  { id: "rocket", name: "Paper Rocket", icon: "➤", color: "#7c3aed", weight: 6, blurb: "homes on the kart ahead" },
  { id: "star", name: "Comet Star", icon: "★", color: "#facc15", weight: 4, blurb: "invincible + fast, 5 s" },
];

export const MEDALS = CIRCUITS.flatMap((c) =>
  ["gold", "silver", "bronze"].map((tier) => ({ circuit: c.name, tier, label: `${c.name} ${tier}` })));

export const SPEC = {
  circuits: CIRCUITS.length,                       // 12
  namedCorners: CIRCUITS.reduce((n, c) => n + c.corners.length, 0), // 96
  drivers: DRIVERS.length,                         // 12
  karts: DRIVERS.length,                           // 12
  items: ITEMS.length,                             // 8
  surfaces: SURFACES.length,                       // 6
  weathers: WEATHERS.length,                       // 5
  medals: MEDALS.length,                           // 36
  gridSize: 12,
  bankCapKmh: 54,        // a full Slip Bank is worth +54 km/h of boost
  bankFillSeconds: 6,    // ~6 s in a rival's wake fills the bank
};
