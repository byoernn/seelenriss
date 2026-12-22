// Hilfen für erzeugte Pixelgrafik: Hash, Wert-Rauschen, Bayer-Raster, Farben.

/** Hash zweier Ganzzahlen auf [0, 1). */
export function hash(a, b) {
  let h = (a * 374761393 + b * 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Glattes Wert-Rauschen mit Zellgröße s. */
export function noise(px, py, s) {
  const X = px / s, Y = py / s, i = Math.floor(X), j = Math.floor(Y);
  const fx = X - i, fy = Y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Bayer-Schwelle 4 × 4 auf [0, 1). */
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;

/** '#rrggbb' → [r, g, b] */
export const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Neues Canvas (im Browser oder als OffscreenCanvas). */
export function canvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/** Zeichen-Hilfen auf einem 2D-Kontext. */
export function pen(x) {
  const f = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); };
  const p = (c, a, b) => f(c, a, b, 1, 1);
  /** Weicher Schlagschatten als Ellipse. */
  const shadow = (a, b, w, h, alpha = 0.32) => {
    x.fillStyle = `rgba(16,24,48,${alpha})`;
    for (let j = 0; j < h; j++) {
      const t = 1 - ((j - h / 2) / (h / 2)) ** 2;
      const ww = Math.round(w * Math.sqrt(Math.max(0, t)));
      x.fillRect(Math.round(a + (w - ww) / 2), Math.round(b + j), ww, 1);
    }
  };
  return { f, p, shadow };
}
