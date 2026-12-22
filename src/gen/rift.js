// Riss-Ebene: Kachelkarte aus dem Dungeon-Erzeuger, Deko, Rissherz und Wesen pro Kammer.
import { createDungeon } from './dungeon.js';
import { createCreature } from './creature.js';
import { rng, mix } from '../sim/rng.js';
import { T, RISSBODEN } from '../world/tiles.js';
import { addGeometry } from '../world/world.js';

const GILDE = ['schleim', 'ratte', 'knochen', 'wachs'];

// Tutorial: feste Folge. Das erste Wesen ist schwach, damit das erste Bannen gelingt.
const TUTORIAL = [
  [],
  [{ form: 'kriecher', element: 'frost', eigenschaft: 'hinterlaesst', huelle: 'schleim', hp: 0.4 }],
  [{ form: 'springer', element: 'glut', eigenschaft: 'zehrt', huelle: 'ratte', hp: 0.5 }],
  [{ form: 'flatterer', element: 'funke', eigenschaft: 'teilt', huelle: 'wachs', hp: 0.5 }, { form: 'kriecher', element: 'moder', eigenschaft: 'platzt', huelle: 'schleim', hp: 0.5 }],
  [{ form: 'panzerer', element: 'moder', eigenschaft: 'sammelt', huelle: 'knochen', hp: 0.5 }, { form: 'wirbler', element: 'glut', eigenschaft: 'zieht', huelle: 'ratte', hp: 0.5 }],
];

/** Baut eine Riss-Ebene. art: 'tutorial' oder 'uebung'. */
export function createRift(seed, art = 'tutorial', stufe = 1) {
  const tut = art === 'tutorial';
  const d = createDungeon(seed, tut ? { rooms: 5, w: 52, h: 36 } : { rooms: 7, w: 60, h: 42 });
  const r = rng(mix(seed, 7));
  const map = {
    name: 'riss', light: 'riss', w: d.w, h: d.h, pw: d.pw, ph: d.ph, tiles: d.tiles,
    objects: [], solids: [], walk: [], doors: [], talk: [], rifts: [], start: d.start, dungeon: d,
  };
  const floorAt = (x, y) => d.tiles[Math.floor(y / T) * d.w + Math.floor(x / T)] === RISSBODEN;
  const add = (o) => { map.objects.push(o); addGeometry(map, o); };
  // Ausgangsriss am Start und Rissherz im Kern
  add({ type: 'riss', name: 'ausgang', x: d.start.x, y: d.start.y - 30, ausgang: true });
  const core = d.core;
  add({ type: 'herz', x: core.cx * T + 8, y: (core.y + 1) * T + 14 });
  // Kristalle an den Rändern der Kammern
  for (const room of d.rooms) {
    const n = 1 + r.int(3);
    for (let k = 0; k < n; k++) {
      const top = r.chance(0.6);
      const x = (room.x + 1 + r.int(room.w - 2)) * T + 8, y = top ? room.y * T + 10 : (room.y + room.h - 1) * T + 12;
      if (!floorAt(x, y) || Math.abs(x - d.start.x) < 30 && Math.abs(y - d.start.y) < 30) continue;
      if (room === core && Math.abs(x - core.cx * T) < 40) continue;
      add({ type: 'kristalle', x, y });
    }
  }
  // Wesen
  const spawns = [];
  const huellen = GILDE;
  d.order.forEach((room, i) => {
    if (i === 0) return;
    const list = tut ? (TUTORIAL[Math.min(i, TUTORIAL.length - 1)] || []) : Array.from({ length: 1 + r.int(room === core ? 3 : 2) + (room === core ? 1 : 0) }, () => ({}));
    list.forEach((spec, k) => {
      const c = createCreature(mix(seed, 100 + i * 10 + k), { stufe: tut ? 1 : stufe + (r.chance(0.3) ? 1 : 0), huellen, selten: tut ? false : undefined, ...spec });
      if (spec.hp || !tut) { c.hp = Math.round(c.hp * (spec.hp || 0.7)); }
      let x, y, tries = 0;
      do { x = (room.x + 1 + r.int(room.w - 2)) * T + 8; y = (room.y + 2 + r.int(Math.max(1, room.h - 3))) * T + 8; } while (tries++ < 20 && !floorAt(x, y));
      spawns.push({ x, y, c, raum: room.index });
    });
  });
  return { map, spawns, core };
}
