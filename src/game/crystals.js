// Kristallschleiferei: veredeln, einsetzen, verschmelzen, schleifen, auflösen.

import R from '../content/risse.json' with { type: 'json' };
import { ACTIVE } from '../sim/state.js';
import { settingsUnlocked } from './character.js';

export const MAX_POLISH = 5;
export const MAX_FUSE = 5;

export function refineCost(grade) {
  return R.refine[grade - 1];
}

/** Bannkristall eines Grads aus Rohkristallen und Gold veredeln. */
export function refine(ch, grade = 1) {
  const c = refineCost(grade);
  if (!c || ch.raw < c.raw || ch.gold < c.gold) return false;
  ch.raw -= c.raw;
  ch.gold -= c.gold;
  ch.bindCrystals[grade - 1]++;
  return true;
}

/** Kristall in einen Platz setzen (id) oder herausnehmen (null). Plätze 3 und 4 sind Fassungen. */
export function setSlot(ch, slot, id) {
  if (slot < 0 || slot >= ACTIVE + settingsUnlocked(ch)) return false;
  const old = ch.slots[slot];
  let ess = null;
  if (id !== null) {
    const i = ch.box.findIndex((e) => e.id === id);
    if (i < 0) return false;
    ess = ch.box.splice(i, 1)[0];
  }
  if (old) ch.box.push(old);
  ch.slots[slot] = ess;
  return true;
}

export function canFuse(a, b) {
  return a && b && a.id !== b.id && a.form === b.form && a.el === b.el && !a.core && !b.core
    && (a.fused || 0) < MAX_FUSE && (b.fused || 0) < MAX_FUSE;
}

/** Verschmelzen: höhere Stufe plus 1, eine Eigenschaft nach Wahl. */
export function fuse(ch, idA, idB, trait) {
  const a = ch.box.find((e) => e.id === idA);
  const b = ch.box.find((e) => e.id === idB);
  if (!canFuse(a, b)) return null;
  const traits = [...new Set([...a.traits, ...b.traits])];
  const keep = traits.includes(trait) ? trait : traits[0];
  const order = ['gewoehnlich', 'selten', 'alt'];
  const out = {
    id: ch.nextCrystalId++,
    form: a.form, el: a.el, husk: a.husk,
    traits: [keep],
    rarity: order[Math.max(order.indexOf(a.rarity), order.indexOf(b.rarity))],
    rank: Math.max(a.rank, b.rank) + 1,
    look: a.look,
    polish: Math.max(a.polish || 0, b.polish || 0),
    fused: Math.max(a.fused || 0, b.fused || 0) + 1,
    core: null,
  };
  ch.box = ch.box.filter((e) => e.id !== idA && e.id !== idB);
  ch.box.push(out);
  return out;
}

export function polishCost(ess) {
  return { raw: 2 * ((ess.polish || 0) + 1) + (ess.rank >> 2), gold: 10 * ((ess.polish || 0) + 1) };
}

/** Schleifen: eine Schliffstufe mehr, höchstens 5. Geht im Kasten und im Satz. */
export function polish(ch, id) {
  const ess = ch.box.find((e) => e.id === id) || ch.slots.find((e) => e && e.id === id);
  if (!ess || (ess.polish || 0) >= MAX_POLISH) return false;
  const c = polishCost(ess);
  if (ch.raw < c.raw || ch.gold < c.gold) return false;
  ch.raw -= c.raw;
  ch.gold -= c.gold;
  ess.polish = (ess.polish || 0) + 1;
  return true;
}

/** Auflösen: Rohkristalle zurück, etwa die Hälfte der Kosten. */
export function dissolveValue(ess) {
  let spent = R.refine[0].raw;
  for (let p = 0; p < (ess.polish || 0); p++) spent += 2 * (p + 1) + (ess.rank >> 2);
  return Math.max(1, spent >> 1);
}

export function dissolve(ch, id) {
  const i = ch.box.findIndex((e) => e.id === id);
  if (i < 0 || ch.box[i].core) return false;
  ch.raw += dissolveValue(ch.box[i]);
  ch.box.splice(i, 1);
  return true;
}
