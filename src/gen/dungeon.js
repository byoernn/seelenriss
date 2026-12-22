// Riss-Ebene als Kachelkarte: Kammern auf einem Raster, verbunden durch Gänge.
// Ein Baum aus Kammern garantiert, dass jede Kammer erreichbar ist. Eine Schleife kommt dazu.
import { rng } from '../sim/rng.js';
import { T, RISSBODEN, RISSWAND } from '../world/tiles.js';

export function createDungeon(seed, { rooms: n = 6, w = 56, h = 40 } = {}) {
  const r = rng(seed);
  const tiles = new Uint8Array(w * h).fill(RISSWAND);
  const rooms = [];
  let tries = 0;
  while (rooms.length < n && tries++ < 600) {
    const rw = 7 + r.int(6), rh = 6 + r.int(4);
    const x = 3 + r.int(w - rw - 6), y = 4 + r.int(h - rh - 7);
    if (rooms.some((o) => x < o.x + o.w + 3 && x + rw + 3 > o.x && y < o.y + o.h + 4 && y + rh + 4 > o.y)) continue;
    rooms.push({ x, y, w: rw, h: rh, cx: x + (rw >> 1), cy: y + (rh >> 1) });
  }
  const carve = (x, y) => { if (x > 1 && y > 2 && x < w - 2 && y < h - 2) tiles[y * w + x] = RISSBODEN; };
  for (const o of rooms) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) carve(x, y);
  // Minimaler Spannbaum nach Abstand
  const dist = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
  const inTree = [0], edges = [];
  while (inTree.length < rooms.length) {
    let best = null;
    for (const i of inTree) for (let j = 0; j < rooms.length; j++) {
      if (inTree.includes(j)) continue;
      const d = dist(rooms[i], rooms[j]);
      if (!best || d < best[2]) best = [i, j, d];
    }
    inTree.push(best[1]); edges.push(best);
  }
  // eine Schleife
  if (rooms.length > 3) {
    const a = r.int(rooms.length), b = (a + 2 + r.int(rooms.length - 3)) % rooms.length;
    if (!edges.some(([i, j]) => (i === a && j === b) || (i === b && j === a))) edges.push([a, b, 0]);
  }
  const corridor = (a, b) => {
    const wide = 2 + (r.chance(0.4) ? 1 : 0);
    const hFirst = r.chance(0.5);
    const line = (x0, y0, x1, y1) => {
      const sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0);
      let x = x0, y = y0;
      for (;;) {
        for (let k = 0; k < wide; k++) carve(x + (sy ? k : 0), y + (sx ? k : 0));
        if (x === x1 && y === y1) break;
        x += sx; y += sy;
      }
    };
    if (hFirst) { line(a.cx, a.cy, b.cx, a.cy); line(b.cx, a.cy, b.cx, b.cy); } else { line(a.cx, a.cy, a.cx, b.cy); line(a.cx, b.cy, b.cx, b.cy); }
  };
  for (const [i, j] of edges) corridor(rooms[i], rooms[j]);
  // Abstand der Kammern vom Start (Breitensuche über Kanten)
  const adj = rooms.map(() => []);
  for (const [i, j] of edges) { adj[i].push(j); adj[j].push(i); }
  const depth = rooms.map(() => -1); depth[0] = 0;
  const q = [0];
  while (q.length) { const i = q.shift(); for (const j of adj[i]) if (depth[j] < 0) { depth[j] = depth[i] + 1; q.push(j); } }
  rooms.forEach((o, i) => { o.depth = depth[i]; o.index = i; });
  const order = [...rooms].sort((a, b) => a.depth - b.depth || a.index - b.index);
  const core = order[order.length - 1];
  return {
    w, h, pw: w * T, ph: h * T, tiles, rooms, order, core,
    start: { x: rooms[0].cx * T + 8, y: rooms[0].cy * T + 12 },
  };
}

/** Prüft eine Ebene: alle Kammern über Boden verbunden. */
export function checkDungeon(d) {
  const seen = new Uint8Array(d.w * d.h), q = [[d.rooms[0].cx, d.rooms[0].cy]];
  seen[d.rooms[0].cy * d.w + d.rooms[0].cx] = 1;
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = (y + dy) * d.w + x + dx;
      if (!seen[i] && d.tiles[i] === RISSBODEN) { seen[i] = 1; q.push([x + dx, y + dy]); }
    }
  }
  return d.rooms.every((o) => seen[o.cy * d.w + o.cx]);
}
