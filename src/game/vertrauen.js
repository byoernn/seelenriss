// Vertrauen (Entwurf M6, Kapitel 3, Antwort des Inhabers vom 23.12.2026: „Vertrauen passt“).
// Jede wichtige Person merkt sich, wie man mit ihr umgegangen ist: −3 bis +3. Das Spiel zeigt keine Zahl,
// die Personen zeigen es selbst: Begrüßung, kleine Geschenke, Preise am Marktstand, am Ende Kajas Weg.

export const PERSONEN = ['kaja', 'ysolde', 'tamas', 'fenno', 'mara', 'ottlieb'];
export const MIN = -3, MAX = 3;

/**
 * Antworten im Gespräch. Schlüssel: das Gespräch, nach dem die Frage kommt. Jede Frage kommt nur einmal.
 * v: Änderung des Vertrauens. Texte: antwort.<frage>.<id> (Knopf) und antwort.<frage>.<id>_r (Antwort der Person).
 */
export const FRAGEN = {
  'talk.kaja_prolog': { wer: 'kaja', antworten: [{ id: 'mit', v: { kaja: 1 } }, { id: 'folge', v: {} }, { id: 'weg', v: { kaja: -1 } }] },
  'talk.ysolde_k1': { wer: 'ysolde', antworten: [{ id: 'bereit', v: { ysolde: 1 } }, { id: 'lohn', v: { ysolde: -1 } }, { id: 'kaja', v: { kaja: 1 } }] },
  'talk.fenno': { wer: 'fenno', antworten: [{ id: 'helfen', v: { fenno: 1 } }, { id: 'spott', v: { fenno: -1 } }] },
  'talk.ysolde_k2': { wer: 'ysolde', antworten: [{ id: 'finden', v: { ysolde: 1 } }, { id: 'risiko', v: { ysolde: -1 } }] },
  'talk.tamas': { wer: 'tamas', antworten: [{ id: 'sicher', v: { tamas: 1 } }, { id: 'hirsch', v: {} }, { id: 'hart', v: { tamas: -1 } }] },
  'talk.ysolde_k2_ende': { wer: 'ysolde', antworten: [{ id: 'tamas', v: { ysolde: 1, tamas: 1 } }, { id: 'lohn', v: { ysolde: -1 } }] },
  'talk.fenno_k3': { wer: 'fenno', antworten: [{ id: 'zusammen', v: { fenno: 1 } }, { id: 'kurz', v: {} }] },
  'talk.mara_k3': { wer: 'mara', antworten: [{ id: 'zuhoeren', v: { mara: 1 } }, { id: 'riss', v: {} }, { id: 'spott', v: { mara: -1 } }] },
  'talk.ottlieb': { wer: 'ottlieb', antworten: [{ id: 'setzen', v: { ottlieb: 1 } }, { id: 'eilig', v: { ottlieb: -1 } }] },
  'talk.ottlieb_k3': { wer: 'ottlieb', antworten: [{ id: 'aufhalten', v: { ottlieb: 1 } }, { id: 'wegziehen', v: { ottlieb: -1 } }] },
  'talk.kaja_rian': { wer: 'kaja', antworten: [{ id: 'ehrlich', v: { kaja: 1 } }, { id: 'unsicher', v: {} }, { id: 'schonen', v: { kaja: -1 } }] },
  'talk.kaja_grund': { wer: 'kaja', antworten: [{ id: 'zusammen', v: { kaja: 1 } }, { id: 'allein', v: {} }, { id: 'zweifel', v: { kaja: -1 } }] },
};

/** Taten, die Vertrauen ändern. */
export const TATEN = {
  pfeife: { ottlieb: 1 },
  tamas_gefunden: { tamas: 1 },
  faehrmann: { mara: 1, ottlieb: 1 },
};

/** Kleine Geschenke bei hohem Vertrauen, jedes nur einmal. Text: geschenk.<wer>. */
export const GESCHENKE = [
  { wer: 'ysolde', ab: 3, gib: (h) => { h.seelenanker = (h.seelenanker || 0) + 1; } },
  { wer: 'ottlieb', ab: 2, gib: (h) => { h.moosbeeren = (h.moosbeeren || 0) + 3; } },
  { wer: 'fenno', ab: 2, gib: (h) => { h.bannkristalle3 = (h.bannkristalle3 || 0) + 1; } },
  { wer: 'tamas', ab: 2, gib: (h) => { h.bannkristalle2 = (h.bannkristalle2 || 0) + 1; } },
  { wer: 'mara', ab: 2, gib: (h) => { h.heller = (h.heller || 0) + 30; } },
];

const tabelle = (world) => (world.vertrauen ||= {});
export const vertrauen = (world, wer) => tabelle(world)[wer] || 0;

/** Ändert das Vertrauen um d, begrenzt auf −3 bis +3. Gibt den neuen Wert zurück. */
export function aendern(world, wer, d) {
  if (!PERSONEN.includes(wer) || !d) return vertrauen(world, wer);
  const v = Math.max(MIN, Math.min(MAX, vertrauen(world, wer) + d));
  tabelle(world)[wer] = v;
  return v;
}
const anwenden = (world, v) => { for (const [wer, d] of Object.entries(v)) aendern(world, wer, d); };

/** Ist die Frage nach diesem Gespräch noch offen? */
export const frageOffen = (world, key) => !!FRAGEN[key] && !(world.antworten || {})[key];
/** Speichert eine Antwort und ändert das Vertrauen. Jede Frage zählt nur einmal. */
export function antworten(world, key, id) {
  const F = FRAGEN[key], a = F?.antworten.find((x) => x.id === id);
  if (!a || !frageOffen(world, key)) return false;
  (world.antworten ||= {})[key] = id;
  anwenden(world, a.v);
  return true;
}
/** Eine Tat zählt nur einmal. */
export function tat(world, id) {
  if (!TATEN[id] || (world.taten ||= []).includes(id)) return false;
  world.taten.push(id);
  anwenden(world, TATEN[id]);
  return true;
}

/** Begrüßung nach Vertrauen: gruss.<wer>_hoch ab +2, gruss.<wer>_tief ab −2, sonst null. */
export function gruss(world, wer) {
  if (!PERSONEN.includes(wer)) return null;
  const v = vertrauen(world, wer);
  return v >= 2 ? `gruss.${wer}_hoch` : v <= -2 ? `gruss.${wer}_tief` : null;
}

/** Offenes Geschenk dieser Person oder null. */
export function geschenk(world, wer) {
  const g = GESCHENKE.find((x) => x.wer === wer);
  if (!g || vertrauen(world, wer) < g.ab || (world.geschenke ||= []).includes(wer)) return null;
  return g;
}
export function geschenkNehmen(world, h, wer) {
  const g = geschenk(world, wer);
  if (!g) return false;
  world.geschenke.push(wer);
  g.gib(h);
  return true;
}

/** Ruf in Hollerfurt und Umland: Summe des Vertrauens aller Personen. */
export const ruf = (world) => PERSONEN.reduce((s, p) => s + vertrauen(world, p), 0);
/** Preis am Marktstand: −10 % ab Ruf +6, +10 % ab Ruf −6. */
export function ladenPreis(world, basis) {
  const r = ruf(world);
  return r >= 6 ? Math.round(basis * 0.9) : r <= -6 ? Math.round(basis * 1.1) : basis;
}
