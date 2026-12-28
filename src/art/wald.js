// Der Hollerwald im Riss. Drei Abschnitte mit eigenen Farben, Bäumen, Pflanzen und eigenem Licht:
// Waldrand (Ebene 1 bis 5), Dickicht (6 bis 10), Waldherz (11 bis 15). Alles hier ist nur Bild, nichts davon stößt an.
import { hash, noise, bayer, canvas, pen, rgb } from './noise.js';
import { WALDWAND } from '../world/tiles.js';

const R = (a) => a.map(rgb);
const ART = {
  waldrand: {
    boden: R(['#1c3a2a', '#26492f', '#325a36', '#43703e', '#5a8648']), erde: R(['#3a3122', '#4c3f2a', '#5e4e33']), laub: R(['#8a6a34', '#a5843e', '#6a4c26']),
    krone: R(['#0c1c16', '#17382a', '#285438', '#3f7640', '#689a48', '#98bc58']), anders: R(['#0c1c16', '#2e3a1c', '#54602a', '#7c8436', '#a8a448', '#ccc468']), stamm: R(['#0e1410', '#2c2418', '#4a3a26']), nebel: null,
    baum: ['#1d4433', '#2c6238', '#448040', '#649c4a', '#9cc060'],
  },
  dickicht: {
    boden: R(['#10282a', '#173534', '#1f443e', '#2a5548', '#386854']), erde: R(['#1e2624', '#29322c', '#343e34']), laub: R(['#3e5238', '#4c6440', '#2e3e2c']),
    krone: R(['#07141a', '#0e2a2e', '#174040', '#225a50', '#38786a', '#5a9a80']), anders: R(['#07141a', '#123424', '#1e4e30', '#2e6c3c', '#4a8a4a', '#6aa65a']), stamm: R(['#060e12', '#1a2222', '#2c3630']), nebel: [44, 84, 88],
    baum: ['#0e2a2e', '#174440', '#226050', '#338064', '#58a080'],
  },
  waldherz: {
    boden: R(['#1c1a30', '#26233e', '#312c4a', '#3e3758', '#4e4568']), erde: R(['#221826', '#2e2032', '#3a2a3e']), laub: R(['#6a3a5a', '#84486a', '#4a2a48']),
    krone: R(['#0e0a1c', '#221a38', '#362852', '#50386e', '#74508e', '#a078b0']), anders: R(['#0e0a1c', '#301a34', '#4c284a', '#6e3a5e', '#965272', '#bc7a8c']), stamm: R(['#0a0714', '#201828', '#362a3e']), nebel: [82, 62, 124],
    baum: ['#221a38', '#3a2a58', '#553c78', '#78569a', '#b088c0'],
  },
};
export const abschnitt = (licht) => (ART[licht] ? licht : licht === 'grund' ? 'waldherz' : 'waldrand');

/**
 * Liefert (px, py) → Farbe: Boden, Rand aus Stämmen oder Kronendach. field: Anteil einer Kachelart an einem Ort (terrain.js).
 * Der größte Teil der Karte ist Kronendach. Kachel-Lage und Kronen stehen darum nur einmal fest, das spart Ladezeit.
 */
export function waldMaler(map, field) {
  const A = ART[abschnitt(map.light)], wand = (i, j) => i < 0 || j < 0 || i >= map.w || j >= map.h || map.tiles[j * map.w + i] === WALDWAND;
  const tief = new Uint8Array(map.w * map.h); // 1: ringsum Wald, 2: auch zwei Kacheln weiter
  for (let j = 0; j < map.h; j++) for (let i = 0; i < map.w; i++) { let r = 0; for (const q of [1, 2]) { let voll = true; for (let v = -q; v <= q && voll; v++) for (let u = -q; u <= q && voll; u++) voll = wand(i + u, j + v); if (!voll) break; r = q; } tief[j * map.w + i] = r; }
  const zellen = new Map();
  const krone = (g, i, j) => {
    const id = (i + 8) * 4096 + (j + 8) * 2 + (g > 11 ? 1 : 0); let k = zellen.get(id);
    if (!k) { const x = i * g + hash(i, j) * g * 0.8, y = j * g + hash(j, i + 7) * g * 0.8; zellen.set(id, k = [x, y, g * (0.64 + hash(i, j + 3) * 0.28), noise(x, y, 60) > 0.6 ? 1 : 0]); }
    return k;
  };
  const lage = (x, y) => tief[Math.max(0, Math.min(map.h - 1, Math.floor(y / 16))) * map.w + Math.max(0, Math.min(map.w - 1, Math.floor(x / 16)))];
  return (px, py) => {
    const innen = lage(px, py), n = (noise(px, py, 9) - 0.5) * 0.36 + (hash(px, py) - 0.5) * 0.05, fw = innen ? 1 : field(px, py, WALDWAND) + n;
    if (fw > 0.42) {
      // Unter dem Kronendach stehen Stämme im Dunkeln. Man sieht sie dort, wo der Boden direkt darunter beginnt.
      const unten = innen ? 1 : field(px, py + 11, WALDWAND) + n;
      if (unten < 0.42 && fw < 0.95) {
        const s = px + Math.floor(noise(px, 3, 23) * 9), z = s % 9, breit = 2 + Math.floor(hash(Math.floor(s / 9), 5) * 3);
        return z < breit ? A.stamm[z === 0 ? 2 : 1] : A.stamm[0];
      }
      // Kronen in zwei Größen, je ein Kreis mit Licht von links oben. Gruppen einer zweiten Baumart brechen die Fläche auf.
      let front = -1e9, tone = 0, art = 0; const korn = hash(px >> 1, py >> 1) - 0.5;
      const g = noise(px + 300, py, 90) > 0.56 ? 16 : 11, gx = Math.floor(px / g), gy = Math.floor(py / g);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const [cx, cy, rad, a] = krone(g, gx + i, gy + j);
        if (cy <= front) continue; // die vordere Krone (weiter unten) liegt oben
        const dx = px - cx, dy = py - cy, d = Math.sqrt(dx * dx + dy * dy) / rad + korn * 0.06;
        if (d >= 1) continue;
        front = cy; art = a;
        const lit = (-dx - dy) / rad + korn * 0.35;
        tone = d > 0.86 ? 1 : lit > 0.8 ? 4 : lit > 0.25 ? 3 : lit > -0.45 ? 2 : 1;
      }
      // Weit weg von der Lichtung wird das Dach dunkel. So führt das Bild den Blick auf den Weg.
      if (tone > 0 && innen && lage(px + n * 60, py - n * 60) === 2) { if (bayer(px, py) < 0.75) tone--; if (tone > 1 && noise(px, py, 40) > 0.5) tone--; }
      if (tone >= 4 && hash(px * 3, py * 5) > 0.9) tone = 5;
      return (art ? A.anders : A.krone)[tone];
    }
    const shade = fw > 0.3 ? 2 : fw > 0.2 ? 1 : 0, b = bayer(px, py), h = hash(px, py);
    // Trampelpfade aus Erde, Laub sammelt sich in Flecken
    const e = noise(px + 90, py + 20, 34) * 0.7 + noise(px, py, 8) * 0.3;
    if (e > 0.62 + (b - 0.5) * 0.05 && fw < 0.25) { const k = e > 0.7 ? 2 : e > 0.645 ? 1 : 0; return h > 0.97 ? A.erde[0] : A.erde[Math.max(0, k - (shade ? 1 : 0))]; }
    if (noise(px + 200, py + 70, 26) > 0.6 && hash(px >> 1, py) > 0.86 && shade < 2) return A.laub[Math.floor(hash(py, px >> 1) * 3)];
    const v = noise(px, py, 18) * 0.6 + noise(px + 40, py, 5) * 0.25 + b * 0.2;
    let k = v < 0.42 ? 1 : v < 0.6 ? 2 : v < 0.78 ? 3 : 4;
    k = Math.max(0, k - shade);
    if (A.nebel && shade === 0 && noise(px * 0.7, py * 0.7, 13) > 0.8 && b < 0.3) return A.nebel;
    return A.boden[k];
  };
}

/** Kleine Pflanzen auf dem Boden. Gedämpfte Farben: Wesen und Ankündigungen bleiben das Hellste. */
export function waldSchmuck(map, x, field) {
  const { p } = pen(x), wo = abschnitt(map.light), A = ART[wo], hex = (c) => `rgb(${c.join()})`, B = A.boden.map(hex), n = Math.floor(map.pw * map.ph / 170);
  const farn = (a, b, c1, c2, g) => { for (const s of [-1, 1]) for (let i = 0; i < g; i++) { const y = b - Math.round(Math.sin(i / g * 2.4) * g * 0.7); p(c1, a + s * i, y); if (i % 2) { p(c2, a + s * i, y - 1); p(c1, a + s * i, y + 1); } } for (let i = 0; i < g; i++) p(i % 2 ? c2 : c1, a, b - i); };
  for (let q = 0; q < n; q++) {
    const a = Math.floor(hash(q, 1) * map.pw), b = Math.floor(hash(q, 2) * map.ph), fw = field(a, b, WALDWAND), z = hash(q, 3), rand = fw > 0.08;
    if (fw > 0.36) continue;
    if (wo === 'waldrand') {
      if (rand && z < 0.4) farn(a, b, '#3c6a34', '#5e8c44', 4 + (q % 3));
      else if (z < 0.62) { p(B[1], a, b + 1); p(B[4], a, b); p('#749c50', a + 1, b - 1); p(B[4], a + 2, b); p('#749c50', a + 1, b - 2); }
      else if (z < 0.7) for (let i = 0; i < 4; i++) { const u = a + Math.floor(hash(q, i + 5) * 9), v = b + Math.floor(hash(i + 5, q) * 6); p('#2c5232', u, v + 1); p(['#b8b0c8', '#c0a860', '#a87890'][q % 3], u, v); }
    } else if (wo === 'dickicht') {
      if (z < (rand ? 0.6 : 0.16)) farn(a, b, '#235048', '#38705a', 5 + (q % 4));
      else if (rand && z < 0.75) { for (let i = 0; i < 14; i++) { const v = b + Math.round(Math.sin(i * 0.5 + q) * 2); p('#2e3a30', a + i, v); p('#141f20', a + i, v + 1); if (i % 4 === 0) p('#3e5240', a + i, v - 1); } }
      else if (z > 0.95) { for (let i = -2; i <= 2; i++) p('#5a6e60', a + i, b); for (let i = -1; i <= 1; i++) p('#7a8e78', a + i, b - 1); p('#8a9078', a, b + 1); p('#8a9078', a, b + 2); }
    } else {
      if (rand && z < 0.35) { const h = 5 + (q % 4); for (let i = 0; i < h; i++) { const o = Math.round(Math.sin(i * 0.6 + q) * 1.5); p('#54406c', a + o, b - i); if (i % 3 === 1) { p('#7a5a90', a + o + 1, b - i); p('#7a5a90', a + o - 1, b - i - 1); } } }
      else if (z < 0.47) { const c = ['#4a9a98', '#8a6ab8'][q % 2]; p('#8a80a0', a, b); p('#8a80a0', a, b - 1); p(c, a - 1, b - 2); p(c, a, b - 2); p(c, a + 1, b - 2); p(q % 2 ? '#b89ae0' : '#80c8c0', a, b - 3); }
      else if (rand && z < 0.62) { for (let i = 0; i < 18; i++) { const v = b + Math.round(Math.sin(i * 0.4 + q) * 3); p('#2c2036', a + i, v); p('#46345a', a + i, v - 1); if (i % 7 === 3) p('#8058b0', a + i, v); } }
    }
  }
}

const machen = (w, h, ax, ay, fn) => { const cv = canvas(w, h); fn(pen(cv.getContext('2d')), ax, ay); return { cv, ox: ax, oy: ay }; };
/** Baum je Abschnitt: Laubbaum und Birke, Tanne, knorriger Seelenbaum. */
export function waldBaum(o, licht) {
  const wo = abschnitt(licht), P = ART[wo].baum, s = o.groesse === 2 ? 1.25 : 1, z = hash(o.x, o.y + 3), H = Math.ceil(66 * s), W = Math.ceil(30 * s);
  const wolke = ({ p }, a, b, blobs) => {
    for (let L = 0; L < 5; L++) for (const [ox, oy, r] of blobs) {
      const q = r * s - L * 1.6; if (q <= 0) continue;
      for (let j = -Math.floor(q); j <= q; j++) for (let i = -Math.floor(q); i <= q; i++) {
        if (i * i + j * j > q * q) continue;
        if (L > 0 && (-i - j) / (q * 1.6) + hash(o.x + ox + i, o.y + oy + j) * 0.5 < 0.35 + L * 0.08) continue;
        if (L >= 3 && (i > 1 || j > 1)) continue;
        p(P[L], a + Math.round(ox * s) + i, b + Math.round(oy * s) + j);
      }
    }
  };
  return machen(W * 2, H + 8, W, H, (S, a, b) => {
    const { f, p, shadow } = S; shadow(a - 10 * s + 5, b - 3, 26 * s, 8);
    if (wo === 'dickicht' && z < 0.65) { // Tanne: Stufen von unten nach oben
      f('#1c1814', a - 2, b - 9, 4, 9); f('#3a3026', a - 2, b - 9, 1, 9);
      for (let e = 0; e < 5; e++) { const y0 = b - 6 - e * 10 * s, br = (17 - e * 3) * s, h = 15 * s; for (let j = 0; j < h; j++) { const w = Math.round(br * (1 - j / h) + ((j + e) % 3 === 0 ? 1 : 0)); for (let i = -w; i <= w; i++) { const u = i / (w + 1); p(P[j < 2 ? 0 : u < -0.35 && hash(o.x + i, j + e * 9) > 0.35 ? 3 : u < 0.2 ? (hash(i, j + o.y) > 0.75 ? 2 : 1) : 0], a + i, y0 - j); } if (j % 4 === 0 && w > 2) p(P[4], a - w + 1, y0 - j); } }
    } else if (wo === 'waldherz' && z < 0.55) { // knorrig, fast kahl, mit glimmenden Knospen
      const ast = (x1, y1, w, l, d) => { for (let i = 0; i < l; i++) { const u = x1 + Math.cos(w) * i + Math.sin(i * 0.5 + o.x) * 0.8, v = y1 - Math.sin(w) * i; f('#1a1226', u, v, d, d); f('#4a3a5c', u, v, 1, d); } const X = x1 + Math.cos(w) * l, Y = y1 - Math.sin(w) * l; if (d > 1) { ast(X, Y, w + 0.55, l * 0.62, d - 1); ast(X, Y, w - 0.5, l * 0.66, d - 1); } else { p('#c090e8', X, Y); p('#8a5ac0', X + 1, Y); p('#8a5ac0', X, Y + 1); } };
      ast(a - 2, b - 1, 1.6, 20 * s, 4); f('#1a1226', a - 6, b - 2, 11, 2); f('#4a3a5c', a - 5, b - 2, 3, 1);
    } else if (wo === 'waldrand' && z < 0.4) { // Birke: heller Stamm, schmale Krone
      f('#b8b4a4', a - 2, b - 30 * s, 4, 30 * s); f('#e0dcc8', a - 2, b - 30 * s, 1, 30 * s); f('#8a8678', a + 1, b - 30 * s, 1, 30 * s);
      for (let i = 0; i < 9; i++) f('#3a3630', a - 2 + (i % 2) * 2, b - 3 - i * 3.4 * s, 2, 1);
      wolke(S, a, b, [[0, -32, 9], [-6, -27, 7], [6, -26, 7], [-2, -42, 8], [3, -50, 5]]);
      for (let i = 0; i < 12; i++) p('#c8d870', a + Math.floor(hash(o.x, i) * 18 - 9), b - Math.floor((24 + hash(o.y, i) * 28) * s));
    } else {
      f('#2a2018', a - 3, b - 16, 6, 16); f(wo === 'waldherz' ? '#4a3a5c' : '#5e4630', a - 3, b - 16, 2, 16); f('#2a2018', a - 5, b - 2, 10, 2);
      wolke(S, a, b, [[0, -30, 13], [-10, -23, 10], [10, -22, 10], [-4, -40, 10], [6, -37, 9]]);
    }
  });
}
/** Busch in den Farben des Abschnitts. */
export function waldBusch(o, licht) {
  const wo = abschnitt(licht), P = ART[wo].baum;
  return machen(30, 22, 15, 18, ({ p, shadow }, a, b) => {
    shadow(a - 9, b - 2, 20, 5);
    for (let L = 0; L < 4; L++) for (const [ox, oy, r] of [[-4, -5, 6], [4, -5, 6], [0, -8, 6]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= (r - L) ** 2 && (!L || (-i - j) / 9 + hash(o.x + i, o.y + j + ox) * 0.6 > 0.3 + L * 0.12)) p(P[L], a + ox + i, b + oy + j);
    const c = { waldrand: '#b85a50', dickicht: '#7a9aa8', waldherz: '#c090e8' }[wo]; for (let i = 0; i < 5; i++) if (hash(o.x + i, o.y) > 0.4) p(c, a - 7 + Math.floor(hash(i, o.x) * 14), b - 4 - Math.floor(hash(o.y, i) * 8));
  });
}

const strahl = new Map();
/** Lichtstrahl als gerastertes Bild, einmal gezeichnet. */
function strahlBild(w, h) {
  const id = w * 1000 + h; if (strahl.has(id)) return strahl.get(id);
  const cv = canvas(w + h, h), x = cv.getContext('2d'); x.fillStyle = '#ffe9a8';
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = 1 - Math.abs(i / w * 2 - 1), k = u * (1 - j / h) * 1.2; if (k > bayer(i, j)) x.fillRect(i + Math.floor((h - j) * 0.5), j, 1, 1); }
  strahl.set(id, cv); return cv;
}
/** Licht je Abschnitt: Strahlen am Waldrand, Glühkäfer im Dickicht, steigende Sporen im Waldherz. */
export function waldLicht(x, licht, cam, t, W, H) {
  const wo = abschnitt(licht); x.save(); x.globalCompositeOperation = 'lighter';
  if (wo === 'waldrand') {
    for (let i = 0; i < 5; i++) { const w = 16 + (i * 7) % 18, B = strahlBild(w, 150), g = W + 160, u = (((i * 97 - cam.x * 0.9) % g) + g) % g - 90; x.globalAlpha = 0.1 + 0.05 * Math.sin(t * 0.5 + i * 2); x.drawImage(B, Math.round(u), -10 - (i % 3) * 14); }
  } else {
    const G = wo === 'dickicht' ? ['#b8e870', '#e8ffb0'] : ['#a070e0', '#e0c0ff'];
    for (let i = 0; i < 22; i++) {
      const g = W + 20, h = H + 20, dx = wo === 'dickicht' ? Math.sin(t * 0.5 + i * 1.7) * 14 : Math.sin(t * 0.7 + i) * 4, dy = wo === 'dickicht' ? Math.cos(t * 0.4 + i * 2.3) * 9 : -t * (4 + i % 4);
      const u = Math.round((((hash(i, 5) * g + dx - cam.x) % g) + g) % g) - 10, v = Math.round((((hash(5, i) * h + dy - cam.y) % h) + h) % h) - 10, a = Math.max(0, Math.sin(t * 1.1 + i * 1.9));
      x.globalAlpha = a * 0.25; x.fillStyle = G[0]; x.fillRect(u - 1, v, 3, 1); x.fillRect(u, v - 1, 1, 3); x.globalAlpha = a * 0.8; x.fillStyle = G[1]; x.fillRect(u, v, 1, 1);
    }
  }
  x.restore();
}
