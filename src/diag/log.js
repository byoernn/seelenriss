// Diagnosemodus mit dem gemeinsamen Baustein aus truegames-core (docs/diagnose.md): createDiag(), OTLP/JSON,
// Versand an /api/v1/diag beim eigenen Worker, Datei-Export, Übergabe an die TrueGames-App. Standardmäßig aus.
// Diese Datei behält die Schnittstelle log(typ, daten) des Spiels bei.
// Regel: Nie Namen, Freitext oder Spielstände übergeben. Die Daten des Spiels stehen als kurzes JSON im body.
import { createDiag } from 'truegames-core/client';
import pkg from '../../package.json' with { type: 'json' };

export const SPIEL_ID = 'seelenriss', VERSION = pkg.version;
let diag = null;
const sinks = [];
let sinkStand = 0, saveT = 0;

// Schwere nach OpenTelemetry. Leistung ist DEBUG, Fehler ERROR.
const SCHWERE = { fehler: 'ERROR', warnung: 'WARN', leistung: 'DEBUG' };

/** Startet das Modul. endpoint null: kein Versand (zum Beispiel in der Testfassung als Artifact). */
export function initDiag({ endpoint = '/api/v1/diag', lang } = {}) {
  try { globalThis.localStorage?.removeItem('seelenriss.diagnose'); } catch { /* Protokoll bis M4 Teil 3 */ }
  diag = createDiag({ service: SPIEL_ID, version: VERSION, endpoint, lang });
  return diag;
}

export const diagOn = () => !!diag?.active;
export const diagCount = () => diag?.count ?? 0;
export const diagRun = () => diag?.run ?? null;
export const onDiag = (fn) => diag?.on(fn);

export function setDiag(on) {
  if (!diag) return;
  if (on && !diag.active) { diag.start(); sinkStand = 0; }
  if (!on && diag.active) { flushDiag(true); diag.stop(); }
}

/** Ein Eintrag des Spiels: event.name = Typ, body = kurzes JSON der Daten. */
export function log(type, data = {}) {
  if (!diag?.active) return;
  let body = '';
  try { body = Object.keys(data).length ? JSON.stringify(data) : ''; } catch { body = ''; }
  diag.log(SCHWERE[type] || 'INFO', type, body);
}
/** Messwert nach Kapitel 3.5 (perf.fps usw.). */
export const metric = (name, value, unit) => { if (diag?.active) diag.metric(name, value, unit); };

/** Regelmäßig aufrufen: gibt neue Einträge an die Senken (Testfassung). Den Versand macht der Baustein selbst. */
export function flushDiag(force = false) {
  if (!diag?.active || !sinks.length) return;
  const now = Date.now();
  if (!force && now - saveT < 10000) return;
  saveT = now;
  const req = diag.exportRequest();
  const recs = req?.resourceLogs[0].scopeLogs[0].logRecords || [];
  if (sinkStand > recs.length) sinkStand = 0;
  const neu = recs.slice(sinkStand, sinkStand + 200);
  if (!neu.length) return;
  sinkStand += neu.length;
  for (const s of sinks) Promise.resolve(s({ run: diag.run, resource: req.resourceLogs[0].resource, logRecords: neu })).catch(() => {});
}
export function addSink(fn) { sinks.push(fn); }

/** Ganzes Protokoll als OTLP/JSON (gleicher Inhalt wie die Datei). */
export const diagText = () => JSON.stringify(diag?.exportRequest() ?? {}, null, 1);
/** Datei speichern; in der TrueGames-App gehen die Einträge an window.TrueGames. */
export const diagExport = () => diag?.exportFile() ?? null;
