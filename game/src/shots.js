// The screenshot scenes behind ?shot=start|play|scan|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (fly at the nearest unscanned site, brake, scan, move
// on), so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FUEL, MISSION, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 90;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** Thrust toward `target` at up to `cruise` speed, braking to scan. */
function autopilotInput(state, target, cruise) {
  const ship = state.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const edgeDist = dist - (target.radius ?? 0);
  if (edgeDist < MISSION.scanRange * 0.7 && speed < MISSION.scanMaxSpeed) {
    // Close and slow: kill the drift, hold the scan.
    return { tx: -ship.vx / 60, ty: -ship.vy / 60, scan: true, scanTarget: target.id ?? null };
  }
  const want = Math.min(cruise, dist * 0.9);
  const desiredX = (dx / (dist || 1)) * want;
  const desiredY = (dy / (dist || 1)) * want;
  let ax = desiredX - ship.vx;
  let ay = desiredY - ship.vy;
  const len = Math.hypot(ax, ay);
  if (len > 1) {
    ax /= len;
    ay /= len;
  }
  return { tx: ax, ty: ay, scan: false, scanTarget: null };
}

function nearestSite(state) {
  let best = null;
  let bestDist = Infinity;
  for (const site of state.sites) {
    if (site.charted) continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play, scan or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const { state } = world;
  if (name !== 'play' && name !== 'scan' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { tx: 0, ty: 0, scan: false, scanTarget: null }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }

  const isEnd = name === 'end';
  const limit = isEnd ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let step = 0; step < limit / STEP; step += 1) {
    // The end scene is a showcase, not a fuel puzzle: top the tank up in
    // staging whenever it runs low, so the pilot always reaches every site.
    if (isEnd && state.fuel < 30) state.fuel = FUEL.max;
    let target = nearestSite(state);
    if (!target) break;
    // Low on fuel mid-route: swing by Port Meridian first.
    if (!isEnd && state.fuel < 22) {
      target = { x: 300, y: 800, radius: 46, id: null };
    }
    const input = autopilotInput(state, target, 250);
    if (world.step(STEP, input, false) & EVENT_OVER) break;
    if (name === 'play' && world.chartedCount() >= 2) {
      // Two discoveries in the log: now fly on toward the third site and
      // freeze mid-flight, engines lit, for the action frame.
      const third = nearestSite(state);
      if (third) {
        for (let j = 0; j < 4 / SAMPLE; j += 1) {
          world.step(SAMPLE, autopilotInput(state, third, 250), false);
        }
      }
      break;
    }
    if (name === 'scan' && world.chartedCount() >= 1) {
      // Let the discovery burst bloom for a beat, then freeze the frame.
      for (let j = 0; j < 0.4 / SAMPLE; j += 1) {
        world.step(SAMPLE, { tx: 0, ty: 0, scan: false, scanTarget: null }, false);
      }
      break;
    }
  }
  const over = state.over !== null;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score() };
}
