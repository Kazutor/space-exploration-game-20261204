// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), the HUD
// DOM mirrors the state, and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the starfield, rocks and spawns. ?shot=start|play|scan|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, MISSION, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DISCOVERED, EVENT_DOCKED, EVENT_HIT, EVENT_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const overlay = document.getElementById('overlay');
const fuelFill = document.getElementById('fuel-fill');
const fuelText = document.getElementById('fuel-text');
const hullFill = document.getElementById('hull-fill');
const hullText = document.getElementById('hull-text');
const dataText = document.getElementById('data-text');
const timeText = document.getElementById('time-text');
const sitesText = document.getElementById('sites-text');
const logList = document.getElementById('log-list');

const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit.
  }
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Mirror the world state into the HUD DOM; cheap text writes, only on change. */
function syncHud() {
  const { state } = world;
  const fuel = Math.round(state.fuel);
  const hull = Math.round(state.hull);
  fuelFill.style.width = `${fuel}%`;
  fuelFill.classList.toggle('low', fuel < 25);
  fuelText.textContent = `${fuel}`;
  hullFill.style.width = `${hull}%`;
  hullFill.classList.toggle('low', hull < 30);
  hullText.textContent = `${hull}`;
  dataText.textContent = `${state.data}`;
  timeText.textContent = formatTime(state.timeLeft);
  timeText.classList.toggle('low', state.timeLeft < 60);
  sitesText.textContent = `${world.chartedCount()} / 8`;
  const last = state.log[state.log.length - 1];
  if (last && logList.dataset.last !== `${last.stamp}${last.text}`) {
    logList.dataset.last = `${last.stamp}${last.text}`;
    logList.innerHTML = state.log
      .map((entry) => `<div class="log-line"><span class="log-stamp">${entry.stamp}</span> ${entry.text}</div>`)
      .join('');
    logList.scrollTop = logList.scrollHeight;
  }
}

const OVER_TITLES = {
  charted: 'SECTOR CHARTED',
  adrift: 'ADRIFT — OUT OF FUEL',
  breach: 'HULL BREACH',
  time: 'THE WINDOW CLOSED',
};

const OVER_BLURBS = {
  charted: 'All eight sites charted. The Ember Reach is yours, Surveyor.',
  adrift: 'The tanks ran dry far from Port Meridian. A tug is on its way.',
  breach: 'The Kestrel came apart on the rocks. The survey data survived.',
  time: 'The mission window closed with sites still uncharted.',
};

function showTitle(best) {
  overlay.className = 'overlay show';
  overlay.innerHTML = `
    <h1>EMBER REACH</h1>
    <p class="tagline">Astral Surveyor — chart the sector before the window closes</p>
    <p class="brief">Pilot the SSV Kestrel across a 2400 × 1600 sector. Scan all 8 sites —
    Cinder to Nyx — for survey data. Thrust burns fuel; Port Meridian is the only
    refuel. Dock slow, scan slow, and mind the rocks.</p>
    <p class="controls">WASD / arrows — thrust &nbsp;·&nbsp; E or click — scan &nbsp;·&nbsp; P — pause &nbsp;·&nbsp; R — restart</p>
    <p class="launch">Press Space or click to launch</p>
    ${best > 0 ? `<p class="best">Best score: ${best}</p>` : ''}`;
}

function showOver(best) {
  const { state } = world;
  const over = state.over ?? { won: false, reason: 'time' };
  const score = world.score();
  overlay.className = 'overlay show';
  overlay.innerHTML = `
    <h1>${OVER_TITLES[over.reason]}</h1>
    <p class="tagline">${OVER_BLURBS[over.reason]}</p>
    <p class="stats">Data ${state.data} &nbsp;·&nbsp; Sites ${world.chartedCount()} / 8 &nbsp;·&nbsp;
    Time left ${formatTime(state.timeLeft)} &nbsp;·&nbsp; Hull ${Math.round(state.hull)}</p>
    <p class="score">SCORE ${score}${score >= best && score > 0 ? ' — NEW BEST' : ''}</p>
    <p class="launch">Press R to fly again</p>`;
}

function hideOverlay() {
  overlay.className = 'overlay';
  overlay.innerHTML = '';
}

function runShot(name) {
  const scene = stageShot(name, world);
  syncHud();
  if (scene.screen === SCREEN_TITLE) showTitle(0);
  else if (scene.screen === SCREEN_OVER) showOver(scene.best);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, world.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    hideOverlay();
    announce('Playing. Chart all 8 sites before the window closes.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = world.score();
    if (score > best) {
      best = score;
      saveBest(best);
    }
    showOver(best);
    syncHud();
    announce(`Mission over. Score ${score}. Best ${best}.`);
  }

  /** The site the mouse is asking to scan, if it is in range of the ship. */
  function mouseScanTarget() {
    const mouse = input.mousePosition();
    const camera = renderer.camera();
    const wx = mouse.x + camera.x;
    const wy = mouse.y + camera.y;
    let target = null;
    let bestDist = 90;
    for (const site of world.state.sites) {
      if (site.charted) continue;
      const d = Math.hypot(site.x - wx, site.y - wy);
      if (d < bestDist) {
        bestDist = d;
        target = site;
      }
    }
    if (!target) return null;
    const ship = world.state.ship;
    if (Math.hypot(target.x - ship.x, target.y - ship.y) - target.radius > MISSION.scanRange) return null;
    return target.id;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    const thrust = input.thrustVector();
    const scan = input.scanning();
    const scanTarget = scan ? mouseScanTarget() : null;
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { tx: 0, ty: 0, scan: false, scanTarget: null }, true);
      return;
    }
    const events = world.step(STEP, { tx: thrust.x, ty: thrust.y, scan, scanTarget }, false);
    if (events & EVENT_DISCOVERED) {
      const found = world.state.lastDiscovery;
      if (found) announce(`Discovered ${found.name}. ${found.data} data.`);
    }
    if (events & EVENT_DOCKED) announce('Docked at Port Meridian. Refuelling.');
    if (events & EVENT_HIT) {
      announce(world.state.hull <= 25 ? 'Hull critical.' : `Hull hit. ${Math.round(world.state.hull)} left.`);
    }
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    syncHud();
    renderer.draw(world, screen, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  showTitle(best);
  announce('Ember Reach. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

window.__ember = { world, state: world.state, score: () => world.score() };

if (shot) runShot(shot);
else runGame();
