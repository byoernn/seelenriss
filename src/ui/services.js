// Dienste in der Stadt als Fenster über dem Bild. M3: Kristallschleiferei.
import W from '../content/wesen.json' with { type: 'json' };
import { ELEMENT_FARBE } from '../art/creatures.js';
import { log } from '../diag/log.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let ctx = null;

export function openService(name, game, api) {
  ctx = { name, game, api, sel: null };
  game.service = name;
  log('dienst', { name, roh: game.hero.roh });
  $('service').hidden = false;
  render();
}
export function closeService() {
  if (!ctx) return;
  const h = ctx.game.hero;
  log('dienst_zu', { roh: h.roh, bann: h.bannkristalle, kristalle: h.crystals.map((c) => c && c.art), fass: h.fassungen.map((c) => c && c.art), kasten: h.kasten.length });
  ctx.game.service = null; ctx.api.persist(); ctx = null;
  $('service').hidden = true;
}

function crystalLabel(a, t) {
  return `${t('art.' + a.art)} · ${t('el.' + a.element)}`;
}
function crystalInfo(a, t) {
  const eig = a.eigenschaften.map((e) => t('eig.' + e)).join(', ');
  return `${t('ui.schaden')} ${a.schaden} · ${(a.abklingen / 30).toFixed(1)} s${eig ? ' · ' + eig : ''} · ${t('pas.' + a.passiv.art)} +${a.passiv.wert}${a.passiv.art === 'regeneration' ? '' : ' %'}${a.kern ? ' · ' + t('ui.kern') : ''}`;
}

function render() {
  const { game, api: { t } } = ctx, h = game.hero, box = $('service-body');
  $('service-title').textContent = t('dienst.' + ctx.name);
  box.replaceChildren();
  // Vorrat
  const stock = el('p', 'stock', `${t('ui.roh')}: ${h.roh} · ${t('ui.bann1')}: ${h.bannkristalle} · ${t('ui.bann2')}: ${h.bannkristalle2 || 0}`);
  box.append(stock);
  const row = el('div', 'row');
  const refine = (grade, cost, minLevel) => {
    const b = el('button', null, `${t(grade === 1 ? 'ui.veredeln1' : 'ui.veredeln2')} (${cost} ${t('ui.roh')})`);
    b.disabled = h.roh < cost || h.level < minLevel;
    if (h.level < minLevel) b.title = t('ui.abLevel').replace('{n}', minLevel);
    b.addEventListener('click', () => { h.roh -= cost; if (grade === 1) h.bannkristalle++; else h.bannkristalle2 = (h.bannkristalle2 || 0) + 1; render(); });
    row.append(b);
  };
  refine(1, W.schleiferei.veredeln, 1);
  refine(2, W.schleiferei.veredeln * 3, 8);
  box.append(row);
  // Kristall-Satz: 3 aktive Plätze, 2 Fassungen, Kristallkasten
  box.append(el('p', 'label', t('ui.satz')));
  const slots = el('div', 'slots');
  const slot = (list, i, kind, locked) => {
    const a = list[i], b = el('button', 'slot' + (a ? ' full' : '') + (ctx.sel && ctx.sel.list === list && ctx.sel.i === i ? ' sel' : ''));
    b.style.setProperty('--col', a ? ELEMENT_FARBE[a.element][3] : '#3a3448');
    b.append(el('small', null, kind), el('span', null, locked ? t('ui.gesperrt') : a ? crystalLabel(a, t) : t('ui.leer')));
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
    const b = el('button', 'slot full' + (ctx.sel && ctx.sel.list === h.kasten && ctx.sel.i === i ? ' sel' : ''));
    b.style.setProperty('--col', ELEMENT_FARBE[a.element][3]);
    b.append(el('span', null, crystalLabel(a, t)));
    b.addEventListener('click', () => pick(h.kasten, i));
    kasten.append(b);
  });
  // freier Platz im Kasten zum Ablegen
  const drop = el('button', 'slot drop', t('ui.ablegen'));
  drop.addEventListener('click', () => pick(h.kasten, h.kasten.length));
  kasten.append(drop);
  box.append(kasten);
  // Auswahl
  if (ctx.sel) {
    const a = ctx.sel.list[ctx.sel.i];
    if (a) {
      box.append(el('p', 'info', crystalInfo(a, t)));
      const act = el('div', 'row');
      const dis = el('button', null, `${t('ui.aufloesen')} (+${W.schleiferei.aufloesen} ${t('ui.roh')})`);
      dis.addEventListener('click', () => { ctx.sel.list.splice(ctx.sel.i, 1, ...(ctx.sel.list === h.kasten ? [] : [null])); h.roh += W.schleiferei.aufloesen; ctx.sel = null; render(); });
      act.append(dis);
      box.append(act);
    }
  } else box.append(el('p', 'hint', t('ui.satz_hilfe')));
}

/** Erst einen Kristall wählen, dann einen Platz: tauscht beide. */
function pick(list, i) {
  const h = ctx.game.hero;
  if (!ctx.sel) { if (list[i]) ctx.sel = { list, i }; render(); return; }
  const from = ctx.sel; ctx.sel = null;
  if (from.list === list && from.i === i) { render(); return; }
  const a = from.list[from.i], b = list[i] ?? null;
  if (list === h.kasten && i >= list.length) { list.push(a); } else list[i] = a;
  if (from.list === h.kasten) { if (b) from.list[from.i] = b; else from.list.splice(from.i, 1); } else from.list[from.i] = b;
  render();
}

export function initServices() {
  $('service-close').addEventListener('click', closeService);
}
