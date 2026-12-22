// Pixel-Fenster: Rahmen und Knöpfe als Pixelgrafik für die HTML-Fenster (Dienste, Einstellungen, Auswahl).
// Die Fenster bleiben HTML, damit Vorlesen, Tastatur und Übersetzung funktionieren. Nur das Aussehen ist Pixelgrafik.
// Ein Schriftpixel ist immer eine ganze Zahl von Gerätepixeln (--p in CSS-Pixeln), damit Kanten scharf bleiben.
import { canvas } from '../art/noise.js';

const D = '#0b0812', GOLD = '#c9b48a', HELL = '#efd9a8', DUNKEL = '#7a6646', TIEF = '#2a2238', FLAECHE = '#1e1830', TUERKIS = '#7cf0d8';

/** Zeichnet ein Bild aus Zeichen: jedes Zeichen ist eine Farbe aus `farben`, '.' ist durchsichtig. */
function bild(zeilen, farben) {
  const h = zeilen.length, w = zeilen[0].length, c = canvas(w, h), x = c.getContext('2d');
  zeilen.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] !== '.') { x.fillStyle = farben[r[i]]; x.fillRect(i, j, 1, 1); } });
  return c;
}

/** Fenster: 20 × 20, Rand 8 Pixel: dunkle Kante, Goldleiste mit Licht oben links, in allen vier Ecken ein Stein in Türkis. */
function fensterBild() {
  const N = 20, c = canvas(N, N), x = c.getContext('2d');
  const r = (f, i, j, w, h) => { x.fillStyle = f; x.fillRect(i, j, w, h); };
  r(D, 1, 0, N - 2, N); r(D, 0, 1, N, N - 2);                  // dunkle Kante mit abgeschnittenen Ecken
  r(GOLD, 1, 1, N - 2, N - 2);                                  // Goldleiste
  r(HELL, 1, 1, N - 2, 1); r(HELL, 1, 1, 1, N - 2);             // Licht oben und links
  r(DUNKEL, 1, N - 2, N - 2, 1); r(DUNKEL, N - 2, 1, 1, N - 2); // Schatten unten und rechts
  r(DUNKEL, 4, 4, N - 8, N - 8); r(D, 5, 5, N - 10, N - 10);    // innere Kante
  r(TIEF, 6, 6, N - 12, 1); r(FLAECHE, 6, 7, N - 12, N - 13); r(FLAECHE, 7, 6, N - 13, N - 12);
  for (const [i, j] of [[1, 1], [N - 5, 1], [1, N - 5], [N - 5, N - 5]]) { // Steine 4 × 4
    r(D, i, j, 4, 4); r(TUERKIS, i + 1, j, 2, 4); r(TUERKIS, i, j + 1, 4, 2); r('#3a9c8a', i + 2, j + 2, 1, 1); r('#e8fff8', i + 1, j + 1, 1, 1);
    r(D, i, j, 1, 1); r(D, i + 3, j, 1, 1); r(D, i, j + 3, 1, 1); r(D, i + 3, j + 3, 1, 1);
  }
  return c;
}
/** Knopf: 8 × 8, Rand 3 Pixel, oben hell, unten dunkel. */
const KNOPF = [
  '.dddddd.',
  'dhhhhhhd',
  'dhffffkd',
  'dhffffkd',
  'dhffffkd',
  'dhffffkd',
  'dkkkkkkd',
  '.dddddd.',
];

function url(c, k) {
  const g = document.createElement('canvas'); g.width = c.width * k; g.height = c.height * k;
  const x = g.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, g.width, g.height);
  return `url(${g.toDataURL('image/png')})`;
}

let stand = 0;
/** Setzt die CSS-Variablen für Pixelgröße, Rahmen und Knöpfe. Bei jeder Änderung von devicePixelRatio neu. */
export function pixelFenster() {
  const dpr = window.devicePixelRatio || 1;
  if (dpr === stand) return; stand = dpr;
  const k = Math.max(2, Math.round(1.5 * dpr)), kh = Math.max(3, Math.round(2.2 * dpr));
  const s = document.documentElement.style;
  s.setProperty('--p', `${k / dpr}px`); s.setProperty('--ph', `${kh / dpr}px`); s.setProperty('--k', String(k));
  s.setProperty('--rahmen', url(fensterBild(), k));
  s.setProperty('--knopf', url(bild(KNOPF, { d: D, h: '#4a3e62', f: '#2a2238', k: '#16101f' }), k));
  s.setProperty('--knopf-an', url(bild(KNOPF, { d: D, h: '#c8fff2', f: TUERKIS, k: '#3a9c8a' }), k));
  s.setProperty('--knopf-gold', url(bild(KNOPF, { d: D, h: HELL, f: GOLD, k: DUNKEL }), k));
  s.setProperty('--knopf-rot', url(bild(KNOPF, { d: D, h: '#7a3a3a', f: '#3a1a20', k: '#20080c' }), k));
  s.setProperty('--slice-f', String(8 * k)); s.setProperty('--slice-k', String(3 * k));
}
export function initPixelFenster() {
  pixelFenster();
  addEventListener('resize', pixelFenster);
}
