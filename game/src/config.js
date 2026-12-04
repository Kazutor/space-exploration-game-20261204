// Ember Reach — the numbers and the places. Every tunable lives here so the
// world, the renderer and the screenshot staging all agree on one truth.
export const STEP = 1 / 60;
export const WORLD = { width: 2400, height: 1600 };
export const VIEW = { width: 1280, height: 720 };

export const SHIP = {
  radius: 14,
  accel: 320,
  drag: 0.55,
  maxSpeed: 340,
  turnRate: 9,
};

export const FUEL = {
  max: 100,
  thrustDrain: 5,
  refuelRate: 25,
  salvageBonus: 12,
  dockRange: 130,
  dockMaxSpeed: 70,
};

export const HULL = { max: 100, invulnerableSeconds: 1.0 };

export const MISSION = {
  timeLimit: 300,
  scanRange: 150,
  scanSeconds: 1.6,
  scanMaxSpeed: 120,
};

export const STATION = {
  id: 'port',
  name: 'Port Meridian',
  x: 300,
  y: 800,
  radius: 46,
};

// The eight sites worth reaching. Data is the resource figure: far sites pay
// more, so the map rewards going further. Each carries the line the log prints
// when its scan lands.
export const SITES = [
  {
    id: 'cinder', name: 'Cinder', kind: 'lava', x: 700, y: 450, radius: 54,
    data: 120,
    discovery: 'Cinder — rivers of molten basalt under a sulfur sky. Geothermal readings off the chart.',
  },
  {
    id: 'threnody', name: 'Threnody', kind: 'ice', x: 1150, y: 300, radius: 48,
    data: 150,
    discovery: 'Threnody — a frozen ocean world, singing ice. A subsurface ocean hides under the crust.',
  },
  {
    id: 'vesper', name: 'Vesper', kind: 'giant', x: 1700, y: 500, radius: 78,
    data: 200,
    discovery: 'Vesper — a banded giant wearing a ring of captured ice. Storm cells the size of moons.',
  },
  {
    id: 'holloway', name: 'Holloway', kind: 'derelict', x: 2050, y: 950, radius: 40,
    data: 220,
    discovery: 'Holloway — a silent derelict, crew logs intact. Whoever left, left in a hurry.',
  },
  {
    id: 'mire', name: 'Mire', kind: 'swamp', x: 1900, y: 1350, radius: 56,
    data: 260,
    discovery: 'Mire — a warm swamp world, bioluminescent spores drifting for kilometres.',
  },
  {
    id: 'quartz', name: 'Quartz', kind: 'crystal', x: 1200, y: 1300, radius: 52,
    data: 320,
    discovery: 'Quartz — a world of singing crystal spires. Its resonance matches no known mineral.',
  },
  {
    id: 'nyx', name: 'Nyx', kind: 'dark', x: 550, y: 1250, radius: 60,
    data: 500,
    discovery: 'Nyx — a lightless world with glowing fault lines. Something down there is awake.',
  },
  {
    id: 'aurora', name: 'Aurora Veil', kind: 'nebula', x: 1450, y: 850, radius: 90,
    data: 180,
    discovery: 'Aurora Veil — a nebula that bends starlight into curtains. Beautiful. Treacherous.',
  },
];

export const TOTAL_DATA = SITES.reduce((sum, site) => sum + site.data, 0);

// Two drifting rock fields: the hazards between the sites. Seeded, so the same
// seed always lays the same rocks.
export const ROCK_FIELDS = [
  { x: 1000, y: 950, radius: 260, count: 8 },
  { x: 1980, y: 320, radius: 200, count: 6 },
];

export const BEST_KEY = 'ember-reach-best';
