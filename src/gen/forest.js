// Karten des Waldrisses: offene Lichtungen als Kreise, Pfade dazwischen, Bäume und Felsen füllen den Rest.
// Ein zellulärer Automat glättet die Ränder. Gleiches Kartenformat wie der Gildenriss:
// Lichtungen sind die Räume (rooms, roomOf), Pfade gehören zu keinem Raum.
// Kacheln: 0 Boden, 1 Baum oder Fels (blockiert), 3 Wasser (blockiert Laufen, nicht Geschosse).

import { createRng, range, chance } from '../sim/rng.js';
import { T_FLOOR, T_WALL, T_WATER } from './dungeon.js';

/**
 * @param {number} seed
 * @param {{ w?: number, h?: number, count?: number, ponds?: boolean, dense?: number }} opts
 *   dense: Anteil Bäume in Prozent vor dem Glätten. Mehr als 55 ergibt dichten Wald mit kleinen Lücken.
 */
export function createForest(seed, { w = 58, h = 44, count = 9, ponds = false, dense = 60 } = {}) {
  const rng = createRng(seed);
  const tiles = new Array(w * h).fill(T_WALL);
  const roomOf = new Array(w * h).fill(-1);
  const fixed = new Uint8Array(w * h);      // 1: Lichtung oder Pfad, der Automat ändert sie nicht

  // Lichtungen: Kreise mit Mindestabstand. Versuche sind begrenzt, das Ergebnis bleibt gleich.
  const rooms = [];
  for (let tries = 0; tries < 400 && rooms.length < count; tries++) {
    const r = range(rng, 4, 7);
    const cx = range(rng, r + 3, w - r - 4);
    const cy = range(rng, r + 3, h - r - 4);
    let ok = true;
    for (const o of rooms) {
      const dx = o.cx - cx;
      const dy = o.cy - cy;
      if (dx * dx + dy * dy < (o.r + r + 4) * (o.r + r + 4)) { ok = false; break; }
    }
    if (ok) rooms.push({ cx, cy, r, x: cx - r, y: cy - r, w: 2 * r + 1, h: 2 * r + 1 });
  }

  // Pfade: minimaler Spannbaum nach Abstand, dazu 2 Schleifen.
  const d2 = (a, b) => {
    const dx = rooms[a].cx - rooms[b].cx;
    const dy = rooms[a].cy - rooms[b].cy;
    return dx * dx + dy * dy;
  };
  const inTree = [0];
  const edges = [];
  const links = rooms.map(() => []);
  while (inTree.length < rooms.length) {
    let best = null;
    for (const a of inTree) {
      for (let b = 0; b < rooms.length; b++) {
        if (inTree.includes(b)) continue;
        if (!best || d2(a, b) < best[2]) best = [a, b, d2(a, b)];
      }
    }
    inTree.push(best[1]);
    edges.push([best[0], best[1]]);
  }
  for (let i = 0; i < 2 && rooms.length > 3; i++) {
    const a = range(rng, 0, rooms.length - 1);
    let b = -1;
    let bd = 0;
    for (let k = 0; k < rooms.length; k++) {
      if (k === a || edges.some(([p, q]) => (p === a && q === k) || (p === k && q === a))) continue;
      if (b < 0 || d2(a, k) < bd) { b = k; bd = d2(a, k); }
    }
    if (b >= 0) edges.push([a, b]);
  }

  const carve = (tx, ty, room) => {
    if (tx < 1 || ty < 1 || tx >= w - 1 || ty >= h - 1) return;
    const i = ty * w + tx;
    tiles[i] = T_FLOOR;
    fixed[i] = 1;
    if (room >= 0) roomOf[i] = room;
  };
  rooms.forEach((r, id) => {
    for (let y = -r.r; y <= r.r; y++) {
      for (let x = -r.r; x <= r.r; x++) {
        if (x * x + y * y <= r.r * r.r + r.r) carve(r.cx + x, r.cy + y, id);
      }
    }
  });
  // Pfad: Schritte zum Ziel mit seitlichem Schlenker, 2 Kacheln breit.
  for (const [a, b] of edges) {
    links[a].push(b);
    links[b].push(a);
    let x = rooms[a].cx;
    let y = rooms[a].cy;
    const tx = rooms[b].cx;
    const ty = rooms[b].cy;
    let guard = 0;
    while ((x !== tx || y !== ty) && guard++ < 400) {
      const dx = tx - x;
      const dy = ty - y;
      if (chance(rng, 25)) {
        // Schlenker quer zur Richtung
        if (Math.abs(dx) > Math.abs(dy)) y += range(rng, 0, 1) ? 1 : -1;
        else x += range(rng, 0, 1) ? 1 : -1;
        x = Math.max(2, Math.min(w - 3, x));
        y = Math.max(2, Math.min(h - 3, y));
      } else if (Math.abs(dx) >= Math.abs(dy)) x += Math.sign(dx);
      else y += Math.sign(dy);
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const i = (y + oy) * w + x + ox;
        if (roomOf[i] >= 0) continue;
        carve(x + ox, y + oy, -1);
      }
    }
  }

  // Zellulärer Automat: Rauschen im Wald, dann 3 Runden glätten. Lichtungen und Pfade bleiben frei.
  for (let i = 0; i < w * h; i++) if (!fixed[i] && !chance(rng, dense)) tiles[i] = T_FLOOR;
  for (let round = 0; round < 3; round++) {
    const next = tiles.slice();
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (fixed[i]) continue;
        let walls = 0;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (tiles[i + oy * w + ox] === T_WALL) walls++;
        next[i] = walls >= 5 ? T_WALL : T_FLOOR;
      }
    }
    for (let i = 0; i < w * h; i++) tiles[i] = next[i];
  }
  // Rand bleibt dicht.
  for (let x = 0; x < w; x++) { tiles[x] = T_WALL; tiles[(h - 1) * w + x] = T_WALL; }
  for (let y = 0; y < h; y++) { tiles[y * w] = T_WALL; tiles[y * w + w - 1] = T_WALL; }

  // Start und Ausgang: Ausgang ist die Lichtung mit dem längsten Weg vom Start.
  const start = range(rng, 0, rooms.length - 1);
  const dist = new Array(rooms.length).fill(-1);
  dist[start] = 0;
  const q = [start];
  while (q.length) {
    const c = q.shift();
    for (const n of links[c]) if (dist[n] < 0) { dist[n] = dist[c] + 1; q.push(n); }
  }
  let exit = start;
  for (let i = 0; i < rooms.length; i++) if (dist[i] > dist[exit]) exit = i;

  // Felsen und Teiche in Lichtungen, nie in der Mitte und nie in Start und Ausgang.
  rooms.forEach((r, id) => {
    if (id === start || id === exit) return;
    const rocks = range(rng, 0, 2);
    for (let k = 0; k < rocks; k++) {
      const ox = range(rng, -r.r + 1, r.r - 1);
      const oy = range(rng, -r.r + 1, r.r - 1);
      if (ox * ox + oy * oy < 5 || ox * ox + oy * oy > (r.r - 1) * (r.r - 1)) continue;
      tiles[(r.cy + oy) * w + r.cx + ox] = T_WALL;
    }
    if (ponds && r.r >= 5 && chance(rng, 45)) {
      const px = r.cx + (range(rng, 0, 1) ? 2 : -3);
      const py = r.cy + (range(rng, 0, 1) ? 2 : -3);
      const pr = 1 + range(rng, 0, 1);
      for (let y = -pr; y <= pr; y++) {
        for (let x = -pr; x <= pr; x++) {
          if (x * x + y * y > pr * pr + 1) continue;
          const i = (py + y) * w + px + x;
          if (roomOf[i] === id) tiles[i] = T_WATER;
        }
      }
    }
  });

  return {
    w, h, tiles, roomOf,
    rooms: rooms.map(({ cx, cy, r, x, y, w: rw, h: rh }) => ({ x, y, w: rw, h: rh, cx, cy, r })),
    start, exit, dist, open: true,
  };
}

/** Prüft die Karte: jede Lichtung vom Start erreichbar, Mindestgröße erfüllt. */
export function checkForest(map, minRooms = 6) {
  if (map.rooms.length < minRooms) return false;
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
