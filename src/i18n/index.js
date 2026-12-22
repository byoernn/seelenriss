import de from './de.json';
import en from './en.json';
const lang = (typeof navigator !== 'undefined' && navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en';
const T = lang === 'de' ? de : en;
export const t = (k) => T[k] ?? de[k] ?? k;
export { lang };
