// Ember Reach — everything the eye sees, drawn on one canvas: the parallax
// starfield, the nebulae, Port Meridian, eight planets that each read as a
// place, the drifting rocks, the survey ship with its thrust, the scan rings
// and the minimap. No drawing decision lives anywhere else.
import { MISSION, SHIP, STATION, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const MINIMAP = { x: 0, y: 0, width: 190, height: 127 };

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function planetGradient(ctx, x, y, radius, stops) {
  const g = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

function drawLava(ctx, site, time) {
  circle(ctx, site.x, site.y, site.radius);
  ctx.fillStyle = planetGradient(ctx, site.x, site.y, site.radius, [[0, '#ff9a3d'], [0.55, '#e2481f'], [1, '#5c130a']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 106, 0.85)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const a = time * 0.15 + i * 2.1;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius * (0.35 + i * 0.2), a, a + 1.4);
    ctx.stroke();
  }
}

function drawIce(ctx, site) {
  circle(ctx, site.x, site.y, site.radius);
  ctx.fillStyle = planetGradient(ctx, site.x, site.y, site.radius, [[0, '#eaf7ff'], [0.6, '#9fd4ef'], [1, '#3d7ea6']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(site.x - site.radius * 0.7, site.y - site.radius * 0.2);
  ctx.lineTo(site.x + site.radius * 0.2, site.y + site.radius * 0.5);
  ctx.moveTo(site.x - site.radius * 0.1, site.y - site.radius * 0.8);
  ctx.lineTo(site.x + site.radius * 0.6, site.y - site.radius * 0.1);
  ctx.stroke();
  circle(ctx, site.x, site.y - site.radius * 0.72, site.radius * 0.34);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
}

function drawGiant(ctx, site) {
  ctx.save();
  circle(ctx, site.x, site.y, site.radius);
  ctx.clip();
  const bands = ['#d8a05a', '#b5773a', '#e8c88f', '#8f5a2e', '#e0b070', '#a06a35'];
  for (let i = 0; i < bands.length; i += 1) {
    ctx.fillStyle = bands[i];
    const y = site.y - site.radius + (i * site.radius * 2) / bands.length;
    ctx.fillRect(site.x - site.radius, y, site.radius * 2, (site.radius * 2) / bands.length + 1);
  }
  ctx.fillStyle = 'rgba(214, 120, 60, 0.8)';
  circle(ctx, site.x + site.radius * 0.3, site.y + site.radius * 0.35, site.radius * 0.22);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(232, 200, 143, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(site.x, site.y, site.radius * 1.55, site.radius * 0.32, -0.35, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDerelict(ctx, site, time) {
  ctx.strokeStyle = '#8fa3b0';
  ctx.lineWidth = 3;
  circle(ctx, site.x, site.y, site.radius);
  ctx.stroke();
  ctx.fillStyle = '#2c3944';
  circle(ctx, site.x, site.y, site.radius);
  ctx.fill();
  ctx.strokeStyle = '#5d707d';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(site.x, site.y);
    ctx.lineTo(site.x + Math.cos(a) * site.radius, site.y + Math.sin(a) * site.radius);
    ctx.stroke();
  }
  const blink = Math.sin(time * 3) > 0;
  ctx.fillStyle = blink ? '#ff5d5d' : '#7a2020';
  circle(ctx, site.x + site.radius * 0.55, site.y - site.radius * 0.4, 3.5);
  ctx.fill();
}

function drawSwamp(ctx, site) {
  circle(ctx, site.x, site.y, site.radius);
  ctx.fillStyle = planetGradient(ctx, site.x, site.y, site.radius, [[0, '#9fd06a'], [0.6, '#4d7a35'], [1, '#1e3d16']]);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 255, 140, 0.5)';
  for (let i = 0; i < 5; i += 1) {
    const a = i * 1.35;
    circle(ctx, site.x + Math.cos(a) * site.radius * 0.45, site.y + Math.sin(a) * site.radius * 0.4, site.radius * 0.16);
    ctx.fill();
  }
}

function drawCrystal(ctx, site) {
  circle(ctx, site.x, site.y, site.radius);
  ctx.fillStyle = planetGradient(ctx, site.x, site.y, site.radius, [[0, '#d9b8ff'], [0.6, '#7a4fd0'], [1, '#2a1454']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 220, 255, 0.9)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) {
    const a = i * 1.7 + 0.5;
    const x1 = site.x + Math.cos(a) * site.radius * 0.2;
    const y1 = site.y + Math.sin(a) * site.radius * 0.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(site.x + Math.cos(a + 0.9) * site.radius * 0.85, site.y + Math.sin(a + 0.9) * site.radius * 0.85);
    ctx.lineTo(site.x + Math.cos(a + 1.8) * site.radius * 0.85, site.y + Math.sin(a + 1.8) * site.radius * 0.85);
    ctx.closePath();
    ctx.stroke();
  }
}

function drawDark(ctx, site, time) {
  circle(ctx, site.x, site.y, site.radius);
  ctx.fillStyle = planetGradient(ctx, site.x, site.y, site.radius, [[0, '#1c1c26'], [0.7, '#0c0c14'], [1, '#000000']]);
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 140, 60, ${0.55 + 0.35 * Math.sin(time * 2)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(site.x - site.radius * 0.6, site.y - site.radius * 0.3);
  ctx.lineTo(site.x - site.radius * 0.1, site.y + site.radius * 0.1);
  ctx.lineTo(site.x + site.radius * 0.35, site.y - site.radius * 0.25);
  ctx.lineTo(site.x + site.radius * 0.6, site.y + site.radius * 0.3);
  ctx.stroke();
}

function drawNebulaSite(ctx, site, time) {
  const g = ctx.createRadialGradient(site.x, site.y, 4, site.x, site.y, site.radius);
  g.addColorStop(0, 'rgba(255, 120, 200, 0.55)');
  g.addColorStop(0.5, 'rgba(150, 90, 220, 0.35)');
  g.addColorStop(1, 'rgba(150, 90, 220, 0)');
  circle(ctx, site.x, site.y, site.radius);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 180, 230, 0.6)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    const a = time * 0.2 + i * 2.1;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius * (0.4 + i * 0.2), a, a + 1.8);
    ctx.stroke();
  }
}

const SITE_DRAWERS = {
  lava: drawLava, ice: drawIce, giant: drawGiant, derelict: drawDerelict,
  swamp: drawSwamp, crystal: drawCrystal, dark: drawDark, nebula: drawNebulaSite,
};

function drawStation(ctx, time) {
  const { x, y, radius } = STATION;
  ctx.strokeStyle = '#9fd8e8';
  ctx.lineWidth = 4;
  circle(ctx, x, y, radius);
  ctx.stroke();
  ctx.fillStyle = '#16222c';
  circle(ctx, x, y, radius);
  ctx.fill();
  ctx.strokeStyle = '#5d707d';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3 + time * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * radius * 0.35, y + Math.sin(a) * radius * 0.35);
    ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd76a';
  circle(ctx, x, y, radius * 0.22);
  ctx.fill();
}

function drawRocks(ctx, rocks) {
  for (const rock of rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    for (let i = 0; i < rock.dents.length; i += 1) {
      const a = (i / rock.dents.length) * Math.PI * 2;
      const r = rock.radius * rock.dents[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#6b6f78';
    ctx.fill();
    ctx.strokeStyle = '#3a3d44';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 20 + Math.sin(time * 40) * 6 + Math.random() * 6;
    ctx.fillStyle = 'rgba(255, 180, 80, 0.95)';
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius, 5);
    ctx.lineTo(-SHIP.radius - flicker, 0);
    ctx.lineTo(-SHIP.radius, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#39c5d8';
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius, 10);
  ctx.lineTo(-SHIP.radius * 0.45, 0);
  ctx.lineTo(-SHIP.radius, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e8f6ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  circle(ctx, SHIP.radius * 0.25, 0, 3.5);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = p.color;
    circle(ctx, p.x, p.y, p.size);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSiteLabel(ctx, site, camera) {
  // This runs inside the camera-translated context, so drawing uses world
  // coordinates; only the on-screen test and the top-edge flip use screen
  // coordinates (site minus camera).
  const screenX = site.x - camera.x;
  const screenY = site.y - camera.y;
  if (screenX < -140 || screenX > VIEW.width + 140 || screenY < -80 || screenY > VIEW.height + 80) return;
  // Near the top edge the HUD sits: hang the label below the planet instead.
  const below = screenY - site.radius - 30 < 64;
  const nameY = below ? site.y + site.radius + 20 : site.y - site.radius - 22;
  const statusY = below ? site.y + site.radius + 34 : site.y - site.radius - 8;
  ctx.textAlign = 'center';
  ctx.font = '700 13px ui-monospace, Menlo, monospace';
  ctx.fillStyle = site.charted ? '#ffd76a' : '#e8f6ff';
  ctx.fillText(site.name.toUpperCase(), site.x, nameY);
  ctx.font = '11px ui-monospace, Menlo, monospace';
  ctx.fillStyle = site.charted ? '#ffd76a' : 'rgba(232, 246, 255, 0.6)';
  ctx.fillText(site.charted ? `CHARTED  +${site.data}` : 'UNSCANNED', site.x, statusY);
}

function drawMinimap(ctx, world) {
  const { width, height } = MINIMAP;
  const x0 = VIEW.width - width - 14;
  const y0 = 14;
  const sx = width / WORLD.width;
  const sy = height / WORLD.height;
  ctx.fillStyle = 'rgba(8, 16, 26, 0.78)';
  ctx.fillRect(x0 - 6, y0 - 6, width + 12, height + 12);
  ctx.strokeStyle = 'rgba(120, 200, 230, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 - 6, y0 - 6, width + 12, height + 12);
  ctx.fillStyle = '#39c5d8';
  ctx.fillRect(x0 + STATION.x * sx - 2, y0 + STATION.y * sy - 2, 4, 4);
  for (const site of world.state.sites) {
    ctx.fillStyle = site.charted ? '#ffd76a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x0 + site.x * sx, y0 + site.y * sy, site.charted ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const ship = world.state.ship;
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath();
  ctx.moveTo(x0 + ship.x * sx + 6, y0 + ship.y * sy);
  ctx.lineTo(x0 + ship.x * sx - 5, y0 + ship.y * sy - 4);
  ctx.lineTo(x0 + ship.x * sx - 5, y0 + ship.y * sy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.6)';
  ctx.strokeRect(
    x0 + (ship.x - VIEW.width / 2) * sx, y0 + (ship.y - VIEW.height / 2) * sy,
    VIEW.width * sx, VIEW.height * sy,
  );
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let lastCamera = { x: 0, y: 0 };

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  /** Paint one frame of `world` on `screen`, with `time` driving twinkle. */
  function draw(world, screen, time) {
    const { state } = world;
    const ship = state.ship;
    const camX = Math.max(0, Math.min(WORLD.width - canvas.width, ship.x - canvas.width / 2));
    const camY = Math.max(0, Math.min(WORLD.height - canvas.height, ship.y - canvas.height / 2));
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const camera = { x: camX + shakeX, y: camY + shakeY };
    lastCamera = camera;

    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#050914');
    bg.addColorStop(1, '#0a1226');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    for (const nebula of world.nebulae) {
      const g = ctx.createRadialGradient(nebula.x, nebula.y, 10, nebula.x, nebula.y, nebula.radius);
      g.addColorStop(0, `hsla(${nebula.hue}, 70%, 55%, 0.20)`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      circle(ctx, nebula.x, nebula.y, nebula.radius);
      ctx.fillStyle = g;
      ctx.fill();
    }
    for (const star of world.stars) {
      // Parallax: a star drifts at its layer's fraction of the camera speed,
      // wrapping around the sector so the field never runs out.
      const sx = ((star.x - camera.x * star.layer) % WORLD.width + WORLD.width) % WORLD.width;
      const sy = ((star.y - camera.y * star.layer) % WORLD.height + WORLD.height) % WORLD.height;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 2 + star.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#dfeaff';
      ctx.fillRect(sx, sy, star.size, star.size);
    }
    ctx.globalAlpha = 1;

    drawStation(ctx, time);
    for (const site of state.sites) SITE_DRAWERS[site.kind](ctx, site, time);
    drawRocks(ctx, world.rocks);
    drawParticles(ctx, state.particles);

    // The scan in progress: a dashed range ring and a filling arc.
    const scanning = state.sites.find((site) => site.scanProgress > 0);
    if (scanning) {
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.8)';
      ctx.lineWidth = 2;
      circle(ctx, scanning.x, scanning.y, scanning.radius + MISSION.scanRange * 0.4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(scanning.x, scanning.y, scanning.radius + 16, -Math.PI / 2, -Math.PI / 2 + scanning.scanProgress * Math.PI * 2);
      ctx.stroke();
      const ring = 1 + (1 - scanning.scanProgress) * 30;
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.5)';
      ctx.lineWidth = 2;
      circle(ctx, scanning.x, scanning.y, scanning.radius + ring);
      ctx.stroke();
    }

    drawShip(ctx, ship, time);
    ctx.restore();

    // Labels sit in screen space so they stay readable at any zoom.
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    for (const site of state.sites) drawSiteLabel(ctx, site, camera);
    ctx.restore();
    // On the title screen the overlay carries the words; the station label
    // would print through it.
    if (screen !== SCREEN_TITLE) {
      ctx.textAlign = 'center';
      ctx.font = '700 13px ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#9fd8e8';
      const stationScreenY = STATION.y - camera.y;
      const stationLabelY = stationScreenY - STATION.radius - 30 < 64
        ? stationScreenY + STATION.radius + 20
        : stationScreenY - STATION.radius - 8;
      ctx.fillText('PORT MERIDIAN — REFUEL', STATION.x - camera.x, stationLabelY);
    }

    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(4, 8, 16, 0.55)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#e8f6ff';
      ctx.font = '700 34px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
      ctx.font = '15px ui-monospace, Menlo, monospace';
      ctx.fillText('Press P to resume', canvas.width / 2, canvas.height / 2 + 34);
    }

    drawMinimap(ctx, world);
  }

  /** The camera of the last painted frame, for click-to-scan targeting. */
  function camera() {
    return lastCamera;
  }

  return { draw, camera };
}
