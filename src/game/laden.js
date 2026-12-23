// Laden des Händlers auf dem Markt (Antwort des Inhabers vom 22.12.2026: „Laden wie vorgeschlagen“).
// Regeln: Heller kaufen nur Aussehen, nie Stärke für den Riss. Ankauf von Material höchstens 40 % des Werts
// und pro Tag begrenzt. Kein Zeitdruck: Was man nicht verkauft, bleibt einfach im Gepäck.
import { G } from './geld.js';
import { KLEIDUNG, KLEIDUNG_START } from '../art/chars.js';

export const heute = (d = new Date()) => d.toISOString().slice(0, 10);

/** So viel Material nimmt der Händler heute noch an. */
export function ankaufRest(h, tag = heute()) {
  const a = h.ankauf?.tag === tag ? h.ankauf.menge : 0;
  return Math.max(0, G.ankaufProTag - a);
}
export function materialVerkaufen(h, n, tag = heute()) {
  n = Math.min(n, h.material || 0, ankaufRest(h, tag));
  if (n <= 0) return 0;
  const vorher = h.ankauf?.tag === tag ? h.ankauf.menge : 0;
  h.ankauf = { tag, menge: vorher + n };
  h.material -= n; h.heller += n * G.materialHeller;
  return n;
}

export const besitztKleid = (h, i) => i < KLEIDUNG_START || (h.kleider || []).includes(i);
/** Kleidung anziehen: eigene kostenlos, Händlerware einmal kaufen. Rückgabe: true bei Erfolg. */
export function kleidNehmen(h, i, preis = G.kleidHeller) {
  if (!Number.isInteger(i) || i < 0 || i >= KLEIDUNG.length) return false;
  if (!besitztKleid(h, i)) {
    if (h.heller < preis) return false;
    h.heller -= preis; (h.kleider ||= []).push(i);
  }
  h.aussehen = { ...h.aussehen, kleidung: i };
  return true;
}
