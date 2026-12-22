// Vom Wesen zur Fähigkeit (docs/spiel.md, Kapitel 6).
// Körperform → Art, Element → Schadensart und Zustand, Eigenschaften → Abwandlung,
// Hülle → passiver Bonus. Schwerpunkt: Körperform, Eigenschaften und Stufe bestimmen
// die Stärke der Fähigkeit, Hülle und Seltenheit die Stärke der passiven Boni.

import B from '../content/bausteine.json' with { type: 'json' };
import { div } from '../sim/fixed.js';

const RARITY_PASSIVE = { gewoehnlich: 100, selten: 150, alt: 200 };

/** Essenz eines gebannten Wesens: nur seine Bausteine. */
export function essenceOf(c) {
  return { form: c.form, el: c.el, traits: [...c.traits], husk: c.husk, rarity: c.rarity, rank: c.rank, look: c.look, polish: 0, fused: 0, core: c.core || null };
}

/** Fähigkeit und passive Boni eines Essenzkristalls. Alle Werte ganzzahlig. */
export function abilityOf(ess) {
  const kind = B.forms[ess.form].ability;
  const base = B.abilities[kind];
  const mods = {};
  for (const t of ess.traits) mods[t] = true;
  // Stärke der Fähigkeit in Prozent: Stufe +8 % je Stufe über 1, jede Eigenschaft +10 %.
  // Schleifen: +6 % je Schliffstufe auf Fähigkeit und passive Boni. Kernkristall: +25 %.
  const extra = 6 * (ess.polish || 0) + (ess.core ? 25 : 0);
  const active = 100 + 8 * (ess.rank - 1) + 10 * ess.traits.length + extra;
  // Abwandlungen, die zur Art nicht passen, geben +15 % Schaden (docs: Startwert).
  let bonus = 0;
  const projectile = kind === 'shot' || kind === 'wave';
  if (mods.prallt && !projectile) bonus += 15;
  if (mods.durchdringt && !projectile && kind !== 'beam') bonus += 15;
  if (mods.teilt && (kind === 'leap' || kind === 'shield')) bonus += 15;
  if (mods.zieht && kind === 'shield') bonus += 15;
  const dmg = div(base.dmg * active * (100 + bonus), 10000);
  const cd = mods.sammelt ? div(base.cd * 120, 100) : base.cd;
  const pType = B.husks[ess.husk].passive;
  const pw = div(RARITY_PASSIVE[ess.rarity] * (100 + 5 * (ess.rank - 1) + extra), 100);
  const passive = div(B.passives[pType].base * pw, 100);
  return {
    kind, form: ess.form, husk: ess.husk, aim: base.aim, range: base.range, el: ess.el, dmg, cd, mods,
    speed: base.speed || 0, r: base.r || 0, radius: base.radius || 0, t: base.t || 0, width: base.width || 0,
    passive: { type: pType, value: Math.max(1, passive) },
    weight: { active, passive: pw },
  };
}
