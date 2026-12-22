// Erzeugt die erste Fassung der Karten als Tiled-JSON in src/content/karten/.
// Danach können die Karten im Editor Tiled weiter bearbeitet werden. Achtung: Ein neuer Lauf überschreibt sie.
import { writeFileSync } from 'node:fs';

const GRAS = 1, ERDE = 2, PFLASTER = 3, WASSER = 4, DIELEN = 5, WAND = 6;
let seed = 12345;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function tiled(name, w, h, data, objects, props = {}) {
  let id = 1;
  return {
    type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down',
    width: w, height: h, tilewidth: 16, tileheight: 16, infinite: false, nextlayerid: 3, nextobjectid: objects.length + 1,
    properties: Object.entries(props).map(([k, v]) => ({ name: k, type: 'string', value: String(v) })),
    tilesets: [{ firstgid: 1, name: 'boden', tilewidth: 16, tileheight: 16, tilecount: 6, columns: 6, image: 'boden.png', imagewidth: 96, imageheight: 16 }],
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

// ---------- Hollerfurt (Ausschnitt für M1) ----------
{
  const W = 60, H = 34, g = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = GRAS;
    if (x >= 22 && x <= 37 && y >= 11 && y <= 21) t = PFLASTER;
    if ((y === 15 || y === 16) && x < 22) t = ERDE;
    if ((x === 29 || x === 30) && (y > 21 || y < 11)) t = ERDE;
    if ((y === 15 || y === 16) && x > 37) t = ERDE;
    const rx = 48 + Math.round(Math.sin(y * 0.33) * 2);
    if (x >= rx && x <= rx + 3) t = WASSER;
    g.push(t);
  }
  const at = (x, y) => g[y * W + x];
  const o = [];
  const houses = [
    { type: 'haus', name: 'herberge', x: 270, y: 160, breite: 96, dach: 'rot', schild: 1, ziel: 'herberge' },
    { type: 'haus', name: 'gildenhaus', x: 520, y: 160, breite: 112, dach: 'blau', schild: 1 },
    { type: 'haus', name: 'schmiede', x: 200, y: 440, breite: 84, dach: 'braun', schild: 1 },
    { type: 'haus', name: 'schleiferei', x: 540, y: 448, breite: 76, dach: 'gruen', schild: 1 },
    { type: 'haus', name: 'wohnhaus1', x: 50, y: 196, breite: 68, dach: 'rot' },
    { type: 'haus', name: 'wohnhaus2', x: 60, y: 452, breite: 62, dach: 'braun' },
  ];
  o.push(...houses);
  // Wege von den Türen zu den Straßen
  const setT = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H && g[y * W + x] === GRAS) g[y * W + x] = t; };
  for (const hs of houses) {
    const dx = Math.floor((hs.x + hs.breite / 2) / 16), dy = Math.floor(hs.y / 16);
    if (hs.y > 400) { for (let y = dy; y <= 30; y++) setT(dx, y, ERDE); }
    else for (let y = dy; y < dy + 8; y++) { if (g[y * W + dx] !== GRAS) break; setT(dx, y, ERDE); }
  }
  for (let x = 3; x <= 40; x++) { setT(x, 30, ERDE); setT(x, 31, ERDE); }
  // Blumenbeete neben den Türen
  for (const hs of houses) {
    o.push({ type: 'beet', x: hs.x + 4, y: hs.y + 12, breite: Math.floor(hs.breite / 2) - 14 });
  }
  o.push({ type: 'bruecke', x: 0, y: 0 }); // Lage ergibt sich aus dem Fluss
  {
    const y0 = 14 * 16, rx = [14, 15, 16, 17].map((y) => 48 + Math.round(Math.sin(y * 0.33) * 2));
    const x0 = Math.min(...rx) * 16 - 6, x1 = (Math.max(...rx) + 4) * 16 + 6;
    o[o.length - 1] = { type: 'bruecke', x: x0, y: y0 + 64, breite: x1 - x0 };
  }
  o.push({ type: 'brunnen', x: 480, y: 270 });
  o.push({ type: 'stand', x: 378, y: 236, farbe: 'rot' }, { type: 'stand', x: 552, y: 318, farbe: 'blau' });
  o.push({ type: 'fass', x: 414, y: 232 }, { type: 'fass', x: 424, y: 236 }, { type: 'kiste', x: 586, y: 244 }, { type: 'kiste', x: 596, y: 248 }, { type: 'fass', x: 372, y: 330 });
  for (const [x, y] of [[360, 190], [600, 190], [360, 346], [600, 346], [200, 236], [80, 236], [700, 236], [452, 500]]) o.push({ type: 'laterne', x, y });
  o.push({ type: 'person', name: 'kaja', x: 452, y: 300, aussehen: 'kaja', text: 'kaja' });
  o.push({ type: 'person', name: 'haendler', x: 568, y: 300, aussehen: 'haendler', text: 'haendler' });
  o.push({ type: 'zaun', x: 132, y: 236, laenge: 7 }, { type: 'zaun', x: 132, y: 300, laenge: 7 });
  o.push({ type: 'schild', x: 840, y: 290, text: 'schild_umland' });
  // Bäume, Büsche, Steine: dicht am Rand, locker innen. Nicht auf Wegen, Wasser, Pflaster oder Häusern.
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
    const edge = Math.min(px, py, W * 16 - px, H * 16 - py);
    const p = edge < 50 ? 0.75 : edge < 90 ? 0.3 : 0.035;
    const r = rnd();
    if (r < p && !busy(px, py, 14)) o.push({ type: 'baum', x: px, y: py, groesse: rnd() < 0.3 ? 2 : 1 });
    else if (r < p + 0.03 && !busy(px, py, 10)) o.push({ type: rnd() < 0.6 ? 'busch' : 'stein', x: px, y: py });
  }
  const map = tiled('hollerfurt', W, H, g, o, { name: 'hollerfurt', start: '480,330', licht: 'nachmittag' });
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
    { type: 'person', name: 'olm', x: 76, y: 82, aussehen: 'olm', text: 'olm', reichweite: 34 },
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
console.log('Karten geschrieben');
