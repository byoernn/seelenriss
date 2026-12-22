// Ausrüstung: Schmiede (fertigen, verbessern), anlegen, zerlegen.

import I from '../content/ausruestung.json' with { type: 'json' };
import CL from '../content/klassen.json' with { type: 'json' };
import { generateItem, itemStats, ITEM_SLOTS } from '../gen/item.js';
import { mix } from '../sim/rng.js';

export { ITEM_SLOTS, itemStats };
export const MAX_UP = 5;

/** Gegenstand aus einem Beute-Eintrag des Abstiegs. */
export function materialize(ch, drop) {
  const item = generateItem(drop.seed, { level: drop.level, rarity: drop.rarity || undefined, weapon: CL[ch.cls].weapon });
  item.id = ch.nextItemId++;
  return item;
}

export function forgeCost(ch) {
  return { material: I.forge.material, gold: I.forge.goldPerLevel * ch.level };
}

/** Schmiede: neuen Gegenstand für einen Platz fertigen. */
export function forge(ch, slot) {
  const c = forgeCost(ch);
  if (ch.material < c.material || ch.gold < c.gold) return null;
  ch.material -= c.material;
  ch.gold -= c.gold;
  ch.seed = mix(ch.seed, 0x5eed);
  const item = generateItem(ch.seed, { level: ch.level, slot, weapon: CL[ch.cls].weapon });
  item.id = ch.nextItemId++;
  ch.items.push(item);
  return item;
}

export function upgradeCost(ch, item) {
  return { material: I.upgrade.material * (item.up + 1), gold: I.upgrade.goldPerLevel * item.level * (item.up + 1) };
}

export function upgrade(ch, item) {
  if (item.up >= MAX_UP) return false;
  const c = upgradeCost(ch, item);
  if (ch.material < c.material || ch.gold < c.gold) return false;
  ch.material -= c.material;
  ch.gold -= c.gold;
  item.up++;
  return true;
}

/** Ring passt in ring1 und ring2. */
export function fits(item, slot) {
  return item.slot === slot || (item.slot.startsWith('ring') && slot.startsWith('ring'));
}

/** Anlegen aus dem Gepäck (id) oder ablegen (null). */
export function wear(ch, slot, id) {
  const old = ch.equip[slot];
  let item = null;
  if (id !== null) {
    const i = ch.items.findIndex((x) => x.id === id);
    if (i < 0 || !fits(ch.items[i], slot)) return false;
    item = ch.items.splice(i, 1)[0];
  }
  if (old) ch.items.push(old);
  ch.equip[slot] = item;
  return true;
}

/** Zerlegen: gibt Material zurück. */
export function salvage(ch, id) {
  const i = ch.items.findIndex((x) => x.id === id);
  if (i < 0) return false;
  const [item] = ch.items.splice(i, 1);
  ch.material += 1 + item.up + (item.rarity === 'gewoehnlich' ? 0 : 1);
  return true;
}

export function equipStats(ch) {
  const out = {};
  for (const slot of ITEM_SLOTS) {
    const it = ch.equip[slot];
    if (!it) continue;
    for (const [k, v] of Object.entries(itemStats(it))) out[k] = (out[k] || 0) + v;
  }
  return out;
}
