// Ember Reach — the hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ beside it into the
// output directory and writes /output/dossier.json with the vendored make.fun
// library, so the sealed scorer and the judge read exactly what the browser
// plays. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Before it calls buildDossier it walks the tree itself and prints every cap
// the entry would break, so a local run tells you the fix instead of the
// grader refusing the entry in silence.
//
// Written for the best-space-exploration-game-20261204-1200 bounty: the game
// is Ember Reach, a survey-ship game in game/, and the screenshots in
// screenshots/ are real renders of its own code, staged by ?shot= scenes.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES,
  buildDossier, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every plain file under `dir`, as paths relative to it, with sizes. */
function walkFiles(dir: string, rel = ''): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  for (const entry of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) found.push(...walkFiles(dir, path));
    else if (entry.isFile()) found.push({ path, bytes: lstatSync(join(dir, path)).size });
    else found.push({ path, bytes: -1 });
  }
  return found;
}

/** The caps this entry would break, one line each; empty when it fits. */
function preflightProblems(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing (the page a browser opens)');
    return problems;
  }
  const files = walkFiles(gameDir);
  const links = files.filter((f) => f.bytes < 0);
  if (links.length > 0) problems.push(`game/ holds ${links.length} non-file entries (plain files only): ${links[0].path}`);
  if (files.length > caps.game_max_files) {
    problems.push(`game/ has ${files.length} files (max ${caps.game_max_files})`);
  }
  const totalBytes = files.reduce((sum, f) => sum + Math.max(0, f.bytes), 0);
  if (totalBytes > caps.game_max_bytes) {
    problems.push(`game/ is ${totalBytes} bytes (max ${caps.game_max_bytes})`);
  }
  const index = files.find((f) => f.path === 'index.html');
  if (index && index.bytes > GAME_PATH_MAX_BYTES * 1000) {
    problems.push(`game/index.html is ${index.bytes} bytes (max 1 MiB)`);
  }
  const longPaths = files.filter((f) => Buffer.byteLength(f.path) > caps.game_path_max_bytes);
  if (longPaths.length > 0) problems.push(`game/${longPaths[0].path} is over 1000 bytes as a path`);
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing (3 or 4 PNG or JPEG screenshots, the first by name the cover)');
    return problems;
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length < 3 || shots.length > caps.screenshots.max) {
    problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
  }
  const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    const bytes = lstatSync(path).size;
    if (bytes > caps.screenshots.max_bytes) problems.push(`screenshots/${name} is ${bytes} bytes (max 256 KiB)`);
    const head = readFileSync(path).subarray(0, 8);
    if (!head.equals(pngHead) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const problems = preflightProblems();
if (problems.length > 0) {
  console.error('main.ts: refusing to write a dossier the scorer would refuse:');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`main.ts: wrote ${join(out, 'dossier.json')}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
    process.exitCode = 1;
  }
}
