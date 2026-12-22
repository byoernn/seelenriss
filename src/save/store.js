// Speicher: IndexedDB `seelenriss` mit den Speichern `characters` und `world`.
// Ohne IndexedDB (zum Beispiel privat im Browser) bleibt der Stand nur bis zum Schließen.
const DB = 'seelenriss', VERSION = 1;
let dbp = null;
const mem = { characters: new Map(), world: new Map() };

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve) => {
    try {
      const r = indexedDB.open(DB, VERSION);
      r.onupgradeneeded = () => { for (const s of ['characters', 'world']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
  return dbp;
}

async function tx(store, mode, fn) {
  const db = await open();
  if (!db) return fn(null);
  return new Promise((resolve) => {
    const t = db.transaction(store, mode), s = t.objectStore(store);
    const req = fn(s);
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => resolve(undefined);
  });
}

export async function load(store, key) {
  const v = await tx(store, 'readonly', (s) => (s ? s.get(key) : null));
  return v ?? mem[store].get(key) ?? null;
}
export async function save(store, key, value) {
  const copy = JSON.parse(JSON.stringify(value));
  mem[store].set(key, copy);
  await tx(store, 'readwrite', (s) => s?.put(copy, key));
}
/** Alle Einträge eines Speichers. */
export async function all(store) {
  const v = await tx(store, 'readonly', (s) => (s ? s.getAll() : null));
  return v ?? [...mem[store].values()];
}
export async function wipe() {
  mem.characters.clear(); mem.world.clear();
  await tx('characters', 'readwrite', (s) => s?.clear());
  await tx('world', 'readwrite', (s) => s?.clear());
}
