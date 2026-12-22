// Seelenriss, M2 Prototyp: Stadt mit Personen, Prolog, Tutorial-Riss als Dungeon,
// Kampf mit Waffe und Kristallen, Bannen oder Zerschlagen, Seelenleiste.
import hollerfurtJson from './content/karten/hollerfurt.json';
import herbergeJson from './content/karten/herberge.json';
import { loadMap, move, doorAt, talkAt, doorExit, riftAt, SPEED } from './world/world.js';
import { prepareScene, drawScene } from './render/scene.js';
import { createOutput } from './render/crt.js';
import { charFrames } from './art/chars.js';
import { createInput } from './input/input.js';
import { canvas } from './art/noise.js';
import { text, wrap, measure } from './art/font.js';
import { ELEMENT_FARBE } from './art/creatures.js';
import { createRift } from './gen/rift.js';
import { createRun, createHero, step, roomClear, TICK } from './sim/combat.js';
import { actors, floorFx, heroDrawer, topFx, glows, hud } from './render/combat.js';
import { t, lang } from './i18n/index.js';

const $ = (id) => document.getElementById(id);
document.documentElement.lang = lang;
const MAPS = { hollerfurt: hollerfurtJson, herberge: herbergeJson };
const maps = {}, scenes = {};
const getMap = (n) => (maps[n] ||= loadMap(MAPS[n]));
const getScene = (n) => (scenes[n] ||= prepareScene(getMap(n)));

// Einstellungen (nur auf diesem Gerät)
const settings = { crt: 'leicht', fps: false, debug: location.hash.includes('debug') };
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

// Spielzustand (M2: ohne Speichern, jeder Start beginnt mit dem Prolog)
const heroFrames = charFrames('held');
const player = { x: 0, y: 0, dir: 0, moving: false, frames: heroFrames };
const game = {
  mode: 'welt', map: 'hollerfurt', dialog: null, fade: null, time: 0, near: null, cam: { x: 0, y: 0 },
  flags: { prolog: true, tutorial: false }, hero: createHero(), run: null, riftScene: null, hint: null, acc: 0, seen: new Set(),
};
Object.assign(player, getMap('hollerfurt').start);
const input = createInput($('stick-zone'), $('stick-base'), $('stick-knob'));
const kaja = getMap('hollerfurt').objects.find((o) => o.name === 'kaja');
const rissObj = getMap('hollerfurt').objects.find((o) => o.type === 'riss');

// ---------- Gespräche ----------
function say(key, who = null, then = null) {
  const lines = t(key);
  game.dialog = { lines: Array.isArray(lines) ? lines : [lines], i: 0, who, then };
}
function talkKey(target) {
  const n = target.text;
  if (n === 'kaja') return game.flags.tutorial ? 'talk.kaja_nach' : 'talk.kaja_prolog';
  return 'talk.' + n;
}
function openDialog(target) {
  if (target.obj.frames) {
    const dx = player.x - (target.obj.x + 8), dy = player.y - target.obj.y;
    target.obj.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
  }
  const key = talkKey(target);
  say(key, target.obj);
}

// Prolog: Ein Riss bricht auf dem Marktplatz auf. Kaja rettet die Person und gibt ihr den ersten Bannkristall.
rissObj.hidden = true;
game.fade = { t: 0.25, done: true, to: 'hollerfurt', dir: 0 };
setTimeout(() => say('story.prolog', null, () => { rissObj.hidden = false; game.shake = 0.6; say('story.prolog2', kaja, () => { game.flags.prolog = false; game.hint = { key: 'hint.riss', t: 6 }; }); }), 400);

// ---------- Riss ----------
function enterRift() {
  const tut = !game.flags.tutorial;
  const seed = tut ? 1337 : (Date.now() & 0x7fffffff);
  const { map, spawns } = createRift(seed, tut ? 'tutorial' : 'uebung', game.hero.level >= 3 ? 2 : 1);
  game.run = createRun(seed, map, game.hero, spawns);
  game.riftScene = prepareScene(map);
  game.mode = 'riss'; game.seen.clear();
  game.hint = tut ? { key: 'tut.start', t: 6 } : null;
}
function leaveRift(how) {
  const run = game.run;
  game.hero.roh += run.beute.roh;
  game.hero.hp = game.hero.hpMax;
  if (how === 'geschafft') game.hero.soul = 100;
  const wasTut = !game.flags.tutorial;
  if (how === 'geschafft' && wasTut) game.flags.tutorial = true;
  game.mode = 'welt'; game.map = 'hollerfurt'; game.run = null;
  player.x = rissObj.x; player.y = rissObj.y + 26; player.dir = 0;
  const key = how === 'zusammenbruch' ? 'story.zusammenbruch' : how === 'geschafft' ? (wasTut ? 'story.tutorial_ende' : 'story.uebung_ende') : 'story.raus';
  say(key, how === 'zusammenbruch' ? null : kaja);
}

// Tutorial-Hinweise nach Ereignissen
const TUT = { gesehen: 'tut.waffe', anlauf: 'tut.ausweichen', erschoepft: 'tut.bannen', gebannt: 'tut.kristall', zerschlagen: 'tut.zerschlagen' };
function onEvents(run) {
  for (const e of run.events) {
    if (!game.flags.tutorial && TUT[e.type] && !game.seen.has(e.type)) {
      game.seen.add(e.type);
      game.hint = { key: TUT[e.type], t: 6 };
    }
    if (e.type === 'gebannt') game.hint = { key: 'hint.gebannt', t: 4, vars: { art: t('art.' + e.art), el: t('el.' + e.element) } };
    if (e.type === 'level') game.hint = { key: 'hint.level', t: 3, vars: { level: e.level } };
  }
  run.events.length = 0;
}

// ---------- Eingabe im Riss ----------
const btn = { hit: false, dodge: false, cast: -1, bann: false };
function riftInput() {
  const k = input.keys;
  const { dx, dy } = input.poll();
  const cast = btn.cast >= 0 ? btn.cast : k.has('Digit1') || k.has('KeyU') ? 0 : k.has('Digit2') || k.has('KeyI') ? 1 : k.has('Digit3') || k.has('KeyO') ? 2 : -1;
  const r = {
    mx: dx, my: dy, hit: btn.hit || k.has('Space') || k.has('KeyJ'), dodge: btn.dodge || k.has('ShiftLeft') || k.has('KeyK'),
    cast, bann: btn.bannHeld || k.has('KeyF') || k.has('KeyE'),
  };
  btn.dodge = false; btn.cast = -1;
  return r;
}

// ---------- Update ----------
function updateWorld(dt) {
  if (game.fade) {
    game.fade.t += dt;
    if (!game.fade.done && game.fade.t >= 0.25) {
      game.fade.done = true;
      const from = game.map;
      if (game.fade.rift) enterRift();
      else {
        game.map = game.fade.to;
        const m = getMap(game.map);
        const pos = game.fade.pos || doorExit(m, from);
        player.x = pos.x; player.y = pos.y; player.dir = game.fade.dir;
      }
    }
    if (game.fade.t >= 0.5) game.fade = null;
    input.take(); player.moving = false;
    return;
  }
  const act = input.take();
  if (game.dialog) {
    player.moving = false;
    if (act) {
      game.dialog.i++;
      if (game.dialog.i >= game.dialog.lines.length) { const then = game.dialog.then; game.dialog = null; then?.(); }
    }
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
    const rift = riftAt(map, player);
    if (rift && !rift.obj.hidden && !game.flags.prolog) game.fade = { t: 0, rift: true };
  }
  game.near = talkAt(map, player);
  if (act && game.near) openDialog(game.near);
}

function updateRift(dt) {
  const run = game.run;
  if (game.fade) {
    game.fade.t += dt;
    if (!game.fade.done && game.fade.t >= 0.25) { game.fade.done = true; leaveRift(game.fade.how); }
    if (game.fade.t >= 0.5) game.fade = null;
    return;
  }
  input.take();
  game.acc += dt;
  while (game.acc >= 1 / TICK) {
    game.acc -= 1 / TICK;
    step(run, riftInput());
    btn.hit = false;
    onEvents(run);
    if (run.ende) break;
  }
  if (run.ende) { game.fade = { t: 0, how: run.ende }; return; }
  const p = run.p;
  // Ausgang am Start
  const ex = run.map.rifts[0];
  if (ex && p.x > ex.x && p.x < ex.x + ex.w && p.y - 6 < ex.y + ex.h && p.y > ex.y && p.moving) game.fade = { t: 0, how: 'raus' };
  // Rissherz
  const herz = run.map.objects.find((o) => o.type === 'herz');
  if (Math.hypot(herz.x - p.x, herz.y + 4 - p.y) < 22) {
    const core = run.map.dungeon.core.index;
    if (roomClear(run, core)) { run.ende = 'geschafft'; game.fade = { t: 0, how: 'geschafft' }; } else if (!game.hint || game.hint.key !== 'hint.herz') game.hint = { key: 'hint.herz', t: 2 };
  }
}

function update(dt) {
  game.time += dt;
  if (game.hint && (game.hint.t -= dt) <= 0) game.hint = null;
  if (game.shake) game.shake = Math.max(0, game.shake - dt);
  if (game.mode === 'riss') updateRift(dt); else updateWorld(dt);
}

// ---------- Zeichnen ----------
const FRAME = '#c9b48a';
function panel(x0, y0, W, H) {
  lx.fillStyle = 'rgba(18,14,30,0.92)'; lx.fillRect(x0, y0, W, H);
  lx.fillStyle = FRAME; lx.fillRect(x0, y0, W, 1); lx.fillRect(x0, y0 + H - 1, W, 1); lx.fillRect(x0, y0, 1, H); lx.fillRect(x0 + W - 1, y0, 1, H);
  lx.fillStyle = '#5a4a3a'; lx.fillRect(x0 + 2, y0 + 2, W - 4, 1);
}
function fill(s, vars) { return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : s; }

function drawUi() {
  const d = game.dialog;
  if (game.mode === 'riss' && game.run) hud(lx, game.run, { level: t('ui.level') });
  if (!d && game.near && game.mode === 'welt') {
    const o = game.near.obj, cam = game.cam, bx = Math.round(o.x + (o.type === 'person' ? 8 : 0) - cam.x), by = Math.round(o.y - (o.type === 'person' ? 34 : 30) - cam.y + Math.sin(game.time * 4) * 1.5);
    lx.fillStyle = '#1e1622'; lx.fillRect(bx - 6, by - 5, 13, 10); lx.fillStyle = '#efe6d4'; lx.fillRect(bx - 5, by - 4, 11, 8);
    lx.fillStyle = '#1e1622'; lx.fillRect(bx - 3, by, 2, 2); lx.fillRect(bx, by, 2, 2); lx.fillRect(bx + 3, by, 2, 2); lx.fillRect(bx - 1, by + 5, 3, 2);
  }
  if (game.hint && !d) {
    const s = fill(t(game.hint.key), game.hint.vars), lines = wrap(s, Math.min(LW - 60, 300));
    const w = Math.max(...lines.map(measure)) + 16, h = lines.length * 10 + 8, x0 = Math.round((LW - w) / 2), y0 = game.mode === 'riss' ? 8 : 12;
    panel(x0, y0, w, h);
    lines.forEach((l, i) => text(lx, l, x0 + 8, y0 + 5 + i * 10, '#efe6d4'));
  }
  if (!d) return;
  const W = Math.min(LW - 24, 420), H = 50, x0 = Math.round((LW - W) / 2), y0 = LH - H - 8;
  panel(x0, y0, W, H);
  let tx = x0 + 10;
  if (d.who?.frames) {
    const fr = d.who.frames[0][0];
    lx.fillStyle = '#2a2238'; lx.fillRect(x0 + 6, y0 + 6, 36, 38);
    lx.imageSmoothingEnabled = false;
    lx.drawImage(fr.cv, 2, 0, 16, 18, x0 + 8, y0 + 7, 32, 36);
    tx = x0 + 50;
  }
  wrap(d.lines[d.i], W - (tx - x0) - 12).slice(0, 4).forEach((l, i) => text(lx, l, tx, y0 + 6 + i * 10, '#efe6d4'));
  if (Math.floor(game.time * 2) % 2) { lx.fillStyle = '#7cf0d8'; lx.fillRect(x0 + W - 12, y0 + H - 9, 5, 2); lx.fillRect(x0 + W - 11, y0 + H - 7, 3, 1); }
}

function draw() {
  if (game.mode === 'riss' && game.run) {
    const run = game.run;
    game.cam = drawScene(lx, game.riftScene, run.p, game.time, LW, LH, {
      debug: settings.debug, actors: actors(run, game.time), floor: floorFx(run, game.time), drawPlayer: heroDrawer(run, heroFrames),
      fx: topFx(run, game.time), glows: glows(run),
    });
  } else {
    let sp = player;
    if (game.shake) sp = { ...player, x: player.x + Math.sin(game.time * 60) * 3 * game.shake };
    game.cam = drawScene(lx, getScene(game.map), player, game.time, LW, LH, { debug: settings.debug, camFor: sp });
  }
  drawUi();
  if (game.fade) { lx.fillStyle = `rgba(0,0,0,${1 - Math.abs(game.fade.t - 0.25) / 0.25})`; lx.fillRect(0, 0, LW, LH); }
}

// ---------- Bedienelemente ----------
const actBtn = $('btn-act'), combat = $('combat');
actBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); input.st.action = true; });
$('btn-hit').addEventListener('pointerdown', (e) => { e.preventDefault(); btn.hit = true; btn.hitHeld = true; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('btn-hit').addEventListener(ev, () => { btn.hitHeld = false; });
$('btn-dodge').addEventListener('pointerdown', (e) => { e.preventDefault(); btn.dodge = true; });
const bannBtn = $('btn-bann');
bannBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.bannHeld = true; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bannBtn.addEventListener(ev, () => { btn.bannHeld = false; });
const kBtns = [0, 1, 2].map((i) => { const b = $('btn-k' + i); b.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.cast = i; }); return b; });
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

function syncButtons() {
  const inRift = game.mode === 'riss' && game.run && !game.dialog;
  if (combat.hidden === !!inRift) combat.hidden = !inRift;
  const showAct = !inRift && !!(game.dialog || game.near);
  if (actBtn.hidden === showAct) actBtn.hidden = !showAct;
  actBtn.textContent = game.dialog ? t('ui.next') : t('ui.talk');
  if (!inRift) return;
  const run = game.run, p = run.p;
  // Gedrückt halten schlägt weiter
  if (btn.hitHeld && p.cdHit === 0) btn.hit = true;
  const canBann = run.mobs.some((m) => m.state === 'erschoepft' && Math.hypot(m.x - p.x, m.y - p.y) < 48) && game.hero.bannkristalle > 0;
  if (bannBtn.hidden === canBann) bannBtn.hidden = !canBann;
  kBtns.forEach((b, i) => {
    const a = game.hero.crystals[i];
    const cd = a ? p.cds[i] / a.abklingen : 1;
    b.style.setProperty('--cd', String(cd));
    const col = a ? ELEMENT_FARBE[a.element][3] : '#3a3448';
    if (b.dataset.col !== col) { b.dataset.col = col; b.style.setProperty('--col', col); b.textContent = a ? t('art.' + a.art).slice(0, 2) : ''; b.title = a ? `${t('art.' + a.art)} · ${t('el.' + a.element)}` : ''; }
  });
}

// ---------- Schleife ----------
let last = performance.now(), frames = 0, fpsT = 0, fps = 0, drawMs = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t0 = performance.now();
  update(dt);
  draw();
  out.draw(low, settings.crt);
  drawMs = drawMs * 0.95 + (performance.now() - t0) * 0.05;
  syncButtons();
  frames++; fpsT += dt;
  if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; $('fps').textContent = settings.fps ? `${fps} fps · ${out.kind} · ${LW}×${LH} → ${view.width}×${view.height}` : ''; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Pause, wenn das Spiel in den Hintergrund geht
document.addEventListener('visibilitychange', () => { last = performance.now(); game.acc = 0; });

// Für Tests im Browser
window.__sr = { game, player, settings, getMap, btn, enterRift, get fps() { return fps; }, get drawMs() { return drawMs; } };

// Start ohne Netz
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  try { navigator.serviceWorker.register('sw.js'); } catch { /* ohne Service Worker */ }
}
