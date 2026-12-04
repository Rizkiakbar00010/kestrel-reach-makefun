// KESTREL REACH — staged scenes for the screenshots. Each shot arranges the
// world into a moment that shows the game at its best, then hands the renderer
// a screen to paint. The shots are real renders of the game's own code: the same
// world, renderer and rules as play, only the ship and the log are placed.

import { SCREEN_COMPLETE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { formatClock } from './world.js';

function logLine(state, seconds, text) {
  state.log.push({ time: formatClock(seconds), text });
  if (state.log.length > 8) state.log.shift();
}

/** The cover: mid-flight at the ringed giant, scan pulse out, log full. */
function stageCover(world) {
  const { state } = world;
  world.reset();
  state.time = 317;
  state.ship.x = 3120; state.ship.y = 2380;
  state.ship.vx = 26; state.ship.vy = 18;
  state.ship.angle = Math.atan2(2620 - 2380, 3420 - 3120);
  state.ship.thrusting = true;
  state.ship.fuel = 62;
  state.ship.hull = 88;
  state.cargo = 36;
  state.credits = 290;
  state.collected = 3;
  for (const site of state.sites) {
    if (site.id === 'ferrux' || site.id === 'glacies' || site.id === 'lumen') {
      site.charted = true;
      site.collected = true;
    }
    if (site.id === 'vortex' || site.id === 'meridian' || site.id === 'hollow') site.charted = true;
  }
  state.log.length = 0;
  logLine(state, 96, 'Docked FERRUX: +12 Iron Ore (+72 cr).');
  logLine(state, 178, 'Scan: VORTEX PRIME charted — Helium-3 here.');
  logLine(state, 240, 'Docked GLACIES: +10 Water Ice (+50 cr).');
  logLine(state, 301, 'Docked LUMEN: +14 Crystals (+168 cr).');
  state.scan.active = true;
  state.scan.radius = 520;
  state.scan.cooldown = 2;
  state.beacon = { x: 4280, y: 1920 };
  return { screen: SCREEN_PLAY, best: 0 };
}

/** The discovery: docked at the crystal world as the find lands. */
function stageDiscovery(world) {
  const { state } = world;
  world.reset();
  state.time = 486;
  state.ship.x = 800; state.ship.y = 2830;
  state.ship.vx = 0; state.ship.vy = 0;
  state.ship.angle = Math.atan2(2920 - 2830, 920 - 800);
  state.ship.fuel = 54;
  state.ship.hull = 91;
  state.cargo = 50;
  state.credits = 386;
  state.collected = 4;
  for (const site of state.sites) {
    if (['ferrux', 'glacies', 'vortex', 'lumen'].includes(site.id)) {
      site.charted = true;
      site.collected = true;
    }
    if (site.id === 'meridian') site.charted = true;
  }
  const lumen = state.sites.find((s) => s.id === 'lumen');
  lumen.dockProgress = 0.85;
  state.log.length = 0;
  logLine(state, 301, 'Docked LUMEN: +14 Crystals (+168 cr).');
  logLine(state, 362, 'Scan: SS MERIDIAN charted — Salvage here.');
  logLine(state, 441, 'Fuel canister: +30 fuel.');
  logLine(state, 486, 'Docked VORTEX PRIME: +16 Helium-3.');
  state.toast = 'DISCOVERY — LUMEN: +14 CRYSTALS';
  state.toastTime = 3.2;
  return { screen: SCREEN_PLAY, best: 0 };
}

/** The end: the survey complete, the numbers in. */
function stageEnd(world) {
  const { state } = world;
  world.reset();
  state.time = 612;
  state.complete = true;
  state.completeTime = 612;
  state.ship.x = 620; state.ship.y = 760;
  state.ship.fuel = 41;
  state.ship.hull = 76;
  state.cargo = 99;
  state.credits = 980;
  state.collected = 7;
  for (const site of state.sites) {
    site.charted = true;
    if (site.id !== 'haven') site.collected = true;
  }
  state.log.length = 0;
  logLine(state, 540, 'Docked EMBER: +15 Rare Metals (+150 cr).');
  logLine(state, 612, 'SURVEY COMPLETE — all 8 sites charted.');
  return { screen: SCREEN_COMPLETE, best: 980 };
}

export function stageShot(name, world) {
  if (name === 'cover') return stageCover(world);
  if (name === 'discovery') return stageDiscovery(world);
  if (name === 'end') return stageEnd(world);
  world.reset();
  return { screen: SCREEN_TITLE, best: 0 };
}
