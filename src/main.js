// Seelenriss, M1 Grafik-Probe: begehbare Stadt als Kachelkarte, freie Bewegung,
// Pixelgrafik in niedriger Auflösung, Ausgabe mit Röhren-Effekt.
import hollerfurtJson from './content/karten/hollerfurt.json';
import herbergeJson from './content/karten/herberge.json';
import { loadMap, move, doorAt, talkAt, doorExit, SPEED } from './world/world.js';
import { prepareScene, drawScene } from './render/scene.js';
import { createOutput } from './render/crt.js';
import { charFrames } from './art/chars.js';
import { createInput } from './input/input.js';
import { canvas } from './art/noise.js';
import { t, lang } from './i18n/index.js';

const $ = (id) => document.getElementById(id);
document.documentElement.lang = lang;
const MAPS = { hollerfurt: hollerfurtJson, herberge: herbergeJson };
const maps = {}, scenes = {};
const getMap = (n) => (maps[n] ||= loadMap(MAPS[n]));
const getScene = (n) => (scenes[n] ||= prepareScene(getMap(n)));

// Einstellungen (nur auf diesem Gerät)
const settings = { crt: 'leicht', fps: true, debug: location.hash.includes('debug') };
try { Object.assign(settings, JSON.parse(localStorage.getItem('seelenriss.einstellungen') || '{}')); } catch { /* ohne Speicher */ }
const saveSettings = () => { try { localStorage.setItem('seelenriss.einstellungen', JSON.stringify({ crt: settings.crt, fps: settings.fps })); } catch { /* ohne Speicher */ } };

// Bildgrößen: kleines Bild mit 270 Zeilen, Ausgabe in Geräte-Auflösung
const view = $('view');
const low = canvas(480, 270), lx = low.getContext('2d');
let LW = 480, LH = 270;
function resize() {
  const w = innerWidth, h = innerHeight;
  LH = 270; LW = Math.max(400, Math.min(640, Math.round(270 * w / h)));
  low.width = LW; low.height = LH;
  const dpr = Math.min(devicePixelRatio || 1, 1440 / h, 3);
  view.width = Math.round(w * dpr); view.height = Math.round(h * dpr);
}
addEventListener('resize', resize); resize();
const out = createOutput(view);

// Spielzustand
const player = { x: 0, y: 0, dir: 0, moving: false, frames: charFrames('held') };
const game = { map: 'hollerfurt', dialog: null, fade: null, time: 0, near: null };
Object.assign(player, getMap('hollerfurt').start);
const input = createInput($('stick-zone'), $('stick-base'), $('stick-knob'));

function openDialog(target) {
  const lines = t('talk.' + target.text);
  game.dialog = { lines: Array.isArray(lines) ? lines : [lines], i: 0, who: target.obj };
  if (target.obj.frames) {
    const dx = player.x - (target.obj.x + 8), dy = player.y - target.obj.y;
    target.obj.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
  }
}

function update(dt) {
  game.time += dt;
  for (const o of getMap(game.map).objects) if (o.type === 'person' && !game.dialog) o.dir = o.dir ?? 0;
  if (game.fade) {
    game.fade.t += dt;
    if (!game.fade.done && game.fade.t >= 0.25) {
      game.fade.done = true;
      const from = game.map;
      game.map = game.fade.to;
      const m = getMap(game.map);
      const pos = game.fade.pos || doorExit(m, from);
      player.x = pos.x; player.y = pos.y; player.dir = game.fade.dir;
    }
    if (game.fade.t >= 0.5) game.fade = null;
    input.take();
    player.moving = false;
    return;
  }
  const act = input.take();
  if (game.dialog) {
    player.moving = false;
    if (act) { game.dialog.i++; if (game.dialog.i >= game.dialog.lines.length) game.dialog = null; }
    return;
  }
  const { dx, dy } = input.poll();
  const map = getMap(game.map);
  player.moving = Math.hypot(dx, dy) > 0.15;
  if (player.moving) {
    if (Math.abs(dx) > Math.abs(dy) * 1.1) player.dir = dx < 0 ? 1 : 2; else player.dir = dy < 0 ? 3 : 0;
    move(map, player, dx * SPEED * dt, dy * SPEED * dt);
    const door = doorAt(map, player, dy);
    if (door) {
      const target = getMap(door.ziel);
      game.fade = { t: 0, to: door.ziel, dir: door.dir === 'up' ? 3 : 0, pos: door.dir === 'up' ? { ...target.start } : null };
    }
  }
  game.near = talkAt(map, player);
  if (act && game.near) openDialog(game.near);
}

// Textfenster im kleinen Bild
function wrap(text, width) {
  const words = text.split(' '), lines = [];
  let line = '';
  for (const w of words) { const n = line ? line + ' ' + w : w; if (lx.measureText(n).width > width && line) { lines.push(line); line = w; } else line = n; }
  if (line) lines.push(line);
  return lines;
}
function drawUi() {
  const d = game.dialog;
  lx.font = '9px sans-serif'; lx.textBaseline = 'top';
  if (!d && game.near) {
    const o = game.near.obj, cam = game.cam, bx = Math.round(o.x + (o.type === 'person' ? 8 : 0) - cam.x), by = Math.round(o.y - (o.type === 'person' ? 34 : 30) - cam.y + Math.sin(game.time * 4) * 1.5);
    lx.fillStyle = '#1e1622'; lx.fillRect(bx - 6, by - 5, 13, 10); lx.fillStyle = '#efe6d4'; lx.fillRect(bx - 5, by - 4, 11, 8);
    lx.fillStyle = '#1e1622'; lx.fillRect(bx - 3, by, 2, 2); lx.fillRect(bx, by, 2, 2); lx.fillRect(bx + 3, by, 2, 2); lx.fillRect(bx - 1, by + 5, 3, 2);
  }
  if (!d) return;
  const W = Math.min(LW - 24, 420), H = 50, x0 = Math.round((LW - W) / 2), y0 = LH - H - 8;
  lx.fillStyle = 'rgba(18,14,30,0.92)'; lx.fillRect(x0, y0, W, H);
  lx.fillStyle = '#c9b48a'; lx.fillRect(x0, y0, W, 1); lx.fillRect(x0, y0 + H - 1, W, 1); lx.fillRect(x0, y0, 1, H); lx.fillRect(x0 + W - 1, y0, 1, H);
  lx.fillStyle = '#5a4a3a'; lx.fillRect(x0 + 2, y0 + 2, W - 4, 1);
  let tx = x0 + 10;
  if (d.who.frames) {
    const fr = d.who.frames[0][0];
    lx.fillStyle = '#2a2238'; lx.fillRect(x0 + 6, y0 + 6, 36, 38);
    lx.imageSmoothingEnabled = false;
    lx.drawImage(fr.cv, 2, 0, 16, 18, x0 + 8, y0 + 7, 32, 36);
    tx = x0 + 50;
  }
  lx.fillStyle = '#efe6d4';
  wrap(d.lines[d.i], W - (tx - x0) - 10).slice(0, 3).forEach((l, i) => lx.fillText(l, tx, y0 + 8 + i * 12));
  if (Math.floor(game.time * 2) % 2) { lx.fillStyle = '#7cf0d8'; lx.fillRect(x0 + W - 12, y0 + H - 9, 5, 2); lx.fillRect(x0 + W - 11, y0 + H - 7, 3, 1); }
}

// Bedienelemente
const act = $('btn-act');
act.addEventListener('pointerdown', (e) => { e.preventDefault(); input.st.action = true; });
$('btn-gear').addEventListener('click', () => { $('settings').hidden = false; syncSettings(); });
$('btn-close').addEventListener('click', () => { $('settings').hidden = true; });
for (const b of document.querySelectorAll('[data-crt]')) b.addEventListener('click', () => { settings.crt = b.dataset.crt; saveSettings(); syncSettings(); });
$('opt-fps').addEventListener('change', (e) => { settings.fps = e.target.checked; saveSettings(); });
$('opt-debug').addEventListener('change', (e) => { settings.debug = e.target.checked; });
function syncSettings() {
  for (const b of document.querySelectorAll('[data-crt]')) b.setAttribute('aria-pressed', String(b.dataset.crt === settings.crt));
  $('opt-fps').checked = settings.fps; $('opt-debug').checked = settings.debug;
}
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);

// Schleife
let last = performance.now(), frames = 0, fpsT = 0, fps = 0, drawMs = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t0 = performance.now();
  update(dt);
  game.cam = drawScene(lx, getScene(game.map), player, game.time, LW, LH, { debug: settings.debug });
  drawUi();
  if (game.fade) { lx.fillStyle = `rgba(0,0,0,${1 - Math.abs(game.fade.t - 0.25) / 0.25})`; lx.fillRect(0, 0, LW, LH); }
  out.draw(low, settings.crt);
  drawMs = drawMs * 0.95 + (performance.now() - t0) * 0.05;
  const showAct = !!(game.dialog || game.near);
  if (act.hidden === showAct) act.hidden = !showAct;
  act.textContent = game.dialog ? t('ui.next') : t('ui.talk');
  frames++; fpsT += dt;
  if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; $('fps').textContent = settings.fps ? `${fps} fps · ${out.kind} · ${LW}×${LH} → ${view.width}×${view.height}` : ''; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Für Tests im Browser
window.__sr = { game, player, settings, getMap, get fps() { return fps; }, get drawMs() { return drawMs; } };

// Start ohne Netz
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  try { navigator.serviceWorker.register('sw.js'); } catch { /* ohne Service Worker */ }
}
