// Seelennebel: Seelenkraft aus dem Riss sammelt sich im Hollerwald wie Nebel (ab Kapitel 2).
// Pixelgrafik: Schwaden mit geordnetem Raster (Bayer 4 × 4), dazu aufsteigende Funken.
import { canvas, hash } from '../art/noise.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const FARBEN = [['#8a6ad0', '#c0a8f0'], ['#5aa0b0', '#a0e8e0'], ['#7a5ab8', '#b090e8']];
const cache = new Map();

/** Schwade als Pixelbild: weiche Ellipse, Kante gerastert statt halbtransparent. */
function schwade(w, h, f) {
  const key = `${w}x${h}:${f}`;
  if (cache.has(key)) return cache.get(key);
  const cv = canvas(w, h), g = cv.getContext('2d'), [dunkel, hell] = FARBEN[f];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - w / 2) / (w / 2), dy = (y + 0.5 - h / 2) / (h / 2), d = Math.sqrt(dx * dx + dy * dy);
    const k = (1 - d) * 1.6 + (hash(x, y + f * 31) - 0.5) * 0.35;
    if (k <= BAYER[(y % 4) * 4 + (x % 4)] / 16) continue;
    g.fillStyle = k > 0.75 && dy < -0.1 ? hell : dunkel;
    g.fillRect(x, y, 1, 1);
  }
  cache.set(key, cv);
  return cv;
}

/**
 * Bereitet den Nebel einer Karte vor. cfg: { x0, x1, y0, y1, quelle: {x, y} } in Pixeln.
 * Die Dichte steigt von x0 nach x1 und nahe der Quelle.
 */
export function nebelFuer(cfg) {
  const puffs = [], q = cfg.quelle;
  const add = (x, y, w, f, ph, v, a) => puffs.push({ x, y, w, h: Math.round(w * 0.38), f, ph, v, a });
  for (let i = 0; i < 260; i++) {
    const r = (n) => hash(i * 13 + n, 77 + n * 5);
    const x = cfg.x0 + r(1) * (cfg.x1 - cfg.x0), y = cfg.y0 + r(2) * (cfg.y1 - cfg.y0);
    const dichte = Math.min(1, (x - cfg.x0) / ((cfg.x1 - cfg.x0) * 0.45));
    if (r(3) > dichte * 0.9 + 0.1) continue;
    add(x, y, 44 + Math.round(r(4) * 56), Math.floor(r(6) * 3), r(7) * 6.28, 2 + r(8) * 4, 0.22 + dichte * 0.3);
  }
  // Dichte Schwaden direkt am Riss
  for (let i = 0; i < 26; i++) {
    const r = (n) => hash(i * 17 + n, 311 + n * 3);
    add(q.x + (r(1) - 0.5) * 200, q.y + (r(2) - 0.5) * 110, 40 + Math.round(r(3) * 40), r(4) < 0.4 ? 1 : 0, r(5) * 6.28, 0.5 + r(6), 0.5);
  }
  const funken = Array.from({ length: 40 }, (_, i) => ({ ox: (hash(i, 3) - 0.5) * 220, oy: (hash(i, 9) - 0.5) * 120, ph: hash(i, 5), v: 0.15 + hash(i, 7) * 0.2 }));
  return { cfg, puffs, funken };
}

/** Zeichnet den Nebel. staerke 0 bis 1. Vor der Lichtstimmung aufrufen. */
/** fig: Spielfigur. Um sie herum wird der Nebel dünner, damit sie lesbar bleibt. */
export function drawNebel(x, n, cam, t, W, H, staerke, fig) {
  if (!n || staerke <= 0) return;
  const { cfg } = n, breite = cfg.x1 - cfg.x0 + 120;
  for (const p of n.puffs) {
    // Langsames Treiben nach Westen, Wogen auf und ab
    let px = p.x - ((t * p.v) % breite);
    if (px < cfg.x0 - 60) px += breite;
    const py = p.y + Math.sin(t * 0.3 + p.ph) * 6;
    const sx = Math.round(px - p.w / 2 - cam.x), sy = Math.round(py - p.h / 2 - cam.y);
    if (sx > W || sy > H || sx + p.w < 0 || sy + p.h < 0) continue;
    let a = staerke * p.a * (0.8 + Math.sin(t * 0.7 + p.ph * 2) * 0.2);
    if (fig) { const dx = (px - fig.x) / (p.w / 2 + 14), dy = (py - fig.y + 10) / (p.h / 2 + 16), d = dx * dx + dy * dy; if (d < 1) a *= 0.25 + 0.75 * d; }
    x.globalAlpha = a;
    x.drawImage(schwade(p.w, p.h, p.f), sx, sy);
  }
  // Funken aus Seelenkraft steigen nahe der Quelle auf
  const q = cfg.quelle;
  for (const f of n.funken) {
    const ph = (t * f.v + f.ph) % 1;
    const sx = Math.round(q.x + f.ox + Math.sin(ph * 9 + f.ph * 6) * 3 - cam.x), sy = Math.round(q.y + f.oy - ph * 40 - cam.y);
    if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
    x.globalAlpha = staerke * (1 - ph) * 0.9;
    x.fillStyle = ph < 0.3 ? '#e8fff8' : '#a070e0';
    x.fillRect(sx, sy, 1, ph < 0.5 ? 2 : 1);
  }
  x.globalAlpha = 1;
}

/** Wie dicht der Nebel um die Kamera ist (0 bis 1). Für die Färbung des ganzen Bildes. */
export function nebelDichte(n, cam, W) {
  if (!n) return 0;
  const cx = cam.x + W / 2;
  return Math.max(0, Math.min(1, (cx - n.cfg.x0) / ((n.cfg.x1 - n.cfg.x0) * 0.6)));
}
