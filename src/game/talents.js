// Talentbaum: 3 Pfade pro Charakter, je 10 Stufen, Gabelungen auf Stufe 4 und 8.
// Jedes Level ab 2 gibt 1 Talentpunkt. Nach verlorenen Leveln ruhen die zuletzt gelernten Talente.
import T from '../content/talente.json' with { type: 'json' };
import CL from '../content/klassen.json' with { type: 'json' };
import { rng } from '../sim/rng.js';

export const PFADE = T.pfade;
export const punkte = (h) => h.level - 1;
export const fortschritt = (h, pfad) => h.talente.filter((x) => x.pfad === pfad).length;

/** 3 zufällige Pfade aus den 6 Pfaden der Klasse. */
export function wuerfelPfade(klasse, seed) {
  const r = rng(seed), alle = [...CL[klasse].pfade], out = [];
  while (out.length < 3) out.push(alle.splice(r.int(alle.length), 1)[0]);
  return out;
}

export function kannLernen(h, pfad) {
  return h.pfade.includes(pfad) && h.talente.length < punkte(h) && fortschritt(h, pfad) < PFADE[pfad].length;
}

/** Lernt die nächste Stufe. wahl: 0 oder 1 an Gabelungen. */
export function lernen(h, pfad, wahl = 0) {
  if (!kannLernen(h, pfad)) return false;
  const stufe = fortschritt(h, pfad), opts = PFADE[pfad][stufe];
  h.talente.push({ pfad, stufe, wahl: Math.min(wahl, opts.length - 1) });
  return true;
}

/** Wirksame Talente: die ersten (Level − 1) in Reihenfolge des Lernens. */
export const wirksam = (h) => h.talente.slice(0, Math.max(0, punkte(h)));
export const ruhend = (h) => Math.max(0, h.talente.length - punkte(h));

export function talentWerte(h) {
  const out = {};
  for (const x of wirksam(h)) for (const [k, v] of Object.entries(PFADE[x.pfad][x.stufe][x.wahl])) out[k] = (out[k] || 0) + v;
  return out;
}

/**
 * Seelenspiegel: setzt einmal alle Talente zurück. Ysolde gibt ihn früh.
 * Er wirkt erst, wenn der Charakter einen Riss-Boss besiegt hat. Danach ist er verbraucht.
 */
export const spiegelBereit = (h) => h.spiegel === 'bereit' && !!h.bossBesiegt && h.talente.length > 0;
export function spiegeln(h) {
  if (!spiegelBereit(h)) return false;
  h.talente = []; h.spiegel = 'leer';
  return true;
}
