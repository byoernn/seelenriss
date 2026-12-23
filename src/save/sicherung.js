// Sicherung als Datei: Welt und alle Charaktere als JSON. Laden ersetzt den ganzen Stand auf diesem Gerät.
export const FORMAT = 1, MAX_BYTES = 5 * 1000 * 1000; // wie FILE_LIMIT in truegames-core/files

export function sicherungErstellen(world, characters, jetzt = new Date().toISOString()) {
  return { spiel: 'seelenriss', format: FORMAT, datum: jetzt, world, characters };
}

/** Prüft eine geladene Sicherung. Rückgabe: null oder ein Fehlercode (Schlüssel `sicherung.<code>`). */
export function sicherungPruefen(o) {
  if (!o || typeof o !== 'object' || o.spiel !== 'seelenriss') return 'fremd';
  if (o.format !== FORMAT) return 'version';
  const w = o.world, c = o.characters;
  if (!w || typeof w !== 'object' || !w.flags || typeof w.flags !== 'object') return 'kaputt';
  if (!Array.isArray(c) || c.length > 200) return 'kaputt';
  for (const h of c) if (!h || !Number.isInteger(h.id) || h.id < 1 || typeof h.name !== 'string' || h.name.length > 16) return 'kaputt';
  if (!Number.isInteger(w.aktiv) || !c.some((h) => h.id === w.aktiv)) w.aktiv = c.find((h) => !h.tot)?.id ?? 1;
  return null;
}
