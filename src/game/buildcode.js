// Build-Codes (M5 Teil 1, docs/m5.md Abschnitt 6): Klasse, Level, 3 Talentpfade mit Fortschritt
// und Gabelungen, 5 Kristall-Plätze (Form, Element, Hülle). Kein Name, kein Aussehen, keine Gegenstände.
// Format: "SR1-" + 20 Zeichen Crockford-Base32 in Gruppen zu 4. 87 Bit Daten + 10 Bit Prüfsumme (+ 3 Bit Füllung).
import CL from '../content/klassen.json' with { type: 'json' };
import W from '../content/wesen.json' with { type: 'json' };
import T from '../content/talente.json' with { type: 'json' };
import { ergaenze } from './crystals.js';

export const PREFIX = 'SR1';
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
// Reihenfolgen sind Teil des Formats: neue Einträge nur hinten anhängen.
export const KLASSEN = Object.keys(CL).filter((k) => !k.startsWith('_'));
const FORMEN = Object.keys(W.formen), ELEMENTE = Object.keys(W.elemente), HUELLEN = Object.keys(W.huellen);
const GABEL = [3, 7]; // Stufen mit 2 Optionen (0-basiert)
const MAX_LEVEL = 127;

const FELDER = [['klasse', 3], ['level', 7]];
for (let i = 0; i < 3; i++) FELDER.push([`p${i}`, 3], [`n${i}`, 4], [`g${i}`, 2]);
for (let i = 0; i < 5; i++) FELDER.push([`f${i}`, 3], [`e${i}`, 3], [`h${i}`, 4]);
const DATEN_BITS = FELDER.reduce((s, [, b]) => s + b, 0); // 87

function pruef(bits) {
  let h = 0x811c9dc5;
  for (const b of bits) { h ^= b + 1; h = Math.imul(h, 16777619) >>> 0; }
  return (h ^ (h >>> 10) ^ (h >>> 20)) & 1023;
}
const zuBits = (v, n) => Array.from({ length: n }, (_, i) => (v >>> (n - 1 - i)) & 1);
const ausBits = (bits, i, n) => bits.slice(i, i + n).reduce((v, b) => (v << 1) | b, 0);

/** Build eines Charakters als einfaches Objekt (auch Ergebnis von buildLesen). */
export function buildVon(h) {
  const pfade = h.pfade.map((p) => {
    const g = GABEL.map((s) => h.talente.find((x) => x.pfad === p && x.stufe === s)?.wahl || 0);
    return { pfad: p, n: h.talente.filter((x) => x.pfad === p).length, gabel: g };
  });
  const kristalle = [...h.crystals, ...h.fassungen].map((a) => { if (!a) return null; const k = a.form ? a : ergaenze({ ...a }); return { form: k.form, element: k.element, huelle: k.huelle }; });
  return { klasse: h.klasse, level: Math.min(h.level, MAX_LEVEL), pfade, kristalle };
}

export function buildCode(b) {
  const pf = CL[b.klasse].pfade, v = { klasse: KLASSEN.indexOf(b.klasse), level: b.level };
  b.pfade.forEach((p, i) => { v[`p${i}`] = pf.indexOf(p.pfad); v[`n${i}`] = p.n; v[`g${i}`] = (p.gabel[0] ? 1 : 0) | (p.gabel[1] ? 2 : 0); });
  b.kristalle.forEach((k, i) => {
    v[`f${i}`] = k ? FORMEN.indexOf(k.form) + 1 : 0;
    v[`e${i}`] = k ? ELEMENTE.indexOf(k.element) : 0;
    v[`h${i}`] = k ? HUELLEN.indexOf(k.huelle) : 0;
  });
  const bits = FELDER.flatMap(([k, n]) => zuBits(v[k], n));
  bits.push(...zuBits(pruef(bits), 10), 0, 0, 0);
  let s = '';
  for (let i = 0; i < bits.length; i += 5) s += ABC[ausBits(bits, i, 5)];
  return `${PREFIX}-${s.match(/.{4}/g).join('-')}`;
}

/** Liest einen Code. Ergebnis: { build } oder { fehler: 'format' | 'pruefsumme' | 'inhalt' }. */
export function buildLesen(text) {
  let s = String(text || '').toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (!s.startsWith(PREFIX)) return { fehler: 'format' };
  s = s.slice(PREFIX.length);
  if (s.length !== 20 || [...s].some((c) => !ABC.includes(c))) return { fehler: 'format' };
  const bits = [...s].flatMap((c) => zuBits(ABC.indexOf(c), 5));
  if (pruef(bits.slice(0, DATEN_BITS)) !== ausBits(bits, DATEN_BITS, 10)) return { fehler: 'pruefsumme' };
  const v = {}; let i = 0;
  for (const [k, n] of FELDER) { v[k] = ausBits(bits, i, n); i += n; }
  const klasse = KLASSEN[v.klasse];
  if (!klasse || v.level < 1) return { fehler: 'inhalt' };
  const pf = CL[klasse].pfade, pfade = [];
  for (let j = 0; j < 3; j++) {
    const pfad = pf[v[`p${j}`]];
    if (!pfad || pfade.some((p) => p.pfad === pfad) || v[`n${j}`] > T.pfade[pfad].length) return { fehler: 'inhalt' };
    pfade.push({ pfad, n: v[`n${j}`], gabel: [v[`g${j}`] & 1, (v[`g${j}`] >> 1) & 1] });
  }
  if (pfade.reduce((s2, p) => s2 + p.n, 0) > v.level - 1) return { fehler: 'inhalt' };
  const kristalle = [];
  for (let j = 0; j < 5; j++) {
    if (!v[`f${j}`]) { kristalle.push(null); continue; }
    const form = FORMEN[v[`f${j}`] - 1], element = ELEMENTE[v[`e${j}`]], huelle = HUELLEN[v[`h${j}`]];
    if (!form || !element || !huelle) return { fehler: 'inhalt' };
    kristalle.push({ form, element, huelle });
  }
  return { build: { klasse, level: v.level, pfade, kristalle } };
}

/** Vorlage für das Fenster „Talente“: nur Pfade, die der Charakter auch hat. */
export function vorlageFuer(h, b) {
  if (!b || b.klasse !== h.klasse) return null;
  const v = {};
  for (const p of b.pfade) if (h.pfade.includes(p.pfad) && p.n > 0) v[p.pfad] = { n: p.n, gabel: p.gabel };
  return Object.keys(v).length ? v : null;
}
