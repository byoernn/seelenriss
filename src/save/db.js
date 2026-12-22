// Speicher auf dem Gerät: IndexedDB `seelenriss` mit den Speichern characters, world, run.
// Sicherungsdatei: JSON mit Version und SHA-256-Prüfsumme über den Inhalt.

const DB = 'seelenriss';
const VERSION = 1;
const FILE_VERSION = 1;

let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      // Version 1: drei Speicher. Spätere Versionen bringen hier ihre Migration mit.
      if (!db.objectStoreNames.contains('characters')) db.createObjectStore('characters', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('world')) db.createObjectStore('world');
      if (!db.objectStoreNames.contains('run')) db.createObjectStore('run');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    const r = fn(s);
    if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

/** Speicher verfügbar? In manchen Vorschauen und privaten Fenstern nicht. */
export async function available() {
  try { await open(); return true; } catch { return false; }
}

export const loadCharacters = () => tx('characters', 'readonly', (s) => s.getAll());
export const saveCharacter = (ch) => tx('characters', 'readwrite', (s) => s.put(ch));
export const deleteCharacter = (id) => tx('characters', 'readwrite', (s) => s.delete(id));
export const loadWorld = () => tx('world', 'readonly', (s) => s.get('world'));
export const saveWorld = (w) => tx('world', 'readwrite', (s) => s.put(w, 'world'));
export const loadRun = (charId) => tx('run', 'readonly', (s) => s.get(charId));
export const saveRun = (charId, run) => tx('run', 'readwrite', (s) => s.put(run, charId));
export const clearRun = (charId) => tx('run', 'readwrite', (s) => s.delete(charId));

/** Speicher dauerhaft anfordern, damit der Browser ihn nicht von selbst löscht. */
export async function persist() {
  try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch { /* egal */ }
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Sicherungsdatei aus allen Daten. */
export async function exportBackup() {
  const data = { characters: await loadCharacters(), world: await loadWorld() };
  const body = JSON.stringify(data);
  return JSON.stringify({ game: 'seelenriss', v: FILE_VERSION, sha256: await sha256(body), data: body });
}

/** Liest eine Sicherungsdatei. Wirft bei falscher Prüfsumme. Ersetzt alle Daten. */
export async function importBackup(text) {
  const f = JSON.parse(text);
  if (f.game !== 'seelenriss' || f.v !== FILE_VERSION) throw new Error('format');
  if ((await sha256(f.data)) !== f.sha256) throw new Error('checksum');
  const data = JSON.parse(f.data);
  const old = await loadCharacters();
  for (const c of old) await deleteCharacter(c.id);
  for (const c of data.characters) await saveCharacter(c);
  await saveWorld(data.world);
}
