// Kampfknöpfe als Pixelgrafik: Rand, Fläche, Abklingzeit, Zeichen und Zahl stehen in einem Bild je Knopf.
// Der Knopf selbst bleibt ein HTML-Knopf mit Text für Vorlesen und Tests.
import { text, measure } from '../art/font.js';
import { canvas } from '../art/noise.js';

/** Zeichen, 14 × 14. a dunkel bis e hell sind die Farben des Knopfs, w weiß, g Gold, h dunkles Gold, k Umriss. */
const Z = {
  schwert: ['...........kkk', '..........kwek', '.........kwedk', '........kwedk.', '.......kwedk..', '......kwedk...', '.k...kwedk....', 'kgk.kwedk.....', 'kggkwedk......', '.kggkdk.......', '..kggk........', '.khkggk.......', 'khhk.kk.......', 'kkk...........'],
  doppelklingen: ['kkk........kkk', 'kewk......kwek', 'kdewk....kwedk', '.kdewk..kwedk.', '..kdewkkwedk..', '...kdewwedk...', '....kdwedk....', '....kwedek....', 'k..kwedkdek..k', 'kgkwedkkdekgk.', '.kggdk..kdggk.', '.khggk..kgghk.', 'khhkgk..kgkhhk', 'kkk.k....k.kkk'],
  armbrust: ['......kk......', '..kkkkwwkkkk..', '.kghhhwehhhgk.', 'kgkkkkwekkkkgk', 'kk.k..we..k.kk', 'k...k.we.k...k', '.....kwek.....', '....kkwekk....', '.....kghk.....', '.....kghk.....', '.....kghkk....', '.....kghhk....', '.....kghk.....', '......kk......'],
  stab: ['....kkkkk.....', '...kdeeedk....', '..kdewwedk....', '..kdewedck....', '..kcdedcbk....', '...kcccbk.....', '..kgkkkgk.....', '...kghgk......', '....khk.......', '....khk.......', '....khk.......', '....khk.......', '....khk.......', '.....k........'],
  ausweichen: ['..............', '......kkk.....', '.d...kweek....', '....kweeek....', '.dd..kdeek....', '....kkddkk....', 'd..kwedddekk..', '..kwekdddkeek.', '.d.kkkdddkkk..', '....kdddek....', 'dd.kdekkddk...', '..kdek..kdek..', '.kddk....kdek.', '.kkk......kkk.'],
  schuss: ['..............', '........kkkk..', '......kkdeeek.', '.a...kdeewwek.', '...a.kdewwwwek', 'a...bkdewwwwek', '..a..kcdewwek.', '....bbkcdeedk.', '.a.b..kkcddk..', '...b.c.kkkk...', 'a.b.c.........', '...c..........', '.b............', '..............'],
  welle: ['..............', '..............', '.........kk...', '........kewk..', '...kk..kewdk..', '..kewk.kddck..', '..kddkkewdck..', '.kewdckddcbkk.', '.kddcbkcccbkek', 'kkccbbkcbbbkdk', 'kccbbbaabbakck', 'kcbbbaabbaakbk', 'kkkkkkkkkkkkkk', '..............'],
  sprung: ['......kk......', '.....keek.....', '....keweek....', '...kewddeek...', '..keekddkeek..', '..kkkkddkkkk..', '.....kddk.....', '.....kcck.....', '......kk......', '..k...cc...k..', '.kdk......kdk.', 'kdck.kkkk.kcdk', '.kkcccddccckk.', '...kkkkkkkk...'],
  schild: ['..kkkkkkkkkk..', '.kweeeeddddck.', '.kwdddddccck..', '.kedddwwccbk..', '.keddwwwwcbk..', '.keddwwwwcbk..', '.kedddwwccbk..', '.kdddddcccbk..', '..kdddcccbk...', '..kddcccbbk...', '...kdccbbk....', '....kccbk.....', '.....kbk......', '......k.......'],
  strahl: ['............kk', '..........kkwk', '.........kewek', '.......kkewek.', '..k...kewwek..', '.....kewwek.k.', '....kewwek....', '.k.kewwek.....', '..kewwek......', '.kdwwek...k...', 'kddwek........', 'kcddk..k......', 'kccdk.........', '.kkk..........'],
  wirbel: ['....kkkkkk....', '..kkdeeeedkk..', '.kdeekkkkeedk.', '.kekk....kkek.', 'kdk..kkkk..kek', 'kek.kdeedk.kek', 'kek.kekkek.kdk', 'kek.kdk.kk.kdk', 'kdek.kk...kdk.', '.kdek...kkdk..', '..kdekkkddk...', '...kkddddk....', '.....kkkk.....', '..............'],
  heilen: ['......kk......', '.....kwek.....', '.....kwek.....', '....kweeek....', '...kweeeedk...', '...keewwedk...', '..keeewweddk..', '..keewwwwddk..', '..kdewwwwdck..', '..kdddwwdcck..', '..kcddwwdcck..', '...kcdddcck...', '....kkcckk....', '......kk......'],
  tee: ['....w...w.....', '...w...w......', '....w...w.....', '..............', '.kkkkkkkkkk...', 'keddddddddkkk.', 'kweccccccdkhgk', 'kweedddddck.gk', 'kweeeeeddck.gk', 'kweeeeeddckgk.', '.kweeeedckkk..', '..kkkkkkkk....', '.kggggggghk...', '..kkkkkkkk....'],
  seelenkristall: ['......kk......', '.....kwek.....', '....kweedk....', '...kweeddck...', '..kweeedddck..', '..kweeedddck..', '..kweeedddck..', '..kweeedddck..', '..kweeedddck..', '..kdeeeddcck..', '...kdeeddck...', '....kdedck....', '.....kdck.....', '......kk......'],
  kraftkristall: ['..............', '......kk......', '..k..kwek..k..', '.kwk.kwek.kwk.', '.kek.kwek.kek.', '.kdkkweedkkdk.', '.kdkkweedkkdk.', '.kdkkweedkkdk.', '.kdkkeedckkck.', '.kcdkedcckdck.', '.kccdkdckdcbk.', '..kbcdkkdcbk..', '...kbbccbbk...', '....kkkkkk....'],
  bannen: ['..e...kk...e..', '.....kwek.....', 'e...kweedk...e', '...kweeddck...', '..kweeedddck..', '..kweeedddck..', 'dkkweeedddckkd', 'k.kdeeeddcck.k', '.kkkdeeddckkk.', 'k...kdedck...k', '.kk..kdck..kk.', '...kkkkkkkk...', '..e........e..', '.....e..e.....'],
};
const FEST = { w: '#ffffff', g: '#e0b860', h: '#8a6230', k: '#120c1c' };
const bilder = new Map();
function zeichen(name, P) {
  const key = name + P.join('');
  if (!bilder.has(key)) {
    const c = canvas(14, 14), x = c.getContext('2d');
    Z[name].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { x.fillStyle = FEST[r[i]] || P['abcde'.indexOf(r[i])]; x.fillRect(i, j, 1, 1); } });
    bilder.set(key, c);
  }
  return bilder.get(key);
}
/** Zeichen für andere Fenster. */
export const symbol = zeichen;
export const PALETTE = {
  gold: ['#2a1c14', '#5a4028', '#9a8a70', '#d8ccb0', '#fff6e0'], grau: ['#1a1628', '#3a3454', '#6a6290', '#a8a0c8', '#e8e4f8'],
  rot: ['#30101c', '#7a2030', '#c83a48', '#ff7a70', '#ffd0c0'], violett: ['#1c1034', '#4a2a7a', '#8450c8', '#b88af8', '#ecdcff'],
  gruen: ['#14200f', '#345422', '#5f8a34', '#9ac858', '#e4f8b0'], tuerkis: ['#0c2428', '#1c5a5c', '#3aa898', '#7cf0d8', '#e8fff8'],
};

/**
 * Zeichnet einen Knopf neu, wenn sich etwas geändert hat.
 * o: { name (Zeichen oder null), P (5 Farben), cd (0 bis 1, Rest der Abklingzeit), zahl, kosten (Zahl ist Seelenkraft), arm, gross }
 */
export function maleKnopf(b, o) {
  const dpr = window.devicePixelRatio || 1, cell = Math.max(1, Math.round(2 * dpr)) / dpr;
  const W = b.offsetWidth, H = b.offsetHeight; if (!W || !H) return;
  const w = Math.round(W / cell), h = Math.round(H / cell), cd = Math.ceil(Math.max(0, Math.min(1, o.cd || 0)) * 32), druck = b.classList.contains('druck');
  const key = [o.name, o.P.join(''), cd, o.zahl ?? '', o.arm ? 1 : 0, druck ? 1 : 0, w, h].join('|');
  if (b.dataset.bild === key) return; b.dataset.bild = key;
  let c = b.querySelector('canvas');
  if (!c) { c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); b.prepend(c); }
  c.width = w; c.height = h + 4; c.style.width = `${w * cell}px`; c.style.height = `${(h + 4) * cell}px`;
  const x = c.getContext('2d'), P = o.P, r = Math.min(w, h) / 2, lx = w / 2 - r, cx = w / 2, cy = h / 2;
  const innen = (i, j, q) => { const dx = Math.max(0, Math.abs(i + 0.5 - cx) - lx), dy = j + 0.5 - cy; return dx * dx + dy * dy <= q * q; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!innen(i, j, r)) continue;
    let f;
    if (!innen(i, j, r - 1)) f = '#120c1c';
    else if (!innen(i, j, r - 2)) f = j < cy - r * 0.2 ? P[4] : j > cy + r * 0.45 ? P[1] : P[2];
    else if (!innen(i, j, r - 3)) f = '#120c1c';
    else {
      let a = Math.atan2(i + 0.5 - cx, cy - j - 0.5) / (2 * Math.PI); if (a < 0) a += 1;
      const zu = cd && a < cd / 32;
      f = zu ? '#0c0814' : druck ? P[2] : j < cy ? P[1] : P[0];
      x.globalAlpha = zu ? 0.9 : 0.86;
    }
    x.fillStyle = f; x.fillRect(i, j, 1, 1); x.globalAlpha = 1;
  }
  const s = o.gross ? 2 : 1;
  if (o.name) { x.imageSmoothingEnabled = false; x.globalAlpha = cd ? 0.6 : 1; x.drawImage(zeichen(o.name, P), Math.round(cx - 7 * s), Math.round(cy - 7 * s) + (druck ? 1 : 0) - (o.zahl != null ? 1 : 0), 14 * s, 14 * s); x.globalAlpha = 1; }
  if (o.zahl != null) {
    const z = String(o.zahl), zw = measure(z), zx = Math.round(cx - zw / 2), zy = h - 6;
    x.fillStyle = '#120c1c'; x.fillRect(zx - 2, zy - 1, zw + 4, 10); x.fillRect(zx - 3, zy, zw + 6, 8);
    text(x, z, zx, zy, o.arm ? '#ff9a8a' : o.kosten ? '#d8c0ff' : '#fff6e0');
  }
  b.style.opacity = o.arm ? '0.72' : '';
}
