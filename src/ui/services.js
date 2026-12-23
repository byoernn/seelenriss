// Dienste und Menüs als Fenster über dem Bild: Kristallschleiferei, Schmiede, Herberge, Archiv,
// Charakter und Charakter anlegen. Das Fenster zeigt immer den Zustand aus `game`.
import W from '../content/wesen.json' with { type: 'json' };
import CL from '../content/klassen.json' with { type: 'json' };
import { ELEMENT_FARBE } from '../art/creatures.js';
import { KLEIDUNG_START } from '../art/chars.js';
import { buildVon, buildCode, buildLesen, vorlageFuer } from '../game/buildcode.js';
import { ankaufRest, materialVerkaufen, besitztKleid, kleidNehmen } from '../game/laden.js';
import { ladenPreis } from '../game/vertrauen.js';
import { ERFOLGE } from '../save/progress.js';
import { lang } from '../i18n/index.js';
import { HAUT, HAAR, KLEIDUNG, FRISUREN, FORMEN, BAERTE, zufallsAussehen, heldLook, charFrames } from '../art/chars.js';
import { log } from '../diag/log.js';
import { werte, resonanz } from '../game/stats.js';
import { PFADE, punkte, fortschritt, kannLernen, lernen, ruhend, wuerfelPfade, spiegeln, spiegelBereit } from '../game/talents.js';
import { PLAETZE, MAX_STUFE, gegenstandWerte, anlegen, passt, fertigen, fertigenKosten, verbessern, verbessernKosten, zerlegen, zerlegenWert } from '../game/items.js';
import { schleifen, schliffKosten, schliffSplitter, aufloesenWert, passtZusammen, verschmelzen, MAX_SCHLIFF, ergaenze } from '../game/crystals.js';
import { pruefeName, KLASSEN, MODI, MAX_CHARAKTERE } from '../game/soul.js';
import { bannVorrat, BANN_KEY, TRANK, seelenstufe, faehigkeitKosten } from '../sim/combat.js';
import { KATEGORIEN, bestiarAnteil } from '../game/bestiar.js';
import { G, niederlageKosten, seelenStand, VORRAT, kannKristall, kristallSchleifen, bindePreis, binden, rohZuSplitter, wechseln } from '../game/geld.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const button = (text, fn, { disabled = false, cls = null, title = null, an = null } = {}) => {
  const b = el('button', cls, text); b.disabled = disabled; if (title) b.title = title;
  if (an != null) b.setAttribute('aria-pressed', String(an)); // gewählt: sichtbar und für Vorleseprogramme
  b.addEventListener('click', fn); return b;
};
const row = (...kids) => { const r = el('div', 'row'); r.append(...kids); return r; };

let ctx = null;

/** api: { t, persist, characters(), switchHero(id), createHero(o), onClose() } */
export function openService(name, game, api, opts = {}) {
  ctx = { name, game, api, sel: null, opts, tab: opts.tab || null };
  game.service = name;
  log('dienst', { name, roh: game.hero.roh, material: game.hero.material });
  $('service').hidden = false;
  $('service-close').hidden = !!opts.pflicht;
  render();
  document.querySelector('#service .panel').scrollTop = 0;
}
export function closeService() {
  if (!ctx) return;
  const h = ctx.game.hero, api = ctx.api;
  log('dienst_zu', { name: ctx.name, roh: h.roh, material: h.material, bann: h.bannkristalle, kristalle: h.crystals.map((c) => c && c.art), fass: h.fassungen.map((c) => c && c.art), kasten: h.kasten.length, talente: h.talente.length, inventar: h.inventar.length });
  h.hpMax = werte(h).hpMax; h.hp = Math.min(h.hp, h.hpMax);
  ctx.game.service = null; api.persist(); ctx = null;
  $('service').hidden = true;
  api.onClose?.();
}

const t = (k) => ctx.api.t(k);
const rerender = () => render();

function render() {
  const box = $('service-body');
  $('service-title').textContent = t('dienst.' + ctx.name);
  box.replaceChildren();
  ({ schleiferei, schmiede, herberge, archiv, charakter, neu, kraeuterstube, barbier, laden })[ctx.name](box, ctx.game.hero);
}

// ---------- Seelensplitter ----------
/** 1 Münzschnur = 100 Heller. */
export const fmtHeller = (n) => (n >= 100 ? `${Math.floor(n / 100)} ${t('ui.schnur')} ` : '') + `${n % 100} ${t('ui.heller')}`;
function splitterBlock(box, h) {
  const p = bindePreis(h);
  box.append(el('p', 'label', t('ui.splitter_titel')));
  box.append(el('p', 'stock', `${t('ui.seelenkraft')}: ${h.seelenkraft} · ${t('ui.splitter')}: ${h.splitter} · ${fmtHeller(h.heller)}`));
  box.append(el('p', 'hint', t('ui.splitter_info')));
  const danachGefahr = h.modus !== 'hardcore' && h.seelenanker === 0 && h.seelenkraft - p < niederlageKosten(h);
  box.append(row(
    button(t('ui.binden').replace('{n}', p), () => { binden(h); log('splitter', { grund: 'binden', sk: p }); rerender(); }, { disabled: h.seelenkraft < p, cls: danachGefahr ? 'riskant' : null }),
    button(t('ui.roh_splitter').replace('{n}', G.rohProSplitter), () => { rohZuSplitter(h); log('splitter', { grund: 'roh' }); rerender(); }, { disabled: h.roh < G.rohProSplitter }),
    button(t('ui.wechseln').replace('{n}', G.hellerProSplitter), () => { wechseln(h); log('heller', { grund: 'wechsel' }); rerender(); }, { disabled: h.splitter < 1 }),
  ));
  if (danachGefahr) box.append(el('p', 'warn', t('ui.binden_gefahr')));
}

// ---------- Kräuterstube: Hollertee aus Hollerkraut ----------
const MAX_TRAENKE = 5, MOORREZEPT = 5;
function kraeuterstube(box, h) {
  box.append(el('p', 'stock', `${t('ui.kraeuter')}: ${h.kraeuter || 0} · ${t('ui.traenke')}: ${h.traenke || 0} / ${MAX_TRAENKE}`));
  box.append(el('p', 'hint', t('ui.trank_info').replace('{k}', TRANK.kraeuter).replace('{p}', Math.round((h.moorrezept ? TRANK.heilungStark : TRANK.heilung) * 100)).replace('{s}', TRANK.abklingen)));
  box.append(row(button(t('ui.brauen').replace('{k}', TRANK.kraeuter), () => {
    h.kraeuter -= TRANK.kraeuter; h.traenke = (h.traenke || 0) + 1; log('trank', { traenke: h.traenke }); rerender();
  }, { cls: 'primary', disabled: (h.kraeuter || 0) < TRANK.kraeuter || (h.traenke || 0) >= MAX_TRAENKE }),
  button(t('ui.trank_kaufen').replace('{n}', G.trankHeller), () => {
    h.heller -= G.trankHeller; h.traenke = (h.traenke || 0) + 1; log('trank', { traenke: h.traenke, heller: G.trankHeller }); rerender();
  }, { disabled: h.heller < G.trankHeller || (h.traenke || 0) >= MAX_TRAENKE })));
  if ((h.moosbeeren || 0) > 0 || h.moorrezept) {
    box.append(el('p', 'label', t('ui.moosbeeren').replace('{n}', h.moosbeeren || 0)));
    if (h.moorrezept) box.append(el('p', 'hint', t('ui.moorrezept_hat').replace('{p}', Math.round(TRANK.heilungStark * 100))));
    else box.append(el('p', 'hint', t('ui.moorrezept_info').replace('{n}', MOORREZEPT).replace('{p}', Math.round(TRANK.heilungStark * 100)).replace('{q}', Math.round(TRANK.heilung * 100))),
      row(button(t('ui.moorrezept').replace('{n}', MOORREZEPT), () => { h.moosbeeren -= MOORREZEPT; h.moorrezept = true; log('trank', { rezept: 'moor' }); rerender(); }, { cls: 'primary', disabled: (h.moosbeeren || 0) < MOORREZEPT })));
    if (h.moorrezept) box.append(row(button(t('ui.beere_verkaufen').replace('{n}', G.beereHeller), () => { h.moosbeeren--; h.heller += G.beereHeller; log('heller', { grund: 'moosbeere' }); rerender(); }, { disabled: (h.moosbeeren || 0) < 1 })));
  }
  box.append(el('p', 'stock', fmtHeller(h.heller)));
  box.append(row(button(t('ui.kraut_verkaufen').replace('{n}', G.krautHeller), () => {
    h.kraeuter--; h.heller += G.krautHeller; log('heller', { grund: 'kraut' }); rerender();
  }, { disabled: (h.kraeuter || 0) < 1 })));
}

// ---------- Formatierung ----------
const PUNKTE = new Set(['leben', 'regeneration', 'ladung', 'waffe']);
export function fmtWert(k, v) {
  const n = Math.round((k === 'seele' ? v / 2 : v) * 10) / 10; // Bonus `seele`: 2 Punkte = 1 % Sparsamkeit
  if (k === 'bannfenster') return `${t('wert.' + k)} +${n} s`;
  if (k === 'fokus' || k === 'ausweichen') return `${t('wert.' + k)} −${n} %`;
  if (k.startsWith('form_')) return `${t('art.' + k.slice(5))} +${n} %`;
  return `${t('wert.' + k)} +${n}${PUNKTE.has(k) ? '' : ' %'}`;
}
const fmtWerte = (o) => Object.entries(o).map(([k, v]) => fmtWert(k, v)).join(' · ');

const crystalLabel = (a) => `${t('art.' + a.art)} · ${t('el.' + a.element)}${a.schliff ? ' ◆' + a.schliff : ''}`;
function crystalInfo(a) {
  const eig = a.eigenschaften.map((e) => t('eig.' + e)).join(', ');
  const parts = [`${t('ui.stufe')} ${a.stufe}`, `${t('ui.schaden')} ${Math.round(a.schaden * (1 + 0.1 * (a.schliff || 0)))}`, `${(a.abklingen / 30).toFixed(1)} s`];
  if (eig) parts.push(eig);
  parts.push(fmtWert(a.passiv.art, a.passiv.wert), t('ui.kosten').replace('{n}', faehigkeitKosten(werte(ctx.game.hero), a)));
  if (a.schliff) parts.push(`${t('ui.schliff')} ${a.schliff}/${MAX_SCHLIFF}`);
  if (a.verschmolzen) parts.push(`${t('ui.verschmolzen')} ${a.verschmolzen}×`);
  if (a.kern) parts.push(t('ui.kern'));
  return parts.join(' · ');
}
const itemName = (g, h) => {
  const key = g.platz === 'waffe' ? 'name.' + CL[h.klasse || 'klingenwacht'].waffe.art : 'name.' + g.platz;
  const names = ctx.api.t(key);
  return (Array.isArray(names) ? names[g.form % names.length] : names) + (g.stufe ? ` +${g.stufe}` : '');
};
const itemInfo = (g) => `${t('platz.' + g.platz)} · ${t('ui.level')} ${g.level} · ${t('selten.' + g.seltenheit)} · ${fmtWerte(gegenstandWerte(g))}${g.effekt ? ' · ' + t('effekt.' + g.effekt) : ''}`;

function resonanzBlock(box, h) {
  const res = resonanz(h);
  box.append(el('p', 'label', t('ui.resonanz')));
  if (!res.length) { box.append(el('p', 'hint', t('ui.resonanz_keine'))); return; }
  for (const r of res) {
    const name = t('res.' + r.id) + (r.element ? ` (${t('el.' + r.element)})` : r.art ? ` (${t('art.' + r.art)})` : r.biom ? ` (${t('biom.' + r.biom)})` : '');
    box.append(el('p', 'info', `${name}: ${t('res.' + r.id + '_text')}`));
  }
}

// ---------- Kristallschleiferei ----------
function schleiferei(box, h) {
  for (const a of [...h.crystals, ...h.fassungen, ...h.kasten]) if (a) ergaenze(a);
  box.append(el('p', 'stock', `${t('ui.roh')}: ${h.roh} · ${[1, 2, 3, 4, 5].map((g) => `${t('ui.bann' + g)}: ${bannVorrat(h, g)}`).join(' · ')}`));
  const refine = (g) => {
    const [cost, minLevel] = W.schleiferei.grade[g - 1];
    return button(`${t('ui.veredeln' + g)} (${cost} ${t('ui.roh')})`, () => {
      h.roh -= cost; h[BANN_KEY(g)] = bannVorrat(h, g) + 1; log('veredeln', { grad: g }); rerender();
    }, { disabled: h.roh < cost || h.level < minLevel, title: h.level < minLevel ? t('ui.abLevel').replace('{n}', minLevel) : null });
  };
  box.append(el('p', 'hint', t('ui.guete_info')));
  box.append(el('p', 'hint', t('ui.einsatz_info')));
  box.append(row(...[1, 2, 3, 4, 5].filter((g) => g <= 2 || h.level >= W.schleiferei.grade[g - 1][1] - 4).map(refine)));
  // Seelenkristall und Kraftkristall für den Riss
  const S = W.seele, M = S.kristallMax;
  box.append(el('p', 'label', t('ui.vorrat_titel')), el('p', 'hint', t('ui.vorrat_info').replace('{s}', Math.round(S.seelenkristall * 100)).replace('{k}', Math.round(S.kraftkristall * 20 * h.level)).replace('{m}', M)));
  box.append(row(...Object.keys(VORRAT).map((art) => button(t('ui.vorrat_schleifen').replace('{name}', t(art === 'seele' ? 'ui.seelenkristall' : 'ui.kraftkristall')).replace('{n}', S.kristallRoh).replace('{da}', h[VORRAT[art]] || 0).replace('{m}', M), () => { kristallSchleifen(h, art); log('vorrat', { art }); rerender(); }, { disabled: !kannKristall(h, art) }))));
  splitterBlock(box, h);
  // Satz: 3 aktive Plätze, 2 Fassungen, Kristallkasten
  box.append(el('p', 'label', t('ui.satz')));
  const slots = el('div', 'slots');
  const slot = (list, i, kind, locked) => {
    const a = list[i], s = ctx.sel, b = el('button', 'slot' + (a ? ' full' : '') + (s && s.list === list && s.i === i ? ' sel' : '') + (ctx.fuse && a && passtZusammen(ctx.fuse.a, a) ? ' ziel' : ''));
    b.style.setProperty('--col', a ? ELEMENT_FARBE[a.element][3] : '#3a3448');
    b.append(el('small', null, kind), el('span', null, locked ? t('ui.gesperrt') : a ? crystalLabel(a) : t('ui.leer')));
    b.disabled = locked;
    b.addEventListener('click', () => pick(list, i));
    slots.append(b);
  };
  for (let i = 0; i < 3; i++) slot(h.crystals, i, t('ui.aktiv') + ' ' + (i + 1), false);
  for (let i = 0; i < 2; i++) slot(h.fassungen, i, t('ui.fassung') + ' ' + (i + 1), i >= h.fassungFrei);
  box.append(slots);
  box.append(el('p', 'label', `${t('ui.kasten')} (${h.kasten.length})`));
  const kasten = el('div', 'slots');
  h.kasten.forEach((a, i) => {
    const s = ctx.sel, b = el('button', 'slot full' + (s && s.list === h.kasten && s.i === i ? ' sel' : '') + (ctx.fuse && passtZusammen(ctx.fuse.a, a) ? ' ziel' : ''));
    b.style.setProperty('--col', ELEMENT_FARBE[a.element][3]);
    b.append(el('span', null, crystalLabel(a)));
    b.addEventListener('click', () => pick(h.kasten, i));
    kasten.append(b);
  });
  kasten.append(button(t('ui.ablegen'), () => pick(h.kasten, h.kasten.length), { cls: 'slot drop' }));
  box.append(kasten);
  // Auswahl
  if (ctx.fuse && ctx.fuse.b) {
    const { a, b } = ctx.fuse, eig = [...new Set([...a.eigenschaften, ...b.eigenschaften])];
    box.append(el('p', 'info', t('ui.verschmelzen_wahl')));
    box.append(row(...eig.map((e) => button(t('eig.' + e), () => fuse(e)))), row(button(t('ui.abbrechen'), () => { ctx.fuse = null; rerender(); })));
  } else if (ctx.fuse) {
    box.append(el('p', 'info', t('ui.verschmelzen_hilfe')), row(button(t('ui.abbrechen'), () => { ctx.fuse = null; rerender(); })));
  } else if (ctx.sel && ctx.sel.list[ctx.sel.i]) {
    const a = ctx.sel.list[ctx.sel.i];
    box.append(el('p', 'info', crystalInfo(a)));
    const k = schliffKosten(a), all = [...h.crystals, ...h.fassungen, ...h.kasten].filter(Boolean);
    box.append(row(
      button(`${t('ui.schleifen')} (${k} ${t('ui.roh')}${schliffSplitter(a) ? ` + ${schliffSplitter(a)} ${t('ui.splitter')}` : ''})`, () => { schleifen(h, a); rerender(); }, { disabled: (a.schliff || 0) >= MAX_SCHLIFF || h.roh < k || h.splitter < schliffSplitter(a) }),
      button(t('ui.verschmelzen'), () => { ctx.fuse = { a, from: ctx.sel }; ctx.sel = null; rerender(); }, { disabled: !all.some((b) => passtZusammen(a, b)), title: t('ui.verschmelzen_bedingung') }),
      button(`${t('ui.aufloesen')} (+${aufloesenWert(a)} ${t('ui.roh')})`, () => {
        const { list, i } = ctx.sel; h.roh += aufloesenWert(a);
        if (list === h.kasten) list.splice(i, 1); else list[i] = null;
        ctx.sel = null; rerender();
      }),
    ));
  } else box.append(el('p', 'hint', t('ui.satz_hilfe')));
  resonanzBlock(box, h);
}

/** Erst einen Kristall wählen, dann einen Platz: tauscht beide. Beim Verschmelzen: zweiten Kristall wählen. */
function pick(list, i) {
  const h = ctx.game.hero;
  if (ctx.fuse) {
    const b = list[i];
    if (b && passtZusammen(ctx.fuse.a, b)) { ctx.fuse.b = b; ctx.fuse.to = { list, i }; }
    rerender(); return;
  }
  if (!ctx.sel) { if (list[i]) ctx.sel = { list, i }; rerender(); return; }
  const from = ctx.sel; ctx.sel = null;
  if (from.list === list && from.i === i) { rerender(); return; }
  const a = from.list[from.i], b = list[i] ?? null;
  if (list === h.kasten && i >= list.length) list.push(a); else list[i] = a;
  if (from.list === h.kasten) { if (b) from.list[from.i] = b; else from.list.splice(from.i, 1); } else from.list[from.i] = b;
  rerender();
}

function fuse(eig) {
  const h = ctx.game.hero, { a, b, from, to } = ctx.fuse;
  const n = verschmelzen(a, b, eig);
  from.list[from.i] = n;
  if (to.list === h.kasten) to.list.splice(to.i, 1); else to.list[to.i] = null;
  log('verschmelzen', { art: n.art, element: n.element, stufe: n.stufe });
  ctx.fuse = null; rerender();
}

// ---------- Schmiede ----------
function schmiede(box, h) {
  box.append(el('p', 'stock', `${t('ui.material')}: ${h.material}`));
  const k = fertigenKosten(h);
  box.append(el('p', 'label', `${t('ui.fertigen')} (${k} ${t('ui.material')})`));
  box.append(row(...['waffe', 'kopf', 'koerper', 'haende', 'fuesse', 'amulett', 'ring1'].map((p) => button(t('platz.' + p), () => {
    const g = fertigen(h, p); if (g) { log('fertigen', { platz: g.platz, selten: g.seltenheit }); ctx.sel = { inv: h.inventar.length - 1 }; } rerender();
  }, { disabled: h.material < k }))));
  ausruestungBlock(box, h, true);
}

const SELTEN_FARBE = { gewoehnlich: '#8a8aa0', verstaerkt: '#4fb0a8', rissgezeichnet: '#c070f0' };
function ausruestungBlock(box, h, schmiedeAn) {
  box.append(el('p', 'label', t('ui.ausruestung')));
  const slots = el('div', 'slots');
  for (const p of PLAETZE) {
    const g = h.ausruestung[p], s = ctx.sel;
    const b = el('button', 'slot' + (g ? ' full' : '') + (s && s.platz === p ? ' sel' : ''));
    b.style.setProperty('--col', g ? SELTEN_FARBE[g.seltenheit] : '#3a3448');
    b.append(el('small', null, t('platz.' + p)), el('span', null, g ? itemName(g, h) : t('ui.leer')));
    b.addEventListener('click', () => { ctx.sel = g ? { platz: p } : null; rerender(); });
    slots.append(b);
  }
  box.append(slots);
  box.append(el('p', 'label', `${t('ui.inventar')} (${h.inventar.length})`));
  const inv = el('div', 'slots');
  h.inventar.forEach((g, i) => {
    const b = el('button', 'slot full' + (ctx.sel && ctx.sel.inv === i ? ' sel' : ''));
    b.style.setProperty('--col', SELTEN_FARBE[g.seltenheit]);
    b.append(el('small', null, t('platz.' + g.platz)), el('span', null, itemName(g, h)));
    b.addEventListener('click', () => { ctx.sel = { inv: i }; rerender(); });
    inv.append(b);
  });
  if (!h.inventar.length) inv.append(el('p', 'hint', t('ui.inventar_leer')));
  box.append(inv);
  const s = ctx.sel;
  const g = s?.platz ? h.ausruestung[s.platz] : s?.inv != null ? h.inventar[s.inv] : null;
  if (!g) return;
  box.append(el('p', 'info', itemInfo(g)));
  const acts = [];
  if (s.platz) acts.push(button(t('ui.ablegen_g'), () => { anlegen(h, s.platz, null); ctx.sel = null; rerender(); }));
  else {
    const ziel = PLAETZE.find((p) => passt(g, p) && !h.ausruestung[p]) || PLAETZE.find((p) => passt(g, p));
    const alt = h.ausruestung[ziel];
    acts.push(button(t('ui.anlegen') + (alt ? ` (${t('ui.statt')} ${itemName(alt, h)})` : ''), () => { anlegen(h, ziel, s.inv); ctx.sel = { platz: ziel }; rerender(); }));
  }
  if (schmiedeAn) {
    const vk = verbessernKosten(g);
    acts.push(button(`${t('ui.verbessern')} (${vk} ${t('ui.material')})`, () => { verbessern(h, g); rerender(); }, { disabled: g.stufe >= MAX_STUFE || h.material < vk }));
    if (s.inv != null) acts.push(button(`${t('ui.zerlegen')} (+${zerlegenWert(g)} ${t('ui.material')})`, () => { zerlegen(h, s.inv); ctx.sel = null; rerender(); }));
  }
  box.append(row(...acts));
}

// ---------- Charakter ----------
/** Erfolge: dieselbe Liste wie für die TrueGames-App. Offene Erfolge sind blass. */
function erfolge(box) {
  const E = ctx.game.world.erfolge || {}, da = ERFOLGE.filter(([id]) => E[id]).length;
  box.append(el('p', 'stock', `${t('tab.erfolge')}: ${da} / ${ERFOLGE.length}`));
  const g = el('div', 'karten');
  for (const [id] of [...ERFOLGE].sort((a, b) => !!E[b[0]] - !!E[a[0]])) {
    const c = el('div', 'karte' + (E[id] ? '' : ' leer'));
    c.append(el('b', null, t('erfolg.' + id)), el('small', null, E[id] ? new Date(E[id]).toLocaleDateString(lang) : t('ui.erfolg_offen')));
    g.append(c);
  }
  box.append(g);
}
function charakter(box, h) {
  const tabs = ['werte', 'talente', 'ausruestung', 'erfolge'];
  ctx.tab ||= 'werte';
  const frei = punkte(h) - h.talente.length;
  box.append(el('p', 'stock', `${h.name} · ${t('klasse.' + h.klasse)} · ${t('ui.level')} ${h.level}${h.modus === 'hardcore' ? ' · ' + t('modus.hardcore') : ''}${h.titel ? ' · ' + t('titel.' + h.titel) : ''}`));
  box.append(row(...tabs.map((x) => button(t('tab.' + x) + (x === 'talente' && frei > 0 ? ` (${frei})` : ''), () => { ctx.tab = x; ctx.sel = null; rerender(); }, { an: ctx.tab === x }))));
  if (ctx.tab === 'werte') {
    const w = werte(h), xpNext = W.xp[Math.min(h.level, W.xp.length - 1)];
    const lines = [
      [t('ui.seelenkraft'), `${h.seelenkraft}`], [t('ui.gesamt'), `${h.xp} / ${xpNext}`], [t('ui.seelenstufe'), seelenstufe(h.xp).toFixed(1).replace('.', ',')],
      [t('ui.reissverlust'), `${niederlageKosten(h)}`], [t('ui.splitter'), `${h.splitter}`], [t('ui.heller'), fmtHeller(h.heller)],
      [t('wert.leben'), `${h.hp} / ${w.hpMax}`], [t('wert.seele'), `${w.sparsamkeit} %`],
      [t('wert.waffe'), `${Math.round(w.waffeSchaden)} · ${(30 / w.waffeAbklingen).toFixed(1)} ${t('ui.proSekunde')}`],
      [t('wert.tempo'), `${Math.round((w.tempo - 1) * 100)} %`], [t('wert.ruestung'), `${Math.round(w.ruestung)} %`],
      [t('wert.kristallkraft'), `${Math.round(w.kristallkraft)} %`], [t('wert.fokus'), `−${Math.round(w.fokus)} %`],
      [t('wert.ladung'), `${Math.round(w.ladung)}`], [t('wert.seelenschutz'), `${Math.round(w.seelenschutz)} %`],
      [t('wert.regeneration'), `${Math.round(w.regeneration)}`], [t('wert.bannfenster'), `${w.bannfenster.toFixed(1)} s`], [t('wert.bannkraft'), `+${Math.round(w.bannkraft)} %`],
      [t('wert.jaeger'), `${Math.round(w.jaeger)} %`], [t('ui.roh'), `${h.roh}`], [t('ui.material'), `${h.material}`],
      [t('ui.tiefste'), `${h.tiefste || 0}`], [t('ui.anker'), `${h.seelenanker}`],
    ];
    const tb = el('div', 'werte');
    for (const [k, v] of lines) tb.append(el('span', null, k), el('b', null, v));
    box.append(tb);
    const stand = seelenStand(h);
    box.append(el('p', stand.endgueltig ? 'warn' : 'hint', Object.entries(stand.vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), t(stand.key))));
    resonanzBlock(box, h);
    // Build-Code zum Teilen (ohne Name und Aussehen)
    const code = buildCode(buildVon(h));
    box.append(el('p', 'label', t('ui.build')));
    box.append(el('p', 'code', code));
    box.append(row(button(ctx.kopiert ? t('ui.build_kopiert') : t('ui.build_kopieren'), async () => {
      try { await navigator.clipboard.writeText(code); ctx.kopiert = true; } catch { ctx.kopiert = false; }
      log('build', { aktion: 'kopieren', ok: ctx.kopiert }); rerender();
    })));
    box.append(el('p', 'hint', t('ui.build_info')));
  } else if (ctx.tab === 'erfolge') {
    erfolge(box);
  } else if (ctx.tab === 'talente') {
    box.append(el('p', 'hint', t('ui.talente_info').replace('{n}', Math.max(0, frei)) + (ruhend(h) ? ' ' + t('ui.talente_ruhen').replace('{n}', ruhend(h)) : '')));
    for (const pfad of h.pfade) {
      const n = fortschritt(h, pfad), steps = PFADE[pfad], ziel = h.vorlage?.[pfad];
      box.append(el('p', 'label', `${t('pfad.' + pfad)} · ${n}/${steps.length}${ziel ? ` · ${t('ui.vorlage_ziel')} ${ziel.n}` : ''}`));
      const bar = el('div', 'pfad');
      steps.forEach((opts, i) => {
        const got = h.talente.find((x) => x.pfad === pfad && x.stufe === i);
        const d = el('span', 'stufe' + (got ? ' an' : '') + (opts.length > 1 ? ' gabel' : '') + (ziel && i < ziel.n ? ' ziel' : ''), String(i + 1));
        d.title = opts.map((o) => fmtWerte(o)).join(' | ');
        bar.append(d);
      });
      box.append(bar);
      if (n < steps.length) {
        const opts = steps[n];
        const zielWahl = ziel && n < ziel.n && opts.length > 1 ? ziel.gabel[n === 3 ? 0 : 1] : -1;
        box.append(row(...opts.map((o, wahl) => button(`${wahl === zielWahl ? '★ ' : ''}${opts.length > 1 ? t('ui.wahl') + ' ' + (wahl + 1) + ': ' : ''}${fmtWerte(o)}`, () => { lernen(h, pfad, wahl); log('talent', { pfad, stufe: n, wahl }); rerender(); }, { disabled: !kannLernen(h, pfad) }))));
      }
    }
    if (h.spiegel === 'bereit') {
      box.append(el('p', 'label', t('ui.spiegel')));
      box.append(el('p', 'hint', t(h.bossBesiegt ? 'ui.spiegel_bereit' : 'ui.spiegel_wartet')));
      const sicher = ctx.spiegelFrage;
      box.append(row(button(t(sicher ? 'ui.spiegel_sicher' : 'ui.spiegel_nutzen'), () => {
        if (!sicher) { ctx.spiegelFrage = true; rerender(); return; }
        ctx.spiegelFrage = false;
        if (spiegeln(h)) { log('spiegel', { stand: 'benutzt' }); ctx.api.persist(); }
        rerender();
      }, { disabled: !spiegelBereit(h), cls: sicher ? 'primary' : null })));
    } else if (h.spiegel === 'leer') box.append(el('p', 'hint', t('ui.spiegel_leer')));
  } else ausruestungBlock(box, h, false);
}

// ---------- Herberge ----------
function herberge(box, h) {
  const list = ctx.chars;
  if (!list) { ctx.api.characters().then((l) => { if (ctx && ctx.name === 'herberge') { ctx.chars = l; rerender(); } }); box.append(el('p', 'hint', '…')); return; }
  box.append(el('p', 'label', t('ui.charaktere')));
  const lebend = list.filter((c) => !c.tot);
  for (const c of lebend) {
    const me = c.id === h.id;
    box.append(row(el('span', 'char', `${c.name} · ${t('klasse.' + (c.klasse || 'klingenwacht'))} · ${t('ui.level')} ${c.level}${c.modus === 'hardcore' ? ' · ' + t('modus.hardcore') : ''}`),
      me ? el('em', null, t('ui.aktiv_char')) : button(t('ui.spielen'), async () => { await ctx.api.switchHero(c.id); ctx.chars = null; rerender(); })));
  }
  box.append(row(button(t('ui.neuer_char'), () => { ctx.api.persist(); openService('neu', ctx.game, ctx.api); }, { disabled: lebend.length >= MAX_CHARAKTERE })));
  // Truhe des Modus
  const tr = ctx.game.world.truhe[h.modus];
  box.append(el('p', 'label', `${t('ui.truhe')} (${t('modus.' + h.modus)})`));
  const tbox = el('div', 'slots');
  tr.kristalle.forEach((a, i) => tbox.append(button(`${crystalLabel(a)} ↑`, () => { h.kasten.push(...tr.kristalle.splice(i, 1)); rerender(); }, { cls: 'slot full' })));
  tr.items.forEach((g, i) => tbox.append(button(`${itemName(g, h)} ↑`, () => { h.inventar.push(...tr.items.splice(i, 1)); rerender(); }, { cls: 'slot full' })));
  if (!tr.kristalle.length && !tr.items.length) tbox.append(el('p', 'hint', t('ui.truhe_leer')));
  box.append(tbox);
  const ein = el('div', 'slots');
  h.kasten.forEach((a, i) => ein.append(button(`${crystalLabel(a)} ↓`, () => { tr.kristalle.push(...h.kasten.splice(i, 1)); rerender(); }, { cls: 'slot' })));
  h.inventar.forEach((g, i) => ein.append(button(`${itemName(g, h)} ↓`, () => { tr.items.push(...h.inventar.splice(i, 1)); rerender(); }, { cls: 'slot' })));
  if (ein.children.length) { box.append(el('p', 'hint', t('ui.truhe_hilfe'))); box.append(ein); }
  // Gedenktafel
  const g = ctx.game.world.gedenktafel;
  box.append(el('p', 'label', t('ui.gedenktafel')));
  if (!g.length) box.append(el('p', 'hint', t('ui.gedenktafel_leer')));
  for (const m of g.slice(-8).reverse()) box.append(el('p', 'info', `${m.name} · ${t('klasse.' + (m.klasse || 'klingenwacht'))} · ${t('ui.level')} ${m.level} · ${t('ui.tiefste')} ${m.tiefste || 0} · ${m.datum}${m.modus === 'hardcore' ? ' · ' + t('modus.hardcore') : ''}`));
}

// ---------- Aussehen: Vorschau und Wahl (Charakter anlegen, Barbier) ----------
/** felder: welche Teile wählbar sind. Ändert A direkt und baut das Fenster neu. */
function vorschauFigur(box, A, klasse) {
  const vorschau = el('div', 'vorschau');
  const look = heldLook(A, klasse);
  for (const dir of [0, 1, 3]) {
    const fr = charFrames(look)[dir][0].cv, cv = el('canvas');
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', t('aussehen.vorschau_' + dir));
    cv.width = fr.width * 4; cv.height = fr.height * 4;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(fr, 0, 0, cv.width, cv.height);
    vorschau.append(cv);
  }
  box.append(vorschau);
}
function aussehenWahl(box, A, klasse, felder) {
  vorschauFigur(box, A, klasse);
  // Nach dem Neuaufbau bekommt derselbe Knopf wieder den Fokus (Tastatur und Screenreader).
  const set = (k, v) => { A[k] = v; rerender(); document.querySelector(`#service-body [data-wahl="${k}:${k === 'brille' ? 'x' : v}"]`)?.focus(); };
  const mark = (b, k, v, on) => { b.dataset.wahl = `${k}:${v}`; b.setAttribute('aria-pressed', String(on)); return b; };
  const farben = (k, liste, farbe) => {
    const r = el('div', 'row');
    liste.forEach((c, i) => {
      const b = mark(button('', () => set(k, i), { cls: 'farbe' + (A[k] === i ? ' on' : '') }), k, i, A[k] === i);
      b.style.setProperty('--farbe', farbe(c)); // Pixel-Fenster: Farbe über eine Variable, siehe style.css
      b.setAttribute('aria-label', `${t('aussehen.' + k)} ${i + 1}`);
      r.append(b);
    });
    return r;
  };
  const texte = (k, liste) => row(...liste.map((n, i) => mark(button(t('aussehen.' + n), () => set(k, i), { cls: A[k] === i ? 'on' : null }), k, i, A[k] === i)));
  const teile = {
    haut: () => farben('haut', HAUT, (c) => `linear-gradient(135deg, ${c[0]} 0 60%, ${c[1]} 60%)`),
    frisur: () => texte('frisur', FRISUREN),
    haar: () => farben('haar', HAAR, (c) => `linear-gradient(135deg, ${c[1]} 0 30%, ${c[0]} 30%)`),
    form: () => texte('form', FORMEN),
    bart: () => texte('bart', BAERTE),
    kleidung: () => farben('kleidung', KLEIDUNG.slice(0, KLEIDUNG_START), (c) => `linear-gradient(90deg, ${c.body} 0 60%, ${c.cape} 60%)`),
  };
  for (const k of felder) if (teile[k]) box.append(el('p', 'hint', t('aussehen.' + k)), teile[k]());
  if (felder.includes('brille')) box.append(row(mark(button(t('aussehen.brille'), () => set('brille', !A.brille), { cls: A.brille ? 'on' : null }), 'brille', 'x', !!A.brille)));
}

// ---------- Laden des Händlers: Kleidung und Ankauf von Material ----------
function laden(box, h) {
  box.append(el('p', 'stock', `${fmtHeller(h.heller)} · ${t('ui.material')}: ${h.material || 0}`));
  box.append(el('p', 'label', t('ui.laden_kleidung')));
  const wahl = ctx.kleid ?? h.aussehen.kleidung ?? 0;
  vorschauFigur(box, { ...h.aussehen, kleidung: wahl }, h.klasse);
  const r = el('div', 'row');
  KLEIDUNG.forEach((c, i) => {
    const b = button('', () => { ctx.kleid = i; rerender(); document.querySelector(`#service-body [data-wahl="kleid:${i}"]`)?.focus(); }, { cls: 'farbe' });
    b.dataset.wahl = `kleid:${i}`; b.setAttribute('aria-pressed', String(wahl === i));
    b.style.setProperty('--farbe', `linear-gradient(90deg, ${c.body} 0 60%, ${c.cape} 60%)`);
    b.setAttribute('aria-label', `${t('aussehen.kleidung')} ${i + 1}${besitztKleid(h, i) ? ' · ' + t('ui.laden_besitz') : ''}`);
    if (!besitztKleid(h, i)) b.classList.add('ware');
    r.append(b);
  });
  box.append(r);
  const preis = ladenPreis(ctx.game.world, G.kleidHeller);
  box.append(el('p', 'hint', t('ui.laden_kleid_info').replace('{n}', preis)));
  if (preis !== G.kleidHeller) box.append(el('p', 'hint', t(preis < G.kleidHeller ? 'ui.laden_ruf_gut' : 'ui.laden_ruf_schlecht')));
  const traegt = h.aussehen.kleidung === wahl, hat = besitztKleid(h, wahl);
  box.append(row(button(traegt ? t('ui.laden_traegt') : hat ? t('ui.laden_anziehen') : t('ui.laden_kaufen').replace('{n}', preis), () => {
    const gekauft = !hat;
    if (kleidNehmen(h, wahl, preis)) { log('laden', { kleid: wahl, gekauft, heller: h.heller }); ctx.kleid = null; ctx.api.aussehen?.(); }
    rerender();
  }, { cls: 'primary', disabled: traegt || (!hat && h.heller < preis) })));
  box.append(el('p', 'label', t('ui.laden_ankauf')));
  const rest = ankaufRest(h);
  box.append(el('p', 'hint', t('ui.laden_ankauf_info').replace('{p}', G.materialHeller).replace('{r}', rest)));
  const verkauf = (n) => button(t('ui.laden_verkaufen').replace('{n}', n).replace('{h}', n * G.materialHeller), () => {
    const m = materialVerkaufen(h, n); if (m) log('heller', { grund: 'material', menge: m }); rerender();
  }, { disabled: (h.material || 0) < n || rest < n });
  box.append(row(verkauf(1), verkauf(5)));
}

// ---------- Barbier: Frisur, Haarfarbe, Bart und Brille gegen Heller ändern ----------
function barbier(box, h) {
  const E = ctx.entwurf ||= { ...h.aussehen };
  const geaendert = JSON.stringify(E) !== JSON.stringify(h.aussehen);
  box.append(el('p', 'hint', t('ui.barbier_info').replace('{n}', G.barbierHeller)));
  aussehenWahl(box, E, h.klasse, ['frisur', 'haar', 'bart', 'brille']);
  box.append(el('p', 'stock', fmtHeller(h.heller)));
  box.append(row(
    button(t('ui.barbier_ok').replace('{n}', G.barbierHeller), () => {
      h.heller -= G.barbierHeller; h.aussehen = { ...E }; ctx.entwurf = null; ctx.game.flags.barbier = true;
      log('barbier', { frisur: E.frisur, bart: E.bart, brille: !!E.brille, heller: G.barbierHeller });
      ctx.api.aussehen?.(); rerender();
    }, { cls: 'primary', disabled: !geaendert || h.heller < G.barbierHeller }),
    button(t('ui.barbier_zurueck'), () => { ctx.entwurf = null; rerender(); }, { disabled: !geaendert }),
  ));
}

// ---------- Charakter anlegen ----------
// Zwei Schritte: Klasse mit großer Figur, dann Name und Modus. Das Aussehen ist schon gewürfelt und lässt sich ändern.
const figurBild = (look, dir = 0) => {
  const fr = charFrames(look)[dir][0].cv, cv = el('canvas'), g = cv.getContext('2d');
  cv.width = fr.width; cv.height = fr.height; g.drawImage(fr, 0, 0); cv.setAttribute('aria-hidden', 'true');
  return cv;
};
const NAMEN = ['Runa', 'Falk', 'Ilvi', 'Joren', 'Merle', 'Tarek', 'Sanna', 'Edvin', 'Nurith', 'Kelan', 'Oda', 'Veit', 'Amira', 'Lorin', 'Yuna', 'Hagen', 'Selma', 'Timur', 'Wiebke', 'Aris'];
const nameVorschlag = (alt) => { const l = NAMEN.filter((n) => n !== alt); return l[Math.floor(Math.random() * l.length)]; };
function neu(box) {
  const f = ctx.form ||= { name: nameVorschlag(), klasse: 'klingenwacht', modus: 'normal', aussehen: zufallsAussehen(), seed: (Date.now() & 0x7fffffff) >>> 0, gewuerfelt: false, schritt: 'klasse' };
  f.pfade ||= wuerfelPfade(f.klasse, f.seed);
  const zu = (s) => { f.schritt = s; rerender(); document.querySelector('#service .panel').scrollTop = 0; };
  ({ klasse: neuKlasse, name: neuName, aussehen: neuAussehen })[f.schritt](box, f, zu);
}
function neuKlasse(box, f, zu) {
  if (ctx.opts.grund === 'ui.neu_tod') box.append(el('p', 'hint', t('ui.neu_tod')));
  const g = el('div', 'klassen');
  for (const k of KLASSEN) {
    const b = button('', () => { f.klasse = k; f.pfade = wuerfelPfade(k, f.seed); rerender(); document.querySelector(`#service-body [data-klasse="${k}"]`)?.focus(); }, { an: f.klasse === k });
    b.dataset.klasse = k;
    b.append(figurBild(heldLook(f.aussehen, k)), el('span', null, t('klasse.' + k)), el('small', null, t('klasse.' + k + '_kurz')));
    g.append(b);
  }
  box.append(g, el('p', 'hint', t('klasse.' + f.klasse + '_text')));
  const r = row(button(t('ui.weiter_name'), () => zu('name'), { cls: 'primary' }));
  // Neues Gerät oder Stand gelöscht: Eine Sicherung lässt sich auch hier laden (Einstellungen sind verdeckt).
  const laden = document.getElementById('btn-sicherung-laden');
  if (ctx.opts.pflicht && laden && !document.getElementById('sicherung-row')?.hidden) r.append(button(t('ui.neu_sicherung'), () => laden.click()));
  r.classList.add('fuss'); box.append(r);
}
function neuName(box, f, zu) {
  const w = el('div', 'anlegen'), links = el('div', 'vorschau'), rechts = el('div');
  links.append(figurBild(heldLook(f.aussehen, f.klasse)), button(t('ui.aussehen'), () => zu('aussehen')));
  const inp = el('input'); inp.type = 'text'; inp.maxLength = 16; inp.value = f.name; inp.autocomplete = 'off'; inp.id = 'neu-name'; inp.setAttribute('aria-label', t('ui.name'));
  const err = el('p', 'hint'), zeile = el('div', 'zeile');
  zeile.append(inp, button(t('ui.name_neu'), () => { f.name = nameVorschlag(f.name); rerender(); }));
  rechts.append(zeile, err);
  rechts.append(el('p', 'label', t('ui.modus')), row(...MODI.map((m) => button(t('modus.' + m), () => { f.modus = m; rerender(); }, { an: f.modus === m }))));
  rechts.append(el('p', 'hint', t('modus.' + f.modus + '_text')));
  rechts.append(el('p', 'label', t('ui.pfade')), el('p', 'info', f.pfade.map((p) => t('pfad.' + p)).join(' · ')));
  rechts.append(row(button(t('ui.neu_wuerfeln'), () => { f.gewuerfelt = true; f.seed = (f.seed * 48271 + 11) >>> 0; f.pfade = wuerfelPfade(f.klasse, f.seed); rerender(); }, { disabled: f.gewuerfelt })));
  w.append(links, rechts); box.append(w);
  const ok = button(t('ui.anlegen_char'), async () => {
    if (pruefeName(f.name) || ctx.busy) return;
    const my = ctx; my.busy = true; ok.disabled = true;
    await my.api.createHero({ ...f, name: f.name.trim() });
    if (ctx !== my) return;
    const fin = my.opts.danach; my.form = null; closeService(); fin?.();
  }, { cls: 'primary', disabled: !!pruefeName(f.name) });
  inp.addEventListener('input', () => { f.name = inp.value; const e = pruefeName(f.name); err.textContent = e && f.name ? t('name.' + e) : ''; ok.disabled = !!e; });
  const fuss = row(ok, button(t('ui.zurueck'), () => zu('klasse'))); fuss.classList.add('fuss'); box.append(fuss);
}
function neuAussehen(box, f, zu) {
  const fuss = row(button(t('ui.fertig'), () => zu('name'), { cls: 'primary' }), button(t('aussehen.zufall'), () => { f.aussehen = zufallsAussehen(); rerender(); }));
  const w = el('div', 'aus'); box.append(w);
  aussehenWahl(w, f.aussehen, f.klasse, ['haut', 'frisur', 'haar', 'form', 'bart', 'kleidung', 'brille']);
  fuss.classList.add('fuss'); box.append(fuss);
}

// ---------- Archiv: Bestiarium ----------
export { KATEGORIEN, bestiarAnteil };
function archiv(box) {
  const b = ctx.game.world.bestiar;
  box.append(el('p', 'stock', `${t('ui.bestiarium')}: ${bestiarAnteil(b)} %`));
  const name = { form: (x) => t('form.' + x), element: (x) => t('el.' + x), eigenschaft: (x) => t('eig.' + x), huelle: (x) => t('huelle.' + x) };
  for (const [k, keys] of Object.entries(KATEGORIEN)) {
    box.append(el('p', 'label', t('kat.' + k)));
    const g = el('div', 'karten');
    for (const x of keys) {
      const e = b[k]?.[x], c = el('div', 'karte' + (e?.besiegt ? '' : ' leer'));
      c.append(el('b', null, e?.besiegt ? name[k](x) : '???'), el('small', null, e?.besiegt ? `${e.besiegt} ${t('ui.besiegt')}${e.gebannt ? ` · ${e.gebannt} ${t('ui.gebannt')}` : ''}` : '–'));
      g.append(c);
    }
    box.append(g);
  }
  box.append(el('p', 'hint', t('ui.bestiarium_hilfe')));
  buildLeser(box, ctx.game.hero);
}

// Build-Code lesen: zeigt den Build als Plan. Ein Code gibt nie Talente, Kristalle oder Level.
function buildLeser(box, h) {
  box.append(el('p', 'label', t('ui.build_lesen')));
  const inp = el('input'); inp.id = 'build-eingabe'; inp.value = ctx.buildText || ''; inp.placeholder = 'SR1-XXXX-XXXX-XXXX-XXXX-XXXX';
  inp.setAttribute('aria-label', t('ui.build_lesen')); inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = 40;
  box.append(row(inp, button(t('ui.build_zeigen'), () => {
    ctx.buildText = inp.value; ctx.buildErg = buildLesen(inp.value);
    log('build', { aktion: 'lesen', fehler: ctx.buildErg.fehler || null }); rerender();
  })));
  const r = ctx.buildErg;
  if (!r) return;
  if (r.fehler) { box.append(el('p', 'warn', t('build.' + r.fehler))); return; }
  const b = r.build;
  box.append(el('p', 'stock', `${t('klasse.' + b.klasse)} · ${t('ui.level')} ${b.level}`));
  const tb = el('div', 'werte');
  for (const p of b.pfade) {
    const g = [3, 7].filter((s) => p.n > s).map((s, i) => `${t('ui.wahl')} ${p.gabel[i] + 1}`).join(', ');
    tb.append(el('span', null, t('pfad.' + p.pfad)), el('b', null, `${p.n}/10${g ? ' · ' + g : ''}`));
  }
  b.kristalle.forEach((k, i) => tb.append(el('span', null, i < 3 ? `${t('ui.platz')} ${i + 1}` : `${t('ui.fassung')} ${i - 2}`),
    el('b', null, k ? `${t('form.' + k.form)} · ${t('el.' + k.element)} · ${t('huelle.' + k.huelle)}` : t('ui.leer'))));
  box.append(tb);
  const v = vorlageFuer(h, b);
  box.append(el('p', 'hint', v ? t('ui.vorlage_info') : t(b.klasse === h.klasse ? 'ui.vorlage_pfade' : 'ui.vorlage_klasse')));
  const knoepfe = [];
  if (v) knoepfe.push(button(t('ui.vorlage_setzen'), () => { h.vorlage = v; log('build', { aktion: 'vorlage' }); ctx.api.persist(); rerender(); }, { cls: 'primary' }));
  if (h.vorlage) knoepfe.push(button(t('ui.vorlage_weg'), () => { delete h.vorlage; ctx.api.persist(); rerender(); }));
  if (knoepfe.length) box.append(row(...knoepfe));
}

export function initServices() {
  $('service-close').addEventListener('click', closeService);
}
