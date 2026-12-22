// Seelenkraft, Seelensplitter und Heller (Variante B, Entscheidung vom 22.12.2026).
// Seelenkraft: wächst mit jedem besiegten Wesen. Das Level folgt der gesamten Seelenkraft und sinkt nie.
// Die vorhandene Seelenkraft kann man binden (zu Splittern) und im Seelenreißen verlieren. Bei 0: endgültiger Tod.
import W from '../content/wesen.json' with { type: 'json' };

export const G = W.waehrung;

/** So viel Seelenkraft nimmt ein Seelenreißen ohne Seelenanker: der Schritt des aktuellen Levels. */
export const reissVerlust = (h) => Math.round(100 * h.level ** 1.5);
/** true, wenn ein Seelenreißen jetzt den endgültigen Tod bedeutet. */
export const seeleGefaehrdet = (h) => h.modus === 'hardcore' || (h.seelenanker === 0 && h.seelenkraft <= reissVerlust(h));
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
