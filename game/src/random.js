// A tiny seeded random source (mulberry32): the same seed always deals the
// same starfield, nebula and rocks, so a screenshot can be staged twice and
// come out identical.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from a seeded source. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of `list` from a seeded source. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}
