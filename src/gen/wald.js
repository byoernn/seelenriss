// Waldriss-Ebene: Lichtungen als Kreise, Pfade dazwischen, Wald füllt den Rest.
// Ein zellulärer Automat glättet die Ränder. Danach werden die Pfade noch einmal gegraben,
// damit jede Lichtung erreichbar bleibt. Gleiche Schnittstelle wie createDungeon.
import { rng } from '../sim/rng.js';
import { T, WALDBODEN, WALDWAND } from '../world/tiles.js';

// Nur Grundrechenarten und Math.sqrt: Sie liefern auf allen Geräten dasselbe Ergebnis.
const hyp = (x, y) => Math.sqrt(x * x + y * y);

export function createWald(seed, { lichtungen: n = 7, w = 66, h = 46 } = {}) {
  const r = rng(seed);
  let tiles = new Uint8Array(w * h).fill(WALDWAND);
  const inner = (x, y) => x > 2 && y > 3 && x < w - 3 && y < h - 3;
  const set = (x, y) => { if (inner(x, y)) tiles[y * w + x] = WALDBODEN; };
  const rooms = [];
  let tries = 0;
  while (rooms.length < n && tries++ < 800) {
    const rad = 4 + r.int(4) + (rooms.length === 0 ? 0 : r.chance(0.3) ? 1 : 0);
    const cx = rad + 4 + r.int(w - 2 * rad - 8), cy = rad + 5 + r.int(h - 2 * rad - 9);
    if (rooms.some((o) => hyp(o.cx - cx, o.cy - cy) < o.rad + rad + 4)) continue;
    rooms.push({ cx, cy, rad, x: cx - rad, y: cy - rad, w: rad * 2 + 1, h: rad * 2 + 1 });
  }
  const carveCircle = (o, k = 0) => {
    for (let y = -o.rad - 1; y <= o.rad + 1; y++) for (let x = -o.rad - 1; x <= o.rad + 1; x++) {
      const d = hyp(x * 1.08, y) + (r.next() - 0.5) * 1.4 * k;
      if (d <= o.rad) set(o.cx + x, o.cy + y);
    }
  };
  for (const o of rooms) carveCircle(o, 1);
  // Spannbaum nach Abstand plus 1 bis 2 Schleifen
  const dist = (a, b) => hyp(a.cx - b.cx, a.cy - b.cy);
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
  for (let k = 0; k < 2 && rooms.length > 4; k++) {
    const a = r.int(rooms.length), b = (a + 2 + r.int(rooms.length - 3)) % rooms.length;
    if (!edges.some(([i, j]) => (i === a && j === b) || (i === b && j === a))) edges.push([a, b, 0]);
  }
  // Pfad: Schritte zum Ziel mit seitlichem Schlängeln, Breite 2 bis 3
  const paths = [];
  const path = (a, b) => {
    let x = a.cx, y = a.cy; const pts = [];
    const wide = 2 + (r.chance(0.35) ? 1 : 0);
    for (let s = 0; s < 400 && (Math.abs(x - b.cx) > 0 || Math.abs(y - b.cy) > 0); s++) {
      const dx = Math.sign(b.cx - x), dy = Math.sign(b.cy - y);
      if (dx && dy) { if (r.chance(Math.abs(b.cx - x) / (Math.abs(b.cx - x) + Math.abs(b.cy - y)))) x += dx; else y += dy; }
      else if (dx) { x += dx; if (r.chance(0.18)) y += r.chance(0.5) ? 1 : -1; }
      else { y += dy; if (r.chance(0.18)) x += r.chance(0.5) ? 1 : -1; }
      x = Math.max(4, Math.min(w - 5, x)); y = Math.max(5, Math.min(h - 5, y));
      pts.push([x, y]);
    }
    paths.push({ pts, wide });
  };
  for (const [i, j] of edges) path(rooms[i], rooms[j]);
  const carvePaths = () => { for (const { pts, wide } of paths) for (const [x, y] of pts) for (let j = 0; j < wide; j++) for (let i = 0; i < wide; i++) set(x + i - 1, y + j - 1); };
  carvePaths();
  // Zellulärer Automat: Ränder glätten, kleine Buchten öffnen
  for (let it = 0; it < 3; it++) {
    const next = new Uint8Array(tiles);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      let f = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && tiles[(y + j) * w + x + i] === WALDBODEN) f++;
      const here = tiles[y * w + x] === WALDBODEN;
      if (!here && f >= 5 && inner(x, y)) next[y * w + x] = WALDBODEN;
      else if (here && f <= 2) next[y * w + x] = WALDWAND;
    }
    tiles = next;
  }
  carvePaths();
  for (const o of rooms) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(o.cx + x, o.cy + y);
  // Nicht erreichbare Flecken schließen
  const start = rooms[0];
  const seen = new Uint8Array(w * h), q = [[start.cx, start.cy]];
  seen[start.cy * w + start.cx] = 1;
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = (y + dy) * w + x + dx;
      if (!seen[i] && tiles[i] === WALDBODEN) { seen[i] = 1; q.push([x + dx, y + dy]); }
    }
  }
  for (let i = 0; i < w * h; i++) if (tiles[i] === WALDBODEN && !seen[i]) tiles[i] = WALDWAND;
  // Tiefe der Lichtungen vom Start
  const adj = rooms.map(() => []);
  for (const [i, j] of edges) { adj[i].push(j); adj[j].push(i); }
  const depth = rooms.map(() => -1); depth[0] = 0;
  const bq = [0];
  while (bq.length) { const i = bq.shift(); for (const j of adj[i]) if (depth[j] < 0) { depth[j] = depth[i] + 1; bq.push(j); } }
  rooms.forEach((o, i) => { o.depth = depth[i]; o.index = i; });
  const order = [...rooms].sort((a, b) => a.depth - b.depth || a.index - b.index);
  const core = order[order.length - 1];
  return { w, h, pw: w * T, ph: h * T, tiles, rooms, order, core, start: { x: start.cx * T + 8, y: start.cy * T + 12 }, wald: true };
}

/** Prüft: alle Lichtungen über Waldboden erreichbar. */
export function checkWald(d) {
  const seen = new Uint8Array(d.w * d.h), s = d.rooms[0], q = [[s.cx, s.cy]];
  seen[s.cy * d.w + s.cx] = 1;
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = (y + dy) * d.w + x + dx;
      if (!seen[i] && d.tiles[i] === WALDBODEN) { seen[i] = 1; q.push([x + dx, y + dy]); }
    }
  }
  return d.rooms.every((o) => seen[o.cy * d.w + o.cx]);
}
