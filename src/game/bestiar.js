// Bestiarium: Kategorien der Wesen und Anteil der schon besiegten Bausteine. Rein, ohne Oberfläche.
import W from '../content/wesen.json' with { type: 'json' };

export const KATEGORIEN = { form: Object.keys(W.formen), element: Object.keys(W.elemente), eigenschaft: W.eigenschaften, huelle: Object.keys(W.huellen) };
/** Anteil der besiegten Bausteine in Prozent (0–100). */
export function bestiarAnteil(b) {
  let n = 0, all = 0;
  for (const [k, keys] of Object.entries(KATEGORIEN)) for (const x of keys) { all++; if (b[k]?.[x]?.besiegt) n++; }
  return Math.round(100 * n / all);
}
