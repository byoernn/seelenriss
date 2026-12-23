// Titelbild: Hollerfurt bei Nacht, über der Stadt reißt der Himmel auf. Alles entsteht aus Pixeln, ohne Bilddatei.
import { bayer, canvas, hash, noise, pen, rgb } from './noise.js';
import { GLYPHEN } from './font.js';

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const HIMMEL = ['#07060f', '#120d26', '#22173f', '#3a2358', '#5a3368', '#8a4a6c'].map(rgb);

/** Schriftzug mit Riss: Die untere Hälfte ist versetzt, im Spalt leuchtet es. */
function schriftzug(s, k = 5) {
  const G = [...s].map((c) => { const r = GLYPHEN[c].split('|').slice(0, 7); return { r, w: Math.max(...r.map((q) => q.length)) }; });
  const W = G.reduce((a, g) => a + (g.w + 1) * k, 0) + 8, H = 7 * k + 8, c = canvas(W, H), x = c.getContext('2d');
  const an = new Uint8Array(W * H);
  let ox = 3;
  for (const g of G) {
    g.r.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) an[(3 + j * k + b) * W + ox + i * k + a] = 1; });
    ox += (g.w + 1) * k;
  }
  const at = (a, b) => (a >= 0 && b >= 0 && a < W && b < H ? an[b * W + a] : 0);
  // Ecken brechen: außen fehlt ein Pixel, innen füllt eine Schräge. So wirkt die Schrift geschnitten statt gestapelt.
  const roh = an.slice(), R = (a, b) => (a >= 0 && b >= 0 && a < W && b < H ? roh[b * W + a] : 0);
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
    const l = R(a - 1, b), r = R(a + 1, b), o = R(a, b - 1), u = R(a, b + 1);
    if (R(a, b)) { if ((!l && !o && !R(a - 1, b - 1)) || (!r && !u && !R(a + 1, b + 1)) || (!r && !o && !R(a + 1, b - 1)) || (!l && !u && !R(a - 1, b + 1))) an[b * W + a] = 0; } else if ((l || r) && (o || u)) an[b * W + a] = 1;
  }
  const riss = (a) => 3 + 4.1 * k + Math.round((noise(a, 3, 9) - 0.5) * 7 - (a / W - 0.5) * 9);
  const P = (col, a, b) => { x.fillStyle = col; x.fillRect(a, b, 1, 1); };
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
    const y = riss(a), unten = b > y, q = unten ? a - 1 : a, v = at(q, b);
    if (v) {
      if (Math.abs(b - y) < 1) { P('#c8fff0', a, b); continue; }
      if (Math.abs(b - y) < 2) { P('#5ad8c8', a, b); continue; }
      const t = (b - 3) / (7 * k) + (bayer(a, b) - 0.5) * 0.14;
      P(!at(q, b - 1) ? '#fffbe8' : !at(q, b + 1) || !at(q + 1, b) ? '#7a4a4a' : t < 0.3 ? '#f8e2b0' : t < 0.6 ? '#e8b878' : '#c08060', a, b);
    } else if (at(q - 1, b) || at(q + 1, b) || at(q, b - 1) || at(q, b + 1) || at(q - 1, b - 1) || at(q - 1, b - 2)) P('#0c0818', a, b);
  }
  return c;
}

/** Ein Haus mit steilem Dach, Fachwerk und Fenstern. l: 0 fern bis 2 nah. */
function haus(f, a, boden, w, h, l, n, fenster) {
  const wand = ['#2e2148', '#241a3a', '#1a122a'][l], licht = ['#46305e', '#3a2a54', '#2e2040'][l], dach = ['#3c2550', '#321c42', '#24132e'][l], kante = ['#8a5080', '#7a4474', '#6a3a68'][l];
  const o = boden - h, d = Math.round(w * (0.55 + hash(n, 5) * 0.35));
  f(wand, a, o, w, h);
  f(licht, a + w - 2, o, 1, h);
  if (l) { for (let i = 0; i < h; i += 13) f(licht, a, o + i, w, 1); for (let i = 5; i < w - 3; i += 9) f(licht, a + i, o, 1, h); }
  for (let j = 0; j < d; j++) { // Dach: Zeilen mit Ziegelmuster, die rechte Seite fängt das Licht des Risses
    const b = Math.round((w / 2 + 2) * (j + 1) / d), y = o - d + j;
    f(dach, a + w / 2 - b, y, b * 2, 1);
    if (j % 3 === 2) for (let i = (j % 2) * 2; i < b * 2; i += 4) f(licht, a + w / 2 - b + i, y, 1, 1);
    f(kante, a + w / 2 + b - 1, y, 1, 1);
  }
  if (hash(n, 9) > 0.5) { f(dach, a + w * 0.7, o - d * 0.75, 4, 8); f(kante, a + w * 0.7 + 3, o - d * 0.75, 1, 8); f(licht, a + w * 0.7 - 1, o - d * 0.75, 6, 1); }
  for (let y = o + 4; y < boden - 7; y += 13) for (let i = 7; i < w - 6; i += 9) if (hash(n * 31 + i, y) > 0.45) fenster.push([Math.round(a + i), Math.round(y), hash(i + n, y + 7)]);
}

const lage = (W) => ({ rx: Math.round(W * 0.69), ry: 6, rh: 150 });
/** Mitte und halbe Breite des Risses in Höhe j (0 bis rh). */
const spalt = (j, rh, L = 0) => {
  const t = j / rh;
  return [Math.round((noise(j, 7, 17) - 0.5) * 26 + (noise(j, 2, 5) - 0.5) * 7), Math.max(0, Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.7 * (9 + noise(j, 11, 8) * 7) + L)];
};

let fest = null;
function festesBild(W, H) {
  const c = canvas(W, H), x = c.getContext('2d'), { f, p } = pen(x), im = x.createImageData(W, H), { rx, ry, rh } = lage(W), horizont = H - 74;
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
    // Himmel mit Raster, heller um den Riss, Wolkenbänke mit angestrahlter Unterkante
    const d = Math.sqrt((a - rx) ** 2 + ((b - ry - rh * 0.5) * 0.75) ** 2), wolke = noise(a, b * 2.6, 46) * 0.6 + noise(a + 90, b * 3, 17) * 0.4;
    let v = b / horizont * 3.1 + Math.max(0, 1 - d / 210) * 2.4 + (bayer(a, b) - 0.5) * 0.9;
    if (wolke > 0.52) v += wolke > 0.56 ? -0.8 : 0.9 * Math.max(0.2, 1 - d / 260);
    v = Math.max(0, Math.min(4.99, v)); const i = Math.floor(v), q = HIMMEL[i], o = (b * W + a) * 4;
    im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  for (let i = 0; i < 90; i++) { const a = Math.floor(hash(i, 1) * W), b = Math.floor(hash(i, 2) * 110); if (Math.abs(a - rx) > 60) p(hash(i, 3) > 0.8 ? '#fff4d8' : '#8a7ab0', a, b); }
  // Ferne Berge
  for (let a = 0; a < W; a++) { const y = horizont - 14 - Math.round(noise(a, 5, 60) * 34 + noise(a, 9, 13) * 7); f('#2a1c46', a, y, 1, H - y); p(a > rx ? '#4a2c5e' : '#6a3c72', a, y); }
  const fenster = [];
  for (let l = 0; l < 3; l++) {
    const boden = horizont + 6 + l * 13;
    for (let a = -10 + l * 7, n = l * 100; a < W; n++) {
      const w = 20 + Math.floor(hash(n, 1) * 14) + l * 6, h = 16 + Math.floor(hash(n, 2) * 18) + l * 3;
      if (l < 2 || a < W * 0.2 || a > W * 0.56) haus(f, a, boden, w, h, l, n, fenster);
      a += w + 1 + Math.floor(hash(n, 3) * 6);
    }
    if (l === 0) { // Turm der Gilde mit spitzem Helm und Uhr
      const tx = Math.round(W * 0.56); f('#2a1e42', tx, horizont - 74, 20, 86); f('#5a3a6a', tx + 18, horizont - 74, 1, 86); f('#3c2a56', tx - 2, horizont - 76, 24, 3);
      for (let j = 0; j < 38; j++) { const b = Math.round(12 * (j + 1) / 38); f('#3c2550', tx + 10 - b, horizont - 114 + j, b * 2, 1); p('#a0608a', tx + 9 + b, horizont - 114 + j); }
      f('#f8d890', tx + 6, horizont - 68, 8, 8); f('#5a3a3a', tx + 9, horizont - 67, 1, 4); f('#5a3a3a', tx + 9, horizont - 64, 3, 1);
      for (let j = 0; j < 4; j++) fenster.push([tx + 5, horizont - 50 + j * 13, 0.9], [tx + 13, horizont - 50 + j * 13, 0.2]);
    }
  }
  // Fluss mit Ufermauer
  const fluss = horizont + 34; f('#120d22', 0, fluss - 2, W, 3); f('#54305e', 0, fluss - 2, W, 1);
  for (let b = fluss + 1; b < H; b++) for (let a = 0; a < W; a++) { const s = noise(a, b * 7, 15), d = Math.abs(a - rx - (hash(b, 4) - 0.5) * 8); p(d < 9 + (H - b) * 0.12 && s > 0.35 ? (s > 0.6 ? '#7ad8c8' : '#3c6a86') : s > 0.66 ? '#33264e' : s > 0.4 ? '#1c1532' : '#140f26', a, b); }
  // Vorn links: Felskante mit Gras und Hollerbusch, darauf steht der Riftmancer
  const kx = Math.round(W * 0.53);
  for (let a = 0; a < kx + 14; a++) {
    const y = H - 30 - Math.round(noise(a, 21, 40) * 8) + (a > kx ? (a - kx) * 2 : 0);
    f('#0d0916', a, y, 1, H - y); f('#1c1428', a, y + 2, 1, 3); p('#4a6a58', a, y); if (hash(a, 6) > 0.5) p('#2e4a42', a, y - 1); if (hash(a, 8) > 0.86) p('#6a8a68', a, y - 2);
    if (hash(a, 12) > 0.7) f('#241a34', a, y + 7 + hash(a, 2) * 12, 3, 1);
  }
  return { c, fenster, horizont, stand: [kx - 14, H - 31 - Math.round(noise(kx - 14, 21, 40) * 8) + 2] };
}

let schrift = null;
/** Zeichnet das Titelbild. held: Einzelbilder der Figur, Richtung 3 zeigt sie von hinten. */
export function drawTitel(x, t, W, H, held) {
  if (!fest || fest.c.width !== W || fest.c.height !== H) fest = festesBild(W, H);
  x.drawImage(fest.c, 0, 0);
  const { f, p } = pen(x), { rx, ry, rh } = lage(W), puls = Math.sin(t * 1.3) * 1.2;
  // Der Riss: außen violett, innen türkis, in der Mitte weiß
  for (const [breit, farbe] of [[7, 'rgba(120,70,170,.35)'], [4, 'rgba(110,90,200,.6)'], [1.5, '#3aa8b0'], [-1.5, '#8af0dc'], [-5, '#eafff6']]) {
    for (let j = 0; j < rh; j++) { const [m, b] = spalt(j, rh), q = Math.round(b + (breit > 0 ? breit * Math.min(1, b / 5) : breit) + (b > 4 ? puls : 0)); if (q > 0) f(farbe, rx + m - q, ry + j, q * 2, 1); }
  }
  for (let i = 0; i < 9; i++) { // Äste
    const j = 14 + i * 15, [m, b] = spalt(j, rh), r = i % 2 ? 1 : -1; let a = rx + m + r * b, y = ry + j;
    for (let k = 0; k < 9 + hash(i, 4) * 16; k++) { a += r * (1 + (hash(i, k) > 0.5)); y += hash(k, i) > 0.45 ? -1 : 1; f(k < 6 ? '#8af0dc' : '#6a5ab8', a, y, 2, 1); }
  }
  // Scherben und Funken steigen in den Riss
  for (let i = 0; i < 30; i++) {
    const z = (t * (0.03 + hash(i, 1) * 0.05) + hash(i, 2)) % 1, a = rx + Math.sin(i * 2.4 + t * 0.3) * (16 + 86 * (1 - z) * hash(i, 3)), b = fest.horizont - z * 130;
    if (i % 3) p(z > 0.7 ? '#eafff6' : '#8a7ad8', a, b);
    else { const s = 2 + Math.floor(hash(i, 5) * 3); for (let k = 0; k < s * 2; k++) { const q = s - Math.abs(k - s); f('#4a3a7a', a - q, b + k, q, 1); f('#a89af0', a, b + k, q, 1); } }
  }
  for (const [a, b, h] of fest.fenster) { const an = h > 0.15 || Math.sin(t * 0.7 + h * 90) > 0; if (an) { f('#6a3a2a', a - 1, b - 1, 5, 6); f(h > 0.6 ? '#ffd890' : '#e8a050', a, b, 3, 4); p('#8a4a30', a + 1, b + 2); } }
  // Riftmancer von hinten, im Licht des Risses
  const [sx, sy] = fest.stand, fr = held[3][0], wind = Math.floor(t * 3) % 2;
  x.imageSmoothingEnabled = false;
  x.drawImage(fr.cv, sx - fr.ox * 2, sy - fr.oy * 2, fr.cv.width * 2, fr.cv.height * 2);
  f('rgba(138,240,220,.45)', sx + 11, sy - 30, 1, 20 + wind);
  // Dunkler Verlauf links trägt Schrift und Knöpfe
  for (let i = 0; i < 24; i++) f('rgba(7,6,15,.055)', 0, 0, W * 0.5 * (1 - i / 24), H);
  schrift ||= schriftzug('SEELENRISS');
  x.drawImage(schrift, 17, 24 + Math.round(Math.sin(t * 0.8)));
}
