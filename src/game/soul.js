// Seele und Tod: Seelenreißen im normalen und im Hardcore-Modus, neuer Charakter, Gedenktafel.
import W from '../content/wesen.json' with { type: 'json' };
import { levelFor } from '../sim/combat.js';

export const hpFor = (level) => W.held.hp + W.held.hpProLevel * (level - 1);

/** Neuer Charakter. modus: 'normal' oder 'hardcore'. */
export function newCharacter(id, name, modus = 'normal') {
  return {
    id, name, modus, level: 1, xp: 0, hpMax: W.held.hp, hp: W.held.hp, soul: 100,
    crystals: [null, null, null], fassungen: [null, null], kasten: [], bannkristalle: 2, roh: 0,
    seelenanker: 0, tiefste: 0, rast: 0, fassungFrei: 0, tot: false,
  };
}

/**
 * Seelenreißen. Normal: Seelenanker zerbricht, sonst verliert der Charakter die XP eines Levels.
 * Ohne Seelenkraft (Level 1, 0 XP) oder im Hardcore-Modus: endgültiger Tod.
 * Gibt zurück: 'anker', 'seelenkraft' oder 'tod'.
 */
export function soulTear(h) {
  if (h.modus === 'hardcore') { h.tot = true; return 'tod'; }
  if (h.seelenanker > 0) { h.seelenanker--; h.soul = 50; return 'anker'; }
  if (h.level <= 1 && h.xp <= 0) { h.tot = true; return 'tod'; }
  const need = W.xp[Math.min(h.level, W.xp.length - 1)] - W.xp[h.level - 1];
  h.xp = Math.max(0, h.xp - need);
  h.level = levelFor(h.xp);
  h.hpMax = hpFor(h.level); h.hp = h.hpMax; h.soul = 50;
  return 'seelenkraft';
}

/** Eintrag für die Gedenktafel. */
export const memorial = (h, ursache) => ({ name: h.name, modus: h.modus, level: h.level, tiefste: h.tiefste, ursache, datum: new Date().toISOString().slice(0, 10) });
