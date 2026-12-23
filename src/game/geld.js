// Seelenkraft, Seelensplitter und Heller (Variante B, Entscheidung vom 22.12.2026).
// Seelenkraft: wächst mit jedem besiegten Wesen. Das Level folgt der gesamten Seelenkraft und sinkt nie.
// Die vorhandene Seelenkraft setzt man ein (Fähigkeiten, Heilen, Bannen, Splitter). Eine Niederlage kostet Seelenkraft (Kapitel 8 in docs/spiel.md).
import W from '../content/wesen.json' with { type: 'json' };

export const G = W.waehrung;

/** So viel Seelenkraft kostet eine Niederlage. */
export const niederlageKosten = (h) => Math.round(W.seele.niederlage * 100 * h.level ** W.seele.niederlageHoch);
/** true, wenn die nächste Niederlage den endgültigen Tod bedeutet. */
export const niederlageEndgueltig = (h) => h.modus === 'hardcore' || (!(h.seelenanker > 0) && h.seelenkraft < niederlageKosten(h));
/** Seelenkraft für 1 Seelensplitter. Steigt mit dem Level, damit Splitter wertvoll bleiben. */
export const bindePreis = (h) => G.bindenJeLevel * h.level;

export function binden(h) {
  const p = bindePreis(h);
  if (h.seelenkraft < p) return false;
  h.seelenkraft -= p; h.splitter++;
  return true;
}
export function rohZuSplitter(h) {
  if (h.roh < G.rohProSplitter) return false;
  h.roh -= G.rohProSplitter; h.splitter++;
  return true;
}
/** Tausch nur in eine Richtung: Splitter → Heller. */
export function wechseln(h) {
  if (h.splitter < 1) return false;
  h.splitter--; h.heller += G.hellerProSplitter;
  return true;
}

/** Seelenkristall und Kraftkristall: In der Kristallschleiferei aus Rohkristallen, nur wenige tragbar. */
export const VORRAT = { seele: 'seelenkristalle', kraft: 'kraftkristalle' };
export const kannKristall = (h, art) => h.roh >= W.seele.kristallRoh && (h[VORRAT[art]] || 0) < W.seele.kristallMax;
export function kristallSchleifen(h, art) {
  if (!kannKristall(h, art)) return false;
  h.roh -= W.seele.kristallRoh; h[VORRAT[art]] = (h[VORRAT[art]] || 0) + 1;
  return true;
}

/** Übersteht der Charakter die nächste Niederlage? Textschlüssel und Werte für die Anzeige. */
export function seelenStand(h) {
  const vars = { n: niederlageKosten(h), rest: h.seelenkraft };
  const key = h.modus === 'hardcore' ? 'hardcore' : h.seelenanker > 0 ? 'anker' : niederlageEndgueltig(h) ? 'tod' : 'ok';
  return { key: 'ui.stand_' + key, vars, endgueltig: niederlageEndgueltig(h) };
}
