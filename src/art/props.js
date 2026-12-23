// Requisiten als vorgerenderte Sprites. Licht fällt von links oben, Schatten nach rechts unten.
// Jedes Sprite hat einen Ankerpunkt am Fuß (Gebäude: links unten).
import { hash, canvas, pen } from './noise.js';
import { DACH } from './palette.js';
import { HOUSE } from '../world/world.js';

function make(w, h, ax, ay, fn) {
  const cv = canvas(w, h), x = cv.getContext('2d');
  fn(x, pen(x), ax, ay);
  return { cv, ox: ax, oy: ay };
}

const ICON = {
  herberge: (f, a, b) => { f('#e8e0d0', a + 1, b + 1, 4, 5); f('#f2c040', a + 2, b + 2, 2, 3); f('#e8e0d0', a + 5, b + 2, 1, 3); },
  gildenhaus: (f, a, b) => { f('#3a5a9a', a + 1, b, 6, 4); f('#3a5a9a', a + 2, b + 4, 4, 1); f('#3a5a9a', a + 3, b + 5, 2, 1); f('#e0c070', a + 3, b + 1, 2, 3); },
  schmiede: (f, a, b) => { f('#3c3640', a, b + 1, 7, 2); f('#3c3640', a + 2, b + 3, 3, 2); f('#3c3640', a + 1, b + 5, 5, 1); },
  archiv: (f, a, b) => { f('#6a3a2a', a, b, 7, 6); f('#efe6d4', a + 1, b + 1, 2, 4); f('#efe6d4', a + 4, b + 1, 2, 4); f('#3a2414', a + 3, b, 1, 6); },
  kraeuterstube: (f, a, b) => { f('#5a9c46', a + 3, b, 2, 2); f('#7db852', a + 1, b + 1, 2, 2); f('#c8e8f0', a + 1, b + 3, 5, 3); f('#e98fb0', a + 2, b + 4, 3, 2); },
  barbier: (f, a, b) => { f('#d8dce8', a + 1, b, 1, 3); f('#d8dce8', a + 5, b, 1, 3); f('#d8dce8', a + 2, b + 2, 3, 1); f('#a8acb8', a + 3, b + 1, 1, 1); f('#8a4068', a, b + 3, 2, 2); f('#8a4068', a + 5, b + 3, 2, 2); f('#1e1622', a + 1, b + 4, 1, 1); f('#1e1622', a + 5, b + 4, 1, 1); },
  schleiferei: (f, a, b) => { f('#7cf0d8', a + 2, b, 3, 6); f('#7cf0d8', a + 1, b + 1, 5, 4); f('#e8fff8', a + 2, b + 1, 1, 2); },
};

export function house(o) {
  const w = o.breite, wallH = HOUSE.wall, roofH = HOUSE.roof, RP = DACH[o.dach] || DACH.rot;
  const W = w + 40, H = wallH + roofH + 26, ax = 12, ay = H - 10;
  const sprite = make(W, H, ax, ay, (x, { f, p, shadow }, a, b) => {
    shadow(a - 4, b - 5, w + 14, 12);
    const top = b - wallH - roofH;
    for (let j = 0; j < wallH; j++) for (let i = 0; i < w; i++) {
      let c;
      if (j > wallH - 6) c = ((i + (j > wallH - 3 ? 2 : 0)) % 6 === 0 || j === wallH - 6) ? '#5b5560' : (hash(o.x + i, j) > 0.5 ? '#958c97' : '#7a7280');
      else c = hash(o.x + i, o.y + j) > 0.8 ? '#dccdb0' : '#ead9bb';
      if (i > w - 4 && j <= wallH - 6) c = '#cdb995';
      p(c, a + i, b - wallH + j);
    }
    const beam = '#5a3b26', step = Math.floor((w - 3) / 4);
    f(beam, a, b - wallH, w, 2); f(beam, a, b - 8, w, 2);
    for (let i = 0; i <= w - 3; i += step) f(beam, a + i, b - wallH, 3, 20);
    for (let i = 0; i < w - 12; i += step) for (let k = 0; k < 10; k++) { p(beam, a + i + 3 + k, b - wallH + 2 + k); p(beam, a + i + 4 + k, b - wallH + 2 + k); }
    const win = (wx) => {
      f('#3a2818', wx - 1, b - wallH + 5, 10, 9); f('#ffcf6e', wx, b - wallH + 6, 8, 7); f('#fff0b8', wx, b - wallH + 6, 3, 3);
      f('#3a2818', wx + 3, b - wallH + 6, 1, 7); f('#3a2818', wx, b - wallH + 9, 8, 1); f('#6b4a32', wx - 2, b - wallH + 14, 12, 3);
      p('#e98fb0', wx, b - wallH + 13); p('#f2e6a0', wx + 3, b - wallH + 13); p('#e98fb0', wx + 6, b - wallH + 13);
    };
    win(a + 6); win(a + w - 15);
    if (w > 90) win(a + Math.floor(w / 2) - 26), win(a + Math.floor(w / 2) + 18);
    const dx = a + Math.floor(w / 2) - 5;
    f('#2a1a10', dx - 1, b - 19, 12, 19); f('#6b4a32', dx, b - 18, 10, 18); f('#8a6242', dx, b - 18, 4, 18);
    f('#2a1a10', dx + 3, b - 18, 1, 18); f('#2a1a10', dx + 6, b - 18, 1, 18); p('#e0c070', dx + 8, b - 9); f('#958c97', dx - 2, b, 14, 2);
    for (let j = 0; j < roofH; j++) {
      const ins = Math.max(0, Math.floor((roofH - j) * 0.25) - 2);
      for (let i = -5 + ins; i < w + 5 - ins; i++) {
        const row = Math.floor(j / 4), off = (row & 1) * 3, edge = j % 4 === 3, tick = (i + off) % 6 === 0;
        let k = edge ? 0 : tick ? 1 : (j % 4 === 0 ? 3 : 2);
        if (i > w / 2 + (j < 4 ? 0 : 4)) k = Math.max(0, k - 1);
        if (hash(o.x + i, j) > 0.93) k = Math.max(0, k - 1);
        p(RP[k], a + i, top + j);
      }
    }
    f('rgba(16,24,48,.45)', a - 5, b - wallH, w + 10, 2);
    f(RP[3], a + 2, top - 1, w - 4, 1);
    const cx = a + w - 14;
    f('#5b5560', cx, top - 8, 7, 12); f('#7a7280', cx, top - 8, 3, 12); f('#3c3640', cx - 1, top - 9, 9, 2);
    if (o.schild) {
      f('#3a2818', a + w + 2, b - wallH + 2, 1, 10); f('#3a2818', a + w + 2, b - wallH + 2, 6, 1);
      f('#6b4a32', a + w + 3, b - wallH + 4, 11, 10); f('#d9c49a', a + w + 4, b - wallH + 5, 9, 8);
      (ICON[o.name] || (() => {}))(f, a + w + 5, b - wallH + 6);
    }
  });
  const dx = o.x + Math.floor(w / 2);
  sprite.smoke = { x: o.x + w - 11, y: o.y - wallH - roofH - 9 };
  sprite.lights = [[o.x + 10, o.y - wallH + 9, 14, 'warm'], [o.x + w - 11, o.y - wallH + 9, 14, 'warm']];
  sprite.door = dx;
  return sprite;
}

export function tree(o) {
  if (o.art === 'weide') return willow(o);
  const s = o.groesse === 2 ? 1.3 : 1, R = Math.ceil(46 * s);
  return make(R * 2, R + 12, R, R + 4, (x, { f, p, shadow }, a, b) => {
    shadow(a - 14 * s + 6, b - 3, 30 * s, 8);
    f('#4a3222', a - 2, b - 14, 5, 14); f('#6b4a32', a - 2, b - 14, 2, 14); p('#3a2818', a + 2, b - 2);
    const blobs = [[0, -30, 13], [-9, -22, 10], [9, -22, 10], [-4, -38, 9], [6, -36, 8]];
    const pal = ['#1d4433', '#275a3a', '#367540', '#4f9447', '#7bb757'];
    for (let L = 0; L < 5; L++) for (const [ox, oy, r] of blobs) {
      const R2 = r * s - L * 1.6;
      if (R2 <= 0) continue;
      for (let j = -R2; j <= R2; j++) for (let i = -R2; i <= R2; i++) {
        if (i * i + j * j > R2 * R2) continue;
        const lit = (-i - j) / (R2 * 1.6), nn = hash(o.x + ox + i, o.y + oy + j);
        if (L > 0 && lit + nn * 0.5 < 0.35 + L * 0.08) continue;
        if (L >= 3 && (i > 1 || j > 1)) continue;
        p(pal[L], a + Math.round(ox * s) + i, b + Math.round(oy * s) + j);
      }
    }
    for (let k = 0; k < 14; k++) p('#a3cf63', a + Math.floor(hash(o.x, k) * 18 - 12), b + Math.floor(hash(o.y, k) * 16 * s - 44 * s));
  });
}

/** Weide im Moor: kurzer, schiefer Stamm, hängende Zweige in Grau-Grün. */
function willow(o) {
  const s = o.groesse === 2 ? 1.25 : 1, R = Math.ceil(40 * s);
  return make(R * 2, R + 14, R, R + 6, (x, { f, p, shadow }, a, b) => {
    shadow(a - 16 * s + 6, b - 3, 32 * s, 8);
    f('#3a3024', a - 3, b - 12, 6, 12); f('#5a4a36', a - 3, b - 12, 2, 12); f('#3a3024', a - 1, b - 18, 4, 7); p('#2a2018', a + 2, b - 3);
    const pal = ['#1e3028', '#2c4434', '#3e5a40', '#5a7650', '#7e9668'];
    const cx = a, cy = b - Math.round(30 * s);
    for (let L = 0; L < 5; L++) for (let j = -16; j <= 10; j++) for (let i = -20; i <= 20; i++) {
      const rx = 20 * s - L * 1.4, ry = 12 * s - L;
      if (rx <= 0 || ry <= 0 || (i * i) / (rx * rx) + (j * j) / (ry * ry) > 1) continue;
      const lit = (-i - j) / (rx * 1.6), nn = hash(o.x + i, o.y + j);
      if (L > 0 && lit + nn * 0.5 < 0.35 + L * 0.08) continue;
      if (L >= 3 && (i > 2 || j > 1)) continue;
      p(pal[L], cx + i, cy + j);
    }
    // hängende Zweige: senkrechte Striche bis weit unter die Krone
    for (let k = 0; k < 26; k++) {
      const i = Math.round((hash(o.x, k) * 2 - 1) * 19 * s), len = 8 + Math.floor(hash(o.y, k) * 16 * s);
      const top = cy + Math.round(Math.sqrt(Math.max(0, 1 - (i * i) / (400 * s * s))) * 8 * s);
      const col = k % 3 === 0 ? pal[3] : k % 3 === 1 ? pal[2] : pal[1];
      for (let j = 0; j < len; j++) if (hash(i, j + k) > 0.12) p(col, cx + i + (j > len * 0.7 ? Math.sign(i) : 0), top + j);
      p(pal[4], cx + i, top);
    }
  });
}

/** Steg aus Brettern über Moorwasser. Waagerecht, wenn breiter als hoch. Begehbar über die ganze Fläche. */
export function jetty(o) {
  const w = o.breite, h = o.hoehe, quer = w >= h;
  return make(w + 4, h + 8, 2, 2, (x, { f, p }, a, b) => {
    f('rgba(10,16,14,.45)', a + 2, b + 3, w, h);
    if (quer) {
      for (let i = 0; i < w; i += 4) {
        const k = hash(o.x + i, o.y), c = k > 0.8 ? '#8a6c48' : k > 0.4 ? '#7a5c3c' : '#6a4e32';
        f(c, a + i, b + 1, 3, h - 2); f('#3a2a1a', a + i + 3, b + 1, 1, h - 2); p('#a8865a', a + i, b + 1);
        if (k > 0.9) p('#3a2a1a', a + i + 1, b + Math.floor(h / 2));
      }
      for (let i = 2; i < w; i += 28) { f('#2a1e14', a + i, b - 1, 3, 3); f('#2a1e14', a + i, b + h - 2, 3, 4); }
    } else {
      for (let j = 0; j < h; j += 4) {
        const k = hash(o.x, o.y + j), c = k > 0.8 ? '#8a6c48' : k > 0.4 ? '#7a5c3c' : '#6a4e32';
        f(c, a + 1, b + j, w - 2, 3); f('#3a2a1a', a + 1, b + j + 3, w - 2, 1); p('#a8865a', a + 1, b + j);
      }
      for (let j = 2; j < h; j += 28) { f('#2a1e14', a - 1, b + j, 3, 3); f('#2a1e14', a + w - 2, b + j, 3, 3); }
    }
  });
}

/** Schilf mit Rohrkolben am Wasserrand. */
export const reeds = (o) => make(18, 26, 9, 23, (x, { f, p, shadow }, a, b) => {
  shadow(a - 6, b - 1, 13, 3, 0.25);
  for (let k = 0; k < 9; k++) {
    const i = Math.round((hash(o.x, k) * 2 - 1) * 6), hgt = 10 + Math.floor(hash(o.y, k) * 10), lean = hash(k, o.x) > 0.5 ? 1 : -1;
    for (let j = 0; j < hgt; j++) p(j < 3 ? '#2c4434' : j < hgt - 4 ? '#4a6a3a' : '#7a9a58', a + i + (j > hgt * 0.6 ? lean : 0), b - j);
    if (k % 3 === 0) { f('#5a3a22', a + i + lean, b - hgt - 4, 2, 5); p('#7a5232', a + i + lean, b - hgt - 4); p('#4a6a3a', a + i + lean, b - hgt - 5); }
  }
});

/** Umgestürzter Baum mit Wurzelteller. Er sperrt den Weg ins Graufenn bis Kapitel 3. */
export const fallenLog = (o) => make(76, 30, 4, 24, (x, { f, p, shadow }, a, b) => {
  shadow(a, b - 3, 70, 7);
  for (let i = 0; i < 58; i++) {
    const top = b - 12 - Math.round(Math.sin(i * 0.4) * 0.6);
    f('#3a2a1c', a + i, top, 1, 11); f('#5a4430', a + i, top + 1, 1, 6); f('#6e5638', a + i, top + 1, 1, 2);
    if (hash(o.x + i, 3) > 0.85) p('#2a1e14', a + i, top + 4);
    if (hash(o.x + i, 7) > 0.9) { p('#5a7a46', a + i, top); p('#7a9a58', a + i, top - 1); }
  }
  // Wurzelteller rechts
  for (let j = -12; j <= 10; j++) for (let i = -7; i <= 7; i++) {
    if ((i * i) / 49 + (j * j) / 144 > 1) continue;
    p(hash(i + o.x, j) > 0.55 ? '#4a3a28' : '#5e4a30', a + 64 + i, b - 8 + j);
  }
  for (let k = 0; k < 10; k++) { const j = Math.floor(hash(o.x, k) * 22) - 12; f('#3a2a1c', a + 70, b - 8 + j, 3 + (k % 3), 1); }
  f('#6a4e32', a + 58, b - 12, 2, 10);
});

export const bush = (o) => make(30, 22, 15, 18, (x, { p, shadow }, a, b) => {
  shadow(a - 9, b - 2, 20, 5);
  const pal = ['#1d4433', '#2f6a3c', '#4f9447', '#7bb757'];
  for (let L = 0; L < 4; L++) for (let j = -6; j <= 6; j++) for (let i = -9; i <= 9; i++) {
    if (i * i / 81 + j * j / 36 > 1 - L * 0.18) continue;
    if (L && (-i - j) / 10 + hash(o.x + i, o.y + j) * 0.6 < 0.3 + L * 0.1) continue;
    p(pal[L], a + i, b - 6 + j);
  }
  if (hash(o.x, o.y) > 0.4) { p('#e98fb0', a - 3, b - 9); p('#e98fb0', a + 2, b - 7); p('#e98fb0', a + 5, b - 10); }
});

export const rock = (o) => make(16, 12, 2, 10, (x, { f, p, shadow }, a, b) => {
  shadow(a - 1, b - 2, 12, 4); f('#5b5560', a, b - 5, 9, 5); f('#7a7280', a, b - 6, 8, 2); f('#958c97', a + 1, b - 7, 5, 3); p('#cfc6c4', a + 1, b - 7); f('#3c3640', a + 6, b - 3, 3, 3);
});

export const well = () => make(36, 40, 18, 34, (x, { f, p, shadow }, a, b) => {
  shadow(a - 13, b - 3, 30, 8);
  for (let j = -6; j <= 6; j++) for (let i = -11; i <= 11; i++) {
    const d = i * i / 121 + j * j / 36;
    if (d > 1) continue;
    p(d > 0.55 ? (i < 0 && j < 0 ? '#b3aab0' : '#7a7280') : (d > 0.35 ? '#5b5560' : (hash(i, j) > 0.7 ? '#8cc4e6' : '#3a73bb')), a + i, b - 7 + j);
  }
  f('#4a3222', a - 10, b - 26, 2, 18); f('#4a3222', a + 9, b - 26, 2, 18);
  for (let i = -13; i < 14; i++) f(i < 0 ? '#c0533e' : '#8e3329', a + i, b - 29 + Math.abs(i) / 3, 1, 3);
  f('#6b4a32', a - 9, b - 22, 19, 1); f('#8a6242', a - 1, b - 21, 3, 4);
});

export const stall = (o) => make(40, 34, 3, 30, (x, { f, p, shadow }, a, b) => {
  const [c1, c2] = o.farbe === 'blau' ? ['#3a6ab0', '#efe4cc'] : ['#c84030', '#efe4cc'];
  shadow(a - 2, b - 3, 36, 7);
  f('#6b4a32', a, b - 12, 30, 10); f('#8a6242', a, b - 12, 30, 2); f('#4a3222', a + 1, b - 22, 2, 20); f('#4a3222', a + 27, b - 22, 2, 20);
  for (let i = 0; i < 34; i++) { const s = Math.floor(i / 4) & 1; f(s ? c1 : c2, a - 2 + i, b - 28, 1, 7); p(s ? '#7a2020' : '#c8c0b0', a - 2 + i, b - 21); }
  [[4, '#e04a3a'], [9, '#f2a03a'], [14, '#7bb757'], [19, '#e04a3a'], [24, '#c06ad0']].forEach(([k, c]) => { f(c, a + k, b - 15, 4, 3); p('#fff', a + k, b - 15); });
});

export const barrel = () => make(14, 16, 1, 14, (x, { f, shadow }, a, b) => {
  shadow(a - 1, b - 2, 12, 4); f('#5a3b26', a, b - 11, 9, 11); f('#8a6242', a + 1, b - 11, 4, 11); f('#a07a4e', a + 1, b - 11, 7, 2); f('#3c3640', a, b - 9, 9, 1); f('#3c3640', a, b - 3, 9, 1);
});
export const crate = () => make(16, 15, 1, 13, (x, { f, p, shadow }, a, b) => {
  shadow(a, b - 2, 13, 4); f('#5a3b26', a, b - 10, 11, 10); f('#a07a4e', a + 1, b - 9, 9, 8); f('#5a3b26', a + 1, b - 6, 9, 1); p('#c69a62', a + 1, b - 9);
});
export const lamp = () => make(10, 32, 4, 30, (x, { f, p, shadow }, a, b) => {
  shadow(a - 2, b - 2, 7, 3); f('#2a2a34', a, b - 24, 2, 24); f('#3c3640', a - 2, b - 28, 6, 4); f('#ffd27a', a - 1, b - 27, 4, 2); p('#fff4cc', a, b - 27);
});
/** Kleiner Fund am Boden: eine Weidenpfeife mit Glanzpunkt. */
export const find = () => make(14, 10, 7, 8, (x, { f, p, shadow }, a, b) => {
  shadow(a - 5, b - 1, 11, 3); f('#6b4a32', a - 5, b - 4, 9, 2); f('#a07a4e', a - 5, b - 4, 9, 1); f('#5a3b26', a + 3, b - 5, 2, 3); p('#3a2818', a - 2, b - 3); p('#3a2818', a, b - 3); p('#fff4cc', a - 4, b - 5);
});
export const sign = () => make(20, 24, 9, 22, (x, { f, shadow }, a, b) => {
  shadow(a - 4, b - 2, 10, 3); f('#4a3222', a, b - 16, 2, 16); f('#5a3b26', a - 8, b - 20, 18, 9); f('#a07a4e', a - 7, b - 19, 16, 7); f('#5a3b26', a - 4, b - 16, 9, 1); f('#5a3b26', a + 6, b - 17, 2, 3);
});
export const fence = (o) => make(o.laenge * 7 + 4, 14, 1, 12, (x, { f, p }, a, b) => {
  for (let i = 0; i < o.laenge; i++) { f('#4a3222', a + i * 7, b - 9, 2, 9); p('#8a6242', a + i * 7, b - 9); }
  f('#6b4a32', a, b - 7, o.laenge * 7 - 5, 1); f('#6b4a32', a, b - 4, o.laenge * 7 - 5, 1); f('rgba(16,24,48,.3)', a + 1, b, o.laenge * 7 - 5, 2);
});
export const bridge = (o) => make(o.breite, 72, 0, 66, (x, { f, p }, a, b) => {
  const w = o.breite;
  f('rgba(16,24,48,.35)', a + 2, b - 2, w - 4, 6);
  for (let i = 0; i < w; i += 4) { f('#4a3222', a + i, b - 58, 4, 56); f('#8a6242', a + i, b - 57, 3, 54); p('#a07a4e', a + i, b - 57); if (hash(i, o.y) > 0.7) p('#5a3b26', a + i + 1, b - 30); }
  f('#3a2818', a, b - 60, w, 2); f('#3a2818', a, b - 4, w, 2);
  for (let i = 0; i < w; i += 12) { f('#3a2818', a + i, b - 66, 3, 8); f('#3a2818', a + i, b - 8, 3, 8); }
  f('#6b4a32', a, b - 64, w, 2); f('#6b4a32', a, b - 7, w, 2);
});

export const bed = (o) => make(o.breite + 4, 16, 1, 12, (x, { f, p }, a, b) => {
  const w = o.breite;
  f('#5a3b26', a, b - 7, w, 7); f('#7a5236', a, b - 8, w, 1); f('#6e5238', a + 1, b - 6, w - 2, 5);
  for (let i = 2; i < w - 2; i += 3) {
    const c = ['#e98fb0', '#f2e6a0', '#f4f4f4', '#b9a0f0', '#e04a3a'][Math.floor(hash(o.x + i, o.y) * 5)];
    p('#3f8240', a + i, b - 6); p('#5a9c46', a + i + 1, b - 7); p(c, a + i, b - 8); p(c, a + i + 1, b - 9);
  }
  f('rgba(16,24,48,.3)', a + 1, b, w, 2);
});

export const field = (o) => make(o.breite + 4, 18, 1, 14, (x, { f, p }, a, b) => {
  const w = o.breite;
  f('rgba(40,24,12,.35)', a, b - 1, w, 2);
  for (let i = 1; i < w - 1; i += 2) {
    const h = hash(o.x + i, o.y), hh = hash(o.y, o.x + i);
    if (o.art === 'korn') {
      const t = 7 + Math.floor(h * 3);
      f('#a8873a', a + i, b - t, 1, t); p(hh > 0.5 ? '#f0d070' : '#d8b050', a + i, b - t - 1); p('#f0d070', a + i, b - t - 2);
      if (hh > 0.7) p('#c8a048', a + i + 1, b - t + 2);
    } else if (i % 4 === 1) {
      p('#2f6a3c', a + i, b - 2); p('#4f9447', a + i - 1, b - 4); p('#4f9447', a + i + 1, b - 4); p('#7bb757', a + i, b - 5); p('#7bb757', a + i - 1, b - 6); p('#7bb757', a + i + 1, b - 6);
      p('#c86a8a', a + i, b - 1);
    }
  }
});

export const herb = (o) => make(14, 14, 7, 11, (x, { f, p, shadow }, a, b) => {
  if (o.art === 'moosbeere') {
    shadow(a - 5, b - 1, 11, 3, 0.25);
    for (const [i, j] of [[-4, -1], [-2, -2], [0, -1], [2, -2], [4, -1], [-3, 0], [3, 0], [1, -3], [-1, -3]]) p(j < -2 ? '#7a9a58' : '#4a6a3a', a + i, b + j);
    for (const [i, j] of [[-3, -3], [2, -4], [0, -5], [4, -3], [-1, -4]]) { p('#b02a3a', a + i, b + j); p('#e04a5a', a + i, b + j - 1); }
    p('#ffd0d8', a + 2, b - 5); p('#ffd0d8', a - 3, b - 4);
    return;
  }
  shadow(a - 4, b - 1, 9, 3, 0.25);
  for (const [i, j] of [[-3, -2], [3, -2], [-2, -4], [2, -4], [0, -5], [-1, -1], [1, -1]]) p(j < -3 ? '#5a9c46' : '#3f8240', a + i, b + j);
  f('#2f6a3c', a, b - 4, 1, 4);
  for (const [i, j] of [[-2, -7], [0, -8], [2, -7], [-1, -6], [1, -6]]) p('#eef0ff', a + i, b + j);
  p('#b9a0f0', a, b - 7); p('#ffffff', a - 1, b - 8);
});

export const mushrooms = (o) => make(14, 12, 7, 10, (x, { f, p, shadow }, a, b) => {
  shadow(a - 5, b - 1, 11, 3, 0.25);
  const glow = hash(o.x, o.y) > 0.5 ? ['#7cf0d8', '#c8fff0'] : ['#b9a0f0', '#ecdcff'];
  for (const [i, j, s] of [[-3, 0, 2], [2, -1, 3], [0, 1, 1]]) {
    f('#d8d0c0', a + i, b + j - s, 1, s + 1);
    f(glow[0], a + i - 1, b + j - s - 2, 3, 2); p(glow[1], a + i - 1, b + j - s - 2);
  }
});

export const tower = () => make(52, 92, 26, 86, (x, { f, p, shadow }, a, b) => {
  shadow(a - 22, b - 6, 48, 12);
  for (let j = 0; j < 58; j++) for (let i = -18; i <= 18; i++) {
    const shade = i < -10 ? 4 : i < 6 ? 3 : i < 13 ? 2 : 1;
    const row = Math.floor(j / 6), seam = j % 6 === 5 || (i + 18 + (row & 1) * 5) % 10 === 0;
    p(seam ? '#5b5560' : ['#5b5560', '#7a7280', '#958c97', '#b3aab0', '#cfc6c4'][shade], a + i, b - 6 - j);
  }
  for (let i = -20; i <= 20; i++) { f(i < 0 ? '#958c97' : '#7a7280', a + i, b - 66, 1, 4); if (((i + 20) >> 2) % 2 === 0) f(i < 0 ? '#b3aab0' : '#7a7280', a + i, b - 72, 1, 6); }
  f('#3c3640', a - 20, b - 62, 41, 1);
  f('#1e1622', a - 3, b - 46, 6, 10); f('#ffcf6e', a - 2, b - 45, 4, 7);
  f('#8e3329', a + 2, b - 86, 1, 14); f('#c84030', a + 3, b - 86, 8, 5); f('#e06050', a + 3, b - 86, 8, 1);
});

/** Leuchtender Kristall-Haufen im Riss. */
export const crystals = (o) => make(24, 26, 12, 22, (x, { f, p, shadow }, a, b) => {
  shadow(a - 8, b - 3, 16, 5);
  const shard = (dx, h, w) => {
    for (let j = 0; j < h; j++) {
      const ww = Math.max(1, Math.round(w * (1 - j / h)));
      for (let i = 0; i < ww; i++) p(i === 0 ? '#e8fff8' : i < ww / 2 ? '#7cf0d8' : '#2a8a8a', a + dx + i - (ww >> 1), b - j);
    }
  };
  const k = Math.floor(hash(o.x, o.y) * 3);
  shard(-5, 9 + k, 4); shard(3, 7, 3); shard(-1, 14 + k * 2, 5);
});

/** Rissherz: der Kern der Ebene. Wer es berührt, schließt den Riss. */
export const heart = () => make(40, 48, 20, 42, (x, { f, p, shadow }, a, b) => {
  shadow(a - 14, b - 4, 28, 8);
  for (let j = -12; j <= 12; j++) for (let i = -9; i <= 9; i++) {
    if ((i * i) / 81 + (j * j) / 144 > 1) continue;
    const t = (i < -2 && j < -2) ? '#e8fff8' : (i > 4 || j > 6) ? '#2a8a8a' : '#7cf0d8';
    p(hash(i, j) > 0.9 ? '#c8a0f0' : t, a + i, b - 20 + j);
  }
  f('#3a2a4e', a - 10, b - 6, 20, 4); f('#4e3a66', a - 8, b - 7, 16, 2);
});

/** Treppe in den Keller: Öffnung im Boden mit Stufen ins Dunkle. */
export const cellarStairs = () => make(36, 30, 18, 14, (x, { f }, a, b) => {
  f('#3a2414', a - 16, b - 14, 32, 28);
  for (let k = 0; k < 6; k++) { const c = ['#9a6c46', '#7a5236', '#5a3b26', '#3a2414', '#24160c', '#140c08'][k]; f(c, a - 14, b - 12 + k * 4, 28, 3); f('#140c08', a - 14, b - 9 + k * 4, 28, 1); }
  f('#b8885a', a - 16, b - 14, 32, 2); f('#5a3b26', a - 16, b - 14, 2, 28); f('#5a3b26', a + 14, b - 14, 2, 28);
});

// ----- Innenraum -----
export const counter = (o) => make(o.breite + 8, 40, 2, 36, (x, { f, p }, a, b) => {
  const w = o.breite;
  f('rgba(16,24,48,.3)', a + 2, b - 2, w, 4);
  f('#5a3b26', a, b - 22, w, 22);
  for (let i = 4; i < w; i += 16) f('#7a5236', a + i, b - 18, 12, 14);
  f('#9a6c46', a - 1, b - 26, w + 2, 5); f('#b8885a', a - 1, b - 26, w + 2, 1); f('#3a2414', a - 1, b - 21, w + 2, 1);
  [[8, '#3a7a52'], [14, '#7a2020'], [20, '#3a5a9a']].forEach(([k, c]) => { f(c, a + k, b - 32, 3, 6); p('#e8e0d0', a + k + 1, b - 33); });
  f('#d8c2a6', a + 40, b - 30, 5, 4); f('#d8c2a6', a + 48, b - 30, 5, 4); f('#f2c040', a + 41, b - 29, 3, 2);
});
export const shelf = () => make(44, 44, 2, 40, (x, { f, p }, a, b) => {
  f('#3a2414', a, b - 38, 40, 38); f('#5a3b26', a + 1, b - 37, 38, 36);
  for (const yy of [b - 26, b - 14, b - 2]) f('#9a6c46', a + 1, yy, 38, 2);
  for (let i = 0; i < 9; i++) { const c = ['#3a7a52', '#7a2020', '#3a5a9a', '#c09a50', '#e8e0d0'][Math.floor(hash(i, 3) * 5)]; f(c, a + 3 + i * 4, b - 34, 3, 8); p('#fff', a + 3 + i * 4, b - 34); }
  for (let i = 0; i < 6; i++) { f('#b49a84', a + 4 + i * 6, b - 21, 5, 7); f('#8a7064', a + 4 + i * 6, b - 21, 5, 1); }
  for (let i = 0; i < 4; i++) { f('#5a3b26', a + 4 + i * 9, b - 10, 7, 8); f('#7a5236', a + 5 + i * 9, b - 10, 3, 8); }
});
export const fireplace = () => make(40, 52, 3, 48, (x, { f, p }, a, b) => {
  f('#5b5560', a, b - 44, 34, 44); f('#7a7280', a + 1, b - 44, 10, 44);
  for (let j = 0; j < 44; j += 6) for (let i = (j / 6) % 2 ? 0 : 5; i < 34; i += 10) f('#3c3640', a + i, b - 44 + j, 1, 6);
  for (let j = 0; j < 44; j += 6) f('#3c3640', a, b - 44 + j, 34, 1);
  f('#9a6c46', a - 2, b - 30, 38, 4); f('#b8885a', a - 2, b - 30, 38, 1);
  f('#1a1418', a + 7, b - 22, 20, 22); f('#2a2228', a + 7, b - 22, 20, 3);
  f('#5a3b26', a + 9, b - 4, 16, 3);
});
export const table = (o) => make(44, 34, 22, 30, (x, { f, p, shadow }, a, b) => {
  shadow(a - 16, b - 4, 32, 6);
  const stool = (sx, sy) => { f('#3a2414', sx, sy - 6, 8, 6); f('#7a5236', sx, sy - 7, 8, 3); f('#9a6c46', sx + 1, sy - 7, 4, 1); };
  stool(a - 21, b - 2); stool(a + 13, b - 2);
  f('#3a2414', a - 2, b - 10, 4, 10);
  f('#3a2414', a - 15, b - 18, 30, 9); f('#9a6c46', a - 14, b - 19, 28, 7); f('#b8885a', a - 14, b - 19, 28, 1);
  for (let i = -12; i < 14; i += 7) f('#7a5236', a + i, b - 18, 1, 6);
  f('#e8e0d0', a - 4, b - 23, 3, 5); f('#ffd27a', a - 3, b - 25, 1, 2);
  f('#d8c2a6', a + 4, b - 20, 4, 3); f('#c09a50', a + 5, b - 19, 2, 1);
});
export const rug = (o) => make(o.breite, 48, 0, 0, (x, { f }, a, b) => {
  const w = o.breite;
  f('#5e1f1c', a, b, w, 44); f('#8e3329', a + 2, b + 2, w - 4, 40); f('#c09a50', a + 4, b + 4, w - 8, 1); f('#c09a50', a + 4, b + 39, w - 8, 1);
  for (let i = 10; i < w - 10; i += 12) for (let j = 12; j < 36; j += 12) { f('#c09a50', a + i, b + j, 4, 4); f('#5e1f1c', a + i + 1, b + j + 1, 2, 2); }
});
export const stairs = () => make(30, 64, 15, 60, (x, { f }, a, b) => {
  for (let k = 0; k < 8; k++) { const yy = b - 4 - k * 5; f('#3a2414', a - 12, yy, 24, 5); f(k % 2 ? '#9a6c46' : '#8a6242', a - 12, yy, 24, 3); f('#b8885a', a - 12, yy, 24, 1); }
  f('#3a2414', a - 14, b - 48, 2, 48); f('#5a3b26', a + 12, b - 48, 2, 48); f('#7a5236', a - 14, b - 50, 2, 3);
});
export const windowIn = () => make(28, 24, 0, 0, (x, { f }, a, b) => {
  f('#3a2414', a, b, 26, 20); f('#8cc4e6', a + 2, b + 2, 22, 15); f('#d8f0f4', a + 2, b + 2, 8, 5); f('#3a2414', a + 12, b + 2, 2, 15); f('#3a2414', a + 2, b + 9, 22, 1);
  f('#8e3329', a - 1, b - 1, 5, 20); f('#8e3329', a + 22, b - 1, 5, 20); f('#b5473a', a - 1, b - 1, 2, 20); f('#9a6c46', a - 1, b + 18, 28, 2);
});
export const exitMat = (o) => make(o.breite + 8, 12, 4, 0, (x, { f }, a, b) => {
  f('#7a5236', a, b + 2, o.breite, 6); f('#b5473a', a + 3, b + 3, o.breite - 6, 4);
});

/** Sprite für ein Karten-Objekt oder null. */
export function spriteFor(o) {
  switch (o.type) {
    case 'haus': return house(o);
    case 'baum': return tree(o);
    case 'busch': return bush(o);
    case 'stein': return rock(o);
    case 'brunnen': return well(o);
    case 'stand': return stall(o);
    case 'fass': return barrel(o);
    case 'kiste': return crate(o);
    case 'laterne': { const s = lamp(o); s.lights = [[o.x + 1, o.y - 26, 26, 'warm']]; return s; }
    case 'schild': return sign(o);
    case 'fund': return find(o);
    case 'zaun': return fence(o);
    case 'bruecke': return bridge(o);
    case 'steg': return jetty(o);
    case 'schilf': return reeds(o);
    case 'stamm': return fallenLog(o);
    case 'beet': return bed(o);
    case 'feld': return field(o);
    case 'pilze': { const s = mushrooms(o); s.lights = [[o.x, o.y - 4, 14, 'riss']]; return s; }
    case 'kraut': return herb(o);
    case 'kellertreppe': { const s = cellarStairs(o); s.lights = [[o.x, o.y + 4, 20, 'riss']]; return s; }
    case 'kristalle': { const s = crystals(o); s.lights = [[o.x, o.y - 8, 26, 'riss']]; return s; }
    case 'herz': { const s = heart(o); s.lights = [[o.x, o.y - 20, 60, 'riss']]; return s; }
    case 'turm': { const s = tower(o); s.lights = [[o.x, o.y - 42, 18, 'warm']]; return s; }
    case 'tresen': return counter(o);
    case 'regal': return shelf(o);
    case 'kamin': { const s = fireplace(o); s.fire = { x: o.x + 17, y: o.y - 4 }; s.lights = [[o.x + 17, o.y - 10, 70, 'fire']]; return s; }
    case 'tisch': { const s = table(o); s.lights = [[o.x - 3, o.y - 25, 26, 'warm']]; return s; }
    case 'teppich': return rug(o);
    case 'treppe': return stairs(o);
    case 'fenster': { const s = windowIn(o); s.lights = [[o.x + 13, o.y + 40, 30, 'day']]; return s; }
    case 'ausgang': return exitMat(o);
    default: return null;
  }
}
