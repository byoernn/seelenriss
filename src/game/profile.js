// Spielstand zwischen den Abstiegen: Stadt, Beute, Zusammenbruch, Seelenreißen.
// Reine Funktionen ohne Zufall. Speichern kommt mit M3.

import K from '../content/klingenwacht.json' with { type: 'json' };
import { newProfile } from '../sim/state.js';

export { newProfile };
export const REFINE_COST = 3;       // Rohkristalle für 1 Bannkristall Grad I
export const COLLAPSE_SOUL = 40;

/**
 * Übernimmt das Ergebnis eines Abstiegs in den Spielstand.
 * @returns Zusammenfassung für den Ergebnis-Bildschirm
 */
export function applyRun(profile, state) {
  const p = state.ents.find((e) => e.id === state.playerId);
  const reason = state.result?.reason ?? 'anchor';
  const sum = { reason, layer: state.layer, raw: p.loot.raw, material: p.loot.material, bound: p.loot.bound, shattered: p.loot.shattered, lostRaw: 0, lostMaterial: 0, tear: null };
  profile.level = p.level;
  profile.xp = p.xp;
  profile.slots = p.slots;
  profile.box = p.box;
  profile.nextCrystalId = p.nextCrystalId;
  profile.bindCrystals = p.bindCrystals;
  profile.soul = p.soul;
  let raw = p.loot.raw;
  let material = p.loot.material;
  if (reason === 'collapse') {
    // Die Hälfte der Rohkristalle und des Materials bleibt im Riss.
    sum.lostRaw = raw - (raw >> 1);
    sum.lostMaterial = material - (material >> 1);
    raw >>= 1;
    material >>= 1;
    profile.soul -= COLLAPSE_SOUL;
  }
  profile.raw += raw;
  profile.material += material;
  if (profile.soul <= 0) sum.tear = soulTear(profile);
  return sum;
}

/** Seelenreißen im normalen Modus (ohne Seelenanker, die kommen mit M3). */
export function soulTear(profile) {
  let loss = K.xp[profile.level];
  const before = { level: profile.level, xp: profile.xp };
  while (loss > 0) {
    if (profile.xp >= loss) { profile.xp -= loss; loss = 0; break; }
    loss -= profile.xp;
    profile.xp = 0;
    if (profile.level === 1) {
      // Keine Seelenkraft mehr: endgültiger Tod. Im Prototyp beginnt ein neuer Charakter.
      Object.assign(profile, newProfile());
      return { died: true, before };
    }
    profile.level--;
    profile.xp = K.xp[profile.level];
  }
  profile.soul = 50;
  return { died: false, before, level: profile.level, xp: profile.xp };
}

/** Herberge: Seele ganz auffüllen. */
export function rest(profile) {
  profile.soul = profile.soulMax;
}

/** Kristallschleiferei: Bannkristall aus Rohkristallen veredeln. */
export function refine(profile) {
  if (profile.raw < REFINE_COST) return false;
  profile.raw -= REFINE_COST;
  profile.bindCrystals++;
  return true;
}

/** Kristall in einen aktiven Platz setzen (id) oder herausnehmen (null). */
export function equip(profile, slot, id) {
  const old = profile.slots[slot];
  let ess = null;
  if (id !== null) {
    const i = profile.box.findIndex((e) => e.id === id);
    if (i < 0) return;
    ess = profile.box.splice(i, 1)[0];
  }
  if (old) profile.box.push(old);
  profile.slots[slot] = ess;
}
