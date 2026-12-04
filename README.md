# Ember Reach — Astral Surveyor

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Kazutor/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Kazutor/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**Best space exploration game — $175 prize, top 50 paid, 1st $35.**
Entry for [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## The game

Pilot the survey ship **SSV Kestrel** across the Ember Reach, a 2400 × 1600
sector with **8 sites to chart** — from the lava world Cinder to the lightless
world Nyx, 500 data at the far edge. Every scan lands a discovery in the log
and pays survey data (1,950 in all); the mission window is **300 seconds**.

Fuel is the route decision: every burn spends it, coasting is free, and **Port
Meridian is the only refuel** in the sector — dock slow to fill up. Each
finished scan salvages +12 fuel for the next leg. Drifting rocks and hard
planetfalls cost hull; run out of fuel and you drift, run out of hull and the
Kestrel comes apart, run out of time and the window closes.

- **Controls:** WASD / arrows — thrust · E or click — scan · P — pause · R — restart
- **Win:** chart all 8 sites. **Score:** survey data + 2 per second left + hull.
- **Play it:** serve `game/` with any static server (`node serve.ts`, then
  http://localhost:8080) and open it in desktop Chrome. No network requests,
  no build step.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | Page, HUD (fuel / hull / data / time / sites), discovery log |
| `game/src/config.js` | Every number and every place: the 8 sites, fuel, hull, time |
| `game/src/random.js` | Seeded random (mulberry32) — same seed, same sector |
| `game/src/input.js` | Keyboard + mouse, reduced to one input vector per frame |
| `game/src/world.js` | Rules and state: thrust, fuel, scanning, rocks, log, win/lose |
| `game/src/render.js` | Everything the eye sees: starfield, planets, ship, scan rings, minimap |
| `game/src/shots.js` | Screenshot staging: an autopilot plays the real rules forward |
| `game/src/main.js` | Boot, fixed-step loop, HUD sync, screens |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |
| `screenshots/` | 4 real renders of the game's own code (cover first) |

## Screenshots

`1-play.jpg` (cover) — mid-flight with two discoveries logged; `2-start.jpg` —
title screen at Port Meridian; `3-scan.jpg` — a scan landing on Cinder;
`4-end.jpg` — SECTOR CHARTED with the final score. Each was staged by
`?shot=<scene>&seed=7`, an autopilot playing the real rules from a fresh
world, and captured in headless Chrome.

## License

MIT — see `LICENSE`.

## Verification (checked 2026-12-05, before submit)

- **Logic:** 16/16 Node tests pass (`/tmp/ember-logic-test.mjs`) — all four
  `?shot=` scenes stage correctly, the end scene charts 8/8 sites for 1,950
  data and wins, thrust burns fuel (100 → 96 in 1 s), a hard planetfall costs
  hull (100 → 75), docking at Port Meridian refuels (40 → 90 in 2 s), the
  mission ends when the 300 s window closes, and scanning at speed makes no
  progress.
- **Playtest:** headless-Chrome CDP run — title shows, Space launches, 4 s of
  thrust moves the ship (416,800) → (1333,344) and drains fuel 100 → 81, P
  pauses, R restarts to fuel 100 / data 0 / time 300. Zero console errors,
  zero exceptions, zero failed requests, zero external requests.
- **Determinism:** `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice produces
  byte-identical trees (`diff -r out out2` clean); `dossier.json` sha256
  `5e525e97e3accb37124955bb58de9da9ef7d63f0a93c0c2953d1a3f53b58c0b1`.
- **Screenshots:** 4 JPEGs, 54–76 KiB each (cap 256 KiB), 1280 × 720.
