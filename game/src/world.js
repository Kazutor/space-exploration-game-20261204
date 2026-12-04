// Ember Reach — the rules and the state, with no drawing and no browser in
// it: the survey ship, its fuel and hull, the eight sites, scanning, the
// drifting rocks, the discovery log and the win/lose ends. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound.
import {
  FUEL, HULL, MISSION, ROCK_FIELDS, SHIP, SITES, STATION, WORLD,
} from './config.js';

export const EVENT_DISCOVERED = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_DOCKED = 8;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createWorld(random) {
  const ship = {
    x: STATION.x + STATION.radius + 70, y: STATION.y,
    vx: 0, vy: 0, angle: 0, thrusting: false,
  };
  const sites = SITES.map((site) => ({ ...site, charted: false, scanProgress: 0 }));
  const state = {
    ship, sites, fuel: FUEL.max, hull: HULL.max, data: 0,
    timeLeft: MISSION.timeLimit, elapsed: 0, invulnerable: 0,
    log: [], particles: [], shake: 0, docked: false,
    over: null, lastDiscovery: null,
  };

  // Seeded sky: three parallax star layers, soft nebula blobs, drifting rocks.
  const stars = [];
  const layers = [
    { count: 110, factor: 0.25, size: 1 },
    { count: 70, factor: 0.5, size: 1.6 },
    { count: 40, factor: 0.8, size: 2.2 },
  ];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i += 1) {
      stars.push({
        x: random() * WORLD.width, y: random() * WORLD.height,
        layer: layer.factor, size: layer.size, phase: random() * Math.PI * 2,
      });
    }
  }
  const nebulae = [];
  const nebulaHues = [265, 190, 315, 210, 280, 170];
  for (let i = 0; i < nebulaHues.length; i += 1) {
    nebulae.push({
      x: random() * WORLD.width, y: random() * WORLD.height,
      radius: 260 + random() * 260, hue: nebulaHues[i],
    });
  }
  const rocks = [];
  for (const field of ROCK_FIELDS) {
    for (let i = 0; i < field.count; i += 1) {
      const angle = random() * Math.PI * 2;
      const dist = random() * field.radius;
      rocks.push({
        x: field.x + Math.cos(angle) * dist,
        y: field.y + Math.sin(angle) * dist,
        radius: 14 + random() * 12,
        vx: (random() - 0.5) * 12, vy: (random() - 0.5) * 12,
        angle: random() * Math.PI * 2, spin: (random() - 0.5) * 0.6,
        dents: Array.from({ length: 7 }, () => 0.72 + random() * 0.28),
      });
    }
  }

  function addLog(text) {
    const stamp = `T+${String(Math.floor(state.elapsed)).padStart(3, '0')}s`;
    state.log.push({ stamp, text });
    if (state.log.length > 8) state.log.shift();
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      state.particles.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
        life: 0.7 + random() * 0.6, age: 0, size: 1.5 + random() * 2.5, color,
      });
    }
  }

  function damageShip(amount, nx, ny) {
    if (state.invulnerable > 0 || state.over) return 0;
    state.hull = Math.max(0, state.hull - amount);
    state.invulnerable = HULL.invulnerableSeconds;
    state.shake = 9;
    // Bounce off the thing that was hit.
    const dot = ship.vx * nx + ship.vy * ny;
    if (dot < 0) {
      ship.vx -= 1.6 * dot * nx;
      ship.vy -= 1.6 * dot * ny;
    }
    burst(ship.x, ship.y, '#ffb454', 10, 90);
    return EVENT_HIT;
  }

  function reset() {
    ship.x = STATION.x + STATION.radius + 70;
    ship.y = STATION.y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0;
    ship.thrusting = false;
    state.fuel = FUEL.max;
    state.hull = HULL.max;
    state.data = 0;
    state.timeLeft = MISSION.timeLimit;
    state.elapsed = 0;
    state.invulnerable = 0;
    state.log = [];
    state.particles = [];
    state.shake = 0;
    state.docked = false;
    state.over = null;
    state.lastDiscovery = null;
    for (const site of sites) {
      site.charted = false;
      site.scanProgress = 0;
    }
    addLog('Survey ship SSV Kestrel launched from Port Meridian.');
    addLog('Mission: chart all 8 sites of the Ember Reach before the window closes.');
  }

  function nearestUnscanned(x, y) {
    let best = null;
    let bestDist = Infinity;
    for (const site of sites) {
      if (site.charted) continue;
      const d = distance(x, y, site.x, site.y) - site.radius;
      if (d < bestDist) {
        bestDist = d;
        best = site;
      }
    }
    return { site: best, edgeDist: bestDist };
  }

  function siteById(id) {
    return sites.find((site) => site.id === id) ?? null;
  }

  /**
   * One fixed step. `input` is { tx, ty, scan, scanTarget }: a thrust vector
   * in [-1, 1], whether the scan key is held, and the id of the site the
   * player clicked (or null). With `harmless` set (the title screen's
   * backdrop) the ship sits still and nothing can end the mission.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) {
      updateParticles(dt);
      return events;
    }
    state.elapsed += dt;
    if (!harmless) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.over = { won: false, reason: 'time' };
        return EVENT_OVER;
      }
    }
    if (state.invulnerable > 0) state.invulnerable = Math.max(0, state.invulnerable - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);

    // Thrust: fuel is the route decision — every burn spends it, coasting is free.
    const thrusting = (input.tx !== 0 || input.ty !== 0) && state.fuel > 0;
    ship.thrusting = thrusting;
    if (thrusting) {
      ship.vx += input.tx * SHIP.accel * dt;
      ship.vy += input.ty * SHIP.accel * dt;
      state.fuel = Math.max(0, state.fuel - FUEL.thrustDrain * dt);
      ship.angle = Math.atan2(input.ty, input.tx);
      // Exhaust: two motes a step, thrown opposite the thrust.
      const back = ship.angle + Math.PI;
      state.particles.push({
        x: ship.x + Math.cos(back) * 16, y: ship.y + Math.sin(back) * 16,
        vx: Math.cos(back) * 120 + (random() - 0.5) * 40,
        vy: Math.sin(back) * 120 + (random() - 0.5) * 40,
        life: 0.45, age: 0, size: 2.5, color: '#7fe7ff',
      });
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    if (!thrusting && speed > 4) ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The sector edge: a soft wall, not a death.
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > WORLD.width - SHIP.radius) { ship.x = WORLD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > WORLD.height - SHIP.radius) { ship.y = WORLD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // Docking at Port Meridian refuels — the only fuel in the sector.
    const stationDist = distance(ship.x, ship.y, STATION.x, STATION.y);
    const docked = stationDist < STATION.radius + FUEL.dockRange && speed < FUEL.dockMaxSpeed;
    if (docked && state.fuel < FUEL.max) {
      state.fuel = Math.min(FUEL.max, state.fuel + FUEL.refuelRate * dt);
      if (!state.docked) events |= EVENT_DOCKED;
    }
    state.docked = docked;

    // Solid bodies: the station and every planet but the nebula. A hard hit
    // costs hull; a gentle touch just bounces.
    const solids = [{ x: STATION.x, y: STATION.y, radius: STATION.radius },
      ...sites.filter((site) => site.kind !== 'nebula')];
    for (const body of solids) {
      const d = distance(ship.x, ship.y, body.x, body.y);
      const minDist = body.radius + SHIP.radius;
      if (d >= minDist || d === 0) continue;
      const nx = (ship.x - body.x) / d;
      const ny = (ship.y - body.y) / d;
      ship.x = body.x + nx * minDist;
      ship.y = body.y + ny * minDist;
      const impact = Math.abs(ship.vx * nx + ship.vy * ny);
      if (impact > 90) events |= damageShip(clamp(impact / 12, 5, 25), nx, ny);
      else if (impact > 0) {
        const dot = ship.vx * nx + ship.vy * ny;
        ship.vx -= 1.4 * dot * nx;
        ship.vy -= 1.4 * dot * ny;
      }
    }

    // Drifting rocks: same treatment, smaller and everywhere.
    for (const rock of rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < 0 || rock.x > WORLD.width) rock.vx *= -1;
      if (rock.y < 0 || rock.y > WORLD.height) rock.vy *= -1;
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      const minDist = rock.radius + SHIP.radius - 4;
      if (d >= minDist || d === 0) continue;
      const nx = (ship.x - rock.x) / d;
      const ny = (ship.y - rock.y) / d;
      ship.x = rock.x + nx * minDist;
      ship.y = rock.y + ny * minDist;
      const impact = Math.abs(ship.vx * nx + ship.vy * ny);
      if (impact > 70) events |= damageShip(8, nx, ny);
    }

    // Scanning: hold the key (or the mouse) near a site, slow enough, and the
    // ring fills. A finished scan charts the site, pays data, salvages fuel.
    let target = null;
    if (input.scanTarget) {
      const picked = siteById(input.scanTarget);
      if (picked && !picked.charted) target = picked;
    }
    if (!target) {
      const near = nearestUnscanned(ship.x, ship.y);
      if (near.site && near.edgeDist < MISSION.scanRange) target = near.site;
    }
    if (target && input.scan && speed < MISSION.scanMaxSpeed && !harmless) {
      target.scanProgress += dt / MISSION.scanSeconds;
      const a = random() * Math.PI * 2;
      state.particles.push({
        x: target.x + Math.cos(a) * target.radius, y: target.y + Math.sin(a) * target.radius,
        vx: 0, vy: -14, life: 0.5, age: 0, size: 2, color: '#ffd76a',
      });
      if (target.scanProgress >= 1) {
        target.scanProgress = 0;
        target.charted = true;
        state.data += target.data;
        state.fuel = Math.min(FUEL.max, state.fuel + FUEL.salvageBonus);
        state.lastDiscovery = target;
        addLog(target.discovery);
        addLog(`+${target.data} survey data. Salvage +${FUEL.salvageBonus} fuel.`);
        burst(target.x, target.y, '#ffd76a', 26, 150);
        events |= EVENT_DISCOVERED;
        if (sites.every((site) => site.charted)) {
          state.over = { won: true, reason: 'charted' };
          events |= EVENT_OVER;
        }
      }
    } else {
      for (const site of sites) {
        if (site.scanProgress > 0) site.scanProgress = Math.max(0, site.scanProgress - dt * 0.8);
      }
    }

    updateParticles(dt);

    if (!harmless && state.fuel <= 0 && !state.docked) {
      state.over = { won: false, reason: 'adrift' };
      events |= EVENT_OVER;
    }
    if (!harmless && state.hull <= 0) {
      state.over = { won: false, reason: 'breach' };
      events |= EVENT_OVER;
    }
    return events;
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life) state.particles.splice(i, 1);
    }
  }

  function chartedCount() {
    return sites.filter((site) => site.charted).length;
  }

  function score() {
    const timeBonus = state.over?.won ? Math.round(state.timeLeft) * 2 : 0;
    return state.data + timeBonus + Math.round(state.hull);
  }

  reset();
  return {
    state, stars, nebulae, rocks, reset, step,
    nearestUnscanned, siteById, chartedCount, score,
  };
}
