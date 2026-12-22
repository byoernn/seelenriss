// Wesen aus Bausteinen: Körperform, Element, Eigenschaften, Hülle.
// Gleicher Startwert und gleiche Vorgaben ergeben immer dasselbe Wesen.

import B from '../content/bausteine.json' with { type: 'json' };
import { createRng, range, chance } from '../sim/rng.js';

export const FORMS = Object.keys(B.forms);
export const ELEMENTS = Object.keys(B.elements);
export const TRAITS = B.traits;
export const HUSKS_GILDE = Object.keys(B.husks).filter((h) => B.husks[h].biome === 'gilde');

/**
 * Bausteine eines Wesens.
 * @param {number} seed
 * @param {{ rank: number, fixed?: object }} opts fixed setzt einzelne Bausteine fest (Tutorial)
 */
export function generateCreature(seed, { rank, fixed = {} }) {
  const rng = createRng(seed);
  const form = fixed.form ?? FORMS[range(rng, 0, FORMS.length - 1)];
  const el = fixed.el ?? ELEMENTS[range(rng, 0, ELEMENTS.length - 1)];
  const husk = fixed.husk ?? HUSKS_GILDE[range(rng, 0, HUSKS_GILDE.length - 1)];
  const roll = range(rng, 1, 100);
  const rarity = fixed.rarity ?? (roll <= 5 ? 'alt' : roll <= 20 ? 'selten' : 'gewoehnlich');
  let traits = fixed.traits;
  if (!traits) {
    const a = range(rng, 0, TRAITS.length - 1);
    traits = [TRAITS[a]];
    if (rarity !== 'gewoehnlich') {
      let b = range(rng, 0, TRAITS.length - 2);
      if (b >= a) b++;
      traits.push(TRAITS[b]);
    }
  }
  const soulStrike = fixed.soulStrike ?? chance(rng, 15);
  return {
    form, el, traits, husk, rarity, soulStrike,
    rank: rarity === 'alt' ? rank + 2 : rank,
    look: seed,
  };
}

/** Aussehen eines Wesens aus seinem Startwert. Ganzzahlen, damit es überall gleich aussieht. */
export function creatureLook(seed) {
  const rng = createRng(seed ^ 0x5bd1e995);
  return {
    body: range(rng, 75, 105),        // Rumpfbreite in Prozent
    height: range(rng, 80, 120),      // Rumpfhöhe in Prozent
    legs: range(rng, 2, 4) * 2,
    legLen: range(rng, 30, 55),
    eyes: range(rng, 1, 3),
    spikes: range(rng, 0, 5),
  };
}
