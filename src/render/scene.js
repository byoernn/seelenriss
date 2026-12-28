// Zeichnet eine Karte in das kleine Bild: Boden, sortierte Sprites, Animation, Licht.
import { renderGround } from '../art/terrain.js';
import { spriteFor } from '../art/props.js';
import { charFrames } from '../art/chars.js';
import { canvas, hash } from '../art/noise.js';
import { waldBaum, waldBusch, waldLicht } from '../art/wald.js';
import { WALDBODEN } from '../world/tiles.js';
import { tiefeFuer, drawTiefe } from './tiefe.js';
import { nebelFuer, drawNebel, nebelDichte } from './nebel.js';

const LIGHT = {
  nachmittag: { tint: 'rgba(255,196,140,0.16)', edge: 'rgb(150,140,178)', lamps: 0.35 },
  innen: { tint: 'rgba(255,170,90,0.18)', edge: 'rgb(110,90,100)', lamps: 0.6 },
  gewoelbe: { tint: 'rgba(160,90,60,0.26)', edge: 'rgb(50,30,40)', lamps: 0.75, dark: true },
  kanal: { tint: 'rgba(60,140,110,0.26)', edge: 'rgb(25,45,45)', lamps: 0.75, dark: true },
  riss: { tint: 'rgba(90,70,160,0.28)', edge: 'rgb(40,32,70)', lamps: 0.75, dark: true },
  waldrand: { tint: 'rgba(190,190,110,0.22)', edge: 'rgb(52,66,58)', lamps: 0.7, dark: true },
  dickicht: { tint: 'rgba(80,140,160,0.26)', edge: 'rgb(28,46,56)', lamps: 0.75, dark: true },
  schilfrand: { tint: 'rgba(120,150,130,0.24)', edge: 'rgb(34,48,46)', lamps: 0.7, dark: true },
  altfenn: { tint: 'rgba(110,120,150,0.28)', edge: 'rgb(28,32,46)', lamps: 0.75, dark: true },
  tiefwasser: { tint: 'rgba(70,100,130,0.32)', edge: 'rgb(16,24,36)', lamps: 0.8, dark: true },
  grund: { tint: 'rgba(110,60,150,0.34)', edge: 'rgb(18,10,30)', lamps: 0.85, dark: true },
  waldherz: { tint: 'rgba(150,90,190,0.26)', edge: 'rgb(38,26,62)', lamps: 0.8, dark: true },
};
const GLOW = { warm: [255, 210, 122], fire: [255, 150, 60], day: [200, 230, 255], riss: [124, 240, 216] };

const glowCache = new Map();
function glowSprite(r, kind) {
  const key = r + kind;
  if (!glowCache.has(key)) {
    const c = canvas(r * 2, r * 2), x = c.getContext('2d'), [R, G, B] = GLOW[kind];
    const g = x.createRadialGradient(r, r, 1, r, r, r);
    g.addColorStop(0, `rgba(${R},${G},${B},0.5)`); g.addColorStop(0.4, `rgba(${R},${G},${B},0.18)`); g.addColorStop(1, `rgba(${R},${G},${B},0)`);
    x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2);
    glowCache.set(key, c);
  }
  return glowCache.get(key);
}

/** Bereitet eine Karte zum Zeichnen vor (einmal pro Karte). */
export function prepareScene(map) {
  const ground = renderGround(map);
  const items = [];
  for (const o of map.objects) {
    if (o.type === 'riss') { items.push({ o, tear: true, sortY: o.y + 4 }); continue; }
    if (o.type === 'person') { o.frames = charFrames(o.aussehen); o.dir = 0; items.push({ o, person: true, sortY: o.sortY }); continue; }
    const wald = o.wald && !o.art && map.tiles.includes(WALDBODEN) && { baum: waldBaum, busch: waldBusch }[o.type];
    const s = wald ? wald(o, map.light) : spriteFor(o);
    if (s) items.push({ o, s, sortY: o.sortY, floor: o.floor, wall: o.wall });
  }
  const lights = [], smoke = [], fires = [];
  for (const it of items) {
    if (it.s?.lights) lights.push(...it.s.lights);
    if (it.s?.smoke) smoke.push(it.s.smoke);
    if (it.s?.fire) fires.push(it.s.fire);
  }
  return { map, ground, wald: map.tiles.includes(WALDBODEN), items, lights, smoke, fires, light: LIGHT[map.light] || LIGHT.nachmittag };
}

/** Kamera: folgt der Figur, bleibt in der Karte, ganze Pixel. */
export function camera(map, who, W, H) {
  const cx = map.pw <= W ? -(W - map.pw) / 2 : Math.max(0, Math.min(map.pw - W, who.x - W / 2));
  const cy = map.ph <= H ? -(H - map.ph) / 2 : Math.max(0, Math.min(map.ph - H, who.y - 12 - H / 2));
  return { x: Math.round(cx), y: Math.round(cy) };
}

export function drawScene(x, sc, player, t, W, H, opt = {}) {
  const cam = camera(sc.map, opt.camFor || player, W, H);
  if (opt.beben) { cam.x += opt.beben.x; cam.y += opt.beben.y; }
  x.fillStyle = '#0b0812'; x.fillRect(0, 0, W, H);
  if (sc.ground.tiefe) drawTiefe(x, sc.tiefe ||= tiefeFuer(sc.map.light), cam, t, W, H);
  x.drawImage(sc.ground.canvas, -cam.x, -cam.y);
  // Glitzern auf dem Wasser
  for (const [px, py] of sc.ground.sparkle) {
    const ph = (t * 1.3 + hash(px, py) * 7) % 3;
    if (ph < 0.45) { x.fillStyle = ph < 0.2 ? '#ffffff' : '#d8f0f4'; x.fillRect(px - cam.x, py - cam.y, ph < 0.2 ? 2 : 1, 1); }
  }
  const vis = (o, s) => {
    const sx = o.x - s.ox - cam.x, sy = o.y - s.oy - cam.y;
    return sx < W && sy < H && sx + s.cv.width > 0 && sy + s.cv.height > 0;
  };
  for (const it of sc.items) if (it.floor || it.wall) if (vis(it.o, it.s)) x.drawImage(it.s.cv, it.o.x - it.s.ox - cam.x, it.o.y - it.s.oy - cam.y);
  // Sortiert nach Fuß-Y
  opt.floor?.(x, cam);
  const list = sc.items.filter((it) => !it.floor && !it.wall && !it.o.hidden);
  if (player) list.push({ player: true, sortY: player.y });
  for (const a of opt.actors || []) list.push(a);
  list.sort((a, b) => a.sortY - b.sortY);
  for (const it of list) {
    if (it.player) { (opt.drawPlayer || drawPerson)(x, player, cam, t); continue; }
    if (it.draw) { it.draw(x, cam); continue; }
    if (it.tear) { drawTear(x, it.o, cam, t); continue; }
    if (it.person) { drawPerson(x, it.o, cam, t); continue; }
    if (vis(it.o, it.s)) x.drawImage(it.s.cv, it.o.x - it.s.ox - cam.x, it.o.y - it.s.oy - cam.y);
  }
  // Feuer im Kamin
  for (const fz of sc.fires) {
    for (let k = 0; k < 14; k++) {
      const ph = (t * 3 + k * 0.37) % 1, ox = Math.round(Math.sin(k * 7.1 + t * 6) * 4), oy = -Math.round(ph * 14);
      x.fillStyle = ph < 0.3 ? '#fff0b0' : ph < 0.6 ? '#ffb040' : '#d04a20';
      x.fillRect(fz.x + ox - cam.x - 1, fz.y + oy - cam.y - 4, ph < 0.5 ? 3 : 2, 2);
    }
  }
  // Rauch aus Schornsteinen
  for (const s of sc.smoke) for (let k = 0; k < 6; k++) {
    const ph = (t * 0.25 + k / 6) % 1, sx = s.x + Math.round(Math.sin(ph * 5 + k) * 3 + ph * 8) - cam.x, sy = s.y - Math.round(ph * 30) - cam.y;
    x.fillStyle = `rgba(225,225,235,${0.45 * (1 - ph)})`; x.fillRect(sx, sy, 3 + Math.round(ph * 5), 2 + Math.round(ph * 3));
  }
  // Seelennebel (Kapitel 2): über den Bäumen, unter der Lichtstimmung
  const nebel = opt.nebel > 0 && sc.map.nebel ? (sc.nebel ||= nebelFuer(sc.map.nebel)) : null;
  if (nebel) drawNebel(x, nebel, cam, t, W, H, opt.nebel, player);
  // Lichtstimmung
  const L = sc.light;
  x.globalCompositeOperation = 'soft-light'; x.fillStyle = L.tint; x.fillRect(0, 0, W, H);
  if (nebel) { x.globalAlpha = opt.nebel * nebelDichte(nebel, cam, W) * 0.7; x.fillStyle = '#5a3a9a'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
  x.globalCompositeOperation = 'multiply';
  if (!sc.vig || sc.vig.width !== W || sc.vig.height !== H) {
    sc.vig = canvas(W, H); const v = sc.vig.getContext('2d');
    const g = v.createRadialGradient(W * 0.45, H * 0.42, H * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, L.edge);
    v.fillStyle = g; v.fillRect(0, 0, W, H);
  }
  x.drawImage(sc.vig, 0, 0);
  x.globalCompositeOperation = 'lighter';
  for (const [lx, ly, r, kind] of sc.lights) {
    const flick = kind === 'fire' ? 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05 : 1;
    x.globalAlpha = L.lamps * flick;
    x.drawImage(glowSprite(r, kind), lx - r - cam.x, ly - r - cam.y);
  }
  for (const it of sc.items) if (it.tear && !it.o.hidden) {
    x.globalAlpha = 0.6 + Math.sin(t * 3) * 0.15;
    x.drawImage(glowSprite(46, 'riss'), it.o.x - 46 - cam.x, it.o.y - 12 - 46 - cam.y);
  }
  for (const [gx, gy, r, kind, a = 0.8] of opt.glows || []) { x.globalAlpha = a; x.drawImage(glowSprite(r, kind), gx - r - cam.x, gy - r - cam.y); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  if (sc.wald) waldLicht(x, sc.map.light, cam, t, W, H);
  opt.fx?.(x, cam);
  if (opt.debug) {
    x.strokeStyle = 'rgba(255,0,0,.8)';
    for (const s of sc.map.solids) x.strokeRect(s.x - cam.x + 0.5, s.y - cam.y + 0.5, s.w, s.h);
    x.strokeStyle = 'rgba(0,255,255,.8)';
    for (const s of sc.map.doors) x.strokeRect(s.x - cam.x + 0.5, s.y - cam.y + 0.5, s.w, s.h);
  }
  return cam;
}

/** Riss: ein senkrechter, leuchtender Spalt, der pulsiert. */
function drawTear(x, o, cam, t) {
  const cx = Math.round(o.x - cam.x), cy = Math.round(o.y - cam.y);
  for (let j = -22; j <= 4; j++) {
    const k = 1 - Math.abs(j + 9) / 14, w = Math.max(0, Math.round(k * (5 + Math.sin(t * 4 + j * 0.6) * 1.5)));
    const off = Math.round(Math.sin(j * 0.5 + t * 2) * 1.5);
    if (w <= 0) continue;
    x.fillStyle = '#120c1c'; x.fillRect(cx - w - 1 + off, cy + j, w * 2 + 2, 1);
    x.fillStyle = '#2a8a8a'; x.fillRect(cx - w + off, cy + j, w * 2, 1);
    x.fillStyle = '#7cf0d8'; x.fillRect(cx - Math.max(1, w - 2) + off, cy + j, Math.max(1, w - 2) * 2, 1);
    if (w > 3) { x.fillStyle = '#e8fff8'; x.fillRect(cx - 1 + off, cy + j, 2, 1); }
  }
  for (let k = 0; k < 6; k++) {
    const ph = (t * 0.7 + k / 6) % 1, px = cx + Math.round(Math.sin(k * 2.3 + t) * 10 * ph), py = cy - 8 - Math.round(ph * 24);
    x.fillStyle = ph < 0.5 ? '#c8a0f0' : '#7cf0d8'; x.fillRect(px, py, 1, 1);
  }
}

const umrisse = new WeakMap();
/** Dieselbe Figur als einfarbige Fläche, für helle Konturen. */
export function umriss(cv, farbe) {
  let m = umrisse.get(cv); if (!m) umrisse.set(cv, m = new Map());
  if (!m.has(farbe)) {
    const w = cv.width, h = cv.height, c = canvas(w + 2, h + 2), y = c.getContext('2d');
    const a = cv.getContext('2d').getImageData(0, 0, w, h).data, da = (i, j) => i >= 0 && j >= 0 && i < w && j < h && a[(j * w + i) * 4 + 3] > 200;
    y.fillStyle = farbe;
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (!da(i, j) && (da(i - 1, j) || da(i + 1, j) || da(i, j - 1) || da(i, j + 1))) y.fillRect(i + 1, j + 1, 1, 1);
    m.set(farbe, c);
  }
  return m.get(farbe);
}
export { glowSprite };

export function drawPerson(x, p, cam, t) {
  const fr = p.frames[p.dir || 0][p.moving ? [1, 2, 3, 2][Math.floor(t * 9) % 4] : 0];
  x.drawImage(fr.cv, Math.round(p.x) - fr.ox - cam.x, Math.round(p.y) - fr.oy - cam.y);
}
