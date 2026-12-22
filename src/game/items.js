// Ausrüstung: Gegenstand aus einem Startwert, Werte, Schmiede (fertigen, verbessern, zerlegen), anlegen.
import I from '../content/ausruestung.json' with { type: 'json' };
import { rng, mix } from '../sim/rng.js';

export const PLAETZE = I.plaetze;
export const MAX_STUFE = I.schmiede.maxStufe;

/** Erzeugt einen Gegenstand. opts: { level, platz?, seltenheit? } */
export function erzeuge(seed, { level, platz, seltenheit }) {
  const r = rng(seed);
  platz ||= r.pick(PLAETZE);
  if (!seltenheit) { const x = r.next(); seltenheit = x < 0.05 ? 'rissgezeichnet' : x < 0.3 ? 'verstaerkt' : 'gewoehnlich'; }
  const pool = I.basis[platz.startsWith('ring') ? 'ring' : platz];
  const n = seltenheit === 'gewoehnlich' ? 1 : 2, used = new Set(), picks = [];
  if (platz === 'waffe') { picks.push(pool[0]); used.add(0); }
  while (picks.length < n) { const i = r.int(pool.length); if (!used.has(i)) { used.add(i); picks.push(pool[i]); } }
  const werte = {};
  for (const p of picks) werte[p.wert] = (werte[p.wert] || 0) + Math.max(1, Math.round(p.v * (1 + 0.08 * (level - 1))));
  let effekt = null;
  if (seltenheit === 'rissgezeichnet') { const e = r.pick(I.rissgezeichnet); effekt = e.id; werte[e.wert] = (werte[e.wert] || 0) + e.v; }
  return { seed, platz: platz.startsWith('ring') ? 'ring' : platz, seltenheit, level, stufe: 0, werte, effekt, form: r.int(4) };
}

/** Werte mit Verbesserung: +10 % je Stufe. */
export function gegenstandWerte(g) {
  const out = {};
  for (const [k, v] of Object.entries(g.werte)) out[k] = Math.round(v * (1 + 0.1 * g.stufe) * 10) / 10;
  return out;
}

export function ausruestungWerte(h) {
  const out = {};
  for (const g of Object.values(h.ausruestung || {})) if (g) for (const [k, v] of Object.entries(gegenstandWerte(g))) out[k] = (out[k] || 0) + v;
  return out;
}

export const passt = (g, platz) => g.platz === platz || (g.platz === 'ring' && platz.startsWith('ring'));

/** Anlegen aus dem Gepäck (Index) oder ablegen (null). */
export function anlegen(h, platz, i) {
  const alt = h.ausruestung[platz];
  let neu = null;
  if (i != null) { if (!h.inventar[i] || !passt(h.inventar[i], platz)) return false; neu = h.inventar.splice(i, 1)[0]; }
  if (alt) h.inventar.push(alt);
  h.ausruestung[platz] = neu;
  return true;
}

export const fertigenKosten = (h) => I.schmiede.fertigen + Math.floor(I.schmiede.fertigenProLevel * h.level);
export function fertigen(h, platz) {
  const k = fertigenKosten(h);
  if (h.material < k) return null;
  h.material -= k;
  h.seed = mix(h.seed || 1, 0x5eed + h.inventar.length);
  const g = erzeuge(h.seed, { level: h.level, platz: platz === 'ring1' || platz === 'ring2' ? 'ring1' : platz });
  h.inventar.push(g);
  return g;
}
export const verbessernKosten = (g) => I.schmiede.verbessern * (g.stufe + 1);
export function verbessern(h, g) {
  const k = verbessernKosten(g);
  if (g.stufe >= MAX_STUFE || h.material < k) return false;
  h.material -= k; g.stufe++;
  return true;
}
export const zerlegenWert = (g) => 1 + g.stufe + (g.seltenheit === 'gewoehnlich' ? 0 : 1);
export function zerlegen(h, i) {
  const [g] = h.inventar.splice(i, 1);
  if (g) h.material += zerlegenWert(g);
  return !!g;
}

/** Beute aus einem Wesen: manchmal ein Gegenstand. */
export function beuteChance(c) { return c.boss ? I.beute.boss : c.selten ? I.beute.selten : I.beute.chance; }
