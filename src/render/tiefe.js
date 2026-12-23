// Tiefe hinter dem Gildenriss: ferne Felswände, zerbrochene Bögen, Nebelbänke und treibende Scherben.
// Der Boden schwebt darüber. Die Ebenen bewegen sich langsamer als die Karte, so entsteht Raum.
import { canvas, hash, bayer } from '../art/noise.js';

const N = 384; // Größe der kachelbaren Ebenen
const FARBEN = {
  riss: { grund: '#0d0920', fern: ['#1a1238', '#261a4e', '#382668'], nah: ['#120c28', '#2c2058', '#5a4490'], ader: '#3a9c98', nebel: '#5a48a8', scherbe: ['#7cf0d8', '#c8a0f0'] },
  gewoelbe: { grund: '#140a16', fern: ['#2a1426', '#3c1c30', '#56283a'], nah: ['#1c0e1c', '#46223a', '#8a4848'], ader: '#d06a40', nebel: '#8a4050', scherbe: ['#ffb070', '#e080a0'] },
  kanal: { grund: '#081412', fern: ['#102a28', '#183a36', '#22524a'], nah: ['#0c1c1c', '#1e4640', '#3e8070'], ader: '#6ad0a0', nebel: '#2a7a6a', scherbe: ['#9af0c8', '#7cc8f0'] },
  grund: { grund: '#10061c', fern: ['#220e38', '#34164e', '#4c226a'], nah: ['#180a28', '#3c1c5c', '#7a4aa8'], ader: '#c070f0', nebel: '#7038a0', scherbe: ['#e0a0ff', '#7cf0d8'] },
};

/** Ferne Wand: unregelmäßige Felssäulen mit Schichten, Licht von links, wenige Adern. */
function fern(F) {
  const c = canvas(N, N), x = c.getContext('2d');
  x.fillStyle = F.grund; x.fillRect(0, 0, N, N);
  for (let i = 0, n = 0; i < N; n++) {
    const b = Math.min(N - i, 18 + Math.floor(hash(n, 3) * 22)), oben = Math.floor(hash(n, 5) * N), h = Math.floor(N * (0.45 + hash(n, 7) * 0.35));
    for (let j = 0; j < h; j++) {
      const y = (oben + j) % N, rand = Math.min(j, h - j), ein = rand < 26 ? Math.round((26 - rand) / 26 * b * 0.4 + hash(n, j >> 2) * 3) : Math.round(hash(n * 7, j >> 3) * 2);
      const w = b - ein * 2 - 3; if (w <= 0) continue;
      const schicht = hash(n + 31, Math.floor(j / 9)) > 0.6;
      x.fillStyle = F.fern[schicht ? 1 : 0]; x.fillRect(i + ein, y, w, 1);
      x.fillStyle = F.fern[2]; x.fillRect(i + ein, y, schicht ? 3 : 2, 1);
      if (j % 9 === 0) { x.fillStyle = F.grund; x.fillRect(i + ein + 3, y, w - 4, 1); }
    }
    if (n % 2 === 0) { x.fillStyle = F.ader; let ax = i + (b >> 1), ay = oben + Math.floor(h * 0.3); for (let k = 0; k < 26; k++) { x.fillRect(ax, ay % N, 1, 1 + (k % 5 === 0)); ay++; ax += Math.floor(hash(n, k) * 3) - 1; } }
    i += b;
  }
  return c;
}

/** Nahe Ebene: schwebende Felsen mit Resten von Bögen. */
function nah(F) {
  const c = canvas(N, N), x = c.getContext('2d');
  const r = (f, a, b, w, h) => { x.fillStyle = f; for (const dx of [0, -N, N]) x.fillRect(a + dx, b, w, h); };
  for (let n = 0; n < 9; n++) {
    const cx = Math.floor(((n % 3) + 0.2 + hash(n, 11) * 0.6) * N / 3), cy = Math.floor((Math.floor(n / 3) + 0.35 + hash(n, 13) * 0.35) * N / 3), b = 14 + Math.floor(hash(n, 17) * 22), tief = 16 + Math.floor(hash(n, 19) * 18);
    for (let j = 0; j < tief; j++) { // nach unten spitz
      const w = Math.round(b * (1 - (j / tief) ** 1.6) + hash(n, j) * 3); if (w <= 0) continue;
      r(F.nah[j < 3 ? 1 : 0], cx - w, cy + j, w * 2, 1); r(F.nah[1], cx - w, cy + j, 2, 1);
    }
    r(F.nah[2], cx - b, cy - 1, b * 2, 1);
    if (n % 3 !== 1) { // Bogenrest: zwei Pfeiler, gebrochener Sturz
      const p = Math.round(b * 0.55), h = 18 + Math.floor(hash(n, 23) * 14);
      for (const s of [-1, 1]) { const hh = s > 0 ? h : Math.round(h * 0.7); r(F.nah[1], cx + s * p - 3, cy - hh, 6, hh); r(F.nah[2], cx + s * p - 3, cy - hh, 1, hh); r(F.nah[2], cx + s * p - 4, cy - hh, 8, 1); }
      for (let i = 0; i <= p; i++) { const y = cy - h - Math.round(Math.sqrt(Math.max(0, 1 - (1 - i / p) ** 2)) * 5) + 4; r(F.nah[1], cx + p - i, y - 4, 1, 5); r(F.nah[2], cx + p - i, y - 5, 1, 1); }
    }
  }
  return c;
}

/** Eine Nebelbank mit gerastertem Rand. */
function bank(F) {
  const w = 220, h = 34, c = canvas(w, h), x = c.getContext('2d'); x.fillStyle = F.nebel;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const d = ((i - w / 2) / (w / 2)) ** 2 + ((j - h / 2 - Math.sin(i * 0.07) * 4) / (h / 2 - 4)) ** 2;
    if (1 - d > bayer(i, j) * 0.9 + 0.05) x.fillRect(i, j, 1, 1);
  }
  return c;
}

const speicher = new Map();
export function tiefeFuer(licht) {
  const F = FARBEN[licht] || FARBEN.riss;
  if (!speicher.has(F)) speicher.set(F, { F, fern: fern(F), nah: nah(F), bank: bank(F) });
  return speicher.get(F);
}

/** Zeichnet den Raum hinter der Karte. */
export function drawTiefe(x, T, cam, t, W, H) {
  const mod = (a, n) => ((Math.round(a) % n) + n) % n;
  const kacheln = (bild, f, dy = 0) => {
    const ox = -mod(cam.x * f, N), oy = -mod(cam.y * f + dy, N);
    for (let j = oy; j < H; j += N) for (let i = ox; i < W; i += N) x.drawImage(bild, i, j);
  };
  kacheln(T.fern, 0.2);
  x.globalAlpha = 0.16;
  for (let k = 0; k < 4; k++) x.drawImage(T.bank, mod(k * 190 + t * (4 + k) - cam.x * 0.3, W + 220) - 220, mod(k * 83 - cam.y * 0.3, H + 34) - 34);
  x.globalAlpha = 1;
  kacheln(T.nah, 0.45, Math.sin(t * 0.4) * 2);
  x.globalAlpha = 0.13;
  for (let k = 0; k < 3; k++) x.drawImage(T.bank, mod(k * 260 - t * (6 + k * 2) - cam.x * 0.6, W + 220) - 220, mod(k * 110 + 40 - cam.y * 0.6, H + 34) - 34);
  x.globalAlpha = 1;
  for (let k = 0; k < 34; k++) { // Scherben treiben nach oben und funkeln
    const f = 0.35 + (k % 4) * 0.12, px = mod(hash(k, 2) * 900 + Math.sin(t * 0.3 + k) * 6 - cam.x * f, W + 12) - 6, py = mod(hash(k, 4) * 700 - t * (3 + (k % 5)) - cam.y * f, H + 12) - 6;
    const g = k % 9 === 0 ? 3 : k % 3 === 0 ? 2 : 1, hell = Math.sin(t * 1.7 + k * 2.1) > 0.4;
    x.fillStyle = T.F.scherbe[k & 1]; x.globalAlpha = hell ? 0.95 : 0.5;
    for (let j = -g; j <= g; j++) { const w = g - Math.abs(j); x.fillRect(px - (w >> 1), py + j, Math.max(1, w), 1); }
    if (g > 1 && hell) { x.fillStyle = '#ffffff'; x.fillRect(px, py - 1, 1, 1); }
  }
  x.globalAlpha = 1;
}
