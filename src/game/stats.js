// Werte eines Charakters: Klasse, Level, Talente, Ausrüstung, Kristalle und Resonanz zusammen.
import CL from '../content/klassen.json' with { type: 'json' };
import { talentWerte } from './talents.js';
import { ausruestungWerte } from './items.js';

const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };

/** Resonanz aus dem Satz von 5 Kristallen (aktive Plätze und Fassungen). */
export function resonanz(h) {
  const satz = [...h.crystals, ...(h.fassungen || [])].filter(Boolean), out = [];
  const el = {}, art = {}, biom = {};
  for (const c of satz) { add(el, c.element, 1); add(art, c.art, 1); if (c.biom) add(biom, c.biom, 1); }
  for (const [e, n] of Object.entries(el)) {
    if (n >= 5) out.push({ id: 'vollklang', element: e, werte: { ['el_' + e]: 30 } });
    else if (n >= 3) out.push({ id: 'gleichklang', element: e, werte: { ['el_' + e]: 15 } });
  }
  if (Object.keys(el).length >= 4) out.push({ id: 'vielklang', werte: { fokus: 10 } });
  for (const [a, n] of Object.entries(art)) if (n >= 3) out.push({ id: 'formklang', art: a, werte: { ['form_' + a]: 25 } });
  for (const [b, n] of Object.entries(biom)) if (n >= 3) out.push({ id: 'biomklang', biom: b, werte: {} });
  return out;
}

/** Summe aller Boni. ort: Biom des Risses, für den Biomklang. */
export function boni(h, ort = null) {
  const b = {};
  const res = resonanz(h);
  const biomFaktor = (c) => (ort && c.biom === ort && res.some((r) => r.id === 'biomklang' && r.biom === ort) ? 1.5 : 1);
  for (const c of [...h.crystals, ...(h.fassungen || [])]) if (c) add(b, c.passiv.art, c.passiv.wert * biomFaktor(c));
  for (const [k, v] of Object.entries(talentWerte(h))) add(b, k, v);
  for (const [k, v] of Object.entries(ausruestungWerte(h))) add(b, k, v);
  for (const r of res) for (const [k, v] of Object.entries(r.werte)) add(b, k, v);
  return b;
}

export const klasse = (h) => CL[h.klasse || 'klingenwacht'];

/** Fertige Werte für Kampf und Anzeige. */
export function werte(h, ort = null) {
  const K = klasse(h), b = boni(h, ort), g = (k) => b[k] || 0, L = h.level - 1;
  return {
    b,
    hpMax: Math.round((K.leben + K.lebenProLevel * L + g('leben')) * (1 + g('lebenProzent') / 100)),
    sparsamkeit: Math.min(40, Math.round(g('seele') / 2)),
    waffe: K.waffe,
    waffeSchaden: (K.waffe.schaden + K.waffe.schadenProLevel * L + g('waffe')) * (1 + g('kraft') / 100),
    waffeAbklingen: Math.max(6, Math.round(K.waffe.abklingen * 100 / (100 + g('angriffstempo')))),
    reichweite: K.waffe.reichweite * (1 + g('reichweite') / 100),
    tempo: 1 + (K.tempo + g('tempo')) / 100,
    fokus: Math.min(50, g('fokus')),
    kristallkraft: g('kristallkraft'),
    ruestung: Math.min(60, Math.round(g('ruestung') * (K.ruestungFaktor || 1))),
    elementwehr: Math.min(60, g('elementwehr')),
    seelenschutz: Math.min(60, g('seelenschutz')),
    regeneration: g('regeneration'),
    ladung: K.ladung + g('ladung'),
    kristallRabatt: K.kristallRabatt || 0,
    ausweichen: Math.round((K.ausweichenBasis || 90) * (1 - Math.min(40, g('ausweichen')) / 100)),
    bannTicks: Math.round(36 * 100 / (100 + g('banntempo'))),
    bannfenster: 4 + g('bannfenster'),
    bannkraft: g('bannkraft'),
    jaeger: g('jaeger'),
    roh: g('roh'), material: g('material'),
  };
}

/** Werte, die die Anzeige im Charakter-Fenster zeigt. */
export const ANZEIGE = ['hpMax', 'sparsamkeit', 'waffeSchaden', 'waffeAbklingen', 'tempo', 'fokus', 'kristallkraft', 'ruestung', 'seelenschutz', 'regeneration', 'ladung', 'bannfenster', 'jaeger'];
