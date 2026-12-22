// Einstieg der Technik-Probe M1: Spielschleife mit festen Ticks und Interpolation.

import { createRun, step, hashState, TICK_HZ } from './sim/index.js';
import { hashString } from './sim/rng.js';
import { createRenderer } from './render/iso.js';
import { createInput } from './input/input.js';
import { initLang, t } from './i18n/index.js';

const TICK_MS = 1000 / TICK_HZ;
const MAX_STEPS = 4;

initLang();
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));

const canvas = document.getElementById('view');
const renderer = createRenderer(canvas);
window.addEventListener('resize', () => renderer.resize());

let state = null;
let input = null;
const prev = new Map();
let paused = false;
let acc = 0;
let last = 0;

function start() {
  const stress = /^#\/?stress$/.test(location.hash);
  state = createRun({ seed: hashString('m1-probe'), stress });
  prev.clear();
  document.getElementById('mode-normal').classList.toggle('on', !stress);
  document.getElementById('mode-stress').classList.toggle('on', stress);
  perf.reset();
}

const player = () => state.ents.find((e) => e.id === state.playerId);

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
const fpsEl = document.getElementById('fps');
let lastFpsUpdate = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (!last) last = now;
  const dt = Math.min(250, now - last);
  last = now;
  if (paused) { render(now, 1); return; }
  perf.add(dt);

  acc += dt;
  let steps = 0;
  const t0 = performance.now();
  while (acc >= TICK_MS && steps < MAX_STEPS) {
    for (const e of state.ents) prev.set(e.id, [e.x, e.y]);
    const cmds = input.collect().map((c) => ({ ...c, tick: state.tick, actor: 0 }));
    const { events } = step(state, cmds);
    renderer.pushEvents(events, now);
    for (const ev of events) {
      if (ev.t === 'hurt' && navigator.vibrate) { try { navigator.vibrate(10); } catch { /* egal */ } }
    }
    acc -= TICK_MS;
    steps++;
  }
  if (steps === MAX_STEPS) acc = 0; // zu langsam: Zeit verwerfen statt nachzuholen
  const t1 = performance.now();
  render(now, acc / TICK_MS);
  const t2 = performance.now();
  perf.sim = perf.sim * 0.95 + (t1 - t0) * 0.05;
  perf.draw = perf.draw * 0.95 + (t2 - t1) * 0.05;

  if (now - lastFpsUpdate > 500) {
    lastFpsUpdate = now;
    const s = perf.stats();
    if (s) {
      fpsEl.textContent = t('hud.fps', { fps: Math.round(s.fps) });
      window.__perf = { ...s, simMs: perf.sim, drawMs: perf.draw, renderScale: SCALE_STEPS[perf.scaleStep], ents: state.ents.length };
      // Auflösung stufenweise senken, wenn es 3 s lang ruckelt.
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
  renderer.draw(state, prev, alpha, input.preview(), now);
  updateHud();
}

const hpBar = document.getElementById('hp-fill');
const cdEls = [0, 1, 2].map((i) => document.getElementById('btn-c' + i));
function updateHud() {
  const p = player();
  hpBar.style.width = (100 * p.hp) / p.hpMax + '%';
  cdEls.forEach((el, i) => {
    const k = p.cdMax[i] ? p.cd[i] / p.cdMax[i] : 0;
    el.style.setProperty('--cd', String(k));
  });
  document.getElementById('btn-dodge').classList.toggle('cool', p.dodgeCd > 0);
}

function setPaused(v) {
  paused = v;
  document.getElementById('pause-menu').hidden = !v;
  last = 0;
  acc = 0;
}

document.getElementById('btn-pause').addEventListener('click', () => setPaused(!paused));
document.getElementById('btn-resume').addEventListener('click', () => setPaused(false));
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
window.addEventListener('hashchange', start);

input = createInput({ renderer, getPlayer: player, onPause: () => setPaused(!paused) });
start();
requestAnimationFrame(frame);

// Für Tests und Messungen (Playwright).
window.__sr = { get state() { return state; }, hashState };
