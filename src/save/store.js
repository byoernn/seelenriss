// Speicher: IndexedDB `seelenriss` mit den Speichern `characters` und `world`.
// Ohne IndexedDB (zum Beispiel privat im Browser) bleibt der Stand nur bis zum Schließen.
const DB = 'seelenriss', VERSION = 1, SPEICHER = ['characters', 'world'];
// Zwei Fenster: Jedes Schreiben setzt vorher eine neue Marke in localStorage. Steht dort eine fremde Marke, hat ein anderes
// Fenster gespeichert. Dann schreibt dieses Fenster nicht mehr, sonst ginge der neuere Stand verloren. Die Marke steht nicht in
// IndexedDB: Beim Schließen der Seite käme die Antwort zu spät.
const MARKE = 'seelenriss.marke';
let marke = null, geladen = false, alt = false, neuLaden = () => {}; // marke: zuletzt gelesen oder selbst gesetzt
const lies = () => { try { return localStorage.getItem(MARKE); } catch { return null; } };
const setze = () => { marke = `${Date.now()}-${Math.random().toString(36).slice(2)}`; geladen = true; try { localStorage.setItem(MARKE, marke); } catch { marke = lies(); } };
/** Wird einmal aufgerufen, wenn ein anderes Fenster einen neueren Stand gespeichert hat. Danach muss die Seite neu laden. */
export const beiVeraltet = (fn) => { neuLaden = fn; };
/** Hat ein anderes Fenster gespeichert, seit dieses den Stand gelesen oder geschrieben hat? */
export function veraltet() {
  const m = lies();
  if (!alt && geladen && m !== null && m !== marke) { alt = true; neuLaden(); }
  return alt;
}
let dbp = null, melden = () => {};
const mem = { characters: new Map(), world: new Map() };

/** Meldet Fehler beim Speichern: 'kein_speicher' oder 'fehler'. Sonst merkt niemand, dass der Stand verloren geht. */
export const beiFehler = (fn) => { melden = fn; };

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve) => {
    const nein = () => { melden('kein_speicher'); resolve(null); };
    try {
      const r = indexedDB.open(DB, VERSION);
      r.onupgradeneeded = () => { for (const s of SPEICHER) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; r.result.onclose = () => { dbp = null; }; resolve(r.result); };
      r.onerror = nein; r.onblocked = nein;
    } catch { nein(); }
  });
  return dbp;
}

/** Eine Transaktion über einen oder mehrere Speicher. Gibt { ok, wert } zurück. */
async function tx(stores, mode, fn) {
  const db = await open();
  if (!db) return { ok: false };
  return new Promise((resolve) => {
    const nein = () => { if (mode === 'readwrite') melden('fehler'); resolve({ ok: false }); };
    try {
      const t = db.transaction(stores, mode);
      const req = fn((s) => t.objectStore(s));
      if (mode === 'readwrite') t.commit?.(); // Sonst bricht der Browser das Schreiben ab, wenn die Seite gleich danach schließt
      t.oncomplete = () => resolve({ ok: true, wert: req?.result });
      t.onerror = t.onabort = nein; // onabort: zum Beispiel voller Speicher
    } catch { dbp = null; nein(); }
  });
}

export async function load(store, key) {
  const r = await tx([store], 'readonly', (s) => s(store).get(key));
  return r.wert ?? mem[store].get(key) ?? null;
}
/** Liest die Welt beim Start. Nur wer diesen Stand auch übernimmt, darf danach schreiben. */
export function ladeWelt() { marke = lies(); geladen = true; return load('world', 'stand'); }
/** Schreibt mehrere Einträge [speicher, schlüssel, wert] ganz oder gar nicht. Gibt true zurück, wenn sie stehen. */
export async function saveAll(eintraege) {
  if (veraltet()) return false;
  setze();
  const kopie = eintraege.map(([s, k, v]) => [s, k, JSON.parse(JSON.stringify(v))]);
  for (const [s, k, v] of kopie) mem[s].set(k, v);
  return (await tx(SPEICHER, 'readwrite', (o) => { for (const [s, k, v] of kopie) o(s).put(v, k); })).ok;
}
export const save = (store, key, value) => saveAll([[store, key, value]]);
/** Alle Einträge eines Speichers. */
export async function all(store) {
  const r = await tx([store], 'readonly', (s) => s(store).getAll());
  return r.ok ? r.wert : [...mem[store].values()];
}
/** Ersetzt den ganzen Stand in einer Transaktion. Bricht sie ab, bleibt der alte Stand stehen. Danach muss die Seite neu laden. */
export async function ersetzen(eintraege) {
  setze(); alt = true; // Der Stand im Arbeitsspeicher ist ab jetzt alt. Beim Neuladen schriebe `visibilitychange` ihn sonst zurück
  const { ok } = await tx(SPEICHER, 'readwrite', (o) => { for (const s of SPEICHER) o(s).clear(); for (const [s, k, v] of eintraege) o(s).put(v, k); });
  if (!ok) alt = false;
  if (ok || !(await open())) { for (const s of SPEICHER) mem[s].clear(); for (const [s, k, v] of eintraege) mem[s].set(k, v); }
  return ok;
}
export const wipe = () => ersetzen([]);
