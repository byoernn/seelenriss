// Boden einer Karte als ein Bild. Weiche Übergänge wie im Doppelraster:
// Jedes Pixel mischt die 4 nächsten Kachel-Mitten, Rauschen macht die Kanten unregelmäßig.
import { T, ERDE, PFLASTER, WASSER, DIELEN, WAND, MAUER, RISSBODEN, RISSWAND, WALDBODEN, WALDWAND, WALLS } from '../world/tiles.js';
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
  // Riss aus Stein: Wo weder Boden noch Wandfläche ist, bleibt das Bild offen. Dahinter liegt die Tiefe (render/tiefe.js).
  const tiefe = map.tiles.includes(RISSWAND) && map.tiles.includes(RISSBODEN);
  const sparkle = [], moor = map.biom === 'moor';
  const PG = moor ? P.MOORGRAS : P.GRAS, PW = moor ? P.MOORWASSER : P.WASSER;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const t0 = tile(Math.floor(px / T), Math.floor(py / T));
    let c;
    if (tiefe && t0 === RISSWAND) { c = rissKante(tile, px, py); if (!c) continue; }
    else if (t0 === DIELEN || WALLS.has(t0)) c = indoor(map, tile, px, py, t0);
    else if (t0 === RISSBODEN) c = riftFloor(tile, px, py);
    else if (t0 === WALDBODEN || t0 === WALDWAND || t0 === -1 && map.tiles.includes(WALDBODEN)) c = forest(px, py, field);
    else {
      const n = (noise(px, py, 7) - 0.5) * 0.28 + (hash(px, py) - 0.5) * 0.06, b = bayer(px, py);
      const fw = field(px, py, WASSER) + n, fp = field(px, py, ERDE) + n, fs = field(px, py, PFLASTER) + n * 0.6;
      if (fw > 0.5) {
        const d = Math.min(1, (fw - 0.5) * 2.4);
        let k = d > 0.8 ? 0 : d > 0.55 ? 1 : d > 0.3 ? 2 : 3;
        if (d < 0.12) k = b < 0.5 ? 5 : 4;
        if (k <= 2 && noise(px * 0.5 + py, py * 2, 5) > 0.82 && b < 0.4) k = 4;
        c = PW[k];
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
        c = PG[k];
      }
    }
    const ly = py % T;
    if (ly < 4 && !WALLS.has(t0) && WALLS.has(tile(Math.floor(px / T), Math.floor(py / T) - 1))) {
      const k = ly < 2 ? 0.62 : 0.8; c = [c[0] * k, c[1] * k, c[2] * k];
    }
    const i = (py * W + px) * 4;
    D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  decorate(map, x, field);
  return { canvas: cv, sparkle, tiefe };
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
  const isW = (t) => t === -1 || WALLS.has(t);
  const below = tile(tx, ty + 1), below2 = tile(tx, ty + 2);
  const face = !isW(below) || (isW(below) && !isW(below2) && ty > 0 && isW(tile(tx, ty - 1)));
  const lower = !isW(below);
  if (t0 === MAUER) return wallStone(px, py, lx, ly, face, lower, { l: isW(tile(tx - 1, ty)), r: isW(tile(tx + 1, ty)), u: isW(tile(tx, ty - 1)) });
  if (t0 === RISSWAND) return wallRift(px, py, lx, ly, face, lower);
  if (face) {
    if (lower && ly >= 8) { // Holzvertäfelung
      const k = ly === 8 ? 4 : ly === 15 ? 0 : (px % 12 === 0 ? 1 : 2);
      return P.HOLZ[k];
    }
    if (!lower && ly < 2) return P.HOLZ[1]; // Balken oben
    if (px % 48 === 0) return P.HOLZ[1];
    return P.WAND[hash(px, py) > 0.85 ? 2 : 3];
  }
  // Mauerkrone (von oben gesehen)
  const edgeBelow = !isW(below2) && isW(below);
  if (edgeBelow && ly >= 14) return ly === 14 ? P.HOLZ[3] : P.HOLZ[1];
  const along = isW(tile(tx - 1, ty)) && isW(tile(tx + 1, ty));
  const u = along ? py : px, v = along ? px : py;
  const board = Math.floor(u / 5), seam = u % 5 === 0;
  if (seam) return P.HOLZ[0];
  return hash(board, Math.floor(v / 13)) > 0.75 ? P.HOLZ[2] : (noise(px, py, 3) > 0.62 ? P.HOLZ[2] : P.HOLZ[1]);
}

/** Stadtmauer aus Steinquadern, unten etwas Moos. */
function wallStone(px, py, lx, ly, face, lower, nb) {
  if (face) {
    const row = Math.floor(py / 6), off = (row & 1) * 5, bx = Math.floor((px + off) / 10);
    const seamY = py % 6 === 5, seamX = (px + off) % 10 === 0;
    if (lower && ly >= 13) return ly === 15 ? P.STEIN[0] : (hash(px, py) > 0.5 ? P.GRAS[1] : P.STEIN[1]);
    if (seamY || seamX) return P.STEIN[0];
    let k = 2 + (hash(bx, row) > 0.55 ? 1 : 0);
    if (py % 6 === 0) k = Math.min(4, k + 1);
    if (lower && ly > 9 && hash(px, py * 3) > 0.6) return P.GRAS[2];
    return P.STEIN[k];
  }
  // Krone: Wehrgang aus Platten, am Rand eine Brüstung mit Zinnen
  const edgeL = !nb.l && lx < 4, edgeR = !nb.r && lx > 11, edgeU = !nb.u && ly < 4;
  if (edgeL || edgeR || edgeU) {
    const along = edgeU ? px : py, notch = along % 8 < 3;
    const inner = (edgeL && lx === 3) || (edgeR && lx === 12) || (edgeU && ly === 3);
    if (inner) return P.STEIN[0];
    return notch ? P.STEIN[2] : P.STEIN[4];
  }
  if (px % 8 === 0 || py % 8 === 0) return P.STEIN[0];
  return P.STEIN[hash(px >> 3, py >> 3) > 0.6 ? 2 : 1];
}

const RW = ['#0e0916', '#171024', '#221832', '#302344', '#40305a'].map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const SEAM = [[40, 150, 150], [124, 240, 216], [200, 255, 245]];
/** Wand im Riss: dunkler Fels in Schichten, selten eine leuchtende Ader. Krone fast schwarz. */
function wallRift(px, py, lx, ly, face, lower) {
  if (face) {
    const strata = Math.floor((py + Math.round(noise(px, 0, 4) * 6)) / 5);
    const n = noise(px, py, 6);
    const vein = Math.abs(noise(px * 0.5, py * 1.6, 19) - 0.5);
    if (vein < 0.006 && n > 0.45) return SEAM[1];
    if (vein < 0.012 && n > 0.45) return SEAM[0];
    let k = 2 + (strata % 3 === 0 ? 1 : 0) - (n < 0.35 ? 1 : 0);
    if ((py + 1) % 5 === 0 && hash(px >> 2, strata) > 0.3) k = 1;
    if (ly < 2 && !lower) k = 4; // Kante oben fängt Licht
    if (lower && ly > 11) k = Math.max(0, k - (ly > 13 ? 2 : 1));
    return RW[Math.max(0, Math.min(4, k))];
  }
  return hash(px, py) > 0.992 ? RW[2] : RW[noise(px, py, 8) > 0.6 ? 1 : 0];
}

/** Fels am Rand der Leere: Wandfläche über dem Boden, Abbruch unter dem Boden, schmale Kante an den Seiten. null: offen. */
function rissKante(tile, px, py) {
  const tx = Math.floor(px / T), ty = Math.floor(py / T), lx = px % T, ly = py % T, W = (i, j) => { const t = tile(i, j); return t === -1 || WALLS.has(t); };
  const below = W(tx, ty + 1), below2 = W(tx, ty + 2);
  if (!below || (!below2 && W(tx, ty - 1))) return wallRift(px, py, lx, ly, true, !below);
  const tief = !W(tx, ty - 1) ? ly : !W(tx, ty - 2) ? ly + 16 : 99, zack = 13 + noise(px, 7, 5) * 12 + hash(px >> 1, 3) * 4;
  if (tief < zack) { // Abbruch: Platte, dann Fels, unten zerfranst
    if (tief < 2) return RF[tief === 0 ? 4 : 2];
    const k = tief < 5 ? 3 : hash(px >> 2, tief >> 2) > 0.6 ? 2 : 1;
    return px % 11 === 0 || (tief + (px >> 3)) % 6 === 0 ? RW[0] : RW[Math.max(0, k - (tief > zack - 4 ? 1 : 0))];
  }
  if ((!W(tx - 1, ty) && lx < 3) || (!W(tx + 1, ty) && lx > 12)) return lx === 2 || lx === 13 ? RW[4] : RW[1];
  return null;
}

/** Boden im Riss: große Steinplatten, dunkle Fugen, selten ein leuchtender Splitter. */
const RF = [[46, 40, 62], [56, 49, 74], [66, 58, 86], [78, 70, 100], [94, 86, 118]];
function riftFloor(tile, px, py) {
  const row = Math.floor(py / 12), off = (row & 1) * 9, col = Math.floor((px + off) / 18);
  const seam = py % 12 === 0 || (px + off) % 18 === 0;
  const h = hash(col, row);
  if (seam) return h > 0.5 ? RF[0] : [38, 32, 52];
  const n = noise(px, py, 7) + (bayer(px, py) - 0.5) * 0.12;
  let k = h > 0.7 ? 3 : h > 0.3 ? 2 : 1;
  if (n > 0.66) k++; else if (n < 0.34) k--;
  if (py % 12 === 1 || (px + off) % 18 === 1) k = Math.min(4, k + 1); // Lichtkante der Platte
  if (hash(px * 7, py * 3) > 0.9985) return SEAM[1];
  return RF[Math.max(0, Math.min(4, k))];
}

// Waldriss: dunkler Moosboden mit Laub und Nebelflecken; dichte Baumkronen als Wand.
const MOOS = [[22, 40, 36], [28, 50, 42], [34, 60, 46], [44, 72, 52], [58, 88, 60]];
const KRONE = [[10, 22, 20], [16, 36, 30], [24, 52, 38], [36, 72, 48], [62, 104, 62], [92, 136, 74]];
const LAUB = [[96, 70, 40], [120, 84, 44], [70, 52, 36]];
function forest(px, py, field) {
  const n = (noise(px, py, 9) - 0.5) * 0.36 + (hash(px, py) - 0.5) * 0.05;
  const fw = field(px, py, WALDWAND) + n;
  if (fw > 0.42) {
    // Kronen: Punkte auf einem verschobenen Raster, je ein Kreis mit Licht von links oben
    let front = -1e9, tone = 0;
    const gx = Math.floor(px / 11), gy = Math.floor(py / 11);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = (gx + i) * 11 + hash(gx + i, gy + j) * 9, cy = (gy + j) * 11 + hash(gy + j, gx + i + 7) * 9, rad = 7 + hash(gx + i, gy + j + 3) * 3;
      const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) / rad;
      if (d >= 1 || cy <= front) continue; // die vordere Krone (weiter unten) liegt oben
      front = cy;
      const lit = (-dx - dy) / rad;
      tone = d > 0.86 ? 1 : lit > 0.75 ? 4 : lit > 0.2 ? 3 : lit > -0.45 ? 2 : 1;
    }
    if (fw < 0.5 && tone > 1) tone--;
    if (tone >= 3 && hash(px * 3, py * 5) > 0.97) tone = 5;
    return KRONE[tone];
  }
  // Schatten der Kronen auf dem Boden
  const shade = fw > 0.3 ? 2 : fw > 0.2 ? 1 : 0;
  const v = noise(px, py, 18) * 0.6 + noise(px + 40, py, 5) * 0.25 + bayer(px, py) * 0.2;
  let k = v < 0.45 ? 1 : v < 0.62 ? 2 : v < 0.78 ? 3 : 4;
  k = Math.max(0, k - shade);
  const h = hash(px, py);
  if (shade === 0 && h > 0.993) return LAUB[Math.floor(hash(py, px) * 3)];
  if (shade === 0 && noise(px * 0.7, py * 0.7, 13) > 0.8 && bayer(px, py) < 0.35) return [74, 62, 104];
  return MOOS[k];
}

/** Grasbüschel, Blumen und Schilf direkt in den Boden zeichnen. */
function decorate(map, x, field) {
  const { p } = pen(x);
  if (map.tiles.every((t) => t === DIELEN || t === RISSBODEN || t === WALDBODEN || t === WALDWAND || WALLS.has(t))) return;
  const n = Math.floor(map.pw * map.ph / 300);
  for (let k = 0; k < n; k++) {
    const a = Math.floor(hash(k, 1) * map.pw), b = Math.floor(hash(k, 2) * map.ph);
    if (field(a, b, ERDE) > 0.3 || field(a, b, PFLASTER) > 0.3 || field(a, b, WASSER) > 0.3) continue;
    if (k % 6 === 0) {
      const col = map.biom === 'moor' ? ['#f4f4f0', '#e8e4d8', '#c8a8d8', '#f4f4f0'][k % 4] : ['#f2e6a0', '#e98fb0', '#f4f4f4', '#b9a0f0'][k % 4];
      p('#2f6a3c', a, b + 1); p(col, a, b); p(col, a + 1, b - 1);
    } else {
      p('#24503a', a, b + 1); p('#24503a', a + 2, b + 1); p('#5a9c46', a, b); p('#7db852', a + 1, b - 1); p('#5a9c46', a + 2, b); p('#a3cf63', a + 1, b - 2);
    }
  }
  const moor = map.biom === 'moor';
  for (let k = 0; k < (moor ? n * 0.8 : n / 4); k++) {
    const a = Math.floor(hash(k, 9) * map.pw), b = Math.floor(hash(k, 8) * map.ph), fw = field(a, b, WASSER);
    if (fw < (moor ? 0.2 : 0.3) || fw > (moor ? 0.52 : 0.48)) continue;
    if (moor && fw < 0.3) continue;
    for (let i = 0; i < 3; i++) { x.fillStyle = moor ? '#4a6a3a' : '#3f8240'; x.fillRect(a + i * 2, b - 4 - (i % 2), 1, 5); p('#a3cf63', a + i * 2, b - 5 - (i % 2)); }
    p('#8a5a3a', a + 2, b - 7);
  }
  if (!moor) return;
  // Entengrütze und Seerosen auf dem offenen Moorwasser
  for (let k = 0; k < n / 3; k++) {
    const a = Math.floor(hash(k, 31) * map.pw), b = Math.floor(hash(k, 37) * map.ph);
    if (field(a, b, WASSER) < 0.95) continue;
    if (k % 5 === 0) {
      for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) if (i * i / 9 + j * j / 4 <= 1 && !(i === 1 && j <= 0 && j >= -1)) p(i < 0 && j < 0 ? '#5a8048' : '#3e6436', a + i, b + j);
      if (k % 15 === 0) { p('#f0e8f4', a - 1, b - 1); p('#f0e8f4', a, b - 2); p('#d8a8c8', a, b - 1); }
    } else {
      const r = 2 + Math.floor(hash(k, 41) * 5);
      for (let q = 0; q < r * 3; q++) p(hash(k, q) > 0.5 ? '#4e6e3a' : '#3a5630', a + Math.floor((hash(q, k) * 2 - 1) * r * 1.6), b + Math.floor((hash(k + q, 3) * 2 - 1) * r * 0.8));
    }
  }
}
