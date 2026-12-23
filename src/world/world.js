// Welt: Karten laden, Kollision, freie Bewegung, Türen und Gespräche. Reine Funktionen ohne DOM.
import { T, SOLID } from './tiles.js';

export const HOUSE = { wall: 26, roof: 30 };
export const SPEED = 78; // Pixel pro Sekunde
export const FEET = { w: 10, h: 6 }; // Fuß-Rechteck der Figuren, Mitte unten

/** Tiled-JSON → Karte. Objekte bekommen Kollision, Sortier-Y und Auslöser. */
export function loadMap(json) {
  const props = Object.fromEntries((json.properties || []).map((p) => [p.name, p.value]));
  const ground = json.layers.find((l) => l.type === 'tilelayer');
  const objs = json.layers.find((l) => l.type === 'objectgroup').objects.map((o) => {
    const ob = { type: o.type, name: o.name, x: o.x, y: o.y };
    for (const p of o.properties || []) ob[p.name] = p.value;
    return ob;
  });
  const map = {
    name: props.name, light: props.licht || 'nachmittag', biom: props.biom || null,
    w: json.width, h: json.height, pw: json.width * T, ph: json.height * T,
    tiles: Uint8Array.from(ground.data), objects: objs, solids: [], walk: [], doors: [], talk: [], rifts: [],
  };
  const [sx, sy] = (props.start || '0,0').split(',').map(Number);
  map.start = { x: sx, y: sy };
  for (const o of objs) addGeometry(map, o);
  return map;
}

const box = (x, y, w, h) => ({ x, y, w, h });

export function addGeometry(map, o) {
  const s = map.solids;
  switch (o.type) {
    case 'haus': {
      const w = o.breite;
      s.push(box(o.x, o.y - HOUSE.roof, w, HOUSE.roof - 1));
      if (o.ziel) map.doors.push({ ...box(o.x + w / 2 - 7, o.y - 3, 14, 6), ziel: o.ziel, dir: 'up' });
      o.sortY = o.y;
      break;
    }
    case 'baum': s.push(box(o.x - 3, o.y - 4, 7, 4)); o.sortY = o.y; break;
    case 'busch': s.push(box(o.x - 8, o.y - 5, 16, 5)); o.sortY = o.y; break;
    case 'stein': s.push(box(o.x, o.y - 4, 9, 4)); o.sortY = o.y; break;
    case 'brunnen': s.push(box(o.x - 11, o.y - 9, 23, 9)); o.sortY = o.y; break;
    case 'stand': s.push(box(o.x - 1, o.y - 7, 32, 7)); o.sortY = o.y; break;
    case 'fass': s.push(box(o.x, o.y - 4, 9, 4)); o.sortY = o.y; break;
    case 'kiste': s.push(box(o.x, o.y - 4, 11, 4)); o.sortY = o.y; break;
    case 'laterne': s.push(box(o.x - 1, o.y - 3, 4, 3)); o.sortY = o.y; break;
    case 'schild': s.push(box(o.x - 1, o.y - 3, 4, 3)); o.sortY = o.y; map.talk.push({ ...box(o.x - 14, o.y - 10, 30, 24), text: o.text, obj: o }); break;
    case 'zaun': s.push(box(o.x, o.y - 4, o.laenge * 7 - 5, 4)); o.sortY = o.y; break;
    case 'steg': map.walk.push(box(o.x, o.y, o.breite, o.hoehe)); o.sortY = -1; o.floor = true; break;
    case 'schilf': o.sortY = o.y; break;
    case 'fund': o.sortY = o.y; map.talk.push({ ...box(o.x - 12, o.y - 12, 24, 24), text: o.text, obj: o }); break;
    case 'stamm': o.sortY = o.y; break;
    case 'bruecke': map.walk.push(box(o.x + 4, o.y - 60, o.breite - 8, 56)); o.sortY = -1; o.floor = true; break;
    case 'person':
      s.push(box(o.x + 3, o.y - 5, 10, 5)); o.sortY = o.y;
      map.talk.push({ ...box(o.x - 8, o.y - 18, 32, 30 + (o.reichweite || 0)), text: o.text, obj: o });
      break;
    // Innenräume
    case 'tresen': s.push(box(o.x, o.y - 12, o.breite, 12)); o.sortY = o.y; break;
    case 'regal': s.push(box(o.x, o.y - 4, 40, 4)); o.sortY = o.y; break;
    case 'kamin': s.push(box(o.x, o.y - 4, 34, 4)); o.sortY = o.y; break;
    case 'tisch': s.push(box(o.x - 14, o.y - 10, 28, 10)); o.sortY = o.y; break;
    case 'treppe': s.push(box(o.x - 12, o.y - 40, 24, 40)); o.sortY = o.y; break;
    case 'turm': s.push(box(o.x - 18, o.y - 14, 37, 14)); o.sortY = o.y; break;
    case 'riss': o.sortY = -1; map.rifts.push({ ...box(o.x - 10, o.y - 18, 20, 22), obj: o }); break;
    case 'kristalle': s.push(box(o.x - 6, o.y - 4, 12, 4)); o.sortY = o.y; break;
    case 'herz': s.push(box(o.x - 9, o.y - 6, 18, 6)); o.sortY = o.y; break;
    case 'kellertreppe': o.sortY = -1; o.floor = true; map.rifts.push({ ...box(o.x - 10, o.y - 6, 20, 14), obj: o }); break;
    case 'beet': s.push(box(o.x, o.y - 6, o.breite, 6)); o.sortY = o.y; break;
    case 'fenster': o.sortY = -1; o.wall = true; break;
    case 'teppich': o.sortY = -1; o.floor = true; break;
    case 'rand': map.doors.push({ ...box(o.x, o.y, o.breite, o.hoehe), ziel: o.ziel, dir: o.seite, zx: o.zx, zy: o.zy, flag: o.flag }); o.sortY = -1; o.hidden = true; break;
    case 'pilze': o.sortY = o.y; break;
    case 'nebel': map.nebel = { x0: o.x, y0: o.y, x1: o.x + o.breite, y1: o.y + o.hoehe, quelle: { x: o.qx, y: o.qy } }; o.sortY = -1; o.hidden = true; break;
    case 'feld': s.push(box(o.x, o.y - 3, o.breite, 3)); o.sortY = o.y; break;
    case 'kraut': o.sortY = o.y; map.herbs ||= []; map.herbs.push(o); break;
    case 'revier': o.sortY = -1; o.hidden = true; map.reviere ||= []; map.reviere.push(o); break;
    case 'ausgang': map.doors.push({ ...box(o.x, o.y, o.breite, 8), ziel: o.ziel, dir: 'down', zx: o.zx, zy: o.zy }); o.sortY = -1; break;
    default: o.sortY = o.y;
  }
}

const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const feetBox = (x, y) => box(x - FEET.w / 2, y - FEET.h, FEET.w, FEET.h);

/** Ist das Fuß-Rechteck an (x, y) frei? */
export function free(map, x, y) {
  const b = feetBox(x, y);
  if (b.x < 0 || b.y < 0 || b.x + b.w > map.pw || b.y + b.h > map.ph) return false;
  const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - 0.01) / T);
  const y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - 0.01) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!SOLID.has(map.tiles[ty * map.w + tx])) continue;
    const cell = box(tx * T, ty * T, T, T);
    if (!map.walk.some((w) => hit(w, cell) && w.x <= b.x && w.x + w.w >= b.x + b.w && w.y <= b.y && w.y + w.h >= b.y + b.h)) return false;
  }
  for (const s of map.solids) if (hit(b, s)) return false;
  return true;
}

/**
 * Bewegt eine Figur frei. Achsen getrennt, damit sie an Wänden entlang gleitet.
 * An Ecken schiebt sie die Figur um bis zu 5 Pixel seitlich, damit sie nicht hängen bleibt.
 */
export function move(map, who, dx, dy) {
  const tryAxis = (ax, d) => {
    if (!d) return;
    const nx = who.x + (ax === 'x' ? d : 0), ny = who.y + (ax === 'y' ? d : 0);
    if (free(map, nx, ny)) { who.x = nx; who.y = ny; return; }
    for (let k = 1; k <= 5; k++) for (const s of [k, -k]) {
      const ox = ax === 'y' ? s : 0, oy = ax === 'x' ? s : 0;
      if (free(map, nx + ox, ny + oy) && free(map, who.x + ox, who.y + oy)) {
        const step = Math.min(Math.abs(d), 1) * Math.sign(s);
        if (ax === 'x') who.y += step; else who.x += step;
        return;
      }
    }
  };
  tryAxis('x', dx);
  tryAxis('y', dy);
}

/** Tür unter den Füßen, wenn die Figur in ihre Richtung läuft. */
export function doorAt(map, who, dy, dx = 0) {
  const b = feetBox(who.x, who.y);
  for (const d of map.doors) {
    const area = { x: d.x, y: d.y - 4, w: d.w, h: d.h + 8 };
    if (hit(b, area) && ((d.dir === 'up' && dy < 0) || (d.dir === 'down' && dy > 0) || (d.dir === 'ost' && dx > 0) || (d.dir === 'west' && dx < 0) || (d.dir === 'nord' && dy < 0) || (d.dir === 'sued' && dy > 0))) return d;
  }
  return null;
}

/** Riss-Eingang unter den Füßen. */
export function riftAt(map, who) {
  const b = feetBox(who.x, who.y);
  return map.rifts.find((r) => hit(b, r)) || null;
}

/** Gesprächspartner in Reichweite. */
export function talkAt(map, who) {
  const b = feetBox(who.x, who.y);
  return map.talk.find((t) => !t.obj?.hidden && hit(b, t)) || null;
}

/** Ausgangs-Position vor der Tür eines Hauses mit Ziel `fromName`. */
export function doorExit(map, ziel) {
  const d = map.doors.find((x) => x.ziel === ziel);
  return d ? { x: d.x + d.w / 2, y: d.y + 16 } : map.start;
}
