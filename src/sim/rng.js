// Zufall für die Simulation: sfc32 mit 32-Bit-Ganzzahlen. Gleiches Ergebnis auf jedem Gerät.
export function rng(seed, stand = null) {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = seed >>> 0;
  const next = () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); d = (d + 1) | 0;
    const r = (t + d) | 0; c = (c + r) | 0;
    return (r >>> 0) / 4294967296;
  };
  if (stand) [a, b, c, d] = stand;
  else for (let i = 0; i < 12; i++) next();
  return {
    next,
    /** Innerer Stand, damit ein gespeicherter Abstieg genauso weitergeht. */
    stand: () => [a, b, c, d],
    int: (n) => Math.floor(next() * n),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    range: (lo, hi) => lo + next() * (hi - lo),
  };
}
/** Hash zweier Zahlen zu einem neuen Startwert. */
export const mix = (a, b) => {
  let h = Math.imul((a ^ 0x5bd1e995) >>> 0, 0x85ebca6b) ^ b;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
