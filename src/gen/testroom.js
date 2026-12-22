// Testraum für M1: ein Raum mit Wänden und Säulen aus einem Startwert.
// Die richtige Kartenerzeugung kommt mit M2 und M3.

import { createRng, range } from '../sim/rng.js';

/**
 * Erzeugt einen rechteckigen Raum.
 * tiles: Array der Länge w*h, 0 = Boden, 1 = Wand.
 */
export function createTestRoom(seed, w = 22, h = 16) {
  const rng = createRng(seed);
  const tiles = new Array(w * h).fill(0);
  for (let x = 0; x < w; x++) {
    tiles[x] = 1;
    tiles[(h - 1) * w + x] = 1;
  }
  for (let y = 0; y < h; y++) {
    tiles[y * w] = 1;
    tiles[y * w + w - 1] = 1;
  }
  // Säulen, nie in der Mitte, damit der Startpunkt frei bleibt.
  const pillars = range(rng, 5, 8);
  for (let i = 0; i < pillars; i++) {
    const px = range(rng, 3, w - 4);
    const py = range(rng, 3, h - 4);
    if (Math.abs(px - (w >> 1)) < 3 && Math.abs(py - (h >> 1)) < 3) continue;
    tiles[py * w + px] = 1;
    if (range(rng, 0, 1) === 1) tiles[py * w + px + 1] = 1;
  }
  return { w, h, tiles };
}

export function isWall(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
  return map.tiles[ty * map.w + tx] === 1;
}
