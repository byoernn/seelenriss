import de from './de.json' with { type: 'json' };
import en from './en.json' with { type: 'json' };
export const SPRACHEN = { de, en };
/** Wahl aus den Einstellungen (de, en), sonst die erste passende Sprache des Geräts, sonst Deutsch. */
export function waehleSprache(wahl, geraet = []) {
  if (SPRACHEN[wahl]) return wahl;
  if (!geraet.length) return 'de';
  return geraet.map((s) => String(s).toLowerCase().slice(0, 2)).find((s) => SPRACHEN[s]) || 'en';
}
let wahl = null;
try { wahl = JSON.parse(localStorage.getItem('seelenriss.einstellungen') || '{}').sprache; } catch { /* ohne Speicher */ }
const nav = typeof navigator !== 'undefined' ? navigator : {};
const lang = waehleSprache(wahl, nav.languages?.length ? [...nav.languages] : nav.language ? [nav.language] : []);
const T = SPRACHEN[lang];
export const t = (k) => T[k] ?? de[k] ?? k;
export { lang };
