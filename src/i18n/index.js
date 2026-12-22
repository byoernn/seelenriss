// Texte aus den Sprachkatalogen. Im Code steht kein sichtbarer Text.
import de from './de.json';
import en from './en.json';

const catalogs = { de, en };
let lang = 'de';

export function initLang() {
  let saved = null;
  try { saved = localStorage.getItem('sr.v1.lang'); } catch { /* ohne Speicher */ }
  const wanted = saved || (navigator.languages || [navigator.language || 'de'])[0] || 'de';
  lang = wanted.toLowerCase().startsWith('de') ? 'de' : wanted.toLowerCase().startsWith('en') ? 'en' : 'de';
  document.documentElement.lang = lang;
  return lang;
}

export function t(key, params = {}) {
  const s = catalogs[lang][key] ?? catalogs.de[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ''));
}
