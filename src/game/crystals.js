// Kristalle verbessern in der Kristallschleiferei: schleifen, verschmelzen, auflösen.
import W from '../content/wesen.json' with { type: 'json' };
import { abilityOf } from '../gen/creature.js';

export const MAX_SCHLIFF = 5, MAX_VERSCHMOLZEN = 5;
const FORM_VON_ART = Object.fromEntries(Object.entries(W.formen).map(([f, F]) => [F.faehigkeit, f]));
const HUELLE_VON_PASSIV = Object.fromEntries(Object.entries(W.huellen).map(([k, v]) => [v.passiv, k]));

/** Ergänzt Kristalle aus M3 Teil 1 um Form, Hülle und Biom. */
export function ergaenze(a) {
  a.form ||= FORM_VON_ART[a.art];
  a.huelle ||= HUELLE_VON_PASSIV[a.passiv.art] || 'schleim';
  a.biom ||= W.huellen[a.huelle]?.biom || 'gilde';
  a.schliff ??= 0; a.verschmolzen ??= 0; a.selten ??= a.eigenschaften.length > 1;
  return a;
}

export const schliffKosten = (a) => 3 * ((a.schliff || 0) + 1);
/** Ab Schliff 3 kostet jeder Schritt zusätzlich Seelensplitter: 1, 2, 3. */
export const schliffSplitter = (a) => Math.max(0, (a.schliff || 0) + 1 - W.waehrung.schliffSplitterAb);
export function schleifen(h, a) {
  const k = schliffKosten(a), s = schliffSplitter(a);
  if ((a.schliff || 0) >= MAX_SCHLIFF || h.roh < k || (h.splitter || 0) < s) return false;
  h.roh -= k; h.splitter = (h.splitter || 0) - s; a.schliff = (a.schliff || 0) + 1;
  return true;
}

/** Rückgabe beim Auflösen: Grundwert plus die Hälfte der Schliff-Kosten. */
export function aufloesenWert(a) {
  let s = 0;
  for (let i = 0; i < (a.schliff || 0); i++) s += 3 * (i + 1);
  return W.schleiferei.aufloesen + Math.floor(s / 2);
}

export const passtZusammen = (a, b) => a !== b && a.art === b.art && a.element === b.element && Math.max(a.verschmolzen || 0, b.verschmolzen || 0) < MAX_VERSCHMOLZEN;

/** 2 Kristalle derselben Körperform und desselben Elements: höhere Stufe + 1, 1 Eigenschaft nach Wahl. */
export function verschmelzen(a, b, eigenschaft) {
  ergaenze(a); ergaenze(b);
  const n = abilityOf({ form: a.form, element: a.element, huelle: a.huelle, eigenschaften: [eigenschaft], selten: a.selten || b.selten, stufe: Math.max(a.stufe, b.stufe) + 1, name: a.name });
  n.id = a.id; n.kern = a.kern || b.kern;
  n.schliff = Math.max(a.schliff || 0, b.schliff || 0);
  n.verschmolzen = Math.max(a.verschmolzen || 0, b.verschmolzen || 0) + 1;
  if (b.passiv.wert > a.passiv.wert) { n.passiv = { ...b.passiv }; n.huelle = b.huelle; n.biom = b.biom; }
  return n;
}
