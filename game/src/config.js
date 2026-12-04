// KESTREL REACH — every tuning number, colour and place in one file.
// The playfield is a fixed 4800 x 3600 star map; the renderer follows the ship
// and paints a 1280 x 720 window of it, so no rule below depends on the screen.

export const FIELD = { width: 4800, height: 3600 };
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  turnSpeed: 3.4, // radians per second
  thrust: 300, // px per second squared
  brake: 220,
  drag: 0.25, // velocity lost per second (fraction)
  maxSpeed: 430,
  thrustFuel: 3.4, // fuel per second of thrust
  brakeFuel: 1.6,
  scanFuel: 3,
  scanCooldown: 5,
  scanRange: 950,
  dockSpeed: 70, // must be slower than this to dock
  dockTime: 1.2, // seconds held in range to finish docking
  invulnerable: 1.0,
};

export const START = { fuel: 100, hull: 100, cargo: 0, credits: 0 };

/** One sol of mission time, in seconds, for the clock's SOL count. */
export const SOL_SECONDS = 120;

/** Sites worth reaching. `value` is credits per unit of cargo. */
export const SITES = [
  {
    id: 'haven', name: 'HAVEN STATION', kind: 'station', x: 620, y: 620, radius: 74,
    color: '#7fd4ff', resource: null, resourceName: 'Home base', yield: 0, value: 0,
    blurb: 'Refuel and repair here. Your survey starts and ends at Haven.',
  },
  {
    id: 'ferrux', name: 'FERRUX', kind: 'planet', x: 1180, y: 980, radius: 96,
    color: '#e07840', resource: 'IRON ORE', resourceName: 'Iron Ore', yield: 12, value: 6,
    blurb: 'A rust-red foundry world, its canyons glittering with raw ore.',
  },
  {
    id: 'glacies', name: 'GLACIES', kind: 'planet', x: 3920, y: 720, radius: 86,
    color: '#9fdcff', resource: 'WATER ICE', resourceName: 'Water Ice', yield: 10, value: 5,
    blurb: 'An ice world veined with frozen rivers. Fuel and water, if you can crack it.',
  },
  {
    id: 'vortex', name: 'VORTEX PRIME', kind: 'gas', x: 3420, y: 2620, radius: 152,
    color: '#c9a7ff', resource: 'HELIUM-3', resourceName: 'Helium-3', yield: 16, value: 9,
    blurb: 'A banded giant wearing a ring of ice. Its storms hum with helium-3.',
  },
  {
    id: 'lumen', name: 'LUMEN', kind: 'planet', x: 920, y: 2920, radius: 82,
    color: '#5ff2c8', resource: 'CRYSTALS', resourceName: 'Crystals', yield: 14, value: 12,
    blurb: 'A crystal world that sings when the sun hits it. The survey wants samples.',
  },
  {
    id: 'meridian', name: 'SS MERIDIAN', kind: 'derelict', x: 2320, y: 1520, radius: 62,
    color: '#ffb454', resource: 'SALVAGE', resourceName: 'Salvage', yield: 12, value: 8,
    blurb: 'A dead colony ship, dark for forty years. Her holds are still full.',
  },
  {
    id: 'hollow', name: 'THE HOLLOW SIGNAL', kind: 'anomaly', x: 4280, y: 1920, radius: 72,
    color: '#ff7ad9', resource: 'RELIC DATA', resourceName: 'Relic Data', yield: 20, value: 15,
    blurb: 'Something out here is broadcasting in a language no one speaks.',
  },
  {
    id: 'ember', name: 'EMBER', kind: 'planet', x: 1920, y: 3300, radius: 92,
    color: '#ff5a3c', resource: 'RARE METALS', resourceName: 'Rare Metals', yield: 15, value: 10,
    blurb: 'A volcanic world, its rivers running with molten metal.',
  },
];

/** Floating pickups scattered between the sites. */
export const PICKUPS = [
  { kind: 'fuel', x: 1800, y: 700, amount: 30 },
  { kind: 'fuel', x: 2900, y: 1200, amount: 30 },
  { kind: 'fuel', x: 1500, y: 2100, amount: 30 },
  { kind: 'fuel', x: 3800, y: 3300, amount: 30 },
  { kind: 'fuel', x: 2600, y: 3050, amount: 30 },
  { kind: 'repair', x: 900, y: 1800, amount: 25 },
  { kind: 'repair', x: 3100, y: 2000, amount: 25 },
  { kind: 'repair', x: 4200, y: 2800, amount: 25 },
];

export const ASTEROIDS = {
  count: 42,
  minRadius: 12,
  maxRadius: 34,
  minSpeed: 6,
  maxSpeed: 26,
  damage: 8,
};

/** Solar flares: a warning, then a burning patch of space. */
export const FLARE = {
  firstAt: 50, // seconds into the mission
  every: 55, // seconds between flares
  warn: 5, // seconds of warning before it ignites
  duration: 9, // seconds it burns
  radius: 520,
  hullPerSecond: 2.5,
};

/** Rescue when stranded with no fuel: towed home at a price. */
export const RESCUE = { strandedSeconds: 5, creditPenalty: 0.25, fuelGiven: 40 };

export const PALETTE = {
  space: '#070a18',
  spaceEdge: '#0d1230',
  star: '#ffffff',
  ship: '#d9f6ff',
  shipTrim: '#37c8f5',
  thrust: '#ffb03a',
  thrustCore: '#fff3c4',
  panel: 'rgba(8, 14, 32, 0.78)',
  panelEdge: '#2b3d66',
  text: '#eef3ff',
  muted: '#93a3c4',
  amber: '#ffc857',
  green: '#5ff2a0',
  red: '#ff6a5e',
  cyan: '#57d9ff',
  logText: '#cfe0ff',
  beacon: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best credits total is kept between visits (this browser only). */
export const BEST_KEY = 'kestrel-reach.best';
