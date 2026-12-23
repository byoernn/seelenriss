// Erzeugt die erste Fassung der Karten als Tiled-JSON in src/content/karten/.
// Danach können die Karten im Editor Tiled weiter bearbeitet werden. Achtung: Ein neuer Lauf überschreibt sie.
import { writeFileSync } from 'node:fs';

const GRAS = 1, ERDE = 2, PFLASTER = 3, WASSER = 4, DIELEN = 5, WAND = 6, MAUER = 7;
let seed = 12345;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function tiled(name, w, h, data, objects, props = {}) {
  let id = 1;
  return {
    type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down',
    width: w, height: h, tilewidth: 16, tileheight: 16, infinite: false, nextlayerid: 3, nextobjectid: objects.length + 1,
    properties: Object.entries(props).map(([k, v]) => ({ name: k, type: 'string', value: String(v) })),
    tilesets: [{ firstgid: 1, name: 'boden', tilewidth: 16, tileheight: 16, tilecount: 9, columns: 9, image: 'boden.png', imagewidth: 144, imageheight: 16 }],
    layers: [
      { id: 1, name: 'boden', type: 'tilelayer', width: w, height: h, x: 0, y: 0, opacity: 1, visible: true, data },
      {
        id: 2, name: 'objekte', type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, draworder: 'topdown',
        objects: objects.map((o) => ({
          id: id++, name: o.name || '', type: o.type, x: o.x, y: o.y, width: 0, height: 0, rotation: 0, visible: true, point: true,
          properties: Object.entries(o).filter(([k]) => !['type', 'x', 'y', 'name'].includes(k)).map(([k, v]) => ({ name: k, type: typeof v === 'number' ? 'int' : 'string', value: v })),
        })),
      },
    ],
  };
}

// ---------- Hollerfurt ----------
{
  const W = 60, H = 34, g = [];
  const river = (y) => 51 + Math.round(Math.sin(y * 0.33) * 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = GRAS;
    if (x >= 22 && x <= 37 && y >= 11 && y <= 21) t = PFLASTER;
    if ((y === 15 || y === 16) && x < 22) t = ERDE;
    if ((x === 29 || x === 30) && (y > 21 || (y < 11 && y > 5))) t = ERDE;
    if ((y === 15 || y === 16) && x > 37) t = ERDE;
    if (x >= river(y) && x <= river(y) + 3) t = WASSER;
    // Stadtmauer mit Tor im Osten
    if (x <= 46 && (x <= 1 || y <= 2 || y >= 32 || (x >= 45 && (y < 14 || y > 17)))) t = MAUER;
    g.push(t);
  }
  const at = (x, y) => g[y * W + x];
  const o = [];
  const houses = [
    { type: 'haus', name: 'herberge', x: 270, y: 160, breite: 96, dach: 'rot', schild: 1, ziel: 'herberge' },
    { type: 'haus', name: 'gildenhaus', x: 528, y: 160, breite: 112, dach: 'blau', schild: 1, ziel: 'gildenhaus' },
    { type: 'haus', name: 'archiv', x: 424, y: 96, breite: 80, dach: 'blau', schild: 1, ziel: 'archiv' },
    { type: 'haus', name: 'kraeuterstube', x: 150, y: 200, breite: 76, dach: 'gruen', schild: 1 },
    { type: 'haus', name: 'schmiede', x: 200, y: 440, breite: 84, dach: 'braun', schild: 1, ziel: 'schmiede' },
    { type: 'haus', name: 'schleiferei', x: 540, y: 448, breite: 76, dach: 'gruen', schild: 1, ziel: 'schleiferei' },
    { type: 'haus', name: 'barbier', x: 44, y: 200, breite: 68, dach: 'rot', schild: 1 },
    { type: 'haus', name: 'wohnhaus2', x: 60, y: 452, breite: 62, dach: 'braun' },
  ];
  o.push(...houses);
  const setT = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H && g[y * W + x] === GRAS) g[y * W + x] = t; };
  for (const hs of houses) {
    const dx = Math.floor((hs.x + hs.breite / 2) / 16), dy = Math.floor(hs.y / 16);
    if (hs.y > 400) { for (let y = dy; y <= 30; y++) setT(dx, y, ERDE); }
    else for (let y = dy; y < dy + 8; y++) { if (g[y * W + dx] !== GRAS) break; setT(dx, y, ERDE); }
  }
  for (let x = 3; x <= 40; x++) { setT(x, 30, ERDE); setT(x, 31, ERDE); }
  for (const hs of houses) o.push({ type: 'beet', x: hs.x + 4, y: hs.y + 12, breite: Math.floor(hs.breite / 2) - 14 });
  {
    const rx = [14, 15, 16, 17].map(river);
    const x0 = Math.min(...rx) * 16 - 6, x1 = (Math.max(...rx) + 4) * 16 + 6;
    o.push({ type: 'bruecke', x: x0, y: 14 * 16 + 64, breite: x1 - x0 });
  }
  o.push({ type: 'turm', x: 46 * 16, y: 14 * 16 - 2 }, { type: 'turm', x: 46 * 16, y: 18 * 16 + 30 });
  o.push({ type: 'brunnen', x: 480, y: 270 });
  o.push({ type: 'stand', x: 378, y: 236, farbe: 'rot' }, { type: 'stand', x: 552, y: 318, farbe: 'blau' });
  o.push({ type: 'fass', x: 414, y: 232 }, { type: 'fass', x: 424, y: 236 }, { type: 'kiste', x: 586, y: 244 }, { type: 'kiste', x: 596, y: 248 }, { type: 'fass', x: 372, y: 330 });
  for (const [x, y] of [[360, 190], [600, 190], [360, 346], [600, 346], [200, 236], [80, 236], [690, 236], [452, 500], [470, 128]]) o.push({ type: 'laterne', x, y });
  o.push({ type: 'riss', name: 'uebungsriss', x: 512, y: 296 });
  const people = [
    ['kaja', 440, 316], ['haendler', 568, 300],
    ['wilma', 240, 224], ['olm_aussen', 0, 0], ['wache', 700, 214], ['mira', 120, 270], ['jorek', 128, 226],
  ];
  for (const [n, x, y] of people) if (x) o.push({ type: 'person', name: n, x, y, aussehen: n, text: n, ...({ wilma: { dienst: 'kraeuterstube' }, jorek: { dienst: 'barbier' }, haendler: { dienst: 'laden' } })[n] });
  o.push({ type: 'zaun', x: 32, y: 300, laenge: 7 }, { type: 'zaun', x: 132, y: 300, laenge: 5 });
  o.push({ type: 'schild', x: 900, y: 290, text: 'schild_umland' });
  const busy = (x, y, r) => {
    for (const hs of houses) if (x > hs.x - r - 8 && x < hs.x + hs.breite + r + 8 && y > hs.y - 70 && y < hs.y + r + 14) return true;
    for (const ob of o) if (ob.type !== 'haus' && Math.abs(ob.x - x) < r + 12 && Math.abs(ob.y - y) < r + 8) return true;
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const xx = tx + i, yy = ty + j;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      if (at(xx, yy) !== GRAS) return true;
    }
    return false;
  };
  for (let y = 20; y < H * 16 + 20; y += 22) for (let x = 6; x < W * 16; x += 22) {
    const px = x + Math.floor(rnd() * 14) - 7, py = y + Math.floor(rnd() * 14) - 7;
    const outside = px > 47 * 16;
    const edge = Math.min(px - 32, py - 48, 46 * 16 - px, 32 * 16 - py);
    const p = outside ? (Math.abs(py - 248) < 60 ? 0.15 : 0.7) : edge < 30 ? 0.5 : edge < 70 ? 0.12 : 0.02;
    const r = rnd();
    if (r < p && !busy(px, py, 14)) o.push({ type: 'baum', x: px, y: py, groesse: rnd() < 0.3 ? 2 : 1 });
    else if (r < p + 0.03 && !busy(px, py, 10)) o.push({ type: rnd() < 0.6 ? 'busch' : 'stein', x: px, y: py });
  }
  o.push({ type: 'rand', x: W * 16 - 14, y: 14 * 16, breite: 14, hoehe: 48, seite: 'ost', ziel: 'hollerfelder', zx: 28, zy: 24 * 16 + 8 });
  const map = tiled('hollerfurt', W, H, g, o, { name: 'hollerfurt', start: '480,340', licht: 'nachmittag' });
  writeFileSync('src/content/karten/hollerfurt.json', JSON.stringify(map));
}

// ---------- Herberge (Innenraum) ----------
{
  const W = 22, H = 14, g = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = DIELEN;
    if (y <= 2 || x === 0 || x === W - 1 || y === H - 1) t = WAND;
    if (y === H - 1 && (x === 10 || x === 11)) t = DIELEN;
    g.push(t);
  }
  const o = [
    { type: 'ausgang', x: 160, y: 222, breite: 32, ziel: 'hollerfurt', zx: 318, zy: 172 },
    { type: 'tresen', x: 40, y: 104, breite: 96 },
    { type: 'person', name: 'olm', x: 76, y: 82, aussehen: 'olm', text: 'olm', reichweite: 34, dienst: 'herberge' },
    { type: 'regal', x: 36, y: 48 }, { type: 'regal', x: 84, y: 48 },
    { type: 'kamin', x: 280, y: 48 },
    { type: 'fenster', x: 168, y: 40 }, { type: 'fenster', x: 216, y: 40 },
    { type: 'tisch', x: 200, y: 128 }, { type: 'tisch', x: 268, y: 168 }, { type: 'tisch', x: 120, y: 178 },
    { type: 'teppich', x: 128, y: 150, breite: 96 },
    { type: 'fass', x: 24, y: 160 }, { type: 'fass', x: 24, y: 176 }, { type: 'fass', x: 36, y: 192 },
    { type: 'treppe', x: 312, y: 108 },
  ];
  const map = tiled('herberge', W, H, g, o, { name: 'herberge', start: '176,200', licht: 'innen' });
  writeFileSync('src/content/karten/herberge.json', JSON.stringify(map));
}
// ---------- Weitere Innenräume ----------
function interior(name, W, H, objects, extra = {}, aussen = 'hollerfurt') {
  const g = [];
  const gap = Math.floor(W / 2) - 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = DIELEN;
    if (y <= 2 || x === 0 || x === W - 1 || y === H - 1) t = WAND;
    if (y === H - 1 && (x === gap || x === gap + 1)) t = DIELEN;
    g.push(t);
  }
  const ex = gap * 16;
  const o = [{ type: 'ausgang', x: ex, y: (H - 1) * 16 + 14, breite: 32, ziel: aussen }, ...objects];
  const map = tiled(name, W, H, g, o, { name, start: `${ex + 16},${(H - 1) * 16 - 8}`, licht: 'innen', ...extra });
  writeFileSync(`src/content/karten/${name}.json`, JSON.stringify(map));
}
interior('gildenhaus', 20, 13, [
  { type: 'tresen', x: 104, y: 96, breite: 112 },
  { type: 'person', name: 'ysolde', x: 152, y: 74, aussehen: 'ysolde', text: 'ysolde', reichweite: 34 },
  { type: 'regal', x: 36, y: 48 }, { type: 'regal', x: 236, y: 48 },
  { type: 'fenster', x: 120, y: 40 }, { type: 'fenster', x: 184, y: 40 },
  { type: 'kellertreppe', name: 'gildenriss', x: 268, y: 150 },
  { type: 'teppich', x: 112, y: 120, breite: 96 },
  { type: 'kiste', x: 24, y: 170 }, { type: 'kiste', x: 36, y: 182 }, { type: 'fass', x: 290, y: 60 },
]);
interior('schleiferei', 16, 11, [
  { type: 'tresen', x: 56, y: 88, breite: 96 },
  { type: 'person', name: 'ansgar', x: 96, y: 66, aussehen: 'ansgar', text: 'ansgar', reichweite: 34, dienst: 'schleiferei' },
  { type: 'regal', x: 20, y: 48 }, { type: 'regal', x: 196, y: 48 },
  { type: 'fenster', x: 104, y: 40 },
  { type: 'kristalle', x: 30, y: 140 }, { type: 'kristalle', x: 222, y: 130 },
  { type: 'fass', x: 210, y: 150 },
]);
interior('schmiede', 16, 11, [
  { type: 'tresen', x: 56, y: 88, breite: 96 },
  { type: 'person', name: 'berit', x: 96, y: 66, aussehen: 'berit', text: 'berit', reichweite: 34, dienst: 'schmiede' },
  { type: 'kamin', x: 200, y: 48 }, { type: 'regal', x: 20, y: 48 },
  { type: 'kiste', x: 24, y: 140 }, { type: 'kiste', x: 36, y: 152 }, { type: 'fass', x: 214, y: 140 },
]);
interior('archiv', 16, 11, [
  { type: 'tresen', x: 56, y: 88, breite: 96 },
  { type: 'person', name: 'fenno', x: 96, y: 66, aussehen: 'fenno', text: 'fenno', reichweite: 34, dienst: 'archiv' },
  { type: 'regal', x: 20, y: 48 }, { type: 'regal', x: 52, y: 48 }, { type: 'regal', x: 164, y: 48 }, { type: 'regal', x: 196, y: 48 },
  { type: 'fenster', x: 112, y: 40 }, { type: 'teppich', x: 72, y: 120, breite: 64 }, { type: 'tisch', x: 196, y: 140 },
]);
// ---------- Hollerfelder (Umland) ----------
// 90 × 50 Kacheln: Weg vom Stadttor nach Osten, Bach mit Brücke, Felder im Norden, Gehöft im Süden, Hollerwald im Osten.
{
  const W = 90, H = 50, g = [];
  const bach = (y) => 38 + Math.round(Math.sin(y * 0.21) * 2 + Math.sin(y * 0.07) * 2);
  const weg = (x) => 24 + Math.round(Math.sin(x * 0.11) * 1.5);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = GRAS;
    if (x < 67 && (y === weg(x) || y === weg(x) + 1)) t = ERDE;
    if ((x === 20 || x === 21) && y < weg(x)) t = ERDE; // Weg zu den Feldern und weiter ins Graufenn
    if ((x === 26 || x === 27) && y > weg(x) && y < 38) t = ERDE; // Weg zum Gehöft
    if (x >= bach(y) && x <= bach(y) + 2) t = WASSER;
    if (x >= 6 && x <= 34 && y >= 4 && y <= 16 && !(x === 20 || x === 21)) t = ERDE; // Felder
    g.push(t);
  }
  const at = (x, y) => g[y * W + x];
  const o = [];
  // Felder: Reihen mit Getreide und Rüben
  for (let y = 4; y <= 15; y += 1) { o.push({ type: 'feld', x: 6 * 16 + 4, y: y * 16 + 14, breite: 14 * 16 - 8, art: y < 10 ? 'korn' : 'ruebe' }); o.push({ type: 'feld', x: 22 * 16 + 4, y: y * 16 + 14, breite: 13 * 16 - 8, art: y < 10 ? 'ruebe' : 'korn' }); }
  o.push({ type: 'zaun', x: 5 * 16, y: 17 * 16 + 6, laenge: 14 }, { type: 'zaun', x: 22 * 16, y: 17 * 16 + 6, laenge: 13 });
  // Brücke über den Bach am Weg
  {
    const rows = [weg(38) - 1, weg(38), weg(38) + 1, weg(38) + 2];
    const xs = rows.map(bach);
    const x0 = Math.min(...xs) * 16 - 6, x1 = (Math.max(...xs) + 3) * 16 + 6;
    o.push({ type: 'bruecke', x: x0, y: (weg(38) - 1) * 16 + 64, breite: x1 - x0 });
  }
  // Gehöft
  o.push({ type: 'haus', name: 'gehoeft', x: 18 * 16, y: 38 * 16 + 10, breite: 96, dach: 'rot' });
  o.push({ type: 'haus', name: 'scheune', x: 30 * 16, y: 38 * 16 + 10, breite: 80, dach: 'braun' });
  o.push({ type: 'zaun', x: 15 * 16, y: 45 * 16, laenge: 30 });
  o.push({ type: 'fass', x: 25 * 16, y: 40 * 16 }, { type: 'kiste', x: 29 * 16 + 4, y: 40 * 16 + 2 });
  o.push({ type: 'person', name: 'tamas', x: 60 * 16, y: (weg(60) + 3) * 16, aussehen: 'tamas', text: 'tamas', flag: 'tamas' });
  o.push({ type: 'person', name: 'bauer', x: 24 * 16, y: 41 * 16, aussehen: 'bauer', text: 'bauer' });
  o.push({ type: 'schild', x: 60, y: 22 * 16 + 4, text: 'schild_stadt' });
  o.push({ type: 'schild', x: 60 * 16, y: 22 * 16 + 4, text: 'schild_wald' });
  // Waldriss-Eingang: dort, wo der Waldweg beginnt. Er erscheint erst in Kapitel 2.
  o.push({ type: 'riss', name: 'waldriss', x: 64 * 16, y: (weg(64) + 1) * 16, kapitel: 2 });
  // Seelennebel ab Kapitel 2: dicht im Hollerwald, dünner bis zum Bach. qx, qy: Quelle (der Waldriss).
  o.push({ type: 'nebel', x: 44 * 16, y: 0, breite: 46 * 16, hoehe: 50 * 16, qx: 64 * 16, qy: (weg(64) + 1) * 16 - 12 });
  o.push({ type: 'rand', x: 0, y: 23 * 16, breite: 14, hoehe: 48, seite: 'west', ziel: 'hollerfurt', zx: 59 * 16 - 4, zy: 16 * 16 + 4 });
  // Nach Norden ins Graufenn. Bis zum Ende von Kapitel 2 sperrt ein umgestürzter Baum den Weg.
  o.push({ type: 'rand', x: 19 * 16, y: 0, breite: 64, hoehe: 14, seite: 'nord', ziel: 'graufenn', zx: 21 * 16, zy: 47 * 16, flag: 'kapitel2_ende' });
  o.push({ type: 'stamm', x: 18 * 16 + 2, y: 2 * 16 + 6, ohne: 'kapitel2_ende' });
  o.push({ type: 'schild', x: 23 * 16, y: 3 * 16 + 4, text: 'schild_moor' });
  // Kräuter-Stellen und Wildtier-Reviere
  for (const [x, y] of [[12, 30], [44, 10], [50, 34], [70, 14], [74, 32], [80, 22], [66, 40], [8, 44]]) o.push({ type: 'kraut', x: x * 16, y: y * 16 });
  for (const [x, y, art] of [[48, 18, 'reh'], [56, 36, 'hase'], [72, 20, 'reh'], [78, 36, 'keiler'], [12, 22, 'hase']]) o.push({ type: 'revier', x: x * 16, y: y * 16, art });
  const busy = (x, y, r) => {
    for (const ob of o) {
      if (ob.type === 'haus') { if (x > ob.x - r - 8 && x < ob.x + ob.breite + r + 8 && y > ob.y - 70 && y < ob.y + r + 14) return true; continue; }
      if (Math.abs(ob.x - x) < r + 12 && Math.abs(ob.y - y) < r + 10) return true;
    }
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const xx = tx + i, yy = ty + j;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) return true;
      if (at(xx, yy) !== GRAS) return true;
    }
    return false;
  };
  for (let y = 14; y < H * 16 + 10; y += 20) for (let x = 6; x < W * 16; x += 20) {
    const px = x + Math.floor(rnd() * 14) - 7, py = y + Math.floor(rnd() * 14) - 7;
    const tx = px / 16, ty = py / 16;
    const rand = Math.min(tx, ty, W - tx, H - ty);
    const wald = tx > 58 ? Math.min(1, (tx - 58) / 6) : 0;
    const p = rand < 2.5 ? 0.85 : Math.max(wald * 0.55, 0.04);
    const r = rnd();
    // Vor dem Waldriss bleibt Platz frei, damit keine Baumkrone ihn verdeckt.
    const vorRiss = Math.abs(px - 64 * 16) < 40 && py > (weg(64) - 1) * 16 && py < (weg(64) + 5) * 16;
    if (r < p && !vorRiss && !busy(px, py, wald > 0.5 ? 10 : 14)) o.push({ type: 'baum', x: px, y: py, groesse: rnd() < (wald > 0.5 ? 0.45 : 0.25) ? 2 : 1 });
    else if (r < p + 0.04 && !busy(px, py, 10)) o.push({ type: rnd() < 0.65 ? 'busch' : 'stein', x: px, y: py });
  }
  const map = tiled('hollerfelder', W, H, g, o, { name: 'hollerfelder', start: '40,392', licht: 'nachmittag' });
  writeFileSync('src/content/karten/hollerfelder.json', JSON.stringify(map));
}
// ---------- Graufenn (Moor nördlich der Hollerfelder) ----------
// 90 × 50 Kacheln: Weiler Fennhaus im Westen auf festem Grund, im Osten Wasser mit Inseln und Stegen.
// Auf der Insel im Nordosten öffnet sich in Kapitel 3 der Moorriss.
{
  const W = 90, H = 50, g = [];
  const INSELN = [[50, 27, 5], [64, 27, 5], [64, 12, 6], [81, 12, 6], [64, 41, 5]];
  const TEICHE = [[7, 8, 4], [31, 9, 3], [6, 44, 3], [38, 44, 4]];
  const inKreis = (x, y, [cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  const wasser = (x, y) => {
    if (TEICHE.some((k) => inKreis(x, y, k))) return true;
    if (x < 37 + Math.round(Math.sin(y * 0.3) * 1.6 + Math.sin(y * 0.11) * 1.6)) return false; // Ufer mit Buchten
    if (INSELN.some((k) => inKreis(x, y, k))) return false;
    const v = Math.sin(x * 0.17) + Math.sin(y * 0.21 + x * 0.05) + Math.cos((x + y) * 0.09);
    return v > -1.6 || x > 40;
  };
  const wegZeile = (y) => y === 27 || y === 28;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = wasser(x, y) ? WASSER : GRAS;
    if ((x === 20 || x === 21) && y >= 27) t = ERDE; // vom Südrand zum Weiler
    if (wegZeile(y) && x >= 8 && x <= 37) t = ERDE; // durch den Weiler zum ersten Steg
    // Pfade über die Inseln, nur zwischen den Stegen
    if (t !== WASSER && wegZeile(y) && x >= 46 && x <= 65) t = ERDE;
    if (t !== WASSER && (x === 64 || x === 65) && y >= 12 && y <= 41) t = ERDE;
    if (t !== WASSER && (y === 12 || y === 13) && x >= 64 && x <= 82) t = ERDE;
    g.push(t);
  }
  const at = (x, y) => g[y * W + x];
  const o = [];
  // Stege: waagerecht (2 Kacheln hoch) und senkrecht (2 Kacheln breit), immer von Ufer zu Ufer.
  const steg = (x0, y0, x1, y1) => o.push({ type: 'steg', x: x0 * 16, y: y0 * 16, breite: (x1 - x0 + 1) * 16, hoehe: (y1 - y0 + 1) * 16 });
  steg(37, 27, 45, 28); steg(55, 27, 59, 28); steg(64, 18, 65, 22); steg(70, 12, 75, 13); steg(64, 32, 65, 36);
  // Weiler Fennhaus: 3 Häuser mit Reetdach, eines mit Innenraum (Ottlieb).
  o.push({ type: 'haus', name: 'fennhaus', x: 9 * 16, y: 26 * 16 + 8, breite: 80, dach: 'reet', ziel: 'fennhaus' });
  o.push({ type: 'haus', name: 'torfhaus', x: 24 * 16, y: 25 * 16 + 8, breite: 64, dach: 'reet' });
  o.push({ type: 'haus', name: 'schuppen', x: 11 * 16, y: 37 * 16 + 8, breite: 60, dach: 'reet' });
  o.push({ type: 'fass', x: 30 * 16, y: 26 * 16 }, { type: 'kiste', x: 8 * 16, y: 38 * 16 }, { type: 'zaun', x: 6 * 16, y: 40 * 16, laenge: 12 });
  o.push({ type: 'person', name: 'mara', x: 28 * 16, y: 31 * 16, aussehen: 'mara', text: 'mara' });
  o.push({ type: 'person', name: 'linn', x: 34 * 16, y: 42 * 16, aussehen: 'linn', text: 'linn' });
  o.push({ type: 'fund', name: 'pfeife', text: 'pfeife', x: 1032, y: 676, ohne: 'pfeife' }); // Linns Weidenpfeife im Schilf
  o.push({ type: 'schild', x: 23 * 16, y: 45 * 16, text: 'schild_fennhaus' });
  o.push({ type: 'rand', x: 19 * 16, y: H * 16 - 14, breite: 64, hoehe: 14, seite: 'sued', ziel: 'hollerfelder', zx: 21 * 16, zy: 2 * 16 + 12 });
  // Moorriss: erscheint mit Kapitel 3 auf der Insel im Nordosten.
  o.push({ type: 'riss', name: 'moorriss', x: 82 * 16, y: 13 * 16, kapitel: 3 });
  // Moosbeeren auf den Inseln und am Rand des Weilers
  for (const [x, y] of [[49, 24], [62, 30], [61, 10], [66, 43], [84, 15], [5, 30], [27, 46]]) o.push({ type: 'kraut', art: 'moosbeere', x: x * 16, y: y * 16 });
  for (const [x, y] of [[14, 18], [30, 36], [52, 29]]) o.push({ type: 'kraut', x: x * 16, y: y * 16 });
  const busy = (x, y, r) => {
    for (const ob of o) {
      if (ob.type === 'haus') { if (x > ob.x - r - 8 && x < ob.x + ob.breite + r + 8 && y > ob.y - 70 && y < ob.y + r + 14) return true; continue; }
      if (ob.type === 'steg') { if (x > ob.x - r && x < ob.x + ob.breite + r && y > ob.y - r && y < ob.y + ob.hoehe + r + 10) return true; continue; }
      if (Math.abs(ob.x - x) < r + 12 && Math.abs(ob.y - y) < r + 10) return true;
    }
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const xx = tx + i, yy = ty + j;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) return true;
      if (at(xx, yy) !== GRAS) return true;
    }
    return false;
  };
  const amWasser = (px, py) => { const tx = Math.floor(px / 16), ty = Math.floor(py / 16); if (at(tx, ty) !== GRAS) return false; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(tx + i, ty + j) === WASSER) return true; return false; };
  // Schilf am Ufer
  for (let y = 8; y < H * 16; y += 12) for (let x = 8; x < W * 16; x += 12) {
    const px = x + Math.floor(rnd() * 8) - 4, py = y + Math.floor(rnd() * 8) - 4;
    if (amWasser(px, py) && rnd() < 0.42 && !o.some((ob) => ob.type === 'steg' && px > ob.x - 14 && px < ob.x + ob.breite + 14 && py > ob.y - 14 && py < ob.y + ob.hoehe + 20)) o.push({ type: 'schilf', x: px, y: py });
  }
  // Weiden und wenige Bäume, Büsche, Steine
  for (let y = 14; y < H * 16 + 10; y += 22) for (let x = 6; x < W * 16; x += 22) {
    const px = x + Math.floor(rnd() * 14) - 7, py = y + Math.floor(rnd() * 14) - 7;
    const tx = px / 16, ty = py / 16, rand = Math.min(tx, ty, W - tx, H - ty);
    const p = rand < 2.5 ? 0.8 : 0.07;
    const r = rnd();
    if (r < p && !busy(px, py, 14)) o.push({ type: 'baum', art: rnd() < 0.7 ? 'weide' : undefined, x: px, y: py, groesse: rnd() < 0.3 ? 2 : 1 });
    else if (r < p + 0.05 && !busy(px, py, 10)) o.push({ type: rnd() < 0.6 ? 'busch' : 'stein', x: px, y: py });
  }
  for (const ob of o) if (ob.art === undefined && 'art' in ob) delete ob.art;
  const map = tiled('graufenn', W, H, g, o, { name: 'graufenn', start: `${21 * 16},${47 * 16}`, licht: 'nachmittag', biom: 'moor' });
  writeFileSync('src/content/karten/graufenn.json', JSON.stringify(map));
}
interior('fennhaus', 14, 10, [
  { type: 'person', name: 'ottlieb', x: 136, y: 100, aussehen: 'ottlieb', text: 'ottlieb', reichweite: 30 },
  { type: 'kamin', x: 150, y: 48 }, { type: 'regal', x: 20, y: 48 },
  { type: 'tisch', x: 64, y: 130 }, { type: 'fenster', x: 92, y: 40 },
  { type: 'fass', x: 186, y: 130 }, { type: 'teppich', x: 80, y: 112, breite: 48 },
], {}, 'graufenn');
console.log('Karten geschrieben');
