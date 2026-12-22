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
  // Ein einziger Raum über die ganze Fläche, damit Testraum und Dungeon dieselbe Form haben.
  const roomOf = tiles.map((t) => (t === 0 ? 0 : -1));
  const rooms = [{ x: 1, y: 1, w: w - 2, h: h - 2, cx: w >> 1, cy: h >> 1 }];
  return { w, h, tiles, roomOf, rooms, start: 0, exit: 0 };
}

/** Wand: hält Figuren und Geschosse auf. */
export function isWall(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
  return map.tiles[ty * map.w + tx] === 1;
}

/** Blockiert Laufen: Wand oder Wasser. */
export function isBlocked(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
  const t = map.tiles[ty * map.w + tx];
  return t === 1 || t === 3;
}
