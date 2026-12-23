// Charakter und Seele: neuer Charakter, alte Spielstände ergänzen, Niederlage, Gedenktafel.
import W from '../content/wesen.json' with { type: 'json' };
import { werte } from './stats.js';
import { wuerfelPfade } from './talents.js';
import { PLAETZE } from './items.js';
import { niederlageKosten, niederlageEndgueltig } from './geld.js';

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
    id, name, modus, klasse, aussehen: o.aussehen ?? 0, level: 1, xp: 0, seelenkraft: 0, heller: W.waehrung.startHeller, splitter: 0,
    crystals: [null, null, null], fassungen: [null, null], kasten: [], bannkristalle: 2, roh: 0, material: 0,
    seelenanker: 0, seelenkristalle: 1, kraftkristalle: 0, tiefste: 0, rast: 0, fassungFrei: 0, tot: false,
    pfade: o.pfade || wuerfelPfade(klasse, seed), talente: [], seed,
    ausruestung: Object.fromEntries(PLAETZE.map((p) => [p, null])), inventar: [],
  };
  h.hpMax = werte(h).hpMax; h.hp = h.hpMax;
  return h;
}

/** Ergänzt alte Spielstände. */
export function migrate(h) {
  // Bis M4: XP war die einzige Seelenkraft. Jetzt: xp = gesamte Seelenkraft, seelenkraft = vorhandene.
  if (h.seelenkraft === undefined) h.seelenkraft = h.xp || 0;
  // Bis 23.12.2026: zweite Leiste `soul`. Sie entfällt. Als Ausgleich gibt es je einen Kristall für Seele und Seelenkraft.
  if (h.soul !== undefined) { delete h.soul; h.seelenkristalle ??= 1; h.kraftkristalle ??= 1; }
  const neu = newCharacter(h.id, h.name, h.modus, { klasse: h.klasse });
  for (const k of Object.keys(neu)) if (h[k] === undefined) h[k] = neu[k];
  return h;
}

/**
 * Niederlage. Hardcore: endgültiger Tod. Sonst bezahlt zuerst der Seelenanker, dann die Seelenkraft.
 * Reicht sie nicht, ist der Charakter für immer tot. Das Level bleibt.
 * schonen: Tutorial, Kaja zieht den Charakter heraus. Gibt zurück: 'geschont', 'anker', 'seelenkraft' oder 'tod'.
 */
export function niederlage(h, schonen = false) {
  const lebt = (wie) => { h.hpMax = werte(h).hpMax; h.hp = h.hpMax; return wie; };
  if (schonen) return lebt('geschont');
  if (h.modus !== 'hardcore' && h.seelenanker > 0) { h.seelenanker--; return lebt('anker'); }
  if (niederlageEndgueltig(h)) { h.hp = 0; h.tot = true; return 'tod'; }
  h.seelenkraft -= niederlageKosten(h);
  return lebt('seelenkraft');
}

/** Eintrag für die Gedenktafel. */
export const memorial = (h, ursache) => ({ name: h.name, modus: h.modus, klasse: h.klasse, level: h.level, tiefste: h.tiefste, ursache, datum: new Date().toISOString().slice(0, 10) });
