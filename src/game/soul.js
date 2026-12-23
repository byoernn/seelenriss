// Charakter und Seele: neuer Charakter, alte Spielstände ergänzen, Seelenreißen, Gedenktafel.
import W from '../content/wesen.json' with { type: 'json' };
import { werte } from './stats.js';
import { wuerfelPfade } from './talents.js';
import { PLAETZE } from './items.js';
import { reissVerlust } from './geld.js';

export const MAX_CHARAKTERE = 6;
export const KLASSEN = ['klingenwacht', 'splitterschuetze', 'nebelweber', 'klingenlaeufer'];
export const MODI = ['normal', 'hardcore'];

// Kleine Sperrliste grober Wörter (Deutsch und Englisch), Regel aus truegames-core, Kapitel 8.6.
const SPERRE = ['arsch', 'fick', 'fotze', 'hure', 'nazi', 'hitler', 'wichser', 'fuck', 'shit', 'cunt', 'bitch', 'nigg', 'whore', 'slut', 'rape'];

/** Prüft einen Namen. Gibt null oder einen Fehlercode zurück. */
export function pruefeName(name) {
  const n = name.trim();
  if (n.length < 1 || n.length > 16) return 'laenge';
  if (!/^[\p{L}\p{N} .,'!?-]+$/u.test(n) || /https?:|www\.|\.\w{2,3}\b/i.test(n)) return 'zeichen';
  const flach = n.toLowerCase().replace(/[^a-zäöüß]/g, '');
  if (SPERRE.some((b) => flach.includes(b))) return 'gesperrt';
  return null;
}

/** Neuer Charakter. o: { id, name, modus, klasse, aussehen, pfade, seed } */
export function newCharacter(id, name, modus = 'normal', o = {}) {
  const klasse = o.klasse || 'klingenwacht', seed = o.seed ?? (id * 2654435761) >>> 0;
  const h = {
    id, name, modus, klasse, aussehen: o.aussehen ?? 0, level: 1, xp: 0, seelenkraft: 0, heller: W.waehrung.startHeller, splitter: 0, soul: 100,
    crystals: [null, null, null], fassungen: [null, null], kasten: [], bannkristalle: 2, roh: 0, material: 0,
    seelenanker: 0, tiefste: 0, rast: 0, fassungFrei: 0, tot: false,
    pfade: o.pfade || wuerfelPfade(klasse, seed), talente: [], seed,
    ausruestung: Object.fromEntries(PLAETZE.map((p) => [p, null])), inventar: [],
  };
  h.hpMax = werte(h).hpMax; h.hp = h.hpMax;
  return h;
}

/** Ergänzt Spielstände aus M3 Teil 1. */
export function migrate(h) {
  // Bis M4: XP war die einzige Seelenkraft. Jetzt: xp = gesamte Seelenkraft, seelenkraft = vorhandene.
  if (h.seelenkraft === undefined) h.seelenkraft = h.xp || 0;
  const neu = newCharacter(h.id, h.name, h.modus, { klasse: h.klasse });
  for (const k of Object.keys(neu)) if (h[k] === undefined) h[k] = neu[k];
  return h;
}

/**
 * Seelenreißen. Normal: Seelenanker zerbricht, sonst nimmt der Riss Seelenkraft (Schritt des aktuellen Levels).
 * Das Level bleibt. Fällt die Seelenkraft dabei auf 0, oder im Hardcore-Modus: endgültiger Tod.
 * Gibt zurück: 'anker', 'seelenkraft' oder 'tod'.
 */
export function soulTear(h) {
  if (h.modus === 'hardcore') { h.tot = true; return 'tod'; }
  if (h.seelenanker > 0) { h.seelenanker--; h.soul = 50; return 'anker'; }
  const verlust = reissVerlust(h);
  if (h.seelenkraft <= verlust) { h.seelenkraft = 0; h.tot = true; return 'tod'; }
  h.seelenkraft -= verlust;
  h.hpMax = werte(h).hpMax; h.hp = h.hpMax; h.soul = 50;
  return 'seelenkraft';
}

/** Eintrag für die Gedenktafel. */
export const memorial = (h, ursache) => ({ name: h.name, modus: h.modus, klasse: h.klasse, level: h.level, tiefste: h.tiefste, ursache, datum: new Date().toISOString().slice(0, 10) });
