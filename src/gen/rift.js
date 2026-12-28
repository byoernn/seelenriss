// Riss-Ebene: Kachelkarte aus dem Dungeon-Erzeuger, Deko, Rissherz und Wesen pro Kammer.
import { createDungeon } from './dungeon.js';
import { createWald } from './wald.js';
import { createMoor } from './moor.js';
import W from '../content/wesen.json' with { type: 'json' };
import { createCreature } from './creature.js';
import { createZonen } from './zonen.js';
import { rng, mix } from '../sim/rng.js';
import { T, RISSBODEN, WALDBODEN, GRAS, ERDE, WASSER } from '../world/tiles.js';
import { addGeometry, free } from '../world/world.js';

const GILDE = ['schleim', 'ratte', 'knochen', 'wachs'];
const WALD = ['ranke', 'pelz', 'pilz', 'rinde'];
const MOOR = ['glas', 'schlick', 'irrlicht', 'schuppe'];

// Bosse im Moorriss: feste Bausteine und ein Name.
export const MOORBOSSE = {
  5: { name: 'Schlickmutter', form: 'kriecher', element: 'moder', eigenschaft: 'teilt', huelle: 'schlick', gefolge: { form: 'kriecher', huelle: 'schlick' } },
  10: { name: 'Glocke von Altfenn', form: 'panzerer', element: 'funke', eigenschaft: 'zieht', huelle: 'glas', gefolge: { huelle: 'irrlicht', form: 'flatterer' } },
  15: { name: 'Fährmann', form: 'schlaengler', element: 'frost', eigenschaft: 'zehrt', huelle: 'schuppe', gefolge: { huelle: 'schuppe' } },
};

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
/** Stufe der Wesen im Moorriss: 40 bis 65 über 15 Ebenen. */
export const stufeMoor = (ebene) => Math.min(W.moorriss.stufeBis, W.moorriss.stufeVon + Math.floor((ebene - 1) * (W.moorriss.stufeBis - W.moorriss.stufeVon) / 14));
/** Riss-Boss auf jeder 5. Ebene, vor dem Rastpunkt. */
export const isBossLevel = (ebene) => ebene % 5 === 0;

/** Stufe im Grund (Finale): 56 bis 64 über 5 Ebenen. Im Tiefen Grund: 60 plus Ebene, ohne Grenze. */
export const stufeGrund = (ebene) => W.grund.stufeVon + 2 * (ebene - 1);
export const stufeTief = (ebene) => W.tiefergrund.stufeVon + ebene;
// Der Grund zeigt Orte aus dem Spiel, verzerrt: Markt, Gildenkeller, Wald, Moor, zuletzt den Grund selbst.
const GRUND_BAU = ['dungeon', 'dungeon', 'wald', 'moor', 'dungeon'];
const GRUND_HUELLEN = [GILDE, GILDE, WALD, MOOR, [...GILDE, ...WALD, ...MOOR]];
const TIEF_BAU = ['dungeon', 'wald', 'moor'];

/** Baut eine Riss-Ebene. art: 'tutorial', 'uebung', 'gilde', 'wald', 'moor', 'grund' (Finale) oder 'tief' (Tiefer Grund). */
export function createRift(seed, art = 'tutorial', stufe = 1, ebene = 1, opts = {}) {
  const grund = art === 'grund', tief = art === 'tief';
  const bau = grund ? GRUND_BAU[ebene - 1] : tief ? TIEF_BAU[ebene % 3] : art;
  const tut = art === 'tutorial', gilde = art === 'gilde', wald = bau === 'wald', moor = bau === 'moor', rund = wald || moor;
  if (gilde) stufe = stufeFor(ebene);
  if (wald) stufe = stufeWald(ebene);
  if (moor) stufe = stufeMoor(ebene);
  if (grund) stufe = stufeGrund(ebene);
  if (tief) stufe = stufeTief(ebene);
  const boss = (gilde || wald || moor || tief) && isBossLevel(ebene) || (grund && ebene === 5);
  const d = grund && ebene === 5 ? createDungeon(seed, { rooms: 3, w: 44, h: 34 }) : moor ? createMoor(seed, { inseln: 5 + Math.min(3, Math.floor(ebene / 4)) }) : wald ? createWald(seed, { lichtungen: 6 + Math.min(3, Math.floor(ebene / 4)) })
    : createDungeon(seed, tut ? { rooms: 5, w: 52, h: 36 } : gilde || tief ? { rooms: 6 + Math.min(4, Math.floor(ebene / 4)), w: 64, h: 44 } : { rooms: 7, w: 60, h: 42 });
  const r = rng(mix(seed, 7));
  const map = {
    name: 'riss', light: 'riss', w: d.w, h: d.h, pw: d.pw, ph: d.ph, tiles: d.tiles,
    objects: [], solids: [], walk: [], doors: [], talk: [], rifts: [], start: d.start, dungeon: d,
  };
  if (moor) map.biom = 'moor';
  const BODEN = wald ? WALDBODEN : RISSBODEN;
  const floorAt = (x, y) => { const t0 = d.tiles[Math.floor(y / T) * d.w + Math.floor(x / T)]; return t0 === BODEN || (moor && (t0 === GRAS || t0 === ERDE)); };
  const tileAt = (tx, ty) => (tx < 0 || ty < 0 || tx >= d.w || ty >= d.h ? -1 : d.tiles[ty * d.w + tx]);
  const add = (o) => { map.objects.push(o); addGeometry(map, o); };
  const nearStart = (x, y, k = 30) => Math.abs(x - d.start.x) < k && Math.abs(y - d.start.y) < k;
  /** Zufälliger Punkt in einer Kammer oder Lichtung. */
  const spot = (room, edge = false) => {
    for (let tries = 0; tries < 60; tries++) {
      let x, y;
      if (rund) {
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
  // Moor: Stege über das Wasser
  if (moor) for (const st of d.stege) add({ type: 'steg', ...st });
  // Ausgangsriss am Start und Rissherz im Kern
  add({ type: 'riss', name: 'ausgang', x: d.start.x, y: d.start.y - 30, ausgang: true });
  const core = d.core;
  add({ type: 'herz', x: core.cx * T + 8, y: rund ? (core.cy - 1) * T + 14 : (core.y + 1) * T + 14 });
  // Kristalle an den Rändern der Kammern
  for (const room of d.rooms) {
    const n = 1 + r.int(3);
    for (let k = 0; k < n; k++) {
      let x, y;
      if (rund) ({ x, y } = spot(room, true));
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
  // Moor: Weiden und Schilf am Ufer, nicht auf Stegen und Wegen
  if (moor) {
    const amSteg = (x, y) => d.stege.some((st) => x > st.x - 14 && x < st.x + st.breite + 14 && y > st.y - 14 && y < st.y + st.hoehe + 20);
    for (let ty = 3; ty < d.h - 3; ty++) for (let tx = 3; tx < d.w - 3; tx++) {
      if (tileAt(tx, ty) !== GRAS) continue;
      const nass = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => tileAt(tx + i, ty + j) === WASSER);
      const x = tx * T + 8, y = ty * T + 12;
      let weg = false;
      for (let j = -2; j <= 2 && !weg; j++) for (let i = -2; i <= 2; i++) if (tileAt(tx + i, ty + j) === ERDE) { weg = true; break; }
      if (weg || nearStart(x, y, 40) || amSteg(x, y) || (x - core.cx * T) ** 2 + (y - core.cy * T) ** 2 < 2500) continue;
      const k = r.next();
      if (nass && k < 0.07) add({ type: 'baum', art: 'weide', x, y: y - 2, groesse: r.chance(0.3) ? 2 : 1, wald: 1 });
      else if (nass && k < 0.3) add({ type: 'schilf', x, y: y + 2 });
      else if (!nass && k < 0.01) add({ type: 'stein', x, y });
    }
  }
  // Wesen
  const spawns = [];
  const huellen = grund ? GRUND_HUELLEN[ebene - 1] : moor ? MOOR : wald ? WALD : GILDE;
  let rudel = 0;
  d.order.forEach((room, i) => {
    if (i === 0) return;
    let list = tut ? (TUTORIAL[Math.min(i, TUTORIAL.length - 1)] || []) : Array.from({ length: 1 + r.int(room === core ? 3 : 2) + (room === core ? 1 : 0) + ((gilde && ebene > 6) || (rund && ebene > 3) ? (r.chance(0.4) ? 1 : 0) : 0) }, () => ({}));
    if (boss && room === core) list = [{ boss: true, selten: true, stufe: stufe + 2 }, {}];
    // Story-Wesen: Der Grauhirsch trägt einen Erinnerungsfetzen des Gildenjägers Tamas Rell.
    if (boss && room === core && opts.story === 'tamas') list = [{ boss: true, selten: true, stufe: stufe + 2, form: 'springer', element: 'moder', eigenschaft: 'zehrt', huelle: 'pelz', story: 'tamas' }, { huelle: 'pelz' }, { huelle: 'pelz' }];
    if (boss && room === core && grund) list = [{ boss: true, selten: true, stufe: stufe + 2, form: 'wirbler', element: 'moder', eigenschaft: 'sammelt', huelle: 'irrlicht', titel: 'Sammlerin', story: 'sammlerin' }];
    else if (boss && room === core && moor && !tief) { const B = MOORBOSSE[ebene % 15 || 15] || MOORBOSSE[5]; list = [{ boss: true, selten: true, stufe: stufe + 2, form: B.form, element: B.element, eigenschaft: B.eigenschaft, huelle: B.huelle, titel: B.name, story: opts.story === 'faehrmann' && ebene === 15 ? 'faehrmann' : undefined }, { ...B.gefolge }, { ...B.gefolge }]; }
    const rudelId = rund && list.length >= 2 && !list.some((x) => x.boss) && r.chance(0.45) ? ++rudel : 0;
    list.forEach((spec, k) => {
      const opt = { stufe: tut ? 1 : stufe + (r.chance(0.3) ? 1 : 0), huellen, selten: tut ? false : undefined, ...spec };
      if (rudelId) opt.huelle = moor ? 'irrlicht' : 'pelz';
      if (rudelId && moor) opt.form = 'flatterer';
      const c = createCreature(mix(seed, 100 + i * 10 + k), opt);
      if (spec.titel) c.name = spec.titel;
      if (spec.story === 'tamas') { c.story = spec.story; c.name = 'Grauhirsch'; c.eigenschaften = ['zehrt', 'teilt']; }
      if (spec.story === 'faehrmann') { c.story = spec.story; c.eigenschaften = ['zehrt', 'zieht']; }
      if (spec.story === 'sammlerin') { c.story = spec.story; c.eigenschaften = ['sammelt', 'zehrt']; c.hp = Math.round(c.hp * W.grund.sammlerinLeben); }
      if (tut) { c.tutorial = true; c.schaden = Math.round(c.schaden * W.seele.tutorialSchaden); }
      if (spec.hp || !tut) { c.hp = Math.round(c.hp * (spec.hp || (grund ? W.grund.leben : tief ? W.tiefergrund.leben : gilde ? W.gildenriss.leben : wald ? W.waldriss.leben : moor ? W.moorriss.leben : 0.7))); }
      if (moor && !tief && !grund) c.schaden = Math.round(c.schaden * W.moorriss.schaden); // Das Moor ist den Helden weit voraus.
      if (gilde && c.boss && ebene === 5) { c.hp = Math.round(c.hp * W.gildenriss.ersterBossLeben); c.schaden = Math.round(c.schaden * W.gildenriss.ersterBossSchaden); }
      const { x, y } = spot(room);
      if (moor && c.huelle === 'schuppe') c.hp = Math.round(c.hp * W.moorriss.schuppeLeben);
      const sp = { x, y, c, raum: room.index };
      if (moor) {
        if (rudelId) { sp.verh = 'rudel'; sp.rudel = rudelId; }
        else if (!c.boss && (c.huelle === 'schlick' || c.huelle === 'schuppe') && r.chance(0.6)) sp.verh = 'tauchen';
        else sp.verh = 'streifen';
      } else if (wald) {
        if (rudelId) { sp.verh = 'rudel'; sp.rudel = rudelId; }
        else if (!c.boss && (c.huelle === 'ranke' || c.huelle === 'pilz') && r.chance(0.5)) sp.verh = 'lauern';
        else sp.verh = 'streifen';
      }
      spawns.push(sp);
    });
  });
  map.zonen = tut ? [] : createZonen(mix(seed, 0x20e), map, d, moor ? 'atem' : wald ? 'nebel' : 'boden', ebene, rund);
  map.light = grund || tief ? 'grund' : moor ? (ebene <= 5 ? 'schilfrand' : ebene <= 10 ? 'altfenn' : 'tiefwasser') : wald ? (ebene <= 5 ? 'waldrand' : ebene <= 10 ? 'dickicht' : 'waldherz') : gilde ? (ebene <= 5 ? 'riss' : ebene <= 10 ? 'gewoelbe' : 'kanal') : 'riss';
  return { map, spawns, core, stufe, boss };
}
