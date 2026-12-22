// Figuren 16 × 24 Pixel in 4 Richtungen mit 4 Lauf-Bildern. Anker: Mitte der Füße.
import { canvas, pen } from './noise.js';

export const LOOKS = {
  held: { hair: '#5a3a22', hairL: '#7a5232', body: '#2f8a8a', bodyL: '#4fb0a8', bodyD: '#1f5a60', leg: '#3a2e4a', cape: '#6a3050', capeL: '#8a4068', skin: '#f0c09a', sword: true },
  kaja: { hair: '#d8d0c0', hairL: '#f4f0e8', body: '#7a3a6a', bodyL: '#a05a8a', bodyD: '#4a2040', leg: '#3a2e3a', cape: '#2a2a44', capeL: '#3a3a5a', skin: '#e8b48a' },
  haendler: { hair: '#2a1a10', hairL: '#4a3020', body: '#c08a2a', bodyL: '#e0b050', bodyD: '#8a5a18', leg: '#4a3a2a', skin: '#d89a6a', apron: '#e8e0d0' },
  ysolde: { hair: '#2a1a30', hairL: '#4a3050', body: '#2c4678', bodyL: '#3a5a9a', bodyD: '#1f2f5a', leg: '#2a2a3a', cape: '#8e3329', capeL: '#b5473a', skin: '#e8b48a' },
  ansgar: { hair: '#6a6a7a', hairL: '#9a9aaa', body: '#3a7a52', bodyL: '#5a9c6a', bodyD: '#1f3a2e', leg: '#3a3a3a', skin: '#f0c09a', apron: '#7a5236', beard: true },
  berit: { hair: '#b5473a', hairL: '#d46a50', body: '#5a5560', bodyL: '#7a7280', bodyD: '#3a3640', leg: '#3a2a20', skin: '#e0a07a', apron: '#4a3222' },
  wilma: { hair: '#c8c0a0', hairL: '#e8e0c8', body: '#5a7a3a', bodyL: '#7a9a50', bodyD: '#3a5a28', leg: '#4a3a2a', skin: '#e8b48a', apron: '#d8c8a0' },
  fenno: { hair: '#3a2a1a', hairL: '#5a4a3a', body: '#4a3a6a', bodyL: '#6a5a8a', bodyD: '#2a1e40', leg: '#2a2a3a', skin: '#f0c09a', cape: '#2a1e40', capeL: '#3a2e50' },
  wache: { hair: '#5a5560', hairL: '#958c97', body: '#7a7280', bodyL: '#b3aab0', bodyD: '#4a4550', leg: '#3a3a4a', skin: '#e0a07a', cape: '#2c4678', capeL: '#3a5a9a' },
  mira: { hair: '#e0a030', hairL: '#f2c050', body: '#c06a8a', bodyL: '#e08aa8', bodyD: '#8a4060', leg: '#4a3a4a', skin: '#f0c09a' },
  olm: { hair: '#8a6a4a', hairL: '#a88a6a', body: '#7a3a2a', bodyL: '#9a5a3a', bodyD: '#4a2018', leg: '#3a2a20', skin: '#f0b890', apron: '#efe4cc', beard: true },
};

/** Aussehen der spielbaren Charaktere: 6 Farbsätze, Waffe nach Klasse. */
export const HELD_FARBEN = [
  { hair: '#5a3a22', hairL: '#7a5232', body: '#2f8a8a', bodyL: '#4fb0a8', bodyD: '#1f5a60', cape: '#6a3050', capeL: '#8a4068', skin: '#f0c09a' },
  { hair: '#d8b050', hairL: '#f0d070', body: '#8e3329', bodyL: '#b5473a', bodyD: '#5a1f18', cape: '#2c4678', capeL: '#3a5a9a', skin: '#f0c09a' },
  { hair: '#1e1622', hairL: '#3a2e44', body: '#3a7a52', bodyL: '#5a9c6a', bodyD: '#1f3a2e', cape: '#7a5236', capeL: '#9a6a46', skin: '#b07850' },
  { hair: '#b5473a', hairL: '#d46a50', body: '#4a3a6a', bodyL: '#6a5a8a', bodyD: '#2a1e40', cape: '#3a7a52', capeL: '#5a9c6a', skin: '#e8b48a' },
  { hair: '#e8e0d0', hairL: '#ffffff', body: '#5a5560', bodyL: '#7a7280', bodyD: '#3a3640', cape: '#8e3329', capeL: '#b5473a', skin: '#8a5a3a' },
  { hair: '#3a2a1a', hairL: '#5a4a3a', body: '#c08a2a', bodyL: '#e0b050', bodyD: '#8a5a18', cape: '#2a2a44', capeL: '#3a3a5a', skin: '#d89a6a' },
];
export function heldLook(aussehen = 0, klasse = 'klingenwacht') {
  return { ...HELD_FARBEN[aussehen % HELD_FARBEN.length], leg: '#3a2e4a', sword: klasse !== 'splitterschuetze', bow: klasse === 'splitterschuetze' };
}

const O = '#1e1622';
/** Zeichnet eine Figur. dir: 0 unten, 1 links, 2 rechts, 3 oben. frame 0–3. */
function drawChar(x, a, b, L, dir, frame) {
  const { f, p, shadow } = pen(x);
  const bob = frame === 1 || frame === 3 ? -1 : 0;
  const stepA = frame === 1 ? 2 : frame === 3 ? -2 : 0; // Beinversatz
  shadow(a - 6, b - 2, 12, 4, 0.35);
  const top = b - 24 + bob;
  if (dir === 1 || dir === 2) {
    // Seitenansicht, nach links gezeichnet; rechts wird gespiegelt
    f(O, a - 3 + stepA, b - 7, 3, 7); f(L.leg, a - 2 + stepA, b - 7, 2, 6);
    f(O, a - 1 - stepA, b - 7, 3, 7); f(L.leg, a - stepA, b - 7, 2, 6);
    f('#3a2818', a - 3 + stepA, b - 1, 3, 1); f('#3a2818', a - 1 - stepA, b - 1, 3, 1);
    if (L.cape) { f(L.cape, a + 1, top + 9, 4, 12); f(L.capeL, a + 1, top + 9, 1, 10); }
    f(O, a - 4, top + 8, 9, 10); f(L.body, a - 3, top + 9, 7, 8); f(L.bodyL, a - 3, top + 9, 3, 6); f(L.bodyD, a + 2, top + 9, 2, 8);
    if (L.apron) f(L.apron, a - 3, top + 12, 3, 6);
    f('#3a2818', a - 3, top + 15, 7, 1);
    // Arm schwingt
    f(O, a - 1 + stepA / 2, top + 10, 3, 7); f(L.bodyD, a + stepA / 2, top + 10, 1, 6); f(L.skin, a + stepA / 2, top + 16, 1, 1);
    f(O, a - 4, top, 9, 9); f(L.skin, a - 4, top + 2, 7, 6); f(L.hair, a - 3, top, 8, 4); f(L.hair, a + 1, top + 2, 4, 5); f(L.hairL, a - 2, top, 4, 1);
    p(O, a - 2, top + 4); p('#d89a7a', a - 5, top + 5); p('#d89a7a', a - 1, top + 6);
    if (L.beard) { f(L.hair, a - 3, top + 6, 4, 3); }
    if (L.sword) { f('#3c3640', a + 3, top + 6, 2, 2); f('#d8d8e8', a + 4, top + 4, 1, 3); f('#8a8aa0', a + 3, top + 8, 1, 8); }
    if (L.bow) { f('#6a4a2a', a - 6, top + 13, 7, 2); f('#3c3640', a - 6, top + 11, 1, 6); p('#d8d8e8', a - 7, top + 13); }
    return;
  }
  // Beine
  const l1 = frame === 1 ? -1 : 0, l2 = frame === 3 ? -1 : 0;
  f(O, a - 4, b - 7 + l1, 3, 7 - l1); f(L.leg, a - 3, b - 7 + l1, 2, 6 - l1);
  f(O, a + 1, b - 7 + l2, 3, 7 - l2); f(L.leg, a + 2, b - 7 + l2, 2, 6 - l2);
  f('#3a2818', a - 4, b - 1 + l1, 3, 1); f('#3a2818', a + 1, b - 1 + l2, 3, 1);
  if (dir === 3) { // von hinten
    f(O, a - 6, top + 8, 12, 10); f(L.body, a - 5, top + 9, 10, 8);
    if (L.cape) { f(L.cape, a - 5, top + 9, 10, 10); f(L.capeL, a - 5, top + 9, 2, 9); f(O, a - 5, top + 18, 10, 1); }
    f(O, a - 7, top + 9, 2, 7); f(O, a + 5, top + 9, 2, 7); f(L.skin, a - 7, top + 15, 1, 1); f(L.skin, a + 6, top + 15, 1, 1);
    if (L.sword) { f('#d8d8e8', a + 2, top + 2, 1, 6); f('#3c3640', a + 1, top + 8, 3, 1); f('#8a8aa0', a + 2, top + 9, 1, 7); }
    if (L.bow) { f('#6a4a2a', a - 1, top + 9, 2, 9); f('#3c3640', a - 4, top + 10, 8, 1); }
    f(O, a - 5, top, 10, 9); f(L.hair, a - 4, top, 8, 8); f(L.hairL, a - 3, top, 4, 2); f(L.hair, a - 5, top + 2, 10, 5);
    return;
  }
  // von vorn
  if (L.cape) { f(L.cape, a - 6, top + 9, 1, 10); f(L.cape, a + 5, top + 9, 1, 10); }
  f(O, a - 6, top + 8, 12, 10); f(L.body, a - 5, top + 9, 10, 8); f(L.bodyL, a - 5, top + 9, 3, 6); f(L.bodyD, a + 3, top + 9, 2, 8);
  if (L.apron) { f(L.apron, a - 3, top + 11, 6, 7); f('#c8c0b0', a + 1, top + 11, 2, 7); }
  f('#3a2818', a - 5, top + 15, 10, 1); p('#e0c070', a, top + 15);
  const sw = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  f(O, a - 7, top + 9 + sw, 2, 7); f(O, a + 5, top + 9 - sw, 2, 7); f(L.skin, a - 7, top + 15 + sw, 1, 1); f(L.skin, a + 6, top + 15 - sw, 1, 1);
  if (L.sword) { f('#d8d8e8', a + 5, top + 1, 1, 6); p('#ffffff', a + 5, top + 1); }
  if (L.bow) { f('#6a4a2a', a + 5, top + 12, 2, 6); f('#3c3640', a + 3, top + 12, 6, 1); }
  f(O, a - 5, top, 10, 9); f(L.skin, a - 4, top + 1, 8, 7); f('#d89a7a', a + 2, top + 4, 2, 4);
  f(L.hair, a - 5, top - 1, 10, 4); f(L.hairL, a - 4, top - 1, 4, 1); f(L.hair, a - 5, top + 2, 2, 4); p(L.hair, a + 3, top + 2);
  f(O, a - 2, top + 4, 1, 2); f(O, a + 1, top + 4, 1, 2); p('#ffffff', a - 2, top + 4); p('#ffffff', a + 1, top + 4);
  if (L.beard) { f(L.hair, a - 3, top + 6, 6, 3); f(L.hairL, a - 2, top + 6, 2, 1); } else p('#c07a6a', a, top + 7);
}

/** Bilder-Atlas einer Figur: frames[dir][frame] = { cv, ox, oy } */
export function charFrames(name) {
  const L = typeof name === 'object' ? name : LOOKS[name] || LOOKS.held, out = [];
  for (let dir = 0; dir < 4; dir++) {
    out[dir] = [];
    for (let fr = 0; fr < 4; fr++) {
      const cv = canvas(20, 28), x = cv.getContext('2d');
      if (dir === 2) { x.translate(20, 0); x.scale(-1, 1); }
      drawChar(x, 10, 26, L, dir, fr);
      out[dir][fr] = { cv, ox: 10, oy: 26 };
    }
  }
  return out;
}
