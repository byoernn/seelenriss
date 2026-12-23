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
  glas: { glanz: 0.9, flecken: 0, hell: true }, schlick: { glanz: 0.6, flecken: 0.45 }, irrlicht: { glanz: 0.7, flecken: 0, hell: true }, schuppe: { glanz: 0.4, flecken: 0 },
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
  const scale = c.boss ? 3 : 1, W = 34 * scale, Hh = 32 * scale, ax = W / 2, ay = Hh - 4 * scale;
  const make = (k, mode) => {
    const cv = canvas(W, Hh), x = cv.getContext('2d'), { p, shadow } = pen(x);
    shadow(ax - 9 * scale, ay - 2 * scale, 18 * scale, 5 * scale);
    const parts = FORM[c.form](k);
    const pal = mode === 'erschoepft' ? ['#2a2238', '#4a4060', '#6a6080', '#8a80a0', '#c0b8d0'] : c.story === 'sammlerin' ? ['#1a1028', '#3a2458', '#6a4a90', '#a080c8', '#e8dcff'] : c.story ? ['#1e1a22', '#4a4650', '#7a7680', '#aaa6b0', '#ece8f2'] : P;
    if (c.boss) { // Bosse tragen Seelensplitter auf dem Rücken. Hinter dem Leib gezeichnet, erschöpft erloschen.
      const [bx, by, brx, bry] = parts.reduce((b, q) => (q[2] * q[3] > b[2] * b[3] ? q : b)), S = mode === 'erschoepft' ? ['#3a3450', '#5a5474', '#8a84a4'] : ['#3a2470', '#9060e0', '#e8d0ff'];
      for (let q = 0; q < 5; q++) {
        const u = (q - 2) / 2, fx = ax + (bx + u * brx * 0.85) * scale, fy = ay + (by - bry * Math.sqrt(1 - u * u * 0.7)) * scale + 4, l = 13 + (q % 2 ? 0 : 6) + Math.floor(hash(c.seed % 89, q) * 5);
        for (let s = 0; s < l; s++) { const w = s < l * 0.4 ? 3 : Math.max(0, Math.round(3 * (l - s) / (l * 0.6))); for (let i = -w; i <= w; i++) p(S[i < 0 ? 2 : i < 2 ? 1 : 0], fx + u * s * 0.7 + i, fy - s); }
      }
    }
    for (const [cx, cy, rx, ry, tone] of parts) {
      for (let jj = -ry * scale; jj <= ry * scale + scale - 1; jj++) for (let ii = -rx * scale; ii <= rx * scale + scale - 1; ii++) {
        const o = (scale - 1) / 2, j = (jj - o) / scale, i = (ii - o) / scale; // Bosse: feine Pixel statt grober Blöcke
        const d = (i * i) / (rx * rx + 0.5) + (j * j) / (ry * ry + 0.5);
        if (d > 1) continue;
        let t = tone;
        if (j < -ry * 0.3 && i < rx * 0.3) t++; // Licht von links oben
        if (j > ry * 0.4 || i > rx * 0.6) t--;
        if (d > 0.75) t--;
        if (H.flecken && hash(Math.round(i) + cx + c.seed % 97, Math.round(j) + cy) < H.flecken * 0.4) t--;
        if (H.hell && t < 2) t++;
        t = Math.max(0, Math.min(4, t));
        p(pal[t], ax + cx * scale + ii, ay + cy * scale + jj);
      }
    }
    // Wald-Hüllen bekommen sichtbare Teile: Blätter, Hut, Fellspitzen oder Rindenrillen
    if (mode !== 'erschoepft') {
      const top = parts.reduce((b, q) => (q[1] - q[3] < b[1] - b[3] ? q : b));
      const [tx, ty, trx, tr] = top, P2 = (i, j, col) => { for (let s1 = 0; s1 < scale; s1++) for (let s2 = 0; s2 < scale; s2++) p(col, ax + i * scale + s1, ay + j * scale + s2); };
      if (c.story === 'tamas') { // Geweih
        const g = '#d8d0c0', gy = ty - tr - 1;
        for (const sx of [-1, 1]) { for (let k = 0; k < 5; k++) P2(tx + sx * (2 + (k >> 1)), gy - k, g); P2(tx + sx * 5, gy - 3, g); P2(tx + sx * 6, gy - 4, g); P2(tx + sx * 2, gy - 5, g); }
      } else if (c.story === 'sammlerin') { // aus allen Fetzen: Geweih des Hirschs, Laterne des Fährmanns, Irrlichter
        const g = '#d8d0c0', gy = ty - tr - 1;
        for (const sx of [-1, 1]) { for (let k = 0; k < 4; k++) P2(tx + sx * (2 + (k >> 1)), gy - k, g); P2(tx + sx * 5, gy - 3, g); }
        const lx = tx + trx + 3, ly = ty + 2;
        P2(lx, ly - 3, '#4a4450'); P2(lx, ly - 2, '#c8fff0'); P2(lx, ly - 1, '#7cf0d8');
        for (const [i, j] of [[-trx - 3, -3], [-trx - 1, 3], [trx + 1, -tr - 2], [0, tr + 3], [-3, -tr - 4]]) P2(tx + i, ty + j, j % 2 ? '#c070f0' : '#c8fff0');
      } else if (c.story === 'faehrmann') { // Kapuze und Laterne
        for (let i = -trx; i <= trx; i++) P2(tx + i, ty - tr - 1, '#2a2430');
        for (let i = -trx + 1; i < trx; i++) P2(tx + i, ty - tr - 2, '#3a3440');
        const lx = tx + trx + 3, ly = ty + 1;
        P2(lx, ly - 3, '#4a4450'); P2(lx - 1, ly - 2, '#4a4450'); P2(lx + 1, ly - 2, '#4a4450'); P2(lx, ly - 2, '#c8fff0'); P2(lx, ly - 1, '#7cf0d8'); P2(lx - 1, ly - 1, '#4a4450'); P2(lx + 1, ly - 1, '#4a4450');
      } else if (c.huelle === 'pilz') {
        for (let j = -2; j <= 0; j++) for (let i = -trx - 1 + (j === -2 ? 2 : 0); i <= trx + 1 - (j === -2 ? 2 : 0); i++) P2(tx + i, ty - tr - 1 + j, j === -2 ? pal[4] : j === -1 ? pal[3] : pal[2]);
        for (const i of [-trx + 1, 0, trx - 1]) P2(tx + i, ty - tr - 2, '#f4ecdc');
      } else if (c.huelle === 'ranke') {
        for (const [i, j] of [[-trx, -1], [trx - 1, -2], [-1, -tr - 1], [1, -tr - 2]]) { P2(tx + i, ty + j, '#3f8240'); P2(tx + i + 1, ty + j - 1, '#7bb757'); P2(tx + i - 1, ty + j, '#5a9c46'); }
      } else if (c.huelle === 'pelz') {
        for (let i = -trx + 1; i < trx; i += 2) P2(tx + i, ty - tr - 1, pal[1]);
        for (const q of parts) { P2(q[0] - q[2] - 1, q[1], pal[1]); P2(q[0] + q[2] + 1, q[1] - 1, pal[1]); }
      } else if (c.huelle === 'glas') { // Kanten wie Scherben, helle Lichtpunkte
        for (const q of parts) { P2(q[0] - 1, q[1] - q[3], '#f4fbff'); P2(q[0] + q[2] - 2, q[1] - 1, '#d8f0ff'); P2(q[0] - q[2] + 1, q[1] + 1, pal[4]); }
        for (let i = -trx; i <= trx; i += 3) P2(tx + i, ty - tr - 1 - (Math.abs(i) % 2), '#c8e4f4');
      } else if (c.huelle === 'schlick') { // Tropfen am Rand, dunkle Nässe
        for (const q of parts) { P2(q[0] - q[2] + 1, q[1] + q[3] + 1, '#2a3024'); P2(q[0] + q[2] - 1, q[1] + q[3], '#2a3024'); P2(q[0] + 2, q[1] + q[3] + 2, '#3a4434'); }
        P2(tx - 2, ty - tr + 1, '#a8b898');
      } else if (c.huelle === 'irrlicht') { // Lichtkern und Funken darum
        P2(tx, ty - 1, '#fffbe0'); P2(tx - 1, ty - 1, '#e8fff8'); P2(tx, ty - 2, '#e8fff8');
        for (const [i, j] of [[-trx - 2, -2], [trx + 2, -1], [-1, -tr - 3], [2, tr + 1]]) P2(tx + i, ty + j, '#c8fff0');
      } else if (c.huelle === 'schuppe') { // Schuppenmuster in Reihen
        for (const q of parts) for (let j = -q[3] + 1; j < q[3]; j += 2) for (let i = -q[2] + 1 + (j & 2 ? 1 : 0); i < q[2]; i += 3) if ((i * i) / (q[2] * q[2]) + (j * j) / (q[3] * q[3]) < 0.75) P2(q[0] + i, q[1] + j, pal[3]);
      } else if (c.huelle === 'rinde') {
        for (const q of parts) for (let i = -q[2] + 2; i < q[2]; i += 3) for (let j = -q[3] + 1; j < q[3]; j++) if ((i * i) / (q[2] * q[2]) + (j * j) / (q[3] * q[3]) < 0.7) P2(q[0] + i, q[1] + j, j % 3 === 0 ? '#4f7a3a' : pal[0]);
      }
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
