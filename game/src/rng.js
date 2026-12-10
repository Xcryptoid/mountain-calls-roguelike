// A seeded random source: the same seed always deals the same pass, the same
// quest and the same foes, so a screenshot scene can be replayed exactly. The
// generator is a small integer hash (mulberry32); the helpers on top of it are
// the only way the rest of the game draws randomness.

export function createRng(seed) {
  let state = seed | 0;
  if (state === 0) state = 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    /** A float in [0, 1). */
    next,
    /** An integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** One element of an array, uniformly. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** A true value with probability p. */
    chance(p) {
      return next() < p;
    },
    /** The array shuffled in place, Fisher-Yates. */
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
    }
      return list;
    },
  };
}
