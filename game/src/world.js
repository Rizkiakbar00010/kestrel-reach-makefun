// KESTREL REACH — the game's rules and state, with no drawing and no browser in it:
// the ship and its drift, the eight sites, asteroids, pickups, the scan pulse,
// docking and collecting, solar flares, the rescue tow, the discovery log and the
// mission's end. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (sounds, announcements) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.

import { ASTEROIDS, FIELD, FLARE, PICKUPS, RESCUE, SHIP, SITES, SOL_SECONDS, START } from './config.js';
import { range } from './random.js';

export const EVENT_SCAN = 1;
export const EVENT_PICKUP = 2;
export const EVENT_DOCK = 4;
export const EVENT_DISCOVER = 8;
export const EVENT_HIT = 16;
export const EVENT_FLARE_WARN = 32;
export const EVENT_COMPLETE = 64;
export const EVENT_LOST = 128;
export const EVENT_RESCUE = 256;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function formatClock(seconds) {
  const sol = 1 + Math.floor(seconds / SOL_SECONDS);
  const within = Math.floor(seconds % SOL_SECONDS);
  const mm = String(Math.floor(within / 60)).padStart(2, '0');
  const ss = String(within % 60).padStart(2, '0');
  return `SOL ${sol} · ${mm}:${ss}`;
}

export function createWorld(random) {
  const ship = {
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: START.fuel, hull: START.hull, invulnerable: 0,
    thrusting: false, braking: false,
  };
  const sites = SITES.map((s) => ({
    ...s, charted: s.id === 'haven', collected: false, dockProgress: 0, craterSeed: Math.floor(random() * 1e9),
  }));
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    asteroids.push({
      x: 0, y: 0, vx: 0, vy: 0,
      radius: range(random, ASTEROIDS.minRadius, ASTEROIDS.maxRadius),
      spin: range(random, -0.6, 0.6), angle: range(random, 0, Math.PI * 2),
      seed: Math.floor(random() * 1e9),
    });
  }
  const pickups = PICKUPS.map((p) => ({ ...p, active: true, bob: random() * Math.PI * 2 }));
  const log = [];
  const scan = { active: false, radius: 0, cooldown: 0 };
  const flare = { phase: 'idle', x: 0, y: 0, timer: FLARE.firstAt };
  const state = {
    ship, sites, asteroids, pickups, log, scan, flare,
    cargo: 0, credits: 0, collected: 0, time: 0,
    beacon: null, toast: null, toastTime: 0, shake: 0,
    stranded: 0, complete: false, lost: false, completeTime: 0,
  };

  function addLog(text) {
    log.push({ time: formatClock(state.time), text });
    if (log.length > 8) log.shift();
  }

  function setToast(text, seconds = 3.2) {
    state.toast = text;
    state.toastTime = seconds;
  }

  function scatterAsteroids() {
    for (const rock of asteroids) {
      // Keep the launch lane around Haven clear so the first minute is gentle.
      do {
        rock.x = range(random, 120, FIELD.width - 120);
        rock.y = range(random, 120, FIELD.height - 120);
      } while (distance(rock.x, rock.y, 620, 620) < 500);
      const angle = range(random, 0, Math.PI * 2);
      const speed = range(random, ASTEROIDS.minSpeed, ASTEROIDS.maxSpeed);
      rock.vx = Math.cos(angle) * speed;
      rock.vy = Math.sin(angle) * speed;
    }
  }

  function reset() {
    ship.x = 620; ship.y = 760; ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
    ship.fuel = START.fuel; ship.hull = START.hull; ship.invulnerable = 0;
    ship.thrusting = false; ship.braking = false;
    for (const site of sites) {
      site.charted = site.id === 'haven';
      site.collected = false;
      site.dockProgress = 0;
    }
    for (const pickup of pickups) pickup.active = true;
    log.length = 0;
    scan.active = false; scan.radius = 0; scan.cooldown = 0;
    flare.phase = 'idle'; flare.timer = FLARE.firstAt;
    state.cargo = 0; state.credits = 0; state.collected = 0; state.time = 0;
    state.beacon = null; state.toast = null; state.toastTime = 0; state.shake = 0;
    state.stranded = 0; state.complete = false; state.lost = false; state.completeTime = 0;
    scatterAsteroids();
    addLog('Launched from Haven Station. Survey the Reach: chart 8 sites.');
    addLog('Press E to scan. Fly slow near a site to dock and collect.');
  }

  function nearestSite() {
    let best = null;
    let bestDistance = Infinity;
    for (const site of sites) {
      const d = distance(ship.x, ship.y, site.x, site.y);
      if (d < bestDistance) { bestDistance = d; best = site; }
    }
    return { site: best, distance: bestDistance };
  }

  function collect(site) {
    site.collected = true;
    state.collected += 1;
    state.cargo += site.yield;
    const earned = site.yield * site.value;
    state.credits += earned;
    addLog(`Docked ${site.name}: +${site.yield} ${site.resourceName} (+${earned} cr).`);
    setToast(`DISCOVERY — ${site.name}: +${site.yield} ${site.resourceName}`);
    if (state.collected >= sites.length - 1) {
      state.complete = true;
      state.completeTime = state.time;
      const bonus = Math.max(0, Math.round(600 - state.time));
      state.credits += bonus;
      addLog(`SURVEY COMPLETE — all 8 sites charted. Time bonus +${bonus} cr.`);
      setToast('SURVEY COMPLETE — THE REACH IS CHARTED', 5);
      return EVENT_DISCOVER | EVENT_COMPLETE;
    }
    return EVENT_DISCOVER;
  }

  function dockHaven(site, dt) {
    const before = { fuel: ship.fuel, hull: ship.hull };
    ship.fuel = Math.min(100, ship.fuel + 30 * dt);
    ship.hull = Math.min(100, ship.hull + 20 * dt);
    if (before.fuel < 100 && ship.fuel >= 100 && before.hull >= 100) {
      addLog('Haven Station: tanks full. Fly safe, surveyor.');
    } else if (before.hull < 100 && ship.hull >= 100) {
      addLog('Haven Station: hull patched, tanks full.');
    }
    return 0;
  }

  /**
   * One fixed step. `controls` is { turn, thrust, brake, scan } for this step.
   * Returns event flags for the caller to react to.
   */
  function step(dt, controls) {
    if (state.complete || state.lost) return 0;
    let events = 0;
    state.time += dt;
    if (state.toastTime > 0) {
      state.toastTime -= dt;
      if (state.toastTime <= 0) state.toast = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2);

    // --- steering and thrust: fuel is the decision. ---
    ship.angle += controls.turn * SHIP.turnSpeed * dt;
    ship.thrusting = controls.thrust && ship.fuel > 0;
    ship.braking = controls.brake && ship.fuel > 0;
    if (ship.thrusting) {
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuel * dt);
    }
    if (ship.braking) {
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 0) {
        const cut = Math.min(speed, SHIP.brake * dt);
        ship.vx -= (ship.vx / speed) * cut;
        ship.vy -= (ship.vy / speed) * cut;
      }
      ship.fuel = Math.max(0, ship.fuel - SHIP.brakeFuel * dt);
    }
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x = Math.min(FIELD.width - SHIP.radius, Math.max(SHIP.radius, ship.x + ship.vx * dt));
    ship.y = Math.min(FIELD.height - SHIP.radius, Math.max(SHIP.radius, ship.y + ship.vy * dt));
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // --- scan: the pulse charts every site inside its reach. ---
    if (scan.cooldown > 0) scan.cooldown -= dt;
    if (controls.scan && !scan.active && scan.cooldown <= 0 && ship.fuel >= SHIP.scanFuel) {
      scan.active = true;
      scan.radius = 0;
      scan.cooldown = SHIP.scanCooldown;
      ship.fuel -= SHIP.scanFuel;
      events |= EVENT_SCAN;
    }
    if (scan.active) {
      scan.radius += (SHIP.scanRange / 1.1) * dt;
      for (const site of sites) {
        if (!site.charted && distance(ship.x, ship.y, site.x, site.y) <= scan.radius) {
          site.charted = true;
          addLog(`Scan: ${site.name} charted — ${site.resourceName} here.`);
        }
      }
      if (scan.radius >= SHIP.scanRange) scan.active = false;
    }

    // --- docking: slow and close, hold still, and the site gives up its cargo. ---
    const { site, distance: siteDistance } = nearestSite();
    for (const other of sites) {
      if (other !== site) other.dockProgress = 0;
    }
    const inRange = site && siteDistance < site.radius + 44;
    const slow = Math.hypot(ship.vx, ship.vy) < SHIP.dockSpeed;
    if (inRange && slow && !site.collected) {
      if (site.id === 'haven') {
        events |= dockHaven(site, dt);
        site.dockProgress = 1;
      } else {
        site.dockProgress += dt / SHIP.dockTime;
        if (site.dockProgress >= 1) {
          site.dockProgress = 0;
          events |= collect(site);
          events |= EVENT_DOCK;
        }
      }
    } else if (site) {
      site.dockProgress = Math.max(0, site.dockProgress - dt * 2);
    }

    // --- pickups: fuel and repair drifting between the sites. ---
    for (const pickup of pickups) {
      if (!pickup.active) continue;
      pickup.bob += dt;
      if (distance(ship.x, ship.y, pickup.x, pickup.y) < SHIP.radius + 26) {
        pickup.active = false;
        if (pickup.kind === 'fuel') {
          ship.fuel = Math.min(100, ship.fuel + pickup.amount);
          addLog(`Fuel canister: +${pickup.amount} fuel.`);
        } else {
          ship.hull = Math.min(100, ship.hull + pickup.amount);
          addLog(`Repair kit: +${pickup.amount} hull.`);
        }
        events |= EVENT_PICKUP;
      }
    }

    // --- asteroids: drifting rocks; a hit costs hull and knocks the ship. ---
    for (const rock of asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < rock.radius) { rock.x = rock.radius; rock.vx = Math.abs(rock.vx); }
      if (rock.x > FIELD.width - rock.radius) { rock.x = FIELD.width - rock.radius; rock.vx = -Math.abs(rock.vx); }
      if (rock.y < rock.radius) { rock.y = rock.radius; rock.vy = Math.abs(rock.vy); }
      if (rock.y > FIELD.height - rock.radius) { rock.y = FIELD.height - rock.radius; rock.vy = -Math.abs(rock.vy); }
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      if (d < SHIP.radius + rock.radius && ship.invulnerable === 0) {
        ship.hull -= ASTEROIDS.damage;
        ship.invulnerable = SHIP.invulnerable;
        state.shake = 0.5;
        const push = 160 / Math.max(1, d);
        ship.vx += ((ship.x - rock.x) / Math.max(1, d)) * push;
        ship.vy += ((ship.y - rock.y) / Math.max(1, d)) * push;
        addLog(`Asteroid strike! Hull -${ASTEROIDS.damage}.`);
        events |= EVENT_HIT;
        if (ship.hull <= 0) {
          ship.hull = 0;
          state.lost = true;
          addLog('Hull breached. The Kestrel is lost.');
          return events | EVENT_LOST;
        }
      }
    }

    // --- solar flares: a warned patch of space that burns while it lasts. ---
    flare.timer -= dt;
    if (flare.phase === 'idle' && flare.timer <= 0) {
      flare.phase = 'warn';
      flare.timer = FLARE.warn;
      do {
        flare.x = range(random, 600, FIELD.width - 600);
        flare.y = range(random, 600, FIELD.height - 600);
      } while (distance(flare.x, flare.y, ship.x, ship.y) < 700);
      addLog('WARNING: solar flare inbound — clear the marked zone.');
      events |= EVENT_FLARE_WARN;
    } else if (flare.phase === 'warn' && flare.timer <= 0) {
      flare.phase = 'burn';
      flare.timer = FLARE.duration;
    } else if (flare.phase === 'burn') {
      if (distance(ship.x, ship.y, flare.x, flare.y) < FLARE.radius) {
        ship.hull -= FLARE.hullPerSecond * dt;
        if (ship.hull <= 0) {
          ship.hull = 0;
          state.lost = true;
          addLog('Caught in the flare. The Kestrel is lost.');
          return events | EVENT_LOST;
        }
      }
      if (flare.timer <= 0) {
        flare.phase = 'idle';
        flare.timer = FLARE.every;
      }
    }

    // --- rescue: out of fuel and adrift, a drone tows you home for a price. ---
    if (ship.fuel <= 0 && speed < 20) {
      state.stranded += dt;
      if (state.stranded >= RESCUE.strandedSeconds) {
        state.stranded = 0;
        const fee = Math.round(state.credits * RESCUE.creditPenalty);
        state.credits -= fee;
        ship.fuel = RESCUE.fuelGiven;
        ship.x = 920; ship.y = 760; ship.vx = 0; ship.vy = 0;
        addLog(`Rescue drone towed you to Haven. Salvage fee: -${fee} cr.`);
        events |= EVENT_RESCUE;
      }
    } else {
      state.stranded = 0;
    }

    return events;
  }

  reset();
  return { state, reset, step, formatClock };
}
