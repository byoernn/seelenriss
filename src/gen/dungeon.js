// Karten des Gildenrisses: Räume auf einem Raster, verbunden durch Gänge mit Türen.
// Ein Baum aus Räumen garantiert, dass jeder Raum erreichbar ist. Schleifen kommen dazu.
// Kacheln: 0 Boden, 1 Wand, 2 Tür (begehbar), 3 Wasser (blockiert Laufen, nicht Geschosse).

import { createRng, range, chance } from '../sim/rng.js';

export const T_FLOOR = 0;
export const T_WALL = 1;
export const T_DOOR = 2;
export const T_WATER = 3;

const CELL = 13;

/**
 * @param {number} seed
 * @param {{ cols: number, rows: number, water: boolean }} opts
 */
export function createDungeon(seed, { cols = 4, rows = 3, water = false } = {}) {
  const rng = createRng(seed);
  const w = cols * CELL + 1;
  const h = rows * CELL + 1;
  const tiles = new Array(w * h).fill(T_WALL);
  const roomOf = new Array(w * h).fill(-1);
  const rooms = [];

  // Räume: einer pro Zelle, zufällige Größe und Lage in der Zelle.
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const rw = range(rng, 6, 10);
      const rh = range(rng, 6, 10);
      const x = cx * CELL + 1 + range(rng, 0, CELL - 2 - rw);
      const y = cy * CELL + 1 + range(rng, 0, CELL - 2 - rh);
      const id = rooms.length;
      rooms.push({ x, y, w: rw, h: rh, cx: x + (rw >> 1), cy: y + (rh >> 1), gx: cx, gy: cy, links: [] });
      for (let ty = y; ty < y + rh; ty++) {
        for (let tx = x; tx < x + rw; tx++) {
          tiles[ty * w + tx] = T_FLOOR;
          roomOf[ty * w + tx] = id;
        }
      }
    }
  }

  // Baum über die Zellen (zufällige Tiefensuche), dann 2 Schleifen.
  const at = (gx, gy) => gy * cols + gx;
  const seen = new Array(rooms.length).fill(false);
  const stack = [range(rng, 0, rooms.length - 1)];
  seen[stack[0]] = true;
  const edges = [];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const r = rooms[cur];
    const nb = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const gx = r.gx + dx;
      const gy = r.gy + dy;
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
      if (!seen[at(gx, gy)]) nb.push(at(gx, gy));
    }
    if (nb.length === 0) { stack.pop(); continue; }
    const n = nb[range(rng, 0, nb.length - 1)];
    seen[n] = true;
    edges.push([cur, n]);
    stack.push(n);
  }
  for (let i = 0; i < 2; i++) {
    const a = range(rng, 0, rooms.length - 1);
    const r = rooms[a];
    const [dx, dy] = chance(rng, 50) ? [1, 0] : [0, 1];
    if (r.gx + dx >= cols || r.gy + dy >= rows) continue;
    const b = at(r.gx + dx, r.gy + dy);
    if (!edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) edges.push([a, b]);
  }

  // Gänge, 2 Kacheln breit. Wo ein Gang einen Raum betritt, entsteht eine Tür.
  const dig = (tx, ty) => {
    if (tx < 1 || ty < 1 || tx >= w - 1 || ty >= h - 1) return;
    const i = ty * w + tx;
    if (tiles[i] === T_WALL) tiles[i] = T_FLOOR;
  };
  for (const [a, b] of edges) {
    const A = rooms[a];
    const B = rooms[b];
    A.links.push(b);
    B.links.push(a);
    let x = A.cx;
    let y = A.cy;
    const horizFirst = chance(rng, 50);
    const stepTo = (tx, ty) => {
      while (x !== tx || y !== ty) {
        if (x !== tx) x += x < tx ? 1 : -1;
        else y += y < ty ? 1 : -1;
        dig(x, y);
        dig(x + 1, y);
        dig(x, y + 1);
        dig(x + 1, y + 1);
      }
    };
    if (horizFirst) { stepTo(B.cx, A.cy); stepTo(B.cx, B.cy); } else { stepTo(A.cx, B.cy); stepTo(B.cx, B.cy); }
  }
  // Türen: Gangkacheln direkt am Rand eines Raums.
  for (let ty = 1; ty < h - 1; ty++) {
    for (let tx = 1; tx < w - 1; tx++) {
      const i = ty * w + tx;
      if (tiles[i] !== T_FLOOR || roomOf[i] !== -1) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const r = roomOf[(ty + dy) * w + tx + dx];
        if (r >= 0) { tiles[i] = T_DOOR; roomOf[i] = -2 - r; break; }
      }
    }
  }

  // Start und Ausgang: Ausgang ist der Raum mit dem längsten Weg vom Start.
  const start = range(rng, 0, rooms.length - 1);
  const dist = new Array(rooms.length).fill(-1);
  dist[start] = 0;
  const q = [start];
  while (q.length) {
    const c = q.shift();
    for (const n of rooms[c].links) if (dist[n] < 0) { dist[n] = dist[c] + 1; q.push(n); }
  }
  let exit = start;
  for (let i = 0; i < rooms.length; i++) if (dist[i] > dist[exit]) exit = i;

  // Kanalisation: Wasserrinnen in manchen Räumen (nicht in Start und Ausgang).
  if (water) {
    for (let i = 0; i < rooms.length; i++) {
      if (i === start || i === exit || !chance(rng, 50)) continue;
      const r = rooms[i];
      if (r.w >= r.h) {
        const yy = r.y + (r.h >> 1);
        for (let tx = r.x + 1; tx < r.x + r.w - 1; tx++) if (tx !== r.cx && tx !== r.cx + 1) tiles[yy * w + tx] = T_WATER;
      } else {
        const xx = r.x + (r.w >> 1);
        for (let ty = r.y + 1; ty < r.y + r.h - 1; ty++) if (ty !== r.cy && ty !== r.cy + 1) tiles[ty * w + xx] = T_WATER;
      }
    }
  }

  return { w, h, tiles, roomOf, rooms: rooms.map(({ links, gx, gy, ...r }) => r), start, exit, dist };
}

/** Prüft die Karte: Ausgang erreichbar, jeder Raum erreichbar. */
export function checkDungeon(map) {
  const { w, h, tiles } = map;
  const sr = map.rooms[map.start];
  const seen = new Uint8Array(w * h);
  const q = [sr.cy * w + sr.cx];
  seen[q[0]] = 1;
  while (q.length) {
    const i = q.pop();
    for (const d of [1, -1, w, -w]) {
      const j = i + d;
      if (j < 0 || j >= w * h || seen[j]) continue;
      if (tiles[j] === T_WALL || tiles[j] === T_WATER) continue;
      seen[j] = 1;
      q.push(j);
    }
  }
  return map.rooms.every((r) => seen[r.cy * w + r.cx] === 1);
}
