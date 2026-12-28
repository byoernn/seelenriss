// Figuren 16 × 24 Pixel in 4 Richtungen mit 4 Lauf-Bildern. Anker: Mitte der Füße.
import { canvas, pen } from './noise.js';

export const LOOKS = {
  held: { hair: '#5a3a22', hairL: '#7a5232', body: '#2f8a8a', bodyL: '#4fb0a8', bodyD: '#1f5a60', leg: '#3a2e4a', cape: '#6a3050', capeL: '#8a4068', skin: '#f0c09a', sword: true },
  // Rian, Kajas Bruder (verborgenes Ende): gleiches helles Haar, schlichte Jacke, wirkt jünger.
  rian: { hair: '#d8d0c0', hairL: '#f4f0e8', body: '#3a5a7a', bodyL: '#5a7a9a', bodyD: '#22384e', leg: '#2e2a3a', skin: '#e8b48a' },
  kaja: { hair: '#d8d0c0', hairL: '#f4f0e8', body: '#7a3a6a', bodyL: '#a05a8a', bodyD: '#4a2040', leg: '#3a2e3a', cape: '#2a2a44', capeL: '#3a3a5a', skin: '#e8b48a' },
  haendler: { hair: '#2a1a10', hairL: '#4a3020', body: '#c08a2a', bodyL: '#e0b050', bodyD: '#8a5a18', leg: '#4a3a2a', skin: '#d89a6a', apron: '#e8e0d0' },
  ysolde: { hair: '#2a1a30', hairL: '#4a3050', body: '#2c4678', bodyL: '#3a5a9a', bodyD: '#1f2f5a', leg: '#2a2a3a', cape: '#8e3329', capeL: '#b5473a', skin: '#e8b48a' },
  ansgar: { hair: '#6a6a7a', hairL: '#9a9aaa', body: '#3a7a52', bodyL: '#5a9c6a', bodyD: '#1f3a2e', leg: '#3a3a3a', skin: '#f0c09a', apron: '#7a5236', beard: true },
  berit: { hair: '#b5473a', hairL: '#d46a50', body: '#5a5560', bodyL: '#7a7280', bodyD: '#3a3640', leg: '#3a2a20', skin: '#e0a07a', apron: '#4a3222' },
  wilma: { hair: '#c8c0a0', hairL: '#e8e0c8', body: '#5a7a3a', bodyL: '#7a9a50', bodyD: '#3a5a28', leg: '#4a3a2a', skin: '#e8b48a', apron: '#d8c8a0' },
  fenno: { hair: '#3a2a1a', hairL: '#5a4a3a', body: '#4a3a6a', bodyL: '#6a5a8a', bodyD: '#2a1e40', leg: '#2a2a3a', skin: '#f0c09a', cape: '#2a1e40', capeL: '#3a2e50' },
  wache: { hair: '#5a5560', hairL: '#958c97', body: '#7a7280', bodyL: '#b3aab0', bodyD: '#4a4550', leg: '#3a3a4a', skin: '#e0a07a', cape: '#2c4678', capeL: '#3a5a9a' },
  mira: { hair: '#e0a030', hairL: '#f2c050', body: '#c06a8a', bodyL: '#e08aa8', bodyD: '#8a4060', leg: '#4a3a4a', skin: '#f0c09a' },
  bauer: { hair: '#8a8478', hairL: '#b8b2a6', body: '#6a5a3a', bodyL: '#8a7a50', bodyD: '#4a3a22', leg: '#3a3028', skin: '#c98d5e', skinD: '#a86e46', apron: '#7a9a50', beard: 1, kraeftig: true },
  tamas: { hair: '#4e4858', hairL: '#7e7490', body: '#3a5a3a', bodyL: '#5a7a4a', bodyD: '#22381f', leg: '#3a2e22', skin: '#8a5636', skinD: '#6c3e26', cape: '#5a4a2a', capeL: '#7a6a3a', frisur: 'zoepfe', bow: true },
  jorek: { hair: '#2a2430', hairL: '#4a4050', body: '#3a4a6a', bodyL: '#5a6a8a', bodyD: '#222c44', leg: '#2a2a32', skin: '#c98d5e', skinD: '#a86e46', apron: '#e8e0d0', beard: 1 },
  mara: { hair: '#6a4a2a', hairL: '#8a6a42', body: '#5a5a3a', bodyL: '#7a7a50', bodyD: '#3a3a22', leg: '#3a3028', skin: '#e0a07a', apron: '#7a6a4a', frisur: 'kopftuch' },
  ottlieb: { hair: '#d8d4cc', hairL: '#f4f0ea', body: '#4a5a5a', bodyL: '#6a7a7a', bodyD: '#2a3a3a', leg: '#3a3a3a', skin: '#c98d5e', skinD: '#a86e46', beard: true },
  linn: { hair: '#d8b050', hairL: '#f0d070', body: '#4a7a8a', bodyL: '#6a9aaa', bodyD: '#2a4a5a', leg: '#3a3a4a', skin: '#f0c09a', frisur: 'zoepfe' },
  olm: { hair: '#8a6a4a', hairL: '#a88a6a', body: '#7a3a2a', bodyL: '#9a5a3a', bodyD: '#4a2018', leg: '#3a2a20', skin: '#f0b890', apron: '#efe4cc', beard: true },
};

/** Wahlmöglichkeiten für das Aussehen. Keine Geschlechtswahl; Haut, Haar und Kleidung sind getrennt. */
export const HAUT = [
  ['#f6d5b8', '#e0b090'], ['#f0c09a', '#d89a7a'], ['#e0a878', '#c08460'], ['#c98d5e', '#a86e46'],
  ['#a8704a', '#8a5636'], ['#8a5636', '#6c3e26'], ['#6a3e26', '#4e2c1a'], ['#5a3420', '#40241a'],
];
export const HAAR = [
  ['#4e4858', '#7e7490'], ['#644630', '#8c6a4a'], ['#8a4a26', '#b06a3a'], ['#d8b050', '#f0d070'],
  ['#b5473a', '#d46a50'], ['#b8b4b0', '#e8e4e0'], ['#3a5a9a', '#5a7ac0'], ['#7a3a8a', '#a05ab0'],
];
export const KLEIDUNG = [
  { body: '#2f8a8a', bodyL: '#4fb0a8', bodyD: '#1f5a60', cape: '#6a3050', capeL: '#8a4068' },
  { body: '#8e3329', bodyL: '#b5473a', bodyD: '#5a1f18', cape: '#2c4678', capeL: '#3a5a9a' },
  { body: '#3a7a52', bodyL: '#5a9c6a', bodyD: '#1f3a2e', cape: '#7a5236', capeL: '#9a6a46' },
  { body: '#4a3a6a', bodyL: '#6a5a8a', bodyD: '#2a1e40', cape: '#3a7a52', capeL: '#5a9c6a' },
  { body: '#5a5560', bodyL: '#7a7280', bodyD: '#3a3640', cape: '#8e3329', capeL: '#b5473a' },
  { body: '#c08a2a', bodyL: '#e0b050', bodyD: '#8a5a18', cape: '#2a2a44', capeL: '#3a3a5a' },
  // Ab hier Händlerware (Laden auf dem Markt, nur für das Aussehen)
  { body: '#2a3456', bodyL: '#3e4c78', bodyD: '#181e34', cape: '#a8b0c0', capeL: '#d0d6e2' },
  { body: '#6a1e2a', bodyL: '#8e2e3a', bodyD: '#40121a', cape: '#c89a3a', capeL: '#e8c060' },
  { body: '#5a6232', bodyL: '#7a8446', bodyD: '#383e1e', cape: '#6a4a2a', capeL: '#8a6a3e' },
  { body: '#5a2e7a', bodyL: '#7a46a0', bodyD: '#361a4a', cape: '#2a8a80', capeL: '#4ab0a4' },
  { body: '#c8b08a', bodyL: '#e2d0ae', bodyD: '#9a845e', cape: '#a8502e', capeL: '#c86a42' },
  { body: '#c8ccd6', bodyL: '#eceef4', bodyD: '#9096a4', cape: '#3a5a9a', capeL: '#5a7ac0' },
];
/** Die ersten 6 Kleidungen gibt es beim Anlegen, die übrigen beim Händler. */
export const KLEIDUNG_START = 6;
export const FRISUREN = ['kurz', 'lang', 'glatze', 'fade', 'afro', 'locken', 'zoepfe', 'kopftuch', 'turban'];
export const FORMEN = ['schmal', 'kraeftig'];
export const BAERTE = ['keiner', 'stoppeln', 'voll'];

/** Zufälliges Aussehen. Der Start ist absichtlich nicht der hellste Hautton. */
export function zufallsAussehen(r = Math.random) {
  const i = (n) => Math.floor(r() * n);
  return { haut: i(HAUT.length), frisur: i(FRISUREN.length), haar: i(HAAR.length - 2), form: i(2), bart: r() < 0.2 ? 1 + i(2) : 0, brille: r() < 0.15, kleidung: i(KLEIDUNG_START) };
}

/** Altes Aussehen (Zahl 0–5) in das neue Format bringen. */
const ALT = [[1, 2], [1, 3], [5, 0], [2, 4], [6, 5], [3, 1]];
export function normAussehen(a) {
  if (a && typeof a === 'object') {
    // Werte aus dem Spielstand begrenzen: ganze Zahlen im gültigen Bereich.
    const r = (v, n, d) => (Number.isInteger(v) && v >= 0 && v < n ? v : d);
    return { haut: r(a.haut, HAUT.length, 1), frisur: r(a.frisur, FRISUREN.length, 0), haar: r(a.haar, HAAR.length, 2), form: r(a.form, FORMEN.length, 0),
      bart: r(a.bart, BAERTE.length, 0), brille: !!a.brille, kleidung: r(a.kleidung, KLEIDUNG.length, 0) };
  }
  const n = (Number(a) || 0) % 6;
  return { haut: ALT[n][0], frisur: 0, haar: ALT[n][1], form: 0, bart: 0, brille: false, kleidung: n };
}

/** Zeichen-Daten der spielbaren Figur aus Aussehen und Klasse. */
export function heldLook(aussehen = 0, klasse = 'klingenwacht') {
  const a = normAussehen(aussehen);
  const [skin, skinD] = HAUT[a.haut % HAUT.length], [hair, hairL] = HAAR[a.haar % HAAR.length];
  return {
    ...KLEIDUNG[a.kleidung % KLEIDUNG.length], skin, skinD, hair, hairL, leg: '#3a2e4a',
    frisur: FRISUREN[a.frisur % FRISUREN.length], kraeftig: a.form === 1, beard: a.bart, brille: !!a.brille,
    tracht: KLASSEN_TRACHT[klasse] ? klasse : 'klingenwacht',
    sword: klasse === 'klingenwacht' || !klasse, bow: klasse === 'splitterschuetze', stab: klasse === 'nebelweber', klingen: klasse === 'klingenlaeufer',
  };
}

// Tracht je Klasse: ein Umriss und eine Farbe, die man im Kampf auf einen Blick erkennt. Haut, Haare und Kleidung bleiben frei.
// Klingenwacht: breite Schultern und Schild, Rot. Splitterschütze: Köcher und Feder, Grün.
// Nebelweber: langes Gewand und hoher Kragen, Violett. Klingenläufer: wehender Schal, Orange.
const KLASSEN_TRACHT = { klingenwacht: ['#6e1c22', '#b8303a', '#e8685a'], splitterschuetze: ['#1c5230', '#349a4c', '#8ada78'], nebelweber: ['#3a2468', '#6c48b8', '#ac8cf0'], klingenlaeufer: ['#8a3c10', '#e8782a', '#ffc060'] };
const EISEN = ['#4a4a5e', '#9094ac', '#dce0f0'];
const O = '#1e1622', GLAS = '#c8c4d4', LINSE = '#a8d0e8';
const ST = '#6a4a2a', STL = '#8a6a3a', KR = '#7cf0d8', KRL = '#d8fff4', KL = '#d8d8e8', KG = '#3c3640';

function hairFront(f, p, L, a, top) {
  const H = L.hair, HL = L.hairL;
  switch (L.frisur) {
    case 'glatze': p('#ffffff30', a - 2, top + 1); f(L.skin, a - 4, top + 1, 8, 1); p(L.skin, a - 1, top + 1); break;
    case 'fade': f(H, a - 4, top - 1, 8, 3); f(HL, a - 3, top - 1, 3, 1); f(L.skinD, a - 5, top + 2, 1, 2); f(L.skinD, a + 4, top + 2, 1, 2); break;
    case 'afro':
      f(O, a - 7, top - 4, 14, 6); f(O, a - 7, top + 2, 2, 5); f(O, a + 5, top + 2, 2, 5);
      f(H, a - 6, top - 3, 12, 5); f(H, a - 6, top + 2, 1, 4); f(H, a + 5, top + 2, 1, 4);
      p(HL, a - 4, top - 2); p(HL, a - 1, top - 3); p(HL, a + 2, top - 2); p(HL, a - 5, top); p(HL, a + 3, top); break;
    case 'locken':
      f(O, a - 6, top - 2, 12, 4); f(H, a - 5, top - 2, 10, 4); f(H, a - 6, top + 1, 2, 5); f(H, a + 4, top + 1, 2, 5);
      p(HL, a - 4, top - 2); p(HL, a - 1, top - 1); p(HL, a + 2, top - 2); p(HL, a - 6, top + 3); p(HL, a + 5, top + 3); break;
    case 'zoepfe':
      f(H, a - 5, top - 1, 10, 3); for (let x = a - 4; x <= a + 3; x += 2) f(HL, x, top - 1, 1, 3);
      for (const x of [a - 6, a + 5]) { f(O, x, top + 2, 1, 9); for (let y = top + 2; y < top + 11; y++) p((y & 1) ? H : HL, x, y); } break;
    case 'kopftuch':
      f(O, a - 6, top - 2, 12, 12); f(L.cape || L.body, a - 5, top - 1, 10, 11); f(L.capeL || L.bodyL, a - 4, top - 1, 3, 1);
      f(O, a - 4, top + 1, 8, 7); f(L.skin, a - 3, top + 2, 6, 5); f(L.skinD, a + 1, top + 4, 2, 3); break;
    case 'turban': turban(f, p, L, a, top, 0); break;
    case 'lang':
      f(H, a - 5, top - 1, 10, 4); f(HL, a - 4, top - 1, 4, 1); f(H, a - 6, top + 1, 2, 9); f(H, a + 4, top + 1, 2, 9); f(HL, a - 6, top + 3, 1, 5); break;
    default: // kurz
      f(H, a - 5, top - 1, 10, 4); f(HL, a - 4, top - 1, 4, 1); f(H, a - 5, top + 2, 2, 4); p(H, a + 3, top + 2);
  }
}
/** Turban: runde Wicklung über der Stirn, schräge Bahnen, Schatten rechts. view 0 vorn, 1 Seite, 3 hinten. */
function turban(f, p, L, a, top, view) {
  const C = L.cape || L.body, CL = L.capeL || L.bodyL, S = '#00000055';
  const w = view === 1 ? 10 : 12, x0 = view === 1 ? a - 4 : a - 6, y0 = top - 5;
  // Umriss mit runden Ecken: Zeilen von oben, [Einzug links, Einzug rechts]
  const form = [[3, 3], [1, 1], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [1, 1]];
  form.forEach(([l, r], j) => f(O, x0 + l, y0 + j, w - l - r, 1));
  form.forEach(([l, r], j) => { if (j > 0 && j < form.length - 1) f(C, x0 + l + 1, y0 + j, w - l - r - 2, 1); });
  f(C, x0 + 2, y0 + 7, w - 4, 1);
  f(S, x0 + w - 3, y0 + 2, 2, 5); f(S, x0 + 2, y0 + 6, w - 4, 1);          // Schatten rechts und unten
  // zwei schräge Bahnen, Licht jeweils darüber
  for (const d of [0, 3]) for (let i = 0; i < w - 3; i += 2) {
    const y = y0 + 6 - d - (i >> 1) + (view === 3 ? 1 : 0);
    if (y <= y0 + 1 || y >= y0 + 7) continue;
    if (d === 0) { f(O, x0 + 1 + i, y, 2, 1); f(CL, x0 + 1 + i, y - 1, 2, 1); } else f(CL, x0 + 1 + i, y, 2, 1);
  }
  f(CL, x0 + 3, y0 + 1, 3, 1);
  if (view === 0) { p('#e0c070', a, y0 + 3); p('#7cf0d8', a, y0 + 2); p('#e0c070', a - 1, y0 + 3); p('#e0c070', a + 1, y0 + 3); }
  if (view === 1) { p('#e0c070', x0 + 1, y0 + 4); }
  if (view === 3) { f(L.skinD || L.skin, a - 4, top + 3, 8, 5); f(O, a - 4, top + 8, 8, 1); f(C, a - 1, y0 + 7, 3, 2); }
}
function hairBack(f, p, L, a, top) {
  const H = L.hair, HL = L.hairL;
  switch (L.frisur) {
    case 'glatze': f(L.skin, a - 4, top + 1, 8, 7); f(L.skinD, a - 4, top + 6, 8, 2); p('#ffffff30', a - 2, top + 2); break;
    case 'fade': f(H, a - 4, top, 8, 4); f(HL, a - 3, top, 3, 1); f(L.skinD, a - 4, top + 4, 8, 4); break;
    case 'afro': f(O, a - 7, top - 4, 14, 12); f(H, a - 6, top - 3, 12, 10); for (const [x, y] of [[-4, -2], [-1, -3], [2, -2], [-5, 1], [3, 1], [0, 3], [-3, 5]]) p(HL, a + x, top + y); break;
    case 'locken': f(O, a - 6, top - 2, 12, 11); f(H, a - 5, top - 1, 10, 9); for (const [x, y] of [[-3, 0], [1, 1], [-4, 4], [2, 4], [-1, 6]]) p(HL, a + x, top + y); break;
    case 'kopftuch': f(L.cape || L.body, a - 5, top - 1, 10, 10); f(L.capeL || L.bodyL, a - 4, top - 1, 3, 2); f(O, a - 2, top + 9, 4, 3); f(L.cape || L.body, a - 1, top + 9, 2, 2); break;
    case 'turban': turban(f, p, L, a, top, 3); break;
    case 'zoepfe': f(H, a - 4, top, 8, 8); for (let x = a - 3; x <= a + 3; x += 2) f(HL, x, top, 1, 7); for (const x of [a - 3, a + 2]) { f(O, x, top + 8, 1, 6); for (let y = top + 8; y < top + 14; y++) p((y & 1) ? H : HL, x, y); } break;
    case 'lang': f(H, a - 4, top, 8, 8); f(HL, a - 3, top, 4, 2); f(H, a - 5, top + 2, 10, 5); f(O, a - 5, top + 8, 10, 5); f(H, a - 4, top + 8, 8, 4); break;
    default: f(H, a - 4, top, 8, 8); f(HL, a - 3, top, 4, 2); f(H, a - 5, top + 2, 10, 5);
  }
}
function hairSide(f, p, L, a, top) {
  const H = L.hair, HL = L.hairL;
  switch (L.frisur) {
    case 'glatze': f(L.skin, a - 3, top + 1, 7, 2); p('#ffffff30', a - 1, top + 1); break;
    case 'fade': f(H, a - 3, top, 7, 2); f(HL, a - 2, top, 3, 1); f(L.skinD, a + 2, top + 2, 2, 3); break;
    case 'afro': f(O, a - 5, top - 3, 11, 9); f(H, a - 4, top - 2, 9, 7); f(H, a + 1, top + 2, 4, 5); p(HL, a - 2, top - 1); p(HL, a + 2, top - 1); p(HL, a + 3, top + 2); break;
    case 'locken': f(O, a - 4, top - 2, 10, 5); f(H, a - 3, top - 1, 8, 4); f(H, a + 1, top + 2, 4, 6); p(HL, a - 1, top - 1); p(HL, a + 3, top + 1); p(HL, a + 2, top + 5); break;
    case 'kopftuch': f(L.cape || L.body, a - 3, top - 1, 8, 4); f(L.cape || L.body, a + 1, top + 2, 4, 8); f(L.capeL || L.bodyL, a - 2, top - 1, 3, 1); break;
    case 'turban': turban(f, p, L, a, top, 1); break;
    case 'zoepfe': f(H, a - 3, top, 8, 3); f(H, a + 1, top + 2, 4, 4); for (let x = a - 2; x <= a + 3; x += 2) p(HL, x, top); f(O, a + 3, top + 6, 1, 8); for (let y = top + 6; y < top + 14; y++) p((y & 1) ? H : HL, a + 3, y); break;
    case 'lang': f(H, a - 3, top, 8, 4); f(H, a + 1, top + 2, 4, 9); f(HL, a - 2, top, 4, 1); break;
    default: f(H, a - 3, top, 8, 4); f(H, a + 1, top + 2, 4, 5); f(HL, a - 2, top, 4, 1);
  }
}

/** Zeichnet eine Figur. dir: 0 unten, 1 links, 2 rechts, 3 oben. frame 0–3. */
function drawChar(x, a, b, L, dir, frame) {
  const { f, p, shadow } = pen(x);
  const skinD = L.skinD || '#d89a7a';
  if (!L.skinD) L = { ...L, skinD };
  const beard = L.beard === true ? 2 : L.beard || 0, k = L.kraeftig ? 1 : 0;
  const bob = frame === 1 || frame === 3 ? -1 : 0;
  const stepA = frame === 1 ? 2 : frame === 3 ? -2 : 0; // Beinversatz
  shadow(a - 6 - k, b - 2, 12 + 2 * k, 4, 0.35);
  const top = b - 24 + bob;
  if (dir === 1 || dir === 2) {
    // Seitenansicht, nach links gezeichnet; rechts wird gespiegelt
    f(O, a - 3 + stepA, b - 7, 3, 7); f(L.leg, a - 2 + stepA, b - 7, 2, 6);
    f(O, a - 1 - stepA, b - 7, 3, 7); f(L.leg, a - stepA, b - 7, 2, 6);
    f('#3a2818', a - 3 + stepA, b - 1, 3, 1); f('#3a2818', a - 1 - stepA, b - 1, 3, 1);
    if (L.cape) { f(L.cape, a + 1 + k, top + 9, 4, 12); f(L.capeL, a + 1 + k, top + 9, 1, 10); }
    f(O, a - 4 - k, top + 8, 9 + 2 * k, 10); f(L.body, a - 3 - k, top + 9, 7 + 2 * k, 8); f(L.bodyL, a - 3 - k, top + 9, 3, 6); f(L.bodyD, a + 2 + k, top + 9, 2, 8);
    if (L.apron) f(L.apron, a - 3, top + 12, 3, 6);
    f('#3a2818', a - 3 - k, top + 15, 7 + 2 * k, 1);
    // Arm schwingt
    f(O, a - 1 + stepA / 2, top + 10, 3, 7); f(L.bodyD, a + stepA / 2, top + 10, 1, 6); f(L.skin, a + stepA / 2, top + 16, 1, 1);
    f(O, a - 4, top, 9, 9); f(L.skin, a - 4, top + 2, 7, 6);
    hairSide(f, p, L, a, top);
    p(O, a - 2, top + 4); p(skinD, a - 5, top + 5); p(skinD, a - 1, top + 6);
    if (beard === 1) { p(L.hair, a - 3, top + 6); p(L.hair, a - 1, top + 6); p(L.hair, a - 2, top + 7); }
    if (beard === 2) f(L.hair, a - 3, top + 6, 4, 3);
    if (L.brille) { p(GLAS, a - 4, top + 4); p(LINSE, a - 3, top + 4); f(GLAS, a - 1, top + 4, 2, 1); }
    if (L.sword) { f('#3c3640', a + 3 + k, top + 6, 2, 2); f('#d8d8e8', a + 4 + k, top + 4, 1, 3); f('#8a8aa0', a + 3 + k, top + 8, 1, 8); }
    if (L.bow) { f('#6a4a2a', a - 6, top + 13, 7, 2); f('#3c3640', a - 6, top + 11, 1, 6); p('#d8d8e8', a - 7, top + 13); }
    if (L.stab) { const sx = a - 7; f(O, sx - 1, top - 1, 3, 21); f(ST, sx, top + 1, 1, 19); p(STL, sx, top + 3); f(O, sx - 2, top - 4, 5, 5); f(KR, sx - 1, top - 3, 3, 3); p(KRL, sx, top - 3); }
    if (L.klingen) { f(KG, a + 3 + k, top + 12, 2, 1); f(KL, a + 4 + k, top + 9, 1, 3); const hx = a - 1 + stepA / 2; f(KG, hx, top + 16, 1, 1); f(KL, hx - 4, top + 16, 4, 1); p('#ffffff', hx - 4, top + 16); }
    return;
  }
  // Beine
  const l1 = frame === 1 ? -1 : 0, l2 = frame === 3 ? -1 : 0;
  f(O, a - 4, b - 7 + l1, 3, 7 - l1); f(L.leg, a - 3, b - 7 + l1, 2, 6 - l1);
  f(O, a + 1, b - 7 + l2, 3, 7 - l2); f(L.leg, a + 2, b - 7 + l2, 2, 6 - l2);
  f('#3a2818', a - 4, b - 1 + l1, 3, 1); f('#3a2818', a + 1, b - 1 + l2, 3, 1);
  if (dir === 3) { // von hinten
    f(O, a - 6 - k, top + 8, 12 + 2 * k, 10); f(L.body, a - 5 - k, top + 9, 10 + 2 * k, 8);
    if (L.cape) { f(L.cape, a - 5, top + 9, 10, 10); f(L.capeL, a - 5, top + 9, 2, 9); f(O, a - 5, top + 18, 10, 1); }
    f(O, a - 7 - k, top + 9, 2, 7); f(O, a + 5 + k, top + 9, 2, 7); f(L.skin, a - 7 - k, top + 15, 1, 1); f(L.skin, a + 6 + k, top + 15, 1, 1);
    if (L.sword) { f('#d8d8e8', a + 2, top + 2, 1, 6); f('#3c3640', a + 1, top + 8, 3, 1); f('#8a8aa0', a + 2, top + 9, 1, 7); }
    if (L.bow) { f('#6a4a2a', a - 1, top + 9, 2, 9); f('#3c3640', a - 4, top + 10, 8, 1); }
    if (L.stab) { f(ST, a + 6 + k, top - 1, 1, 18); f(KR, a + 5 + k, top - 3, 3, 2); }
    if (L.klingen) { for (let i = 0; i < 9; i++) { const c = i < 2 ? KG : i === 2 ? '#e0c070' : KL; p(c, a - 7 + i, top + 7 + i); p(c, a + 6 - i, top + 7 + i); } }
    f(O, a - 5, top, 10, 9);
    hairBack(f, p, L, a, top);
    return;
  }
  // von vorn
  if (L.cape) { f(L.cape, a - 6 - k, top + 9, 1, 10); f(L.cape, a + 5 + k, top + 9, 1, 10); }
  f(O, a - 6 - k, top + 8, 12 + 2 * k, 10); f(L.body, a - 5 - k, top + 9, 10 + 2 * k, 8); f(L.bodyL, a - 5 - k, top + 9, 3, 6); f(L.bodyD, a + 3 + k, top + 9, 2, 8);
  if (L.apron) { f(L.apron, a - 3, top + 11, 6, 7); f('#c8c0b0', a + 1, top + 11, 2, 7); }
  f('#3a2818', a - 5 - k, top + 15, 10 + 2 * k, 1); p('#e0c070', a, top + 15);
  const sw = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  f(O, a - 7 - k, top + 9 + sw, 2, 7); f(O, a + 5 + k, top + 9 - sw, 2, 7); f(L.skin, a - 7 - k, top + 15 + sw, 1, 1); f(L.skin, a + 6 + k, top + 15 - sw, 1, 1);
  if (L.sword) { f('#d8d8e8', a + 5 + k, top + 1, 1, 6); p('#ffffff', a + 5 + k, top + 1); }
  if (L.bow) { f('#6a4a2a', a + 5 + k, top + 12, 2, 6); f('#3c3640', a + 3 + k, top + 12, 6, 1); }
  if (L.stab) { const sx = a + 6 + k; f(O, sx - 1, top - 1, 3, 20 - sw); f(ST, sx, top, 1, 18 - sw); p(STL, sx, top + 4); f(O, sx - 2, top - 4, 5, 5); f(KR, sx - 1, top - 3, 3, 3); p(KRL, sx - 1, top - 3); }
  if (L.klingen) { for (const [bx, by] of [[a - 7 - k, top + 16 + sw], [a + 6 + k, top + 16 - sw]]) { f(KG, bx, by, 1, 1); f(KL, bx, by + 1, 1, 5); p('#ffffff', bx, by + 1); } }
  f(O, a - 5, top, 10, 9); f(L.skin, a - 4, top + 1, 8, 7); f(skinD, a + 2, top + 4, 2, 4);
  hairFront(f, p, L, a, top);
  f(O, a - 2, top + 4, 1, 2); f(O, a + 1, top + 4, 1, 2); p('#ffffff', a - 2, top + 4); p('#ffffff', a + 1, top + 4);
  if (L.brille) { p(GLAS, a - 3, top + 4); f(GLAS, a - 1, top + 4, 2, 1); p(GLAS, a + 2, top + 4); p(LINSE, a - 2, top + 3); p(LINSE, a + 1, top + 3); }
  if (beard === 2) { f(L.hair, a - 3, top + 6, 6, 3); f(L.hairL, a - 2, top + 6, 2, 1); }
  else { if (beard === 1) { for (let i = 0; i < 6; i++) p(L.hair, a - 3 + i, top + 6 + (i % 2)); } p('#c07a6a', a, top + 7); }
}

/** Teile der Tracht hinter der Figur. seite: Blick nach links, hinten: Rückenansicht. */
function trachtHinten({ f, p }, a, b, top, L, dir, frame) {
  const [D, M, H] = KLASSEN_TRACHT[L.tracht], k = L.kraeftig ? 1 : 0, seite = dir === 1 || dir === 2, w = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  if (L.tracht === 'splitterschuetze' && dir !== 3) { // Köcher mit drei Pfeilen über der Schulter
    const x = seite ? a + 4 + k : a + 4 + k, y = seite ? top + 5 : top + 3;
    f(O, x - 1, y, 5, 9); f('#6a4424', x, y + 1, 3, 8); f('#8e6234', x, y + 1, 1, 8);
    for (let i = 0; i < 3; i++) { f(O, x - 1 + i * 2, y - 5 + (i & 1), 1, 5); f('#e8e4d4', x + i * 2 - 1, y - 5 + (i & 1), 1, 2); f(H, x + i * 2 - 1, y - 3 + (i & 1), 1, 2); }
  }
  if (L.tracht === 'klingenlaeufer') { // Schal weht hinter der Figur
    const x = seite ? a + 3 : a + 4;
    for (let i = 0; i < 9; i++) { const y = top + (seite ? 8 : 6) + Math.round(Math.sin(i * 0.8 + w * 1.4) * 1.4) + (seite ? 0 : Math.floor(i / 4)); f(O, x + i, y - 1, 1, 5 - (i > 6 ? 1 : 0)); f(i % 4 === 3 ? D : M, x + i, y, 1, 3 - (i > 6 ? 1 : 0)); if (i < 7) p(H, x + i, y); }
  }
  if (L.tracht === 'klingenwacht' && dir !== 3 && !seite) { f(O, a - 7 - k, top + 9, 14 + 2 * k, 11); f(D, a - 6 - k, top + 10, 12 + 2 * k, 9); }
}
/** Teile der Tracht vor der Figur. */
function trachtVorn({ f, p }, a, b, top, L, dir, frame) {
  const [D, M, H] = KLASSEN_TRACHT[L.tracht], k = L.kraeftig ? 1 : 0, seite = dir === 1 || dir === 2, w = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  if (L.tracht === 'klingenwacht') {
    const platte = (x, n) => { f(O, x - 1, top + 6, n + 2, 5); f(EISEN[1], x, top + 7, n, 3); f(EISEN[2], x, top + 7, n - 1, 1); f(EISEN[0], x, top + 9, n, 1); };
    if (seite) {
      platte(a - 2 - k, 5); f(O, a + 3 + k, top + 9, 4, 12); f(M, a + 3 + k, top + 9, 3, 11); f(H, a + 3 + k, top + 9, 1, 9); // kurzer Umhang
      f(O, a - 7 - k, top + 10, 5, 10); f(M, a - 6 - k, top + 11, 3, 8); f(H, a - 6 - k, top + 11, 1, 7); f('#ffd9a0', a - 5 - k, top + 13, 1, 4); // Schild von der Seite
    } else if (dir === 3) {
      f(O, a - 6 - k, top + 9, 12 + 2 * k, 12); f(M, a - 5 - k, top + 9, 10 + 2 * k, 11); f(H, a - 5 - k, top + 9, 2, 10); f(D, a + 2 + k, top + 9, 3, 11); platte(a - 8 - k, 4); platte(a + 4 + k, 4);
    } else { // Schild am linken Arm, Schulterplatten
      platte(a - 8 - k, 4); platte(a + 4 + k, 4);
      const x = a - 10 - k, y = top + 11 + w; f(O, x, y, 8, 8); f(O, x + 1, y + 8, 6, 1); f(O, x + 2, y + 9, 4, 1); f(M, x + 1, y + 1, 6, 7); f(M, x + 2, y + 8, 4, 1); f(H, x + 1, y + 1, 2, 6); f('#ffd9a0', x + 3, y + 2, 2, 6); f('#ffd9a0', x + 2, y + 3, 1, 3); f('#fff4dc', x + 3, y + 2, 1, 4);
    }
  }
  if (L.tracht === 'splitterschuetze') {
    // Stirnband mit langer Feder, Schulterriemen
    if (dir === 3) { f(O, a - 1 - k, top + 7, 6, 11); f('#6a4424', a - k, top + 8, 4, 9); f('#8e6234', a - k, top + 8, 1, 9); for (let i = 0; i < 3; i++) { f(O, a - 1 - k + i * 2, top + 2, 1, 6); f(H, a - k + i * 2, top + 3, 1, 4); p('#e8e4d4', a - k + i * 2, top + 2); } }
    else for (let i = 0; i < 7; i++) { p('#4a3020', seite ? a + 3 + k - i : a + 4 + k - i, top + 9 + i); }
    f(M, a - (seite ? 4 : 5), top + 2, seite ? 8 : 10, 1); f(D, a + (seite ? 3 : 4), top + 2, 1, 1);
    const x = seite ? a + 2 : dir === 3 ? a - 4 : a + 3, r = seite ? 1 : dir === 3 ? -1 : 1;
    for (let i = 0; i < 7; i++) { f(O, x + r * (i >> 1) - 1, top + 1 - i, 4, 1); f(i > 4 ? '#f0f4d8' : i % 2 ? M : H, x + r * (i >> 1), top + 1 - i, 2, 1); } p(O, x + r * 3, top - 6); p(O, x + r * 3 + 1, top - 6);
  }
  if (L.tracht === 'nebelweber') { // Gewand bis zum Boden, breiter Saum, hoher Kragen
    const o = seite ? 4 : 5; f(O, a - o - 1 - k, top + 15, 2 * o + 2 + 2 * k, 4); f(O, a - o - 2 - k, top + 18, 2 * o + 4 + 2 * k, b - top - 18);
    f(M, a - o - k, top + 15, 2 * o + 2 * k, 4); f(M, a - o - 1 - k, top + 18, 2 * o + 2 + 2 * k, b - top - 19); f(H, a - o - k, top + 16, 2, b - top - 18); f(D, a + o - 2 + k, top + 15, 3, b - top - 16); f(D, a - 1 + w, top + 17, 1, b - top - 18);
    f('#e0c8ff', a - o - 1 - k, b - 2, 2 * o + 2 + 2 * k, 1); f('#e0c070', a - o - k, top + 15, 2 * o + 2 * k, 1);
    if (dir === 3) { f(O, a - 6, top + 5, 12, 5); f(M, a - 5, top + 6, 10, 4); f(H, a - 5, top + 6, 3, 1); }
    else if (seite) { f(O, a + 1, top + 4, 5, 6); f(M, a + 2, top + 5, 3, 5); f(H, a + 2, top + 5, 1, 4); f(M, a - 3, top + 8, 6, 2); }
    else { f(O, a - 7, top + 4, 3, 6); f(O, a + 4, top + 4, 3, 6); f(M, a - 6, top + 5, 2, 5); f(M, a + 4, top + 5, 2, 5); f(H, a - 6, top + 5, 1, 4); f(M, a - 4, top + 9, 8, 1); }
  }
  if (L.tracht === 'klingenlaeufer') { // Schal um Hals und Kinn, Gürtel, helle Wickel an den Beinen
    if (dir === 3) f(M, a - 5, top + 7, 10, 3); else if (seite) { f(O, a - 5, top + 6, 9, 4); f(M, a - 4, top + 7, 8, 3); f(H, a - 4, top + 7, 4, 1); }
    else { f(O, a - 6, top + 6, 12, 4); f(M, a - 5, top + 7, 10, 3); f(H, a - 5, top + 7, 5, 1); f(D, a + 2, top + 8, 3, 2); }
    f(M, a - (seite ? 3 : 5) - k, top + 15, (seite ? 7 : 10) + 2 * k, 1);
  }
}

export const BREIT = 28, HOCH = 36;
/** Bilder-Atlas einer Figur: frames[dir][frame] = { cv, ox, oy } */
export function charFrames(name) {
  const L = typeof name === 'object' ? name : LOOKS[name] || LOOKS.held, out = [];
  for (let dir = 0; dir < 4; dir++) {
    out[dir] = [];
    for (let fr = 0; fr < 4; fr++) {
      const cv = canvas(BREIT, HOCH), x = cv.getContext('2d'), S = pen(x);
      if (dir === 2) { x.translate(BREIT, 0); x.scale(-1, 1); }
      const a = BREIT / 2, b = HOCH - 2, top = b - 24 + (fr === 1 || fr === 3 ? -1 : 0);
      if (L.tracht) trachtHinten(S, a, b, top, L, dir, fr);
      drawChar(x, a, b, L, dir, fr);
      if (L.tracht) trachtVorn(S, a, b, top, L, dir, fr);
      out[dir][fr] = { cv, ox: a, oy: b };
    }
  }
  return out;
}
