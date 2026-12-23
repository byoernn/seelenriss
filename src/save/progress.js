// Fortschritt für die TrueGames-App: localStorage['truegames.progress'], Format v1
// (truegames-catalog, docs/progress.md). Nur eine Kopie für die App; der echte Stand liegt in IndexedDB.
// Erfolge gelten für das ganze Spiel, nicht pro Charakter. Den Zeitpunkt der Freischaltung merkt sich world.erfolge.
import DE from '../i18n/de.json' with { type: 'json' };
import EN from '../i18n/en.json' with { type: 'json' };
import { bestiarAnteil } from '../game/bestiar.js';

const text = (k) => ({ de: DE[k], en: EN[k] });

/** Erfolge in fester Reihenfolge. Eine id nie umbenennen: Die App zählt sie sonst als neu. */
export const ERFOLGE = [
  ['ankunft', (w) => !w.flags.prolog],
  ['erster_riss', (w) => !!w.flags.tutorial],
  ['erster_bann', (w) => Object.values(w.bestiar.form || {}).some((o) => o.gebannt > 0)],
  ['erster_boss', (w, h) => !!h.bossBesiegt],
  ['kapitel1', (w) => !!w.flags.kapitel1],
  ['waldriss', (w, h) => (h.tiefsteWald || 0) > 0],
  ['kapitel2', (w) => !!w.flags.kapitel2_ende],
  ['seelenanker', (w, h) => (h.seelenanker || 0) > 0],
  ['seelensplitter', (w, h) => (h.splitter || 0) > 0],
  ['heiltrank', (w, h) => (h.traenke || 0) > 0],
  ['barbier', (w) => !!w.flags.barbier],
  ['level10', (w, h) => (h.level || 0) >= 10],
  ['gildenriss20', (w, h) => (h.tiefste || 0) >= 20],
  ['bestiarium50', (w) => bestiarAnteil(w.bestiar) >= 50],
  ['haendler', (w, h) => (h.kleider || []).length > 0],
  ['tagesriss', (w) => (w.tagesriss?.anzahl || 0) > 0],
  ['tagesriss_7', (w) => (w.tagesriss?.besteSerie || 0) >= 7],
  ['kapitel3', (w) => !!w.flags.kapitel3_ende],
  ['moorriss', (w, h) => (h.tiefsteMoor || 0) > 0],
  ['faehrmann', (w) => !!w.flags.faehrmann],
  ['finale', (w) => !!w.flags.finale],
  ['nebelweber', (w, h) => h.klasse === 'nebelweber' && (h.level || 0) >= 10],
  ['klingenlaeufer', (w, h) => h.klasse === 'klingenlaeufer' && (h.level || 0) >= 10],
  // M6: Bannchance, Vertrauen, Wahl am Schluss, verborgene Enden. Titel verraten die verborgenen Enden nicht.
  ['bann_wagnis', (w) => !!w.flags.bannWagnis],
  ['vertrauen', (w) => ['kaja', 'ysolde', 'tamas', 'fenno', 'mara', 'ottlieb'].every((p) => (w.vertrauen?.[p] || 0) >= 2)],
  ['ende', (w) => !!w.flags.ende],
  ['ende_vergeben', (w) => w.flags.ende === 'vergeben' || (w.enden || []).includes('vergeben')],
  ['ende_allein', (w) => !!w.flags.endeAllein || (!!w.flags.ende && !!w.flags.allein)],
  ['rian', (w) => !!w.flags.rianZurueck],
  // Finale wiederholbar über Kaja: ein Erfolg pro normalem Ende.
  ['ende_heim', (w) => w.flags.ende === 'heim' || (w.enden || []).includes('heim')],
  ['ende_siegel', (w) => w.flags.ende === 'siegel' || (w.enden || []).includes('siegel')],
  ['ende_hueten', (w) => w.flags.ende === 'hueten' || (w.enden || []).includes('hueten')],
];

/**
 * Baut die Fortschrittsdatei und trägt neue Erfolge in world.erfolge ein.
 * @param {object} w world  @param {object} h aktiver Charakter  @param {number} anzahl Charaktere  @param {string} jetzt ISO-Zeit
 */
export function fortschritt(w, h, anzahl, jetzt = new Date().toISOString()) {
  const zeit = jetzt.replace(/\.\d+Z$/, 'Z');
  const E = (w.erfolge ||= {});
  for (const [id, ok] of ERFOLGE) if (!E[id] && ok(w, h)) E[id] = zeit;
  const R = (w.rekorde ||= {});
  R.gilde = Math.max(R.gilde || 0, h.tiefste || 0);
  R.wald = Math.max(R.wald || 0, h.tiefsteWald || 0);
  R.moor = Math.max(R.moor || 0, h.tiefsteMoor || 0);
  R.tief = Math.max(R.tief || 0, h.tiefsteTief || 0);
  const ganz = (n) => Math.max(0, Math.floor(Number(n) || 0));
  return {
    v: 1, updatedAt: zeit, xp: ganz(h.xp), level: ganz(h.level),
    levelTitle: text('klasse.' + (h.klasse || 'klingenwacht')),
    achievements: ERFOLGE.map(([id]) => ({ id, title: text('erfolg.' + id), unlockedAt: E[id] || null })),
    stats: {
      gildenriss: { label: text('stat.gildenriss'), value: ganz(R.gilde) },
      waldriss: { label: text('stat.waldriss'), value: ganz(R.wald) },
      moorriss: { label: text('stat.moorriss'), value: ganz(R.moor) },
      tiefergrund: { label: text('stat.tiefergrund'), value: ganz(R.tief) },
      bestiarium: { label: text('stat.bestiarium'), value: bestiarAnteil(w.bestiar) },
      charaktere: { label: text('stat.charaktere'), value: ganz(anzahl) },
      gefallen: { label: text('stat.gefallen'), value: (w.gedenktafel || []).length },
      tagesserie: { label: text('stat.tagesserie'), value: w.tagesriss?.serie || 0 },
    },
  };
}

export function schreibeFortschritt(p) {
  try { localStorage.setItem('truegames.progress', JSON.stringify(p)); } catch { /* kein Speicher, kein Problem */ }
}
