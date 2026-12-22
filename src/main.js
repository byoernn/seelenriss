// Einstieg von Seelenriss: Menüs, Abstieg mit festen Ticks, Speichern, Offline-Betrieb.

import { createRun, step, hashState, TICK_HZ, bindTarget, bindBlocked, defaultLoadout, ACTIVE } from './sim/index.js';
import { hashString } from './sim/rng.js';
import { BOSSES } from './gen/rift.js';
import { newWorld } from './game/character.js';
import { migrateChar } from './game/story.js';
import { applyRun, buildLoadout, COLLAPSE_SOUL } from './game/run.js';
import * as db from './save/db.js';
import { writeProgress } from './save/progress.js';
import { createRenderer, EL_CSS } from './render/iso.js';
import { createInput } from './input/input.js';
import { initLang, applyStatic, t } from './i18n/index.js';
import { createMenus, crystalName, crystalSet } from './ui/menus.js';
import { h } from './ui/dom.js';

const TICK_MS = 1000 / TICK_HZ;
const MAX_STEPS = 4;
const $ = (id) => document.getElementById(id);

initLang();
applyStatic();

const canvas = $('view');
const renderer = createRenderer(canvas);
window.addEventListener('resize', () => renderer.resize());

// ---- Spielstand ----
let world = newWorld();
let chars = [];
let current = null;
const runs = new Set();     // Charaktere mit gespeichertem Abstieg
let storageOk = false;

const settings = { vibrate: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem('sr.v1.settings') || '{}')); } catch { /* Standard */ }
function saveSettings() {
  try { localStorage.setItem('sr.v1.settings', JSON.stringify(settings)); } catch { /* ohne Speicher */ }
}
function lastId() {
  try { return Number(localStorage.getItem('sr.v1.last')) || 0; } catch { return 0; }
}

/** Speichert Charakter und Welt. Fehler zeigt das Spiel, es spielt aber weiter. */
async function save(ch = current) {
  writeProgress(world, chars);
  if (!storageOk) return;
  try {
    if (ch && !ch.dead) await db.saveCharacter(ch);
    await db.saveWorld(world);
  } catch {
    toast(t('save.failed'), 3000);
  }
}

let state = null;
let input = null;
let screen = 'menu';     // menu | run | result
const prev = new Map();
let paused = false;
let acc = 0;
let last = 0;

const player = () => state && state.ents.find((e) => e.id === state.playerId);

const menus = createMenus({
  get world() { return world; },
  get chars() { return chars; },
  get storageOk() { return storageOk; },
  settings,
  saveSettings,
  lastId,
  current: () => current,
  hasRun: (id) => runs.has(id),
  select: selectChar,
  save,
  async addChar(ch) { chars.push(ch); await save(ch); },
  async deleteChar(ch) {
    chars = chars.filter((c) => c !== ch);
    if (current === ch) current = null;
    runs.delete(ch.id);
    if (storageOk) { await db.deleteCharacter(ch.id); await db.clearRun(ch.id); }
    await save(null);
  },
  startRun,
  exportBackup: db.exportBackup,
  async importBackup(text) {
    await db.importBackup(text);
    await load();
    current = null;
    menus.title();
  },
});

async function load() {
  storageOk = await db.available();
  if (!storageOk) return;
  await db.persist();
  world = (await db.loadWorld()) || newWorld();
  chars = ((await db.loadCharacters()) || []).map(migrateChar);
  runs.clear();
  for (const c of chars) if (await db.loadRun(c.id)) runs.add(c.id);
}

/** Charakter wählen. Ein gespeicherter Abstieg geht am Anfang seiner Ebene weiter. */
async function selectChar(ch) {
  current = ch;
  try { localStorage.setItem('sr.v1.last', String(ch.id)); } catch { /* egal */ }
  if (storageOk && runs.has(ch.id)) {
    const saved = await db.loadRun(ch.id);
    if (saved) { resumeRun(saved); return; }
  }
  showTown();
}

// ---- Stadt ----
function showTown() {
  screen = 'menu';
  state = null;
  $('result').hidden = true;
  $('crystal-panel').hidden = true;
  setControls(false);
  if (current) menus.town();
  else menus.title();
}

// ---- Abstieg ----
let tutorialStep = 0;
let tutTimer = 0;

function beginRun() {
  screen = 'run';
  paused = false;
  prev.clear();
  input.reset();
  perf.reset();
  clearTimeout(tutTimer);
  $('btn-crystals').hidden = !state.canSwap;
  $('crystal-panel').hidden = true;
  $('pause-menu').hidden = true;
  $('result').hidden = true;
  menus.hide();
  setControls(true);
}

function startRun(rift, layer = 1) {
  const ch = current;
  const seed = hashString(`${ch.id}:${ch.seed}:${ch.runs}:${rift}:${layer}`);
  state = createRun({ seed, rift, loadout: buildLoadout(ch), startLayer: layer });
  beginRun();
  tutorialStep = rift === 'tutorial' ? 1 : 0;
  if (tutorialStep) toast(t('tut.1'), 6000);
  else toast(t('hud.layerN', { n: layer }), 1500);
  saveRunState();
}

function resumeRun(saved) {
  state = saved;
  beginRun();
  tutorialStep = 0;
  toast(t('run.resumed', { n: state.layer }), 2500);
}

function startStress() {
  current = null;
  state = createRun({ seed: hashString('m3:stress'), rift: 'stress', loadout: defaultLoadout() });
  beginRun();
}

/** Abstieg sichern, immer am Anfang einer Ebene. */
function saveRunState() {
  if (!storageOk || !current || !state || state.rift === 'stress') return;
  runs.add(current.id);
  db.saveRun(current.id, state).catch(() => toast(t('save.failed'), 3000));
}

function setControls(on) {
  for (const id of ['hud', 'buttons', 'stick-zone']) $(id).hidden = !on;
  if (!on) $('boss-bar').hidden = true;
}

function onEvents(events, now) {
  renderer.pushEvents(events, now);
  const p = player();
  for (const ev of events) {
    if (ev.t === 'hurt' && settings.vibrate && navigator.vibrate) { try { navigator.vibrate(10); } catch { /* egal */ } }
    if (ev.t === 'levelUp') toast(t('event.levelUp', { n: ev.level }));
    if (ev.t === 'bound') {
      toast(t('event.bound', { name: crystalName(ev.ess) }));
      if (tutorialStep === 1) { tutorialStep = 2; tutTimer = setTimeout(() => toast(t('tut.2'), 6000), 1800); }
    }
    if (ev.t === 'shattered' && tutorialStep === 2) { tutorialStep = 3; toast(t('tut.3'), 6000); }
    if (ev.t === 'exhausted' && tutorialStep !== 1 && p) {
      const e = state.ents.find((x) => x.id === ev.id);
      const ok = e && p.bindCrystals.some((n) => n > 0);
      toast(!ok ? t('event.noBind') : bindBlocked(state, p) === e ? t('event.noGrade') : t('event.exhausted'), 1500);
    }
    if (ev.t === 'wave') toast(t('event.wave'), 1200);
    if (ev.t === 'ambush') toast(t('event.ambush'), 1000);
    if (ev.t === 'howl') toast(t('event.howl'), 1200);
    if (ev.t === 'lurk') toast(t('event.lurk'), 1200);
    if (ev.t === 'summon') toast(t('event.summon'), 1200);
    if (ev.t === 'item') toast(t('event.item'), 1400);
    if (ev.t === 'anchor') toast(t('event.anchor'), 3000);
    if (ev.t === 'bossDown') toast(t('event.bossDown'), 2500);
    if (ev.t === 'cleared') {
      $('btn-crystals').hidden = !state.canSwap;
      $('rest-help').textContent = state.rift === 'tutorial' ? t('rest.helpTutorial') : state.haven ? t('rest.haven') : t('rest.help');
      toast(state.haven ? t('event.haven') : t('event.cleared'), 2500);
    }
    if (ev.t === 'layer') {
      $('btn-crystals').hidden = true;
      prev.clear();
      const b = BOSSES[state.rift]?.[ev.layer];
      toast(b ? t('event.bossLayer', { n: ev.layer, boss: t('boss.' + b.id) }) : t('hud.layerN', { n: ev.layer }), 2200);
      saveRunState();
    }
    if (ev.t === 'done') finishRun();
  }
}

// ---- Ergebnis ----
async function finishRun() {
  if (!state || screen !== 'run') return;
  if (state.rift === 'stress') { setTimeout(startStress, 500); return; }
  screen = 'result';
  const ch = current;
  const sum = applyRun(ch, world, state);
  // Erst speichern, dann zeigen. Ein Tod ist damit sicher geschrieben.
  runs.delete(ch.id);
  if (storageOk) {
    try {
      await db.clearRun(ch.id);
      if (sum.died) await db.deleteCharacter(ch.id);
    } catch { /* weiter */ }
  }
  if (sum.died) { chars = chars.filter((c) => c !== ch); current = null; }
  await save(sum.died ? null : ch);
  setTimeout(() => showResult(sum), 900);
}

function showResult(sum) {
  setControls(false);
  $('crystal-panel').hidden = true;
  $('result-title').textContent = t('result.' + sum.reason);
  const lines = [
    t('result.layer', { n: sum.layer }),
    t('result.loot', sum),
    t('result.gold', { n: sum.gold }),
  ];
  if (sum.essences) lines.push(t('result.essences', { n: sum.essences }));
  if (sum.items.length) lines.push(t('result.items', { n: sum.items.length }));
  if (sum.anchor) lines.push(t('result.anchor2'));
  if (sum.level > sum.levelBefore) lines.push(t('result.levelUp', { n: sum.level }));
  if (sum.reason === 'collapse') lines.push(t('result.lost', { raw: sum.lostRaw, material: sum.lostMaterial, soul: COLLAPSE_SOUL }));
  if (sum.tear) {
    if (sum.tear.died) lines.push(t(sum.mode === 'hardcore' ? 'result.diedHc' : 'result.died'));
    else if (sum.tear.anchor) lines.push(t('result.anchorBroke'));
    else lines.push(t('result.tear', { from: sum.tear.before.level, to: sum.tear.level }));
  }
  $('result-body').replaceChildren(...lines.map((l) => h('p', { text: l })));
  $('result').hidden = false;
}
$('btn-result-ok').addEventListener('click', () => {
  $('result').hidden = true;
  if (current) showTown();
  else { screen = 'menu'; state = null; menus.characters(); }
});

// ---- Kristalle wechseln nach einer geschafften Ebene ----
function openCrystalPanel() {
  const p = player();
  if (!p || !state.canSwap) return;
  $('crystal-panel').hidden = false;
  $('rest-crystals').replaceChildren(...crystalSet(p.slots, p.box, ACTIVE + p.settings, (slot, id) => {
    input.push({ t: 'equip', slot, id });
    setTimeout(openCrystalPanel, 80);   // nach dem nächsten Tick neu zeichnen
  }, state.biome));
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
  while (acc >= TICK_MS && steps < MAX_STEPS && screen === 'run') {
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
  if (!state) return;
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
const GR = ['I', 'II', 'III', 'IV'];
function updateHud(p, bt) {
  if (!p) return;
  setStyle($('hp-fill'), 'width', Math.round((200 * Math.max(0, p.hp)) / p.hpMax) / 2 + '%');
  setStyle($('soul-fill'), 'width', Math.round((200 * Math.max(0, p.soul)) / p.soulMax) / 2 + '%');
  setText('layer', t('hud.layerN', { n: state.layer }));
  setText('level', t('town.level', { n: p.level }));
  setText('bind-count', p.bindCrystals.map((n, i) => (n ? `${GR[i]}×${n}` : '')).filter(Boolean).join(' ') || '0');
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
  setStyle($('bind-ring'), '--k', p.bind ? String(p.bind.t / p.bind.T) : '0');
  const boss = state.boss ? state.ents.find((e) => e.id === state.boss && e.ai !== 'gone') : null;
  setHidden('boss-bar', !boss);
  if (boss) {
    setText('boss-name', t('boss.' + boss.bossId));
    setStyle($('boss-fill'), 'width', Math.round((200 * Math.max(0, boss.hp)) / boss.hpMax) / 2 + '%');
  }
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
$('btn-quit').addEventListener('click', () => {
  // Der Abstieg bleibt gespeichert und setzt am Anfang der Ebene fort.
  setPaused(false);
  $('pause-menu').hidden = true;
  setControls(false);
  const stress = state && state.rift === 'stress';
  screen = 'menu';
  state = null;
  if (stress) menus.title();
  else menus.characters();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });

function route() {
  if (/^#\/?stress$/.test(location.hash)) startStress();
  else if (screen !== 'run') { screen = 'menu'; state = null; setControls(false); menus.title(); }
}
window.addEventListener('hashchange', route);

input = createInput({ renderer, getPlayer: player, onPause: () => setPaused(!paused) });
setControls(false);
requestAnimationFrame(frame);
load().then(() => {
  writeProgress(world, chars);
  route();
  let seen = true;
  try { seen = !!localStorage.getItem('sr.v1.ageSeen'); localStorage.setItem('sr.v1.ageSeen', '1'); } catch { /* egal */ }
  if (!seen) toast(t('info.ageShort'), 6000);
});

// Start ohne Netz: Service Worker nur über https oder localhost, nicht in Vorschauen aus einer Datei.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  try { navigator.serviceWorker.register('sw.js').catch(() => { /* ohne Offline-Betrieb */ }); } catch { /* ohne Offline-Betrieb */ }
}

// Für Tests und Messungen (Playwright).
window.__sr = {
  get state() { return state; }, get current() { return current; }, get world() { return world; }, get chars() { return chars; },
  hashState, startRun, startStress, menus, get input() { return input; },
};
