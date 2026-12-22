// Einstieg des Prototyps M2: Stadt, Abstieg mit festen Ticks, Ergebnis.

import { createRun, step, hashState, TICK_HZ, bindTarget, BIND_T } from './sim/index.js';
import { hashString } from './sim/rng.js';
import { abilityOf } from './gen/ability.js';
import { applyRun, newProfile, rest, refine, equip, REFINE_COST, COLLAPSE_SOUL } from './game/profile.js';
import K from './content/klingenwacht.json';
import { createRenderer, EL_CSS } from './render/iso.js';
import { createInput } from './input/input.js';
import { initLang, t } from './i18n/index.js';

const TICK_MS = 1000 / TICK_HZ;
const MAX_STEPS = 4;
const $ = (id) => document.getElementById(id);

initLang();
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));

const canvas = $('view');
const renderer = createRenderer(canvas);
window.addEventListener('resize', () => renderer.resize());

// Spielstand liegt im Prototyp nur im Speicher. Speichern kommt mit M3.
let profile = newProfile();
let runCount = 0;
let state = null;
let input = null;
let screen = 'town';     // town | run | result
const prev = new Map();
let paused = false;
let acc = 0;
let last = 0;

const player = () => state && state.ents.find((e) => e.id === state.playerId);

// ---- Texte zu Kristallen ----
function crystalName(ess) {
  const ab = abilityOf(ess);
  return t('crystal.name', { el: t('elc.' + ess.el), kind: t('kind.' + ab.kind) });
}

function crystalCard(ess, buttons) {
  const ab = abilityOf(ess);
  const div = document.createElement('div');
  div.className = 'card';
  div.style.setProperty('--c', EL_CSS[ess.el]);
  const mods = ess.traits.map((x) => t('trait.' + x)).join(', ');
  div.innerHTML = `<b></b><div class="mods"></div><div></div><div></div><div class="meta"></div><div class="meta"></div><div class="row"></div>`;
  const [b, m, s1, s2, f, w, row] = div.children;
  b.textContent = crystalName(ess);
  m.textContent = mods;
  s1.textContent = t('crystal.stats', { dmg: ab.dmg, cd: (ab.cd / TICK_HZ).toFixed(1) });
  s2.textContent = t('pas.' + ab.passive.type, { v: ab.passive.value });
  f.textContent = t('crystal.from', { form: t('form.' + ess.form), husk: t('husk.' + ess.husk), rank: ess.rank, rarity: t('rarity.' + ess.rarity) });
  w.textContent = t('crystal.weight', { a: ab.weight.active, p: ab.weight.passive });
  for (const [label, fn] of buttons) {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.addEventListener('click', fn);
    row.appendChild(btn);
  }
  return div;
}

/** Kristall-Satz und Kristallkasten. onEquip(slot, id|null) */
function renderCrystals(root, slots, box, onEquip) {
  root.innerHTML = '';
  const h1 = document.createElement('h2');
  h1.textContent = t('town.set');
  const set = document.createElement('div');
  set.className = 'cards';
  slots.forEach((ess, i) => {
    if (!ess) {
      const d = document.createElement('div');
      d.className = 'card emptyslot';
      d.textContent = `${i + 1}: ${t('town.empty')}`;
      set.appendChild(d);
    } else {
      const c = crystalCard(ess, [[t('town.remove'), () => onEquip(i, null)]]);
      c.querySelector('b').textContent = `${i + 1}: ${crystalName(ess)}`;
      set.appendChild(c);
    }
  });
  const h2 = document.createElement('h2');
  h2.textContent = t('town.box');
  const list = document.createElement('div');
  list.className = 'cards';
  if (box.length === 0) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = t('town.noBox');
    list.appendChild(p);
  }
  for (const ess of box) {
    list.appendChild(crystalCard(ess, [0, 1, 2].map((i) => [t('town.putIn', { n: i + 1 }), () => onEquip(i, ess.id)])));
  }
  root.append(h1, set, h2, list);
}

// ---- Stadt ----
function showTown() {
  screen = 'town';
  state = null;
  $('town').hidden = false;
  $('result').hidden = true;
  $('crystal-panel').hidden = true;
  setControls(false);
  renderTown();
}

function renderTown() {
  const P = profile;
  const st = $('town-stats');
  st.innerHTML = '';
  for (const s of [
    t('town.level', { n: P.level }), t('town.xp', { xp: P.xp, need: K.xp[P.level] }), t('town.soul', { v: P.soul, max: P.soulMax }),
    t('town.bind', { n: P.bindCrystals }), t('town.raw', { n: P.raw }), t('town.material', { n: P.material }),
  ]) {
    const d = document.createElement('div');
    d.textContent = s;
    st.appendChild(d);
  }
  $('town-warn').hidden = P.soul > COLLAPSE_SOUL;
  $('btn-refine').textContent = t('town.refine', { cost: REFINE_COST });
  $('btn-refine').disabled = P.raw < REFINE_COST;
  $('btn-rest').disabled = P.soul >= P.soulMax;
  renderCrystals($('town-crystals'), P.slots, P.box, (slot, id) => { equip(P, slot, id); renderTown(); });
}

$('btn-rest').addEventListener('click', () => { rest(profile); renderTown(); });
$('btn-refine').addEventListener('click', () => { refine(profile); renderTown(); });
$('btn-newchar').addEventListener('click', () => { profile = newProfile(); renderTown(); });
$('btn-tutorial').addEventListener('click', () => startRun('tutorial'));
$('btn-probe').addEventListener('click', () => startRun('probe'));

// ---- Abstieg ----
function startRun(rift) {
  runCount++;
  const stress = rift === 'stress';
  state = createRun({ seed: hashString(`m2:${rift}:${runCount}`), rift, profile: stress ? newProfile() : profile });
  screen = 'run';
  prev.clear();
  input.reset();
  perf.reset();
  clearTimeout(tutTimer);
  $('btn-crystals').hidden = true;
  $('crystal-panel').hidden = true;
  tutorialStep = rift === 'tutorial' ? 1 : 0;
  if (tutorialStep) toast(t('tut.1'), 6000);
  $('town').hidden = true;
  $('result').hidden = true;
  setControls(true);
}

function setControls(on) {
  for (const id of ['hud', 'buttons', 'stick-zone']) $(id).hidden = !on;
}

let tutorialStep = 0;
let tutTimer = 0;
function onEvents(events, now) {
  renderer.pushEvents(events, now);
  for (const ev of events) {
    if (ev.t === 'hurt' && navigator.vibrate) { try { navigator.vibrate(10); } catch { /* egal */ } }
    if (ev.t === 'levelUp') toast(t('event.levelUp', { n: ev.level }));
    if (ev.t === 'bound') {
      toast(t('event.bound', { name: crystalName(ev.ess) }));
      if (tutorialStep === 1) { tutorialStep = 2; tutTimer = setTimeout(() => toast(t('tut.2'), 6000), 1800); }
    }
    if (ev.t === 'shattered' && tutorialStep === 2) { tutorialStep = 3; toast(t('tut.3'), 6000); }
    if (ev.t === 'exhausted' && tutorialStep !== 1) {
      const p = player();
      toast(p && p.bindCrystals > 0 ? t('event.exhausted') : t('event.noBind'), 1500);
    }
    if (ev.t === 'wave') toast(t('event.wave'), 1200);
    if (ev.t === 'cleared') {
      $('btn-crystals').hidden = false;
      $('rest-help').textContent = state.rift === 'tutorial' ? t('rest.helpTutorial') : t('rest.help');
      toast(t('rest.title'), 2000);
    }
    if (ev.t === 'layer') { $('btn-crystals').hidden = true; toast(t('hud.layerN', { n: ev.layer }), 1500); prev.clear(); }
    if (ev.t === 'done') setTimeout(() => showResult(), 900);
  }
}

// ---- Ergebnis ----
function showResult() {
  if (!state || screen !== 'run') return;
  if (state.rift === 'stress') { startRun('stress'); return; }
  const sum = applyRun(profile, state);
  screen = 'result';
  setControls(false);
  $('crystal-panel').hidden = true;
  $('result-title').textContent = t('result.' + sum.reason);
  const body = $('result-body');
  body.innerHTML = '';
  const lines = [
    t('result.layer', { n: sum.layer }),
    t('result.loot', sum),
  ];
  if (sum.reason === 'collapse') lines.push(t('result.lost', { raw: sum.lostRaw, material: sum.lostMaterial, soul: COLLAPSE_SOUL }));
  if (sum.tear) lines.push(sum.tear.died ? t('result.died') : t('result.tear', { from: sum.tear.before.level, to: sum.tear.level }));
  for (const l of lines) {
    const p = document.createElement('p');
    p.textContent = l;
    body.appendChild(p);
  }
  $('result').hidden = false;
}
$('btn-result-ok').addEventListener('click', showTown);

// ---- Kristalle wechseln nach einer geschafften Ebene ----
function openCrystalPanel() {
  const p = player();
  if (!p || state.phase !== 'clear') return;
  $('crystal-panel').hidden = false;
  renderCrystals($('rest-crystals'), p.slots, p.box, (slot, id) => {
    input.push({ t: 'equip', slot, id });
    setTimeout(openCrystalPanel, 80);   // nach dem nächsten Tick neu zeichnen
  });
}
$('btn-crystals').addEventListener('click', openCrystalPanel);
$('btn-crystals-close').addEventListener('click', () => { $('crystal-panel').hidden = true; });

let toastTimer = 0;
function toast(text, ms = 2200) {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

// ---- Messung der Bildrate ----
const perf = {
  frames: [], sim: 0, draw: 0, lowSince: 0, scaleStep: 0,
  reset() { this.frames = []; this.lowSince = 0; },
  add(ms) { this.frames.push(ms); if (this.frames.length > 300) this.frames.shift(); },
  stats() {
    const f = this.frames;
    if (f.length < 10) return null;
    const avg = f.reduce((a, b) => a + b, 0) / f.length;
    const sorted = [...f].sort((a, b) => a - b);
    return { fps: 1000 / avg, avgMs: avg, p95Ms: sorted[Math.floor(sorted.length * 0.95)] };
  },
};
const SCALE_STEPS = [1, 0.8, 0.65];
let lastFpsUpdate = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (!last) last = now;
  const dt = Math.min(250, now - last);
  last = now;
  if (screen !== 'run') { if (state) render(now, 1); return; }
  const blocked = paused || !$('crystal-panel').hidden;
  if (blocked) { render(now, 1); return; }
  perf.add(dt);

  acc += dt;
  let steps = 0;
  const t0 = performance.now();
  while (acc >= TICK_MS && steps < MAX_STEPS) {
    for (const e of state.ents) prev.set(e.id, [e.x, e.y]);
    const cmds = input.collect().map((c) => ({ ...c, tick: state.tick, actor: 0 }));
    const { events } = step(state, cmds);
    onEvents(events, now);
    acc -= TICK_MS;
    steps++;
  }
  if (steps === MAX_STEPS) acc = 0;
  const t1 = performance.now();
  render(now, acc / TICK_MS);
  const t2 = performance.now();
  perf.sim = perf.sim * 0.95 + (t1 - t0) * 0.05;
  perf.draw = perf.draw * 0.95 + (t2 - t1) * 0.05;

  if (now - lastFpsUpdate > 500) {
    lastFpsUpdate = now;
    const s = perf.stats();
    if (s) {
      $('fps').textContent = t('hud.fps', { fps: Math.round(s.fps) });
      window.__perf = { ...s, simMs: perf.sim, drawMs: perf.draw, renderScale: SCALE_STEPS[perf.scaleStep], ents: state.ents.length };
      if (s.fps < 50) {
        if (!perf.lowSince) perf.lowSince = now;
        if (now - perf.lowSince > 3000 && perf.scaleStep < SCALE_STEPS.length - 1) {
          perf.scaleStep++;
          renderer.setRenderScale(SCALE_STEPS[perf.scaleStep]);
          perf.lowSince = 0;
          perf.frames = [];
        }
      } else perf.lowSince = 0;
    }
  }
}

function render(now, alpha) {
  const p = player();
  const bt = p && state.phase === 'fight' ? bindTarget(state, p) : null;
  renderer.draw(state, prev, alpha, input.preview(), now, bt);
  updateHud(p, bt);
}

const cdEls = [0, 1, 2].map((i) => $('btn-c' + i));
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
/** Stil nur schreiben, wenn er sich ändert. Spart Layout-Arbeit pro Bild. */
function setStyle(el, prop, v) {
  const k = el.id + prop;
  if (hudCache[k] !== v) { hudCache[k] = v; el.style.setProperty(prop, v); }
}
function setHidden(id, v) { const k = id + ':h'; if (hudCache[k] !== v) { hudCache[k] = v; $(id).hidden = v; } }
function updateHud(p, bt) {
  if (!p) return;
  setStyle($('hp-fill'), 'width', Math.round((200 * Math.max(0, p.hp)) / p.hpMax) / 2 + '%');
  setStyle($('soul-fill'), 'width', Math.round((200 * Math.max(0, p.soul)) / p.soulMax) / 2 + '%');
  setText('layer', t('hud.layerN', { n: state.layer }));
  setText('level', t('town.level', { n: p.level }));
  setText('bind-count', String(p.bindCrystals));
  cdEls.forEach((el, i) => {
    const ab = p.abs[i];
    const key = ab ? ab.kind + ab.el : '';
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      el.classList.toggle('empty', !ab);
      el.firstElementChild.className = 'ico' + (ab ? ' k-' + ab.kind : '');
      setStyle(el, '--c', ab ? EL_CSS[ab.el] : '#555');
      el.setAttribute('aria-label', ab ? crystalName(p.slots[i]) : t('btn.crystal', { n: i + 1 }));
    }
    setStyle(el, '--cd', p.cdMax[i] ? (Math.round((20 * p.cd[i]) / p.cdMax[i]) / 20).toString() : '0');
  });
  setStyle($('btn-dodge'), 'opacity', p.dodgeCd > 0 ? '0.45' : '1');
  setHidden('btn-bind', !(state.phase === 'fight' && (p.bind || bt)));
  setStyle($('bind-ring'), '--k', p.bind ? String(p.bind.t / BIND_T) : '0');
}

function setPaused(v) {
  if (screen !== 'run') return;
  paused = v;
  $('pause-menu').hidden = !v;
  last = 0;
  acc = 0;
}

$('btn-pause').addEventListener('click', () => setPaused(!paused));
$('btn-resume').addEventListener('click', () => setPaused(false));
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });

function route() {
  if (/^#\/?stress$/.test(location.hash)) startRun('stress');
  else showTown();
}
window.addEventListener('hashchange', route);

input = createInput({ renderer, getPlayer: player, onPause: () => setPaused(!paused) });
route();
requestAnimationFrame(frame);

// Für Tests und Messungen (Playwright).
window.__sr = { get state() { return state; }, get profile() { return profile; }, hashState, startRun };
