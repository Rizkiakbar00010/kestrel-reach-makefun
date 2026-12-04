// KESTREL REACH — every pixel: the starfield and nebula, the eight sites, the
// ship and its thrust, asteroids, the scan pulse, the flare zone, and the whole
// interface: fuel and hull bars, cargo and credits, the minimap, the discovery
// log, and the title, pause, complete and lost screens. One canvas, one logical
// size (1280 x 720); the page scales it to the window.

import { FIELD, FLARE, PALETTE, SHIP, VIEW } from './config.js';
import { formatClock } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_COMPLETE = 4;

const TAU = Math.PI * 2;

/** Deterministic specks for one parallax layer. */
function makeStars(count, seed, width, height) {
  const stars = [];
  let value = seed >>> 0;
  const next = () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    stars.push({ x: next() * width, y: next() * height, r: 0.6 + next() * 1.7, tw: next() * TAU, sp: 0.4 + next() * 1.6 });
  }
  return stars;
}

/** A soft nebula painted once, then drawn tiled with a slow parallax. */
function makeNebula() {
  const off = document.createElement('canvas');
  off.width = 1600;
  off.height = 1000;
  const c = off.getContext('2d');
  const blobs = [
    { x: 300, y: 260, r: 420, color: 'rgba(88, 60, 180, 0.20)' },
    { x: 1150, y: 700, r: 520, color: 'rgba(24, 120, 140, 0.18)' },
    { x: 800, y: 180, r: 300, color: 'rgba(190, 90, 60, 0.12)' },
    { x: 1400, y: 300, r: 360, color: 'rgba(60, 90, 200, 0.16)' },
    { x: 420, y: 820, r: 340, color: 'rgba(150, 60, 140, 0.13)' },
  ];
  for (const b of blobs) {
    const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, b.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
  return off;
}

/** A jagged rock outline, fixed per asteroid seed. */
function rockPoints(seed, radius) {
  const pts = [];
  let value = seed >>> 0;
  const next = () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const n = 9;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU;
    const r = radius * (0.72 + next() * 0.45);
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

function craterPoints(seed, radius, count) {
  const pts = [];
  let value = seed >>> 0;
  const next = () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    const a = next() * TAU;
    const d = next() * radius * 0.62;
    pts.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: radius * (0.08 + next() * 0.14) });
  }
  return pts;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const nebula = makeNebula();
  const layers = [
    { stars: makeStars(150, 11, 1600, 1000), par: 0.15, alpha: 0.55 },
    { stars: makeStars(110, 23, 1600, 1000), par: 0.35, alpha: 0.8 },
    { stars: makeStars(60, 47, 1600, 1000), par: 0.6, alpha: 1 },
  ];
  const rockCache = new Map();
  const craterCache = new Map();

  function camera(state) {
    const s = state.ship;
    let x = s.x - VIEW.width / 2;
    let y = s.y - VIEW.height / 2;
    x = Math.min(Math.max(x, 0), FIELD.width - VIEW.width);
    y = Math.min(Math.max(y, 0), FIELD.height - VIEW.height);
    if (state.shake > 0) {
      x += (Math.random() - 0.5) * state.shake * 14;
      y += (Math.random() - 0.5) * state.shake * 14;
    }
    return { x, y };
  }

  function drawBackground(cam, now) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, PALETTE.spaceEdge);
    g.addColorStop(1, PALETTE.space);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const nx = -((cam.x * 0.2) % 1600);
    const ny = -((cam.y * 0.2) % 1000);
    ctx.drawImage(nebula, nx, ny);
    ctx.drawImage(nebula, nx + 1600, ny);
    ctx.drawImage(nebula, nx, ny + 1000);
    ctx.drawImage(nebula, nx + 1600, ny + 1000);
    for (const layer of layers) {
      ctx.globalAlpha = layer.alpha;
      for (const star of layer.stars) {
        const sx = (((star.x - cam.x * layer.par) % 1600) + 1600) % 1600;
        const sy = (((star.y - cam.y * layer.par) % 1000) + 1000) % 1000;
        const twinkle = 0.65 + 0.35 * Math.sin(now / 1000 * star.sp + star.tw);
        ctx.globalAlpha = layer.alpha * twinkle;
        ctx.fillStyle = PALETTE.star;
        ctx.beginPath();
        ctx.arc(sx, sy, star.r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(site, cam, now) {
    const x = site.x - cam.x;
    const y = site.y - cam.y;
    if (x < -260 || x > VIEW.width + 260 || y < -260 || y > VIEW.height + 260) return;
    const r = site.radius;
    if (site.kind === 'station') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(now / 9000);
      ctx.strokeStyle = '#bfe9ff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#5f87b8';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i += 1) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r * 0.72);
        ctx.stroke();
      }
      ctx.rotate(-now / 9000);
      ctx.fillStyle = '#d9f6ff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#37c8f5';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, TAU);
      ctx.fill();
      ctx.restore();
      return;
    }
    if (site.kind === 'derelict') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.5 + Math.sin(now / 4000) * 0.03);
      ctx.fillStyle = '#8a6f4d';
      ctx.fillRect(-r * 0.9, -r * 0.22, r * 1.8, r * 0.44);
      ctx.fillStyle = '#6b563c';
      ctx.fillRect(-r * 0.4, -r * 0.5, r * 0.7, r * 0.28);
      ctx.fillStyle = '#3a2f22';
      ctx.fillRect(r * 0.5, -r * 0.16, r * 0.45, r * 0.32);
      ctx.strokeStyle = site.charted ? '#ffb454' : '#7a6a55';
      ctx.lineWidth = 2;
      ctx.strokeRect(-r * 0.9, -r * 0.22, r * 1.8, r * 0.44);
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < 3; i += 1) {
        if (Math.sin(now / 700 + i * 2.1) > 0) ctx.fillRect(-r * 0.7 + i * r * 0.55, -r * 0.08, 5, 5);
      }
      ctx.restore();
      return;
    }
    // Round worlds: gradient sphere, craters, night side, glow, rings for the giant.
    const glow = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 1.7);
    glow.addColorStop(0, site.color + '44');
    glow.addColorStop(1, site.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.7, 0, TAU);
    ctx.fill();
    if (site.kind === 'gas') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.32);
      ctx.strokeStyle = 'rgba(220, 200, 255, 0.55)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200, 170, 255, 0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.85, r * 0.5, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.25, site.color);
    body.addColorStop(1, '#101018');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (site.kind === 'gas') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.20)';
      ctx.lineWidth = 9;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.ellipse(x, y + i * r * 0.34, r * 1.05, r * 0.3, 0, Math.PI * 0.08, Math.PI * 0.92);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      let craters = craterCache.get(site.id);
      if (!craters) { craters = craterPoints(site.craterSeed, r, site.kind === 'anomaly' ? 0 : 7); craterCache.set(site.id, craters); }
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (const c of craters) {
        ctx.beginPath();
        ctx.arc(x + c.x, y + c.y, c.r, 0, TAU);
        ctx.fill();
      }
    }
    if (site.kind === 'anomaly') {
      const pulse = 0.5 + 0.5 * Math.sin(now / 500);
      ctx.strokeStyle = `rgba(255, 122, 217, ${0.35 + pulse * 0.45})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + 14 + pulse * 12, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#ff7ad9';
      ctx.beginPath();
      ctx.arc(x, y, 7 + pulse * 4, 0, TAU);
      ctx.fill();
    }
    // Night side: the far side from the sun at the top-left.
    const night = ctx.createRadialGradient(x - r * 0.5, y - r * 0.55, r * 0.2, x + r * 0.2, y + r * 0.25, r * 1.25);
    night.addColorStop(0, 'rgba(0,0,0,0)');
    night.addColorStop(1, 'rgba(2,4,14,0.55)');
    ctx.fillStyle = night;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function drawShip(state, cam, now) {
    const s = state.ship;
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    if (s.invulnerable > 0 && Math.floor(now / 120) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.rotate(s.angle + Math.PI / 2);
    if (s.thrusting) {
      const flick = 26 + Math.random() * 16;
      const flame = ctx.createLinearGradient(0, 12, 0, 12 + flick + 18);
      flame.addColorStop(0, PALETTE.thrustCore);
      flame.addColorStop(0.5, PALETTE.thrust);
      flame.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-7, 12);
      ctx.lineTo(0, 12 + flick + 14);
      ctx.lineTo(7, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#0e2438';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(13, 12);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 11);
    ctx.lineTo(-6, 7);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.shipTrim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(5, 2);
    ctx.lineTo(-5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Docking ring and hints around the ship.
    const near = nearestSiteInRange(state);
    if (near && !near.collected) {
      const speed = Math.hypot(s.vx, s.vy);
      ctx.save();
      ctx.translate(x, y);
      if (near.dockProgress > 0) {
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 34, -Math.PI / 2, -Math.PI / 2 + TAU * near.dockProgress);
        ctx.stroke();
      }
      ctx.restore();
      ctx.font = 'bold 15px ' + "'system-ui', sans-serif";
      ctx.textAlign = 'center';
      ctx.fillStyle = near.id === 'haven' ? PALETTE.green : PALETTE.amber;
      const label = near.id === 'haven'
        ? 'HAVEN STATION — refuelling…'
        : (speed < 70 ? 'DOCKING…' : 'SLOW DOWN TO DOCK — under 70 speed');
      ctx.fillText(label, x, y - 44);
    }
  }

  function nearestSiteInRange(state) {
    const s = state.ship;
    let best = null;
    let bestD = Infinity;
    for (const site of state.sites) {
      const d = Math.hypot(s.x - site.x, s.y - site.y);
      if (d < site.radius + 44 && d < bestD) { bestD = d; best = site; }
    }
    return best;
  }

  function drawAsteroids(state, cam) {
    for (const rock of state.asteroids) {
      const x = rock.x - cam.x;
      const y = rock.y - cam.y;
      if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) continue;
      let pts = rockCache.get(rock.seed);
      if (!pts) { pts = rockPoints(rock.seed, rock.radius); rockCache.set(rock.seed, pts); }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rock.angle);
      ctx.fillStyle = '#5c5a68';
      ctx.strokeStyle = '#8d8a9c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPickups(state, cam, now) {
    for (const p of state.pickups) {
      if (!p.active) continue;
      const x = p.x - cam.x;
      const y = p.y - cam.y + Math.sin(now / 500 + p.bob) * 4;
      if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
      const isFuel = p.kind === 'fuel';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = isFuel ? PALETTE.amber : PALETTE.green;
      ctx.shadowColor = isFuel ? PALETTE.amber : PALETTE.green;
      ctx.shadowBlur = 14;
      ctx.fillRect(-9, -9, 18, 18);
      ctx.shadowBlur = 0;
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#0a0f1e';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isFuel ? 'F' : '+', 0, 1);
      ctx.restore();
    }
  }

  function drawScan(state, cam) {
    const scan = state.scan;
    if (!scan.active) return;
    const s = state.ship;
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    const alpha = Math.max(0, 1 - scan.radius / 950);
    ctx.strokeStyle = `rgba(87, 217, 255, ${0.7 * alpha + 0.15})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, scan.radius, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = `rgba(87, 217, 255, ${0.08 * alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, scan.radius, 0, TAU);
    ctx.fill();
  }

  function drawFlare(state, cam, now) {
    const flare = state.flare;
    if (flare.phase === 'idle') return;
    const x = flare.x - cam.x;
    const y = flare.y - cam.y;
    const burning = flare.phase === 'burn';
    const blink = burning ? 1 : (Math.floor(now / 300) % 2 === 0 ? 1 : 0.35);
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.strokeStyle = burning ? '#ff7a3c' : '#ffc857';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(x, y, FLARE.radius, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    if (burning) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, FLARE.radius);
      g.addColorStop(0, 'rgba(255, 110, 40, 0.20)');
      g.addColorStop(1, 'rgba(255, 110, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, FLARE.radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBeacon(state, cam) {
    const beacon = state.beacon;
    if (!beacon) return;
    const s = state.ship;
    const x0 = s.x - cam.x;
    const y0 = s.y - cam.y;
    const x1 = beacon.x - cam.x;
    const y1 = beacon.y - cam.y;
    ctx.save();
    ctx.strokeStyle = PALETTE.beacon;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.beacon;
    ctx.beginPath();
    ctx.arc(x1, y1, 5, 0, TAU);
    ctx.fill();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(Math.hypot(beacon.x - s.x, beacon.y - s.y))} km`, x1 + 10, y1 - 8);
    ctx.restore();
  }

  function drawSiteLabels(state, cam, now) {
    ctx.textAlign = 'center';
    for (const site of state.sites) {
      const x = site.x - cam.x;
      const y = site.y - cam.y;
      if (x < -200 || x > VIEW.width + 200 || y < -200 || y > VIEW.height + 200) continue;
      const d = Math.hypot(state.ship.x - site.x, state.ship.y - site.y);
      if (!site.charted) {
        if (d < 700) {
          ctx.font = 'bold 20px system-ui, sans-serif';
          ctx.fillStyle = 'rgba(200, 210, 235, 0.75)';
          ctx.fillText('?', x, y - site.radius - 14);
        }
        continue;
      }
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillStyle = site.collected ? 'rgba(150, 200, 170, 0.9)' : '#eef3ff';
      const mark = site.collected ? ' ✓' : '';
      ctx.fillText(`${site.name}${mark}`, x, y - site.radius - 16);
      if (site.resource && !site.collected) {
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillStyle = '#ffc857';
        ctx.fillText(site.resource, x, y - site.radius + 2);
      }
    }
  }

  function bar(x, y, w, h, frac, color, label, valueText) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 8, y + h / 2);
    ctx.textAlign = 'right';
    ctx.fillText(valueText, x + w - 8, y + h / 2);
    ctx.textAlign = 'left';
  }

  function drawHud(state, now) {
    const s = state.ship;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, VIEW.width, 56);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 56, VIEW.width, 1);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.cyan;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('KESTREL REACH', 16, 29);
    bar(210, 16, 230, 24, s.fuel / 100, s.fuel < 25 ? PALETTE.red : PALETTE.amber, 'FUEL', `${Math.round(s.fuel)}`);
    bar(452, 16, 180, 24, s.hull / 100, s.hull < 30 ? PALETTE.red : PALETTE.green, 'HULL', `${Math.round(s.hull)}`);
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`CARGO ${state.cargo}`, 656, 29);
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(`${state.credits} cr`, 800, 29);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`SITES ${state.collected}/7`, 950, 29);
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(formatClock(state.time), VIEW.width - 16, 29);
    ctx.textAlign = 'left';
    if (state.flare.phase !== 'idle') {
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillStyle = state.flare.phase === 'burn' ? '#ff7a3c' : PALETTE.amber;
      ctx.textAlign = 'center';
      ctx.fillText(state.flare.phase === 'burn' ? '⚠ SOLAR FLARE BURNING — STAY CLEAR' : '⚠ SOLAR FLARE INBOUND — CLEAR THE MARKED ZONE', VIEW.width / 2, 78);
      ctx.textAlign = 'left';
    }
    if (state.toast) {
      const w = ctx.measureText(state.toast).width + 44;
      ctx.fillStyle = 'rgba(20, 16, 4, 0.85)';
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2;
      const tx = (VIEW.width - w) / 2;
      ctx.beginPath();
      ctx.roundRect(tx, 92, w, 40, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillStyle = PALETTE.amber;
      ctx.textAlign = 'center';
      ctx.fillText(state.toast, VIEW.width / 2, 113);
      ctx.textAlign = 'left';
    }
    // Mission log, right side.
    const lx = VIEW.width - 316;
    const ly = 150;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(lx, ly, 300, 196, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText('▸ MISSION LOG', lx + 14, ly + 22);
    ctx.font = '14px system-ui, sans-serif';
    const entries = state.log.slice(-5);
    entries.forEach((entry, i) => {
      const y = ly + 48 + i * 30;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(entry.time, lx + 14, y);
      ctx.fillStyle = PALETTE.logText;
      const text = entry.text.length > 34 ? entry.text.slice(0, 33) + '…' : entry.text;
      ctx.fillText(text, lx + 14, y + 15);
    });
    // Minimap, bottom-left.
    const mw = 220;
    const mh = 165;
    const mx = 16;
    const my = VIEW.height - mh - 16;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    const sx = mw / FIELD.width;
    const sy = mh / FIELD.height;
    for (const site of state.sites) {
      if (!site.charted) continue;
      ctx.fillStyle = site.collected ? '#7fc8a0' : site.color;
      ctx.beginPath();
      ctx.arc(mx + site.x * sx, my + site.y * sy, site.id === 'haven' ? 5 : 4, 0, TAU);
      ctx.fill();
    }
    if (state.flare.phase !== 'idle') {
      ctx.strokeStyle = '#ff7a3c';
      ctx.beginPath();
      ctx.arc(mx + state.flare.x * sx, my + state.flare.y * sy, FLARE.radius * sx, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    const px = mx + s.x * sx;
    const py = my + s.y * sy;
    ctx.beginPath();
    ctx.moveTo(px, py - 6);
    ctx.lineTo(px + 5, py + 5);
    ctx.lineTo(px - 5, py + 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeRect(mx + (camX(state) * sx), my + (camY(state) * sy), VIEW.width * sx, VIEW.height * sy);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('REACH MAP', mx + 8, my + 16);
    // Bottom hints.
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(220, 230, 255, 0.75)';
    ctx.textAlign = 'center';
    const scanReady = state.scan.cooldown <= 0;
    ctx.fillText(
      `W thrust · A/D turn · S brake · E scan${scanReady ? '' : ' (recharging)'} · click map to set a beacon · P pause`,
      VIEW.width / 2, VIEW.height - 14,
    );
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function camX(state) {
    return Math.min(Math.max(state.ship.x - VIEW.width / 2, 0), FIELD.width - VIEW.width);
  }
  function camY(state) {
    return Math.min(Math.max(state.ship.y - VIEW.height / 2, 0), FIELD.height - VIEW.height);
  }

  function overlayPanel(title, lines, accent, foot) {
    ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = 640;
    const h = 120 + lines.length * 34 + (foot ? 56 : 20);
    const x = (VIEW.width - w) / 2;
    const y = (VIEW.height - h) / 2;
    ctx.fillStyle = 'rgba(10, 16, 36, 0.96)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(title, VIEW.width / 2, y + 66);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.text;
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 116 + i * 34));
    if (foot) {
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillStyle = PALETTE.amber;
      ctx.fillText(foot, VIEW.width / 2, y + h - 26);
    }
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best, now) {
    const cam = { x: 0, y: 240 };
    drawBackground(cam, now);
    // A quiet hero shot behind the title: Haven and the ship at rest.
    const fake = { ...state, ship: { ...state.ship, x: 620, y: 760, angle: -Math.PI / 2, thrusting: false, braking: false, invulnerable: 0 } };
    for (const site of state.sites) drawPlanet(site, cam, now);
    drawShip(fake, cam, now);
    ctx.fillStyle = 'rgba(4, 7, 18, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillStyle = '#eaf6ff';
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 26;
    ctx.fillText('KESTREL REACH', VIEW.width / 2, 218);
    ctx.shadowBlur = 0;
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText('Chart all seven worlds of the Reach — and mind your fuel.', VIEW.width / 2, 262);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.text;
    const lines = [
      'W / ↑  thrust      A / D  turn      S / ↓  brake      E  scan for new sites',
      'Fly slow near a site to dock and collect its cargo. Refuel at Haven Station.',
      'Asteroids hurt. Solar flares burn. Run dry and a rescue drone tows you home — for a fee.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 330 + i * 34));
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = Math.floor(now / 600) % 2 === 0 ? PALETTE.green : '#bff5d2';
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', VIEW.width / 2, 478);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    if (best > 0) ctx.fillText(`Best survey so far: ${best} credits`, VIEW.width / 2, 524);
    else ctx.fillText('No network, no downloads — just you and the Reach.', VIEW.width / 2, 524);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, now) {
    ctx.textBaseline = 'alphabetic';
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best, now);
      return;
    }
    const cam = camera(state);
    drawBackground(cam, now);
    drawFlare(state, cam, now);
    for (const site of state.sites) drawPlanet(site, cam, now);
    drawPickups(state, cam, now);
    drawAsteroids(state, cam);
    drawBeacon(state, cam);
    drawScan(state, cam);
    drawShip(state, cam, now);
    drawSiteLabels(state, cam, now);
    drawHud(state, now);
    if (screen === SCREEN_PAUSED) {
      overlayPanel('PAUSED', ['The Reach waits. Your fuel does not burn while paused.'], PALETTE.cyan, 'Press P or Space to keep flying');
    } else if (screen === SCREEN_OVER) {
      overlayPanel('SHIP LOST', [
        `The Kestrel went dark after ${state.collected} of 7 sites charted.`,
        `Cargo recovered: ${state.cargo} units · Credits banked: ${state.credits}`,
        'The Reach keeps its secrets — for now.',
      ], PALETTE.red, 'Press Space to fly again');
    } else if (screen === SCREEN_COMPLETE) {
      overlayPanel('SURVEY COMPLETE', [
        'All seven worlds charted. The Reach is on the map because of you.',
        `Cargo hauled: ${state.cargo} units · Credits earned: ${state.credits}`,
        `Survey time: ${formatClock(state.time)} · Best: ${Math.max(best, state.credits)} credits`,
      ], PALETTE.green, 'Press Space to survey the Reach again');
    }
  }

  return { draw };
}
