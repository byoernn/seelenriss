// Tagesriss (M5 Teil 2, docs/m5.md Abschnitt 5): ein Abstieg pro Tag mit festem Startwert aus dem Datum (UTC).
// Sicher: keine Kosten einer Niederlage, kein Tod. Der Charakter kommt so zurück, wie er hineinging.
// Wertung: der erste Versuch des Tages. Belohnung nur Seelensplitter und Material.
import { mix } from '../sim/rng.js';

export const REGELN = ['zaeh', 'flink', 'ladung'];
/** Wirkung der Tagesregeln im Kampf. */
export const REGEL_WERTE = { zaeh: { mobLeben: 1.3 }, flink: { mobTempo: 1.25 }, ladung: { ladung: 2 } };
export const MAX_EBENE = 15;

export const tagHeute = (d = new Date()) => d.toISOString().slice(0, 10);
export function tagesSeed(tag) {
  let h = 0x7a6e5;
  for (const c of tag) h = mix(h, c.charCodeAt(0));
  return h >>> 0;
}
/** Riss und Regel des Tages. Ohne Kapitel 2 läuft der Tagesriss immer im Gildenriss. */
export function tagesInfo(tag, waldOffen = true) {
  const s = tagesSeed(tag);
  const art = s % 2 && waldOffen ? 'wald' : 'gilde';
  return { tag, seed: s, art, regel: REGELN[(s >>> 3) % REGELN.length] };
}
export const ebenenSeed = (info, ebene) => mix(info.seed, 0x7a9 + ebene) & 0x7fffffff;

const gestern = (tag) => new Date(Date.parse(tag + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);

/** Zustand in world.tagesriss: { tag, gewertet, ebene, sekunden, serie, besteSerie, letzterTag, anzahl }. */
export function tagesStand(w, tag) {
  const s = (w.tagesriss ||= { serie: 0, besteSerie: 0, anzahl: 0 });
  if (s.tag !== tag) { s.tag = tag; s.gewertet = false; s.ebene = 0; s.sekunden = 0; }
  if (s.letzterTag && s.letzterTag !== tag && s.letzterTag !== gestern(tag)) s.serie = 0;
  return s;
}
export const belohnung = (ebene) => ({ splitter: ebene, material: 2 * ebene });

/** Ende eines Versuchs. Rückgabe: { gewertet, belohnung } – nur der erste Versuch des Tages zählt. */
export function versuchEnde(w, tag, ebene, sekunden) {
  const s = tagesStand(w, tag);
  if (s.gewertet) return { gewertet: false, belohnung: null };
  s.gewertet = true; s.ebene = ebene; s.sekunden = sekunden; s.anzahl++;
  s.serie = s.letzterTag === gestern(tag) ? s.serie + 1 : 1;
  s.letzterTag = tag; s.besteSerie = Math.max(s.besteSerie, s.serie);
  return { gewertet: true, belohnung: belohnung(ebene) };
}
