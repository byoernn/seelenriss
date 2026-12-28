// Seelenwesen aus Pixel-Teilen: Körperform gibt die Gestalt, Element die Farben, Hülle die Oberfläche.
// Alle Wesen blicken nach rechts, render/combat.js spiegelt sie. Bilder: ruhe (2), lauf (4), anlauf, angriff, treffer, erschoepft.
// Ein Bild entsteht erst, wenn der Kampf es braucht.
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

// Grundformen, Blick nach rechts. teile: Ellipsen [cx, cy, rx, ry, Ton], der erste Eintrag ist der Leib, der letzte der Kopf.
// hinten und vorn: Linien [x1, y1, x2, y2, Ton, Dicke] und Flächen { p: [[x, y], …], ton }. auge: Ort des vorderen Auges.
// b: Bild. k: Atem 0/1 · w: Laufbild 0 bis 3 oder -1 · art: ruhe, lauf, anlauf, angriff, treffer, erschoepft
const TAKT = [0, 1, 0, -1], HEBT = [0, 1, 1, 0];
const FORM = {
  // Käfer: gewölbter Panzer mit Naht, sechs Beine im Wechsel, Zangen
  kriecher: ({ k, w, art }) => {
    const auf = art === 'anlauf' || art === 'angriff' ? 2 : 0, B = (x, n) => { const v = w < 0 ? 0 : TAKT[(w + n) % 4] * 2, h = w < 0 ? 0 : HEBT[(w + n) % 4]; return [[x, -4, x + v - 1, 0 - h, 2, 1], [x + v - 1, 0 - h, x + v - 2, 1 - h, 1, 1]]; };
    return { hinten: [...B(-6, 0), ...B(-1, 2), ...B(4, 0)], teile: [[-2, -7 - k, 8, 5, 2], [7, -5, 4, 3, 3]],
      vorn: [[-2, -12 - k, -3, -4, 1, 1], [10, -6, 12, -7 - auf, 4, 1], [10, -3, 12, -3 + (auf ? 1 : 0), 4, 1], [6, -8, 8, -11 - k, 1, 1]], auge: [8, -6] };
  },
  // Flieger: Hautflügel mit Fingern, spitze Ohren, kleine Krallen
  flatterer: ({ k, w, art }) => {
    const s = art === 'erschoepft' ? 4 : art === 'anlauf' ? -8 : art === 'angriff' ? 5 : w >= 0 ? [-7, -2, 4, -2][w] : k ? 1 : -5, y = -14;
    const F = (r) => ({ p: [[r * 2, y - 2], [r * 8, y - 3 + s], [r * 13, y - 1 + s * 0.8], [r * 10, y + 3 + s * 0.5], [r * 7, y + 1 + s * 0.4], [r * 5, y + 5 + s * 0.2], [r * 2, y + 3]], ton: 1 });
    return { hinten: [F(-1), F(1), [-2, y - 2, -8, y - 3 + s, 3, 1], [-8, y - 3 + s, -12, y - 1 + s * 0.8, 3, 1], [2, y - 2, 8, y - 3 + s, 3, 1], [8, y - 3 + s, 12, y - 1 + s * 0.8, 3, 1], [-1, y + 4, -2, y + 7, 1, 1], [1, y + 4, 1, y + 7, 1, 1]],
      teile: [[0, y + 1, 3, 5, 2], [1, y - 4, 4, 3, 3]], vorn: [[-2, y - 6, -3, y - 10, 2, 2], [3, y - 6, 4, y - 10, 2, 2]], auge: [2, y - 4] };
  },
  // Springer: kräftige Hinterläufe, nach hinten gelegte Stacheln
  springer: ({ k, w, art }) => {
    const h = art === 'angriff' ? 3 : w < 0 ? 0 : [0, 3, 5, 2][w], lang = h > 1;
    return { hinten: [lang ? [-4, -4 - h, -8, -1 - h, 1, 2] : [-5, -1, 0, -1, 1, 2], lang ? [3, -5 - h, 6, -2 - h, 1, 1] : [3, -4, 4, 0, 1, 1]],
      teile: [[-1, -7 - h + k, 5, 5, 2], [-4, -5 - h, 4, 3, 1], [3, -12 - h + k, 4, 4, 3]],
      vorn: [[0, -15 - h + k, -4, -17 - h + k, 1, 2], [-1, -12 - h + k, -6, -13 - h + k, 1, 2], [-4, -10 - h + k, -8, -9 - h + k, 1, 1]], auge: [4, -12 - h + k] };
  },
  // Panzer: Plattenrücken mit Zacken, Stummelbeine, tiefer Kopf mit Horn
  panzerer: ({ k, w, art }) => {
    const B = (x, n) => { const v = w < 0 ? 0 : TAKT[(w + n) % 4], h = w < 0 ? 0 : HEBT[(w + n) % 4]; return [x + v, -5, x + v, -1 - h, 1, 3]; }, kp = art === 'angriff' ? 2 : art === 'anlauf' ? -1 : 0;
    return { hinten: [B(-7, 0), B(-3, 2), B(3, 0), B(7, 2)], teile: [[-2, -10 - k, 10, 8, 2], [8 + kp, -7, 4, 4, 3]],
      vorn: [[-8, -16 - k, -10, -5, 0, 1], [-2, -18 - k, -3, -3, 0, 1], [4, -16 - k, 3, -4, 0, 1], [-9, -16 - k, -10, -19 - k, 3, 2], [-3, -18 - k, -3, -20 - k, 4, 2], [3, -16 - k, 4, -19 - k, 3, 2], [11 + kp, -9, 14 + kp, -12, 4, 2]], auge: [9 + kp, -8] };
  },
  // Schlange: sechs Glieder in einer Welle, erhobener Kopf mit Kragen
  schlaengler: ({ k, w, art }) => {
    const u = w < 0 ? k * 0.7 : w * 1.57, g = (i) => Math.round(Math.sin(i * 1.3 - u) * 2), v = art === 'angriff' ? 4 : art === 'anlauf' ? -3 : 0;
    return { hinten: [[-12, -2 + g(0) * 0.5, -15, -4 + g(0), 4, 1]], teile: [[4, -5, 3, 4, 2], [-11, -2 + Math.min(0, g(0)), 2, 2, 1], [-7, -3 + Math.min(1, g(1)), 3, 3, 1], [-2, -3 + Math.min(1, g(2)), 3, 3, 2], [6 + v * 0.5, -9, 3, 4, 2], [8 + v, -13 + (v ? 2 : 0), 4, 3, 3]],
      vorn: [[5 + v * 0.6, -15 + (v ? 2 : 0), 3 + v * 0.6, -17 + (v ? 2 : 0), 4, 1], [4 + v * 0.6, -12, 2 + v * 0.6, -13, 4, 1]], auge: [9 + v, -14 + (v ? 2 : 0)] };
  },
  // Wirbel: schwebender Kern, vier Klingen kreisen, Luftzug darunter
  wirbler: ({ k, w, art }) => {
    const a0 = 0.78 + (art === 'anlauf' ? -0.4 : art === 'angriff' ? 0.3 : w < 0 ? k * 0.25 : w * 0.39), R = art === 'angriff' ? 13 : art === 'anlauf' ? 9 : 11, y = -11, H = [];
    for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), q = 0.75; H.push({ p: [[c * 4 - s * 3, y + (s * 4 + c * 3) * q], [c * R, y + s * R * q], [c * (R - 2) + s * 4, y + (s * (R - 2) - c * 4) * q], [c * 4 + s * 3, y + (s * 4 - c * 3) * q]], ton: i % 2 ? 1 : 3 }); }
    return { hinten: [[-4 + k, -2, 4 + k, -2, 1, 1], [-2 - k, 0, 2 - k, 0, 1, 1], ...H], teile: [[0, y, 5, 5, 2]], vorn: [], auge: [2, y - 1] };
  },
};
// Haltung je Bild: Streckung x und y, Versatz nach vorn, Neigung
const HALTUNG = { ruhe: [1, 1, 0, 0], lauf: [1, 1, 0, 0], anlauf: [1.06, 0.86, -2, 0.12], angriff: [1.1, 0.96, 2, -0.12], treffer: [0.92, 0.94, -2, 0.22], erschoepft: [1.08, 0.8, 0, 0] };

/** Bilder eines Wesens: bild(art, nummer) liefert { cv, ox, oy }. Anker: Fußpunkt (Mitte unten). */
export function creatureFrames(c) {
  const P = ELEMENT_FARBE[c.element], H = HUELLE[c.huelle] || HUELLE.schleim;
  const scale = c.boss ? 3 : 1, W = 46 * scale, Hh = 32 * scale, ax = W / 2, ay = Hh - 4 * scale;
  const make = (mode, n) => {
    const cv = canvas(W, Hh), x = cv.getContext('2d'), { p, shadow } = pen(x);
    shadow(ax - 9 * scale, ay - 2 * scale, 18 * scale, 5 * scale);
    const g = FORM[c.form]({ k: mode === 'ruhe' ? n : 0, w: mode === 'lauf' ? n : -1, art: mode }), [hx, hy, hv, hn] = HALTUNG[mode];
    const X = (a, b) => a * hx + hv + b * hn, Y = (b) => b * hy, parts = g.teile.map(([a, b, r, q, t]) => [Math.round(X(a, b)), Math.round(Y(b)), r, Math.max(1, Math.round(q * hy)), t]);
    const voll = new Uint8Array(W * Hh); // schon bemalte Pixel: Wo ein Teil ein anderes überdeckt, trennt eine dunkle Kante
    const setz = (col, a, b) => { p(col, a, b); if (a >= 0 && b >= 0 && a < W && b < Hh) voll[b * W + a] = 1; };
    const linie = ([a, b, a2, b2, ton, d]) => {
      const x1 = ax + X(a, b) * scale, y1 = ay + Y(b) * scale, x2 = ax + X(a2, b2) * scale, y2 = ay + Y(b2) * scale, l = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1))), r = d * scale;
      for (let s = 0; s <= l; s++) { const z = Math.max(1, Math.round(r * (d > 1 ? 1 - 0.5 * s / l : 1))), u = Math.round(x1 + (x2 - x1) * s / l - (z - 1) / 2), v = Math.round(y1 + (y2 - y1) * s / l - (z - 1) / 2); for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) setz(pal[i === 0 && z > 1 ? Math.min(4, ton + 1) : ton], u + i, v + j); }
    };
    const flaeche = ({ p: P0, ton }) => {
      const Q = P0.map(([a, b]) => [ax + X(a, b) * scale, ay + Y(b) * scale]), x0 = Math.floor(Math.min(...Q.map((q) => q[0]))), x1 = Math.ceil(Math.max(...Q.map((q) => q[0]))), y0 = Math.floor(Math.min(...Q.map((q) => q[1]))), y1 = Math.ceil(Math.max(...Q.map((q) => q[1])));
      for (let v = y0; v <= y1; v++) for (let u = x0; u <= x1; u++) {
        let drin = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > v + 0.5) !== (Q[j][1] > v + 0.5) && u + 0.5 < (Q[j][0] - Q[i][0]) * (v + 0.5 - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) drin = !drin;
        if (drin) setz(pal[Math.max(0, Math.min(4, ton + (v - y0 < (y1 - y0) * 0.35 ? 1 : 0)))], u, v);
      }
    };
    const strich = (q) => (Array.isArray(q) ? linie(q) : flaeche(q));
    const pal = mode === 'erschoepft' ? ['#2a2238', '#4a4060', '#6a6080', '#8a80a0', '#c0b8d0'] : c.story === 'sammlerin' ? ['#1a1028', '#3a2458', '#6a4a90', '#a080c8', '#e8dcff'] : c.story ? ['#1e1a22', '#4a4650', '#7a7680', '#aaa6b0', '#ece8f2'] : P;
    if (c.boss) { // Bosse tragen Seelensplitter auf dem Rücken. Hinter dem Leib gezeichnet, erschöpft erloschen.
      const [bx, by, brx, bry] = parts.reduce((b, q) => (q[2] * q[3] > b[2] * b[3] ? q : b)), S = mode === 'erschoepft' ? ['#3a3450', '#5a5474', '#8a84a4'] : ['#3a2470', '#9060e0', '#e8d0ff'];
      for (let q = 0; q < 5; q++) {
        const u = (q - 2) / 2, fx = ax + (bx + u * brx * 0.85) * scale, fy = ay + (by - bry * Math.sqrt(1 - u * u * 0.7)) * scale + 4, l = 13 + (q % 2 ? 0 : 6) + Math.floor(hash(c.seed % 89, q) * 5);
        for (let s = 0; s < l; s++) { const w = s < l * 0.4 ? 3 : Math.max(0, Math.round(3 * (l - s) / (l * 0.6))); for (let i = -w; i <= w; i++) p(S[i < 0 ? 2 : i < 2 ? 1 : 0], fx + u * s * 0.7 + i, fy - s); }
      }
    }
    for (const q of g.hinten) strich(q);
    for (const [cx, cy, rx, ry, tone] of parts) {
      const vorher = voll.slice();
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
        t = Math.max(1, Math.min(4, t));
        const u = ax + cx * scale + ii, v = ay + cy * scale + jj;
        if (d > (scale > 1 ? 0.9 : 0.78) && vorher[v * W + u]) t = 0;
        setz(pal[t], u, v);
      }
    }
    for (const q of g.vorn) strich(q);
    // Wald-Hüllen bekommen sichtbare Teile: Blätter, Hut, Fellspitzen oder Rindenrillen
    if (mode !== 'erschoepft') {
      const top = parts.at(-1), haupt = parts.filter((q) => q[2] * q[3] >= 9);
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
        for (const q of haupt) { P2(q[0] - q[2] - 1, q[1], pal[1]); P2(q[0] + q[2] + 1, q[1] - 1, pal[1]); }
      } else if (c.huelle === 'glas') { // Kanten wie Scherben, helle Lichtpunkte
        for (const q of haupt) { P2(q[0] - 1, q[1] - q[3], '#f4fbff'); P2(q[0] + q[2] - 2, q[1] - 1, '#d8f0ff'); P2(q[0] - q[2] + 1, q[1] + 1, pal[4]); }
        for (let i = -trx; i <= trx; i += 3) P2(tx + i, ty - tr - 1 - (Math.abs(i) % 2), '#c8e4f4');
      } else if (c.huelle === 'schlick') { // Tropfen am Rand, dunkle Nässe
        for (const q of haupt) { P2(q[0] - q[2] + 1, q[1] + q[3] + 1, '#2a3024'); P2(q[0] + q[2] - 1, q[1] + q[3], '#2a3024'); P2(q[0] + 2, q[1] + q[3] + 2, '#3a4434'); }
        P2(tx - 2, ty - tr + 1, '#a8b898');
      } else if (c.huelle === 'irrlicht') { // Lichtkern und Funken darum
        P2(tx, ty - 1, '#fffbe0'); P2(tx - 1, ty - 1, '#e8fff8'); P2(tx, ty - 2, '#e8fff8');
        for (const [i, j] of [[-trx - 2, -2], [trx + 2, -1], [-1, -tr - 3], [2, tr + 1]]) P2(tx + i, ty + j, '#c8fff0');
      } else if (c.huelle === 'schuppe') { // Schuppenmuster in Reihen
        for (const q of haupt) for (let j = -q[3] + 1; j < q[3]; j += 2) for (let i = -q[2] + 1 + (j & 2 ? 1 : 0); i < q[2]; i += 3) if ((i * i) / (q[2] * q[2]) + (j * j) / (q[3] * q[3]) < 0.75) P2(q[0] + i, q[1] + j, pal[3]);
      } else if (c.huelle === 'rinde') {
        for (const q of haupt) for (let i = -q[2] + 2; i < q[2]; i += 3) for (let j = -q[3] + 1; j < q[3]; j++) if ((i * i) / (q[2] * q[2]) + (j * j) / (q[3] * q[3]) < 0.7) P2(q[0] + i, q[1] + j, j % 3 === 0 ? '#4f7a3a' : pal[0]);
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
    // Augen: zwei helle Punkte mit dunkler Fassung, das hintere kleiner. Getroffen zusammengekniffen.
    const ex = Math.round(X(...g.auge)), ey = Math.round(Y(g.auge[1])), kn = (col, i, j) => { for (let s1 = 0; s1 < scale; s1++) for (let s2 = 0; s2 < scale; s2++) p(col, ax + i * scale + s1, ay + j * scale + s2); };
    const eye = mode === 'anlauf' || mode === 'angriff' ? '#ffffff' : mode === 'erschoepft' ? '#7cf0d8' : '#fff6c0';
    if (mode === 'treffer') { kn('#120c1c', ex - 3, ey); kn('#120c1c', ex, ey); kn('#120c1c', ex + 1, ey); kn('#120c1c', ex, ey - 1); }
    else for (const dx of [-3, 0]) { kn('#120c1c', ex + dx, ey + 1); kn('#120c1c', ex + dx + 1, ey); kn(eye, ex + dx, ey); kn(mode === 'erschoepft' ? '#120c1c' : eye, ex + dx, ey - 1); }
    if (mode === 'angriff') { kn('#120c1c', ex - 1, ey + 2); kn('#120c1c', ex, ey + 2); kn('#fff6e8', ex + 1, ey + 2); }
    if (c.selten) { p('#ffe08a', ax, ay - 22 * scale); p('#ffe08a', ax - 1, ay - 21 * scale); p('#ffe08a', ax + 1, ay - 21 * scale); }
    return { cv, ox: ax, oy: ay };
  };
  const da = new Map();
  return { bild(art, n = 0) { const id = art + n; if (!da.has(id)) da.set(id, make(art, n)); return da.get(id); } };
}
