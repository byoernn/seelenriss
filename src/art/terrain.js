// Boden einer Karte als ein Bild. Weiche Übergänge wie im Doppelraster:
// Jedes Pixel mischt die 4 nächsten Kachel-Mitten, Rauschen macht die Kanten unregelmäßig.
import { T, GRAS, ERDE, PFLASTER, WASSER, DIELEN, WAND } from '../world/tiles.js';
import { hash, noise, bayer, canvas, pen } from './noise.js';
import * as P from './palette.js';

export function renderGround(map) {
  const W = map.pw, H = map.ph, cv = canvas(W, H), x = cv.getContext('2d');
  const img = x.createImageData(W, H), D = img.data;
  const tile = (i, j) => (i < 0 || j < 0 || i >= map.w || j >= map.h) ? -1 : map.tiles[j * map.w + i];
  const field = (px, py, t) => {
    const gx = px / T - 0.5, gy = py / T - 0.5, i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
    const g = (a, b) => (tile(a, b) === t ? 1 : 0);
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return g(i, j) * (1 - sx) * (1 - sy) + g(i + 1, j) * sx * (1 - sy) + g(i, j + 1) * (1 - sx) * sy + g(i + 1, j + 1) * sx * sy;
  };
  const sparkle = [];
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const t0 = tile(Math.floor(px / T), Math.floor(py / T));
    let c;
    if (t0 === DIELEN || t0 === WAND) c = indoor(map, tile, px, py, t0);
    else {
      const n = (noise(px, py, 7) - 0.5) * 0.28 + (hash(px, py) - 0.5) * 0.06, b = bayer(px, py);
      const fw = field(px, py, WASSER) + n, fp = field(px, py, ERDE) + n, fs = field(px, py, PFLASTER) + n * 0.6;
      if (fw > 0.5) {
        const d = Math.min(1, (fw - 0.5) * 2.4);
        let k = d > 0.8 ? 0 : d > 0.55 ? 1 : d > 0.3 ? 2 : 3;
        if (d < 0.12) k = b < 0.5 ? 5 : 4;
        if (k <= 2 && noise(px * 0.5 + py, py * 2, 5) > 0.82 && b < 0.4) k = 4;
        c = P.WASSER[k];
        if (k <= 2 && hash(px, py * 7) > 0.994) sparkle.push([px, py]);
      } else if (fs > 0.5) {
        const sx = px + ((Math.floor(py / 5) & 1) ? 3 : 0), cx = Math.floor(sx / 6), cy = Math.floor(py / 5), mx = sx % 6, my = py % 5;
        if (fs < 0.56) c = P.STEIN[0];
        else if (mx === 0 || my === 0) c = P.STEIN[1];
        else {
          let k = 2 + Math.floor(hash(cx, cy) * 2.6);
          if (my === 1 && mx < 3) k = Math.min(4, k + 1);
          if (my === 4 || mx === 5) k = Math.max(1, k - 1);
          c = P.STEIN[k];
        }
      } else if (fp > 0.5) {
        let k = fp < 0.55 ? 0 : fp < 0.6 ? 1 : 2 + (noise(px, py, 4) + b * 0.35 > 0.85 ? 1 : 0);
        if (hash(px, py) > 0.985) k = 4;
        if (hash(px * 3, py) > 0.99) k = 0;
        c = P.ERDE[k];
      } else {
        const near = Math.max(fp, fs, fw);
        const v = noise(px, py, 22) * 0.55 + noise(px + 50, py, 6) * 0.3 + (b * 0.6 + hash(px * 5, py * 3) * 0.4) * 0.32;
        let k = v < 0.42 ? 1 : v < 0.62 ? 2 : v < 0.82 ? 3 : 4;
        if (near > 0.42) k = Math.max(0, k - 2); else if (near > 0.36) k = Math.max(1, k - 1);
        if (hash(px, py) > 0.992 && near < 0.3) k = 5;
        c = P.GRAS[k];
      }
    }
    const i = (py * W + px) * 4;
    D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  decorate(map, x, field);
  return { canvas: cv, sparkle };
}

/** Dielen und Wände im Innenraum. Wandflächen sind 2 Kacheln hoch, darüber die Mauerkrone. */
function indoor(map, tile, px, py, t0) {
  const tx = Math.floor(px / T), ty = Math.floor(py / T), lx = px % T, ly = py % T;
  if (t0 === DIELEN) {
    const row = Math.floor(py / 5), off = (row * 7) % 16, seam = py % 5 === 4 || (px + off) % 24 === 0;
    let k = seam ? 1 : 2 + (hash(Math.floor((px + off) / 24), row) > 0.6 ? 1 : 0);
    if (!seam && hash(px, py) > 0.97) k = Math.max(1, k - 1);
    if (!seam && py % 5 === 0) k = Math.min(4, k + 1);
    // Schatten unter der Wand
    if (tile(tx, ty - 1) === WAND && ly < 4) k = Math.max(0, k - (ly < 2 ? 2 : 1));
    return P.HOLZ[k];
  }
  const below = tile(tx, ty + 1), below2 = tile(tx, ty + 2);
  const face = below === DIELEN || (below === WAND && below2 === DIELEN && ty > 0);
  if (face) {
    const lower = below === DIELEN; // untere Kachel der Wandfläche
    if (lower && ly >= 8) { // Holzvertäfelung
      const k = ly === 8 ? 4 : ly === 15 ? 0 : (px % 12 === 0 ? 1 : 2);
      return P.HOLZ[k];
    }
    if (!lower && ly < 2) return P.HOLZ[1]; // Balken oben
    let k = 3;
    if (hash(px, py) > 0.85) k = 2;
    if (px % 48 === 0) return P.HOLZ[1];
    return P.WAND[k];
  }
  // Mauerkrone (von oben gesehen)
  const edgeBelow = below === DIELEN || (below === WAND && below2 === DIELEN);
  if (edgeBelow && ly >= 14) return ly === 14 ? P.HOLZ[3] : P.HOLZ[1];
  // Balkenlage: Bretter längs, feine Maserung, Kante zum Raum hell
  const along = tile(tx - 1, ty) === WAND && tile(tx + 1, ty) === WAND;
  const u = along ? py : px, v = along ? px : py;
  const board = Math.floor(u / 5), seam = u % 5 === 0;
  if (seam) return P.HOLZ[0];
  return hash(board, Math.floor(v / 13)) > 0.75 ? P.HOLZ[2] : (noise(px, py, 3) > 0.62 ? P.HOLZ[2] : P.HOLZ[1]);
}

/** Grasbüschel, Blumen und Schilf direkt in den Boden zeichnen. */
function decorate(map, x, field) {
  const { p } = pen(x);
  if (map.tiles.every((t) => t === DIELEN || t === WAND)) return;
  const n = Math.floor(map.pw * map.ph / 300);
  for (let k = 0; k < n; k++) {
    const a = Math.floor(hash(k, 1) * map.pw), b = Math.floor(hash(k, 2) * map.ph);
    if (field(a, b, ERDE) > 0.3 || field(a, b, PFLASTER) > 0.3 || field(a, b, WASSER) > 0.3) continue;
    if (k % 6 === 0) {
      const col = ['#f2e6a0', '#e98fb0', '#f4f4f4', '#b9a0f0'][k % 4];
      p('#2f6a3c', a, b + 1); p(col, a, b); p(col, a + 1, b - 1);
    } else {
      p('#24503a', a, b + 1); p('#24503a', a + 2, b + 1); p('#5a9c46', a, b); p('#7db852', a + 1, b - 1); p('#5a9c46', a + 2, b); p('#a3cf63', a + 1, b - 2);
    }
  }
  for (let k = 0; k < n / 4; k++) {
    const a = Math.floor(hash(k, 9) * map.pw), b = Math.floor(hash(k, 8) * map.ph), fw = field(a, b, WASSER);
    if (fw < 0.3 || fw > 0.48) continue;
    for (let i = 0; i < 3; i++) { x.fillStyle = '#3f8240'; x.fillRect(a + i * 2, b - 4 - (i % 2), 1, 5); p('#a3cf63', a + i * 2, b - 5 - (i % 2)); }
    p('#8a5a3a', a + 2, b - 7);
  }
}
