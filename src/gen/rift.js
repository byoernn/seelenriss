// Ebenen eines Risses: Karte und Wellen von Wesen.
// Tutorial-Riss: fest vorgegeben. Gildenriss: Räume mit Gängen. Waldriss: offene Lichtungen.
// Probe-Riss (nur Prototyp M2): zufällige Wesen aus allen Bausteinen.

import R from '../content/risse.json' with { type: 'json' };
import { createTestRoom } from './testroom.js';
import { createDungeon, checkDungeon } from './dungeon.js';
import { createForest, checkForest } from './forest.js';
import { generateCreature } from './creature.js';
import { mix, createRng, range, chance } from '../sim/rng.js';
import { div } from '../sim/fixed.js';

export const RIFTS = ['tutorial', 'probe', 'gilde', 'wald'];
export const GUILD = R.gilde;
export const FOREST = R.wald;
/** Riss-Daten nach id: Ebenen, Abschnitte, Stufen, Bosse. */
export const RIFT = { gilde: R.gilde, wald: R.wald };
/** Bosse nach Riss und Ebene, zum Beispiel BOSSES.wald[5]. */
export const BOSSES = { gilde: R.gilde.bosses, wald: R.wald.bosses };
const TUTORIAL_SEED = 0x5ee1e001;

/** Bausteine der festen Wesen im Tutorial-Riss. */
const TUTORIAL_WAVES = [
  [{ form: 'springer', el: 'frost', traits: ['prallt'], husk: 'ratte', rarity: 'gewoehnlich', soulStrike: false, hpPct: 60 }],
  [
    { form: 'flatterer', el: 'glut', traits: ['teilt'], husk: 'schleim', rarity: 'gewoehnlich', soulStrike: false },
    { form: 'kriecher', el: 'moder', traits: ['hinterlaesst'], husk: 'knochen', rarity: 'gewoehnlich', soulStrike: false },
  ],
  [
    { form: 'wirbler', el: 'funke', traits: ['zieht'], husk: 'wachs', rarity: 'gewoehnlich', soulStrike: false },
    { form: 'schlaengler', el: 'glut', traits: ['sammelt'], husk: 'ratte', rarity: 'gewoehnlich', soulStrike: true },
  ],
];

/**
 * Erzeugt eine Ebene.
 * @returns {{ map, waves: object[][] }} waves: Bausteine pro Welle, jeweils mit rank, look und hpPct
 */
export function createLayer(seed, rift, layer) {
  if (rift === 'gilde') return createGuildLayer(seed, layer);
  if (rift === 'wald') return createForestLayer(seed, layer);
  if (rift === 'tutorial') {
    const map = createTestRoom(TUTORIAL_SEED, 20, 14);
    const waves = TUTORIAL_WAVES.map((w, wi) => w.map((fixed, i) => ({
      ...generateCreature(mix(TUTORIAL_SEED, wi * 10 + i), { rank: 1, fixed }),
      hpPct: fixed.hpPct ?? 100,
    })));
    return { map, waves, groups: null, boss: null, biome: 'gilde', haven: false, last: true };
  }
  const ls = mix(seed, layer);
  const rng = createRng(ls);
  const map = createTestRoom(mix(ls, 1), range(rng, 22, 28), range(rng, 16, 20));
  const waves = [];
  const count = Math.min(6, 2 + (layer >> 1));
  for (let w = 0; w < 3; w++) {
    const wave = [];
    for (let i = 0; i < count; i++) {
      const rank = layer + range(rng, 0, 1);
      wave.push({ ...generateCreature(mix(ls, 100 + w * 10 + i), { rank }), hpPct: 100 });
    }
    waves.push(wave);
  }
  return { map, waves, groups: null, boss: null, biome: 'gilde', haven: false, last: false };
}

/** Belastungsprobe: ein großer Raum mit 40 Wesen in einer Welle. */
export function createStressLayer(seed) {
  const map = createTestRoom(mix(seed, 1), 30, 22);
  const wave = [];
  for (let i = 0; i < 40; i++) wave.push({ ...generateCreature(mix(seed, 500 + i), { rank: 1 }), hpPct: 100 });
  return { map, waves: [wave], groups: null, boss: null, biome: 'gilde', haven: false, last: false };
}

/** Abschnitt eines Risses, zum Beispiel keller oder dickicht. */
export function sectionOf(rift, layer) {
  const D = RIFT[rift] || GUILD;
  let id = D.sections[0].id;
  for (const s of D.sections) if (layer >= s.from) id = s.id;
  return id;
}

export function guildSection(layer) {
  return sectionOf('gilde', layer);
}

/** Stufe der Wesen: Gildenriss von 1 bis 19, Waldriss von 15 bis 39, gleichmäßig über 15 Ebenen. */
export function rankOf(rift, layer) {
  const D = RIFT[rift];
  return D.rankFrom + div((layer - 1) * (D.rankTo - D.rankFrom - 1), D.layers - 1);
}

export function guildRank(layer) {
  return rankOf('gilde', layer);
}

/** Ebene im Gildenriss: Räume mit Gruppen von Wesen. Auf Boss-Ebenen wartet der Boss im Ausgangsraum. */
function createGuildLayer(seed, layer) {
  const ls = mix(seed, layer);
  const rng = createRng(ls);
  const section = guildSection(layer);
  const cols = layer >= 11 ? 5 : 4;
  const rows = layer >= 6 ? 4 : 3;
  let map = null;
  for (let tries = 0; tries < 8; tries++) {
    map = createDungeon(mix(ls, 7 + tries), { cols, rows, water: section === 'kanalisation' });
    if (checkDungeon(map)) break;
  }
  const isBoss = GUILD.bossLayers.includes(layer);
  const base = guildRank(layer);
  const groups = [];
  for (let i = 0; i < map.rooms.length; i++) {
    if (i === map.start) continue;
    if (i !== map.exit && !chance(rng, 60)) continue;
    if (i === map.exit && isBoss) continue;
    const n = Math.min(5, 2 + div(layer, 7) + range(rng, 0, 1) + (i === map.exit ? 1 : 0));
    const list = [];
    for (let k = 0; k < n; k++) {
      const rank = Math.min(GUILD.rankTo, base + range(rng, 0, 1));
      const husk = GUILD.husks[range(rng, 0, GUILD.husks.length - 1)];
      list.push({ ...generateCreature(mix(ls, 1000 + i * 10 + k), { rank, fixed: { husk } }), hpPct: 100 });
    }
    groups.push({ room: i, list });
  }
  let boss = null;
  if (isBoss) {
    const b = GUILD.bosses[String(layer)];
    boss = { ...b, rank: base + 2, look: mix(ls, 99), room: map.exit };
  }
  return { map, waves: null, groups, boss, biome: 'gilde', section, haven: isBoss, last: layer >= GUILD.layers };
}

// Verhalten der Gruppen im Waldriss: Rudel jagen gemeinsam, Streuner wandern allein, Lauerer verstecken sich als Pflanze.
const FOREST_PACK = { forms: ['springer', 'kriecher', 'wirbler'], husk: 'pelz' };
const FOREST_LURK = { forms: ['schlaengler', 'panzerer', 'kriecher'], husks: ['ranke', 'pilz', 'rinde'] };

/** Ebene im Waldriss: offene Lichtungen, Gruppen mit Verhalten, Boss in der letzten Lichtung. */
function createForestLayer(seed, layer) {
  const ls = mix(seed, layer + 100);
  const rng = createRng(ls);
  const section = sectionOf('wald', layer);
  const big = section === 'herz' ? 2 : section === 'dickicht' ? 1 : 0;
  let map = null;
  for (let tries = 0; tries < 8; tries++) {
    map = createForest(mix(ls, 7 + tries), {
      w: 54 + 6 * big, h: 40 + 4 * big, count: 8 + big,
      ponds: section !== 'waldrand', dense: 58 + 2 * big,
    });
    if (checkForest(map)) break;
  }
  const isBoss = FOREST.bossLayers.includes(layer);
  const base = rankOf('wald', layer);
  const groups = [];
  let pack = 0;
  for (let i = 0; i < map.rooms.length; i++) {
    if (i === map.start) continue;
    if (i === map.exit && isBoss) continue;
    if (i !== map.exit && !chance(rng, 70)) continue;
    // Ausgang: immer ein Rudel als Wache. Sonst Rudel, Streuner oder Lauerer.
    const roll = range(rng, 1, 100);
    const behave = i === map.exit ? 'pack' : roll <= 40 ? 'pack' : roll <= 70 ? 'roam' : 'lurk';
    const n = behave === 'pack' ? Math.min(5, 3 + div(layer, 8) + range(rng, 0, 1)) : behave === 'roam' ? range(rng, 1, 2) : range(rng, 2, 3);
    const list = [];
    const packId = behave === 'pack' ? ++pack : 0;
    for (let k = 0; k < n; k++) {
      const rank = Math.min(FOREST.rankTo, base + range(rng, 0, 1));
      const fixed = {};
      if (behave === 'pack') { fixed.form = FOREST_PACK.forms[range(rng, 0, 2)]; fixed.husk = FOREST_PACK.husk; }
      else if (behave === 'lurk') { fixed.form = FOREST_LURK.forms[range(rng, 0, 2)]; fixed.husk = FOREST_LURK.husks[range(rng, 0, 2)]; }
      else fixed.husk = FOREST.husks[range(rng, 0, FOREST.husks.length - 1)];
      list.push({ ...generateCreature(mix(ls, 1000 + i * 10 + k), { rank, fixed }), hpPct: 100, behave, pack: packId });
    }
    groups.push({ room: i, list });
  }
  let boss = null;
  if (isBoss) {
    const b = FOREST.bosses[String(layer)];
    boss = { ...b, rank: base + 2, look: mix(ls, 99), room: map.exit };
  }
  return { map, waves: null, groups, boss, biome: 'wald', section, haven: isBoss, last: layer >= FOREST.layers };
}
