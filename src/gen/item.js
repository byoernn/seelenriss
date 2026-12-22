// Ausrüstung aus einem Startwert: Platz, Seltenheit, Werte.

import I from '../content/ausruestung.json' with { type: 'json' };
import { createRng, range } from '../sim/rng.js';
import { div } from '../sim/fixed.js';

export const ITEM_SLOTS = I.slots;
const RARITIES = ['gewoehnlich', 'verstaerkt', 'rissgezeichnet'];

/**
 * Erzeugt einen Gegenstand.
 * @param {number} seed
 * @param {{ level: number, slot?: string, rarity?: string, weapon?: string }} opts
 */
export function generateItem(seed, { level, slot, rarity, weapon = 'sword' }) {
  const rng = createRng(seed);
  slot = slot ?? ITEM_SLOTS[range(rng, 0, ITEM_SLOTS.length - 1)];
  if (!rarity) {
    const r = range(rng, 1, 100);
    rarity = r <= 5 ? 'rissgezeichnet' : r <= 30 ? 'verstaerkt' : 'gewoehnlich';
  }
  const pool = I.bases[slot.startsWith('ring') ? 'ring' : slot];
  const n = rarity === 'gewoehnlich' ? 1 : 2;
  const picks = [];
  const used = new Set();
  // Waffen haben immer Grundschaden.
  if (slot === 'weapon') { picks.push(pool[0]); used.add(0); }
  while (picks.length < n) {
    const i = range(rng, 0, pool.length - 1);
    if (used.has(i)) continue;
    used.add(i);
    picks.push(pool[i]);
  }
  const stats = {};
  for (const p of picks) stats[p.stat] = (stats[p.stat] || 0) + Math.max(1, div(p.v * (100 + 8 * (level - 1)), 100));
  let effect = null;
  if (rarity === 'rissgezeichnet') {
    effect = I.rissgezeichnet[range(rng, 0, I.rissgezeichnet.length - 1)];
    stats[effect.stat] = (stats[effect.stat] || 0) + effect.v;
  }
  return { seed, slot, rarity, level, up: 0, stats, effect: effect ? effect.id : null, weapon: slot === 'weapon' ? weapon : null, look: range(rng, 0, 9) };
}

/** Werte eines Gegenstands mit Verbesserung: +10 % je Stufe. */
export function itemStats(item) {
  const out = {};
  for (const [k, v] of Object.entries(item.stats)) out[k] = div(v * (100 + 10 * item.up), 100) || v;
  return out;
}

export { RARITIES };
