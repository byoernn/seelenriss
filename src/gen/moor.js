// Moorriss-Ebene: Inseln im Moorwasser, Stege dazwischen. Gleiche Schnittstelle wie createWald.
// Inseln sind Kreise mit Rauschen, ein zellulärer Automat glättet die Ufer.
// Die Wege laufen als L-Form von Insel zu Insel: auf Land als Erde, über Wasser als Steg.
import { rng } from '../sim/rng.js';
import { T, GRAS, ERDE, WASSER } from '../world/tiles.js';

// Nur Grundrechenarten und Math.sqrt: Sie liefern auf allen Geräten dasselbe Ergebnis.
const hyp = (x, y) => Math.sqrt(x * x + y * y);

export function createMoor(seed, { inseln: n = 7, w = 68, h = 46 } = {}) {
  const r = rng(seed);
  let tiles = new Uint8Array(w * h).fill(WASSER);
  const inner = (x, y) => x > 2 && y > 3 && x < w - 3 && y < h - 3;
  const rooms = [];
  let tries = 0;
  while (rooms.length < n && tries++ < 900) {
    const rad = 4 + r.int(4) + (rooms.length === 0 ? 1 : 0);
    const cx = rad + 4 + r.int(w - 2 * rad - 8), cy = rad + 5 + r.int(h - 2 * rad - 9);
    // Mindestens 3 Kacheln Wasser zwischen zwei Inseln, damit Stege entstehen
    if (rooms.some((o) => hyp(o.cx - cx, o.cy - cy) < o.rad + rad + 5)) continue;
    rooms.push({ cx, cy, rad, x: cx - rad, y: cy - rad, w: rad * 2 + 1, h: rad * 2 + 1 });
  }
  for (const o of rooms) for (let y = -o.rad - 1; y <= o.rad + 1; y++) for (let x = -o.rad - 1; x <= o.rad + 1; x++) {
    if (hyp(x * 1.08, y) + (r.next() - 0.5) * 1.6 <= o.rad && inner(o.cx + x, o.cy + y)) tiles[(o.cy + y) * w + o.cx + x] = GRAS;
  }
  // Ufer glätten
  for (let it = 0; it < 2; it++) {
    const next = new Uint8Array(tiles);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      let f = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && tiles[(y + j) * w + x + i] === GRAS) f++;
      const here = tiles[y * w + x] === GRAS;
      if (!here && f >= 5 && inner(x, y)) next[y * w + x] = GRAS;
      else if (here && f <= 2) next[y * w + x] = WASSER;
    }
    tiles = next;
  }
  for (const o of rooms) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) tiles[(o.cy + y) * w + o.cx + x] = GRAS;
  // Spannbaum nach Abstand plus 1 Schleife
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
  // Wege: waagrecht auf der Höhe von a, dann senkrecht in der Spalte von b. Breite 2 Kacheln.
  const wasser = new Set();
  const stege = [];
  const segment = (x0, y0, x1, y1, horiz) => { // Rechteck in Kacheln, Ränder eingeschlossen
    let run = null;
    const flush = () => { if (run) { stege.push(run); run = null; } };
    const len = horiz ? x1 - x0 + 1 : y1 - y0 + 1;
    for (let k = 0; k < len; k++) {
      const cells = horiz ? [[x0 + k, y0], [x0 + k, y1]] : [[x0, y0 + k], [x1, y0 + k]];
      const nass = cells.some(([x, y]) => tiles[y * w + x] === WASSER || wasser.has(y * w + x));
      for (const [x, y] of cells) { if (tiles[y * w + x] === WASSER) wasser.add(y * w + x); else tiles[y * w + x] = ERDE; }
      if (!nass) { flush(); continue; }
      const [cx, cy] = cells[0];
      if (!run) run = horiz ? { x0: cx, y0, x1: cx, y1, horiz } : { x0, y0: cy, x1, y1: cy, horiz };
      else if (horiz) run.x1 = cx; else run.y1 = cy;
    }
    flush();
  };
  // Kosten einer L-Form: Wasser-Kacheln, dazu ein Aufschlag neben schon gebauten Stegen
  const kosten = (cells) => {
    let k = 0;
    for (const [x, y] of cells) {
      if (tiles[y * w + x] !== WASSER) continue;
      k++;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (wasser.has((y + j) * w + x + i)) { k += 3; j = 4; break; }
    }
    return k;
  };
  const zellen = (x0, y0, x1, y1) => { const c = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) c.push([x, y]); return c; };
  const bauplan = (a, b) => [ // erst waagrecht auf der Höhe von a, dann senkrecht in der Spalte von b
    [Math.min(a.cx, b.cx), a.cy, Math.max(a.cx, b.cx) + 1, a.cy + 1, true],
    [b.cx, Math.min(a.cy, b.cy), b.cx + 1, Math.max(a.cy, b.cy) + 1, false],
  ];
  for (const [i, j] of edges) {
    const a = rooms[i], b = rooms[j];
    const p1 = bauplan(a, b), p2 = bauplan(b, a).reverse();
    const k1 = kosten(p1.flatMap((q) => zellen(q[0], q[1], q[2], q[3]))), k2 = kosten(p2.flatMap((q) => zellen(q[0], q[1], q[2], q[3])));
    for (const q of k1 <= k2 ? p1 : p2) segment(...q);
  }
  // Ein Steg ragt eine Kachel weit auf das Ufer, damit der Übergang sauber ist.
  const out = stege.map((s) => {
    const horiz = s.horiz;
    const x0 = horiz ? s.x0 - 1 : s.x0, x1 = horiz ? s.x1 + 1 : s.x1, y0 = horiz ? s.y0 : s.y0 - 1, y1 = horiz ? s.y1 : s.y1 + 1;
    return { x: x0 * T, y: y0 * T, breite: (x1 - x0 + 1) * T, hoehe: (y1 - y0 + 1) * T };
  });
  // Tiefe der Inseln vom Start
  const adj = rooms.map(() => []);
  for (const [i, j] of edges) { adj[i].push(j); adj[j].push(i); }
  const depth = rooms.map(() => -1); depth[0] = 0;
  const bq = [0];
  while (bq.length) { const i = bq.shift(); for (const j of adj[i]) if (depth[j] < 0) { depth[j] = depth[i] + 1; bq.push(j); } }
  rooms.forEach((o, i) => { o.depth = depth[i]; o.index = i; });
  const order = [...rooms].sort((a, b) => a.depth - b.depth || a.index - b.index);
  const core = order[order.length - 1], start = rooms[0];
  return { w, h, pw: w * T, ph: h * T, tiles, rooms, order, core, stege: out, start: { x: start.cx * T + 8, y: start.cy * T + 12 }, moor: true };
}
