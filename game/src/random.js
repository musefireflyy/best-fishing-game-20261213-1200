// Seeded random so a screenshot, a replay and a test all see the same lake.
// ?seed=1234 pins the whole day; without it the seed comes from the clock.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // Weighted pick over { id: weight } — zero weights never swim here.
    weighted(weights) {
      let total = 0;
      for (const k in weights) total += Math.max(0, weights[k]);
      let roll = next() * total;
      for (const k in weights) {
        roll -= Math.max(0, weights[k]);
        if (roll <= 0 && weights[k] > 0) return k;
      }
      return Object.keys(weights)[0];
    },
  };
}

// Stable per-index decoration hash (stars, reeds, planks) that never
// depends on frame order, so the scenery cannot flicker between frames.
export function hash01(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 2654435761);
  x ^= x >>> 13;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
