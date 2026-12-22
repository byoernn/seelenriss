// Diagnosemodus: Protokoll für Testspiele. Aus als Standard. Das Protokoll bleibt auf dem Gerät,
// bis die Person es selbst kopiert oder herunterlädt. Eine Testfassung kann eine Senke anhängen.
const KEY = 'seelenriss.diagnose', MAX = 4000;
const state = { on: false, entries: [], session: Math.random().toString(36).slice(2, 8), t0: Date.now(), pending: [], sinks: [], nr: 0 };

try { state.entries = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { state.entries = []; }

export const diagOn = () => state.on;
export const diagCount = () => state.entries.length;
export const diagSession = () => state.session;

export function setDiag(on) {
  state.on = on;
  if (on) log('diagnose', { an: true });
}

/** Ein Eintrag: Typ und kleine Daten. t ist die Zeit seit Start der Sitzung in Sekunden. */
export function log(type, data = {}) {
  if (!state.on) return;
  const e = { s: state.session, t: Math.round((Date.now() - state.t0) / 100) / 10, type, ...data };
  state.entries.push(e); state.pending.push(e);
  if (state.entries.length > MAX) state.entries.splice(0, state.entries.length - MAX);
}

let saveT = 0;
/** Regelmäßig aufrufen: speichert lokal und gibt neue Einträge an die Senken. */
export function flushDiag(force = false) {
  const now = Date.now();
  if (!force && now - saveT < 10000) return;
  saveT = now;
  try { localStorage.setItem(KEY, JSON.stringify(state.entries)); } catch { /* voll oder gesperrt */ }
  if (!state.pending.length || !state.sinks.length) return;
  const batch = state.pending.splice(0, 300);
  const nr = state.nr++;
  for (const s of state.sinks) Promise.resolve(s({ sitzung: state.session, nr, eintraege: batch })).catch(() => {});
}

export function addSink(fn) { state.sinks.push(fn); }
export function clearDiag() { state.entries = []; state.pending = []; try { localStorage.removeItem(KEY); } catch { /* egal */ } }
export const diagText = () => state.entries.map((e) => JSON.stringify(e)).join('\n');
