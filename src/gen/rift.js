// Riss-Ebene: Kachelkarte aus dem Dungeon-Erzeuger, Deko, Rissherz und Wesen pro Kammer.
import { createDungeon } from './dungeon.js';
import { createWald } from './wald.js';
import W from '../content/wesen.json' with { type: 'json' };
import { createCreature } from './creature.js';
import { rng, mix } from '../sim/rng.js';
import { T, RISSBODEN, WALDBODEN } from '../world/tiles.js';
import { addGeometry, free } from '../world/world.js';

const GILDE = ['schleim', 'ratte', 'knochen', 'wachs'];
const WALD = ['ranke', 'pelz', 'pilz', 'rinde'];

// Tutorial: feste Folge. Das erste Wesen ist schwach, damit das erste Bannen gelingt.
const TUTORIAL = [
  [],
  [{ form: 'kriecher', element: 'frost', eigenschaft: 'hinterlaesst', huelle: 'schleim', hp: 0.4 }],
  [{ form: 'springer', element: 'glut', eigenschaft: 'zehrt', huelle: 'ratte', hp: 0.5 }],
  [{ form: 'flatterer', element: 'funke', eigenschaft: 'teilt', huelle: 'wachs', hp: 0.5 }, { form: 'kriecher', element: 'moder', eigenschaft: 'platzt', huelle: 'schleim', hp: 0.5 }],
  [{ form: 'panzerer', element: 'moder', eigenschaft: 'sammelt', huelle: 'knochen', hp: 0.5 }, { form: 'wirbler', element: 'glut', eigenschaft: 'zieht', huelle: 'ratte', hp: 0.5 }],
];

/** Stufe der Wesen auf einer Ebene des Gildenrisses: 1 bis 20 über 15 Ebenen. */
export const stufeFor = (ebene) => Math.min(20, 1 + Math.floor((ebene - 1) * 19 / 14));
/** Stufe der Wesen im Waldriss: 15 bis 40 über 15 Ebenen. */
export const stufeWald = (ebene) => Math.min(W.waldriss.stufeBis, W.waldriss.stufeVon + Math.floor((ebene - 1) * (W.waldriss.stufeBis - W.waldriss.stufeVon) / 14));
/** Riss-Boss auf jeder 5. Ebene, vor dem Rastpunkt. */
export const isBossLevel = (ebene) => ebene % 5 === 0;

/** Baut eine Riss-Ebene. art: 'tutorial', 'uebung', 'gilde' oder 'wald'. */
export function createRift(seed, art = 'tutorial', stufe = 1, ebene = 1, opts = {}) {
  const tut = art === 'tutorial', gilde = art === 'gilde', wald = art === 'wald';
  if (gilde) stufe = stufeFor(ebene);
  if (wald) stufe = stufeWald(ebene);
  const boss = (gilde || wald) && isBossLevel(ebene);
  const d = wald ? createWald(seed, { lichtungen: 6 + Math.min(3, Math.floor(ebene / 4)) })
    : createDungeon(seed, tut ? { rooms: 5, w: 52, h: 36 } : gilde ? { rooms: 6 + Math.min(4, Math.floor(ebene / 4)), w: 64, h: 44 } : { rooms: 7, w: 60, h: 42 });
  const r = rng(mix(seed, 7));
  const map = {
    name: 'riss', light: 'riss', w: d.w, h: d.h, pw: d.pw, ph: d.ph, tiles: d.tiles,
    objects: [], solids: [], walk: [], doors: [], talk: [], rifts: [], start: d.start, dungeon: d,
  };
  const BODEN = wald ? WALDBODEN : RISSBODEN;
  const floorAt = (x, y) => d.tiles[Math.floor(y / T) * d.w + Math.floor(x / T)] === BODEN;
  const tileAt = (tx, ty) => (tx < 0 || ty < 0 || tx >= d.w || ty >= d.h ? -1 : d.tiles[ty * d.w + tx]);
  const add = (o) => { map.objects.push(o); addGeometry(map, o); };
  const nearStart = (x, y, k = 30) => Math.abs(x - d.start.x) < k && Math.abs(y - d.start.y) < k;
  /** Zufälliger Punkt in einer Kammer oder Lichtung. */
  const spot = (room, edge = false) => {
    for (let tries = 0; tries < 60; tries++) {
      let x, y;
      if (wald) {
        // Punkt im Kreis ohne Winkel: Zufall im Quadrat, außerhalb verwerfen. Am Rand: nur der äußere Ring.
        const u = r.next() * 2 - 1, v = r.next() * 2 - 1, q = Math.sqrt(u * u + v * v);
        if (q > 1 || q < (edge ? 0.7 : 0)) continue;
        const rr = room.rad - (edge ? 1 : 1.5);
        x = (room.cx + u * rr * 1.08) * T + 8; y = (room.cy + v * rr) * T + 10;
      }
      else { x = (room.x + 1 + r.int(room.w - 2)) * T + 8; y = (room.y + 2 + r.int(Math.max(1, room.h - 3))) * T + 8; }
      x = Math.round(x); y = Math.round(y);
      if (floorAt(x, y) && floorAt(x - 6, y) && floorAt(x + 6, y) && (edge || free(map, x, y))) return { x, y };
    }
    return { x: room.cx * T + 8, y: room.cy * T + 10 };
  };
  // Ausgangsriss am Start und Rissherz im Kern
  add({ type: 'riss', name: 'ausgang', x: d.start.x, y: d.start.y - 30, ausgang: true });
  const core = d.core;
  add({ type: 'herz', x: core.cx * T + 8, y: wald ? (core.cy - 1) * T + 14 : (core.y + 1) * T + 14 });
  // Kristalle an den Rändern der Kammern
  for (const room of d.rooms) {
    const n = 1 + r.int(3);
    for (let k = 0; k < n; k++) {
      let x, y;
      if (wald) ({ x, y } = spot(room, true));
      else { const top = r.chance(0.6); x = (room.x + 1 + r.int(room.w - 2)) * T + 8; y = top ? room.y * T + 10 : (room.y + room.h - 1) * T + 12; }
      if (!floorAt(x, y) || nearStart(x, y)) continue;
      if (room === core && Math.abs(x - core.cx * T) < 40) continue;
      add({ type: 'kristalle', x, y });
    }
  }
  // Wald: Bäume am Rand der Lichtungen, Büsche, Steine und Pilze
  if (wald) {
    for (let ty = 2; ty < d.h - 2; ty++) for (let tx = 2; tx < d.w - 2; tx++) {
      if (tileAt(tx, ty) !== WALDBODEN) continue;
      const wallN = tileAt(tx, ty - 1) !== WALDBODEN, wallAny = wallN || tileAt(tx - 1, ty) !== WALDBODEN || tileAt(tx + 1, ty) !== WALDBODEN || tileAt(tx, ty + 1) !== WALDBODEN;
      const x = tx * T + 8, y = ty * T + 12;
      if (nearStart(x, y, 40) || (x - core.cx * T) ** 2 + (y - core.cy * T) ** 2 < 1600) continue;
      const k = r.next();
      if (wallN && k < 0.22) add({ type: 'baum', x: x + r.int(7) - 3, y: y - 4, groesse: r.chance(0.4) ? 2 : 1, wald: 1 });
      else if (wallAny && k < 0.12) add({ type: r.chance(0.6) ? 'busch' : 'stein', x, y, wald: 1 });
      else if (!wallAny && k < 0.012) add({ type: 'pilze', x, y });
    }
  }
  // Wesen
  const spawns = [];
  const huellen = wald ? WALD : GILDE;
  let rudel = 0;
  d.order.forEach((room, i) => {
    if (i === 0) return;
    let list = tut ? (TUTORIAL[Math.min(i, TUTORIAL.length - 1)] || []) : Array.from({ length: 1 + r.int(room === core ? 3 : 2) + (room === core ? 1 : 0) + ((gilde && ebene > 6) || (wald && ebene > 3) ? (r.chance(0.4) ? 1 : 0) : 0) }, () => ({}));
    if (boss && room === core) list = [{ boss: true, selten: true, stufe: stufe + 2 }, {}];
    // Story-Wesen: Der Grauhirsch trägt einen Erinnerungsfetzen des Gildenjägers Tamas Rell.
    if (boss && room === core && opts.story === 'tamas') list = [{ boss: true, selten: true, stufe: stufe + 2, form: 'springer', element: 'moder', eigenschaft: 'zehrt', huelle: 'pelz', story: 'tamas' }, { huelle: 'pelz' }, { huelle: 'pelz' }];
    const rudelId = wald && list.length >= 2 && !list.some((x) => x.boss) && r.chance(0.45) ? ++rudel : 0;
    list.forEach((spec, k) => {
      const opt = { stufe: tut ? 1 : stufe + (r.chance(0.3) ? 1 : 0), huellen, selten: tut ? false : undefined, ...spec };
      if (rudelId) opt.huelle = 'pelz';
      const c = createCreature(mix(seed, 100 + i * 10 + k), opt);
      if (spec.story) { c.story = spec.story; c.name = 'Grauhirsch'; c.eigenschaften = ['zehrt', 'teilt']; }
      if (spec.hp || !tut) { c.hp = Math.round(c.hp * (spec.hp || (gilde ? W.gildenriss.leben : wald ? W.waldriss.leben : 0.7))); }
      const { x, y } = spot(room);
      const sp = { x, y, c, raum: room.index };
      if (wald) {
        if (rudelId) { sp.verh = 'rudel'; sp.rudel = rudelId; }
        else if (!c.boss && (c.huelle === 'ranke' || c.huelle === 'pilz') && r.chance(0.5)) sp.verh = 'lauern';
        else sp.verh = 'streifen';
      }
      spawns.push(sp);
    });
  });
  map.light = wald ? (ebene <= 5 ? 'waldrand' : ebene <= 10 ? 'dickicht' : 'waldherz') : gilde ? (ebene <= 5 ? 'riss' : ebene <= 10 ? 'gewoelbe' : 'kanal') : 'riss';
  return { map, spawns, core, stufe, boss };
}
