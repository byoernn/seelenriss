// Seelenwesen aus Pixel-Teilen: Körperform gibt die Gestalt, Element die Farben, Hülle die Oberfläche.
// Jedes Wesen hat 2 Ruhebilder, ein Bild für den Anlauf und ein Bild für „erschöpft“.
import { canvas, pen, hash } from './noise.js';

export const ELEMENT_FARBE = {
  glut: ['#3a1010', '#8e2a1a', '#d85a2a', '#ffa040', '#ffe08a'],
  frost: ['#10203a', '#2a5a8a', '#4a9ad0', '#8ad4f0', '#e8fbff'],
  funke: ['#2a2410', '#7a6a1a', '#d0b030', '#f8e060', '#fffbd0'],
  moder: ['#141a10', '#3a4a1e', '#5f7a2a', '#97b04a', '#e0f0a0'],
};
const HUELLE = {
  schleim: { glanz: 0.5, flecken: 0 }, ratte: { glanz: 0.1, flecken: 0.4 },
  knochen: { glanz: 0.05, flecken: 0.15, hell: true }, wachs: { glanz: 0.35, flecken: 0.1, hell: true },
  ranke: { glanz: 0, flecken: 0.3 }, pelz: { glanz: 0, flecken: 0.5 }, pilz: { glanz: 0.2, flecken: 0.3 }, rinde: { glanz: 0, flecken: 0.6 },
};

// Grundformen als Ellipsen-Teile: [cx, cy, rx, ry, Ton]
const FORM = {
  kriecher: (k) => [[0, -4, 9, 4, 2], [-6, -3, 3, 2, 1], [6, -3, 3, 2, 1], [0, -7, 5, 2, 3]],
  flatterer: (k) => [[0, -14 - k, 5, 5, 2], [-8, -16 - k * 2, 5, 2, 1], [8, -16 - k * 2, 5, 2, 1], [0, -10 - k, 2, 2, 1]],
  springer: (k) => [[0, -6 + k, 6, 5, 2], [-4, -2, 2, 2, 1], [4, -2, 2, 2, 1], [0, -10 + k, 4, 3, 3]],
  panzerer: (k) => [[0, -8, 9, 7, 2], [0, -12, 8, 3, 3], [-7, -2, 3, 2, 1], [7, -2, 3, 2, 1]],
  schlaengler: (k) => [[-8, -3, 3, 2, 1], [-3, -4 - k, 3, 3, 2], [2, -5, 3, 3, 2], [6, -8 + k, 4, 3, 3]],
  wirbler: (k) => [[0, -9, 6, 6, 2], [-7, -9 + k * 2, 3, 2, 1], [7, -9 - k * 2, 3, 2, 1], [0, -4, 4, 2, 1]],
};
const EYES = { kriecher: [-3, -7], flatterer: [-2, -15], springer: [-2, -10], panzerer: [-3, -11], schlaengler: [5, -9], wirbler: [-2, -10] };

/** Erzeugt die Bilder eines Wesens. Anker: Fußpunkt (Mitte unten). */
export function creatureFrames(c) {
  const P = ELEMENT_FARBE[c.element], H = HUELLE[c.huelle] || HUELLE.schleim;
  const scale = c.boss ? 2 : 1, W = 34 * scale, Hh = 32 * scale, ax = W / 2, ay = Hh - 4 * scale;
  const make = (k, mode) => {
    const cv = canvas(W, Hh), x = cv.getContext('2d'), { p, shadow } = pen(x);
    shadow(ax - 9 * scale, ay - 2 * scale, 18 * scale, 5 * scale);
    const parts = FORM[c.form](k);
    const pal = mode === 'erschoepft' ? ['#2a2238', '#4a4060', '#6a6080', '#8a80a0', '#c0b8d0'] : P;
    for (const [cx, cy, rx, ry, tone] of parts) {
      for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
        const d = (i * i) / (rx * rx + 0.5) + (j * j) / (ry * ry + 0.5);
        if (d > 1) continue;
        let t = tone;
        if (j < -ry * 0.3 && i < rx * 0.3) t++; // Licht von links oben
        if (j > ry * 0.4 || i > rx * 0.6) t--;
        if (d > 0.75) t--;
        if (H.flecken && hash(i + cx + c.seed % 97, j + cy) < H.flecken * 0.4) t--;
        if (H.hell && t < 2) t++;
        t = Math.max(0, Math.min(4, t));
        for (let s1 = 0; s1 < scale; s1++) for (let s2 = 0; s2 < scale; s2++) p(pal[t], ax + (cx + i) * scale + s1, ay + (cy + j) * scale + s2);
      }
      if (H.glanz > 0.3) p(pal[4], ax + (cx - Math.ceil(rx / 2)) * scale, ay + (cy - Math.ceil(ry / 2)) * scale);
    }
    // Umriss dunkel
    const img = x.getImageData(0, 0, W, Hh), D = img.data, out = new Uint8ClampedArray(D);
    for (let y = 1; y < Hh - 1; y++) for (let xx = 1; xx < W - 1; xx++) {
      const i = (y * W + xx) * 4;
      if (D[i + 3] > 200) continue;
      const n = [i - 4, i + 4, i - W * 4, i + W * 4].some((q) => D[q + 3] > 200);
      if (n) { out[i] = 20; out[i + 1] = 14; out[i + 2] = 28; out[i + 3] = 255; }
    }
    img.data.set(out); x.putImageData(img, 0, 0);
    const [ex, ey] = EYES[c.form];
    const eye = mode === 'anlauf' ? '#ffffff' : mode === 'erschoepft' ? '#7cf0d8' : '#fff6c0';
    for (const dx of [0, 4]) for (let s1 = 0; s1 < scale; s1++) for (let s2 = 0; s2 < scale; s2++) {
      p('#120c1c', ax + (ex + dx) * scale + s1, ay + ey * scale + s2);
      p(eye, ax + (ex + dx) * scale + s1, ay + (ey - 1) * scale + s2);
    }
    if (c.selten) { p('#ffe08a', ax, ay - 22 * scale); p('#ffe08a', ax - 1, ay - 21 * scale); p('#ffe08a', ax + 1, ay - 21 * scale); }
    return { cv, ox: ax, oy: ay };
  };
  return { ruhe: [make(0, 'ruhe'), make(1, 'ruhe')], anlauf: make(1, 'anlauf'), erschoepft: make(0, 'erschoepft') };
}
