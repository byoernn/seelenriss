// Ebenen eines Risses: Karte und Wellen von Wesen.
// Tutorial-Riss: fest vorgegeben. Probe-Riss (nur Prototyp M2): zufällige Wesen aus allen Bausteinen.

import { createTestRoom } from './testroom.js';
import { generateCreature } from './creature.js';
import { mix, createRng, range } from '../sim/rng.js';

export const RIFTS = ['tutorial', 'probe'];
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
  if (rift === 'tutorial') {
    const map = createTestRoom(TUTORIAL_SEED, 20, 14);
    const waves = TUTORIAL_WAVES.map((w, wi) => w.map((fixed, i) => ({
      ...generateCreature(mix(TUTORIAL_SEED, wi * 10 + i), { rank: 1, fixed }),
      hpPct: fixed.hpPct ?? 100,
    })));
    return { map, waves };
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
  return { map, waves };
}

/** Belastungsprobe: ein großer Raum mit 40 Wesen in einer Welle. */
export function createStressLayer(seed) {
  const map = createTestRoom(mix(seed, 1), 30, 22);
  const wave = [];
  for (let i = 0; i < 40; i++) wave.push({ ...generateCreature(mix(seed, 500 + i), { rank: 1 }), hpPct: 100 });
  return { map, waves: [wave] };
}
