// Eingabe: Touch, Tastatur und Maus → Befehle an die Simulation.
// Die Eingabe rechnet nur Richtungen und Zielpunkte. Treffer und Zielhilfe rechnet die Simulation.

import { FP } from '../sim/fixed.js';

const STICK_R = 60;        // Ausschlag des Sticks in CSS-Pixel
const DEAD = 8;            // tote Zone
const AIM_MIN = 18;        // ab hier gilt Ziehen als Zielen
const AIM_MAX = 110;       // voller Ausschlag beim Zielen auf einen Punkt

/** Zeiger festhalten. Schlägt bei manchen Browsern fehl, dann ohne Festhalten weiter. */
function capture(el, id) {
  try { el.setPointerCapture(id); } catch { /* ohne Festhalten */ }
}

export function createInput({ renderer, getPlayer, onPause }) {
  const ability = (slot) => getPlayer()?.abs?.[slot] || null;
  const queue = [];
  let lastMove = '0,0';
  let stickVec = null;     // [dx, dy] in CSS-Pixel
  let attackTouch = false;
  let attackMouse = false;
  let lastAttack = false;
  const keys = new Set();
  let mouse = null;        // [x, y] in CSS-Pixel
  let aiming = null;       // { slot, kind, drag:[dx,dy], out:boolean }

  // ---- Stick ----
  const zone = document.getElementById('stick-zone');
  const base = document.getElementById('stick-base');
  const knob = document.getElementById('stick-knob');
  let stickId = null;
  let origin = null;
  zone.addEventListener('pointerdown', (ev) => {
    if (stickId !== null) return;
    stickId = ev.pointerId;
    capture(zone, ev.pointerId);
    origin = [ev.clientX, ev.clientY];
    stickVec = [0, 0];
    base.style.left = origin[0] + 'px';
    base.style.top = origin[1] + 'px';
    base.hidden = false;
    knob.style.transform = 'translate(-50%,-50%)';
  });
  zone.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== stickId) return;
    let dx = ev.clientX - origin[0];
    let dy = ev.clientY - origin[1];
    const l = Math.hypot(dx, dy);
    if (l > STICK_R) { dx *= STICK_R / l; dy *= STICK_R / l; }
    stickVec = [dx, dy];
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  });
  const stickEnd = (ev) => {
    if (ev.pointerId !== stickId) return;
    stickId = null;
    stickVec = null;
    base.hidden = true;
  };
  zone.addEventListener('pointerup', stickEnd);
  zone.addEventListener('pointercancel', stickEnd);

  // ---- Angriff ----
  const atk = document.getElementById('btn-attack');
  atk.addEventListener('pointerdown', (ev) => { capture(atk, ev.pointerId); attackTouch = true; atk.classList.add('on'); });
  const atkEnd = () => { attackTouch = false; atk.classList.remove('on'); };
  atk.addEventListener('pointerup', atkEnd);
  atk.addEventListener('pointercancel', atkEnd);

  // ---- Ausweichen ----
  document.getElementById('btn-dodge').addEventListener('pointerdown', () => queue.push({ t: 'dodge' }));

  // ---- Bannen (halten) ----
  const bindBtn = document.getElementById('btn-bind');
  bindBtn.addEventListener('pointerdown', (ev) => { capture(bindBtn, ev.pointerId); queue.push({ t: 'bind', on: true }); });
  const bindEnd = () => queue.push({ t: 'bind', on: false });
  bindBtn.addEventListener('pointerup', bindEnd);
  bindBtn.addEventListener('pointercancel', bindEnd);

  // ---- Kristalle ----
  [0, 1, 2].forEach((slot) => {
    const btn = document.getElementById('btn-c' + slot);
    let id = null;
    let center = null;
    let downAt = 0;
    btn.addEventListener('pointerdown', (ev) => {
      const k = ability(slot);
      if (!k) return;
      downAt = ev.timeStamp;
      id = ev.pointerId;
      capture(btn, id);
      const r = btn.getBoundingClientRect();
      center = [r.left + r.width / 2, r.top + r.height / 2];
      aiming = { slot, kind: k.aim, drag: [0, 0], out: false };
      btn.classList.add('on');
    });
    btn.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== id || !aiming) return;
      aiming.drag = [ev.clientX - center[0], ev.clientY - center[1]];
      if (Math.hypot(...aiming.drag) > AIM_MIN) aiming.out = true;
    });
    const end = (ev, cancel) => {
      if (ev.pointerId !== id) return;
      id = null;
      btn.classList.remove('on');
      const a = aiming;
      aiming = null;
      if (!a || cancel) return;
      const dragLen = Math.hypot(...a.drag);
      if (a.out && dragLen <= AIM_MIN) return;          // zurück auf den Knopf: Abbruch
      const aim = a.out ? aimPoint(a) : null;           // kurz antippen: automatisch zielen
      queue.push({ t: 'crystal', slot, aim, hold: Math.min(30, Math.round((ev.timeStamp - downAt) / (1000 / 30))) });
    };
    btn.addEventListener('pointerup', (ev) => end(ev, false));
    btn.addEventListener('pointercancel', (ev) => end(ev, true));
  });

  function aimPoint(a) {
    const p = getPlayer();
    const k = ability(a.slot);
    if (!k) return [p.x, p.y];
    if (a.kind === 'self') return [p.x, p.y];
    const [wx, wy] = renderer.screenDirToWorld(a.drag[0], a.drag[1]);
    const share = a.kind === 'point' ? Math.min(1, Math.hypot(...a.drag) / AIM_MAX) : 1;
    return [Math.round(p.x + wx * k.range * share), Math.round(p.y + wy * k.range * share)];
  }

  // ---- Tastatur und Maus ----
  const canvas = document.getElementById('view');
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'escape') { onPause(); return; }
    if (ev.repeat) return;
    keys.add(k);
    if (k === ' ') { queue.push({ t: 'dodge' }); ev.preventDefault(); }
    if (k === 'g') queue.push({ t: 'bind', on: true });
    if (k === '1' || k === '2' || k === '3' || k === 'q' || k === 'e' || k === 'r') {
      const slot = { 1: 0, 2: 1, 3: 2, q: 0, e: 1, r: 2 }[k];
      const aim = mouse ? renderer.screenToWorld(mouse[0], mouse[1], getPlayer()) : null;
      queue.push({ t: 'crystal', slot, aim, hold: 30 });
    }
  });
  window.addEventListener('keyup', (ev) => {
    const k = ev.key.toLowerCase();
    keys.delete(k);
    if (k === 'g') queue.push({ t: 'bind', on: false });
  });
  window.addEventListener('blur', () => { keys.clear(); attackMouse = false; });
  canvas.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') mouse = [ev.clientX, ev.clientY]; });
  canvas.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse' && ev.button === 0) attackMouse = true; });
  window.addEventListener('pointerup', (ev) => { if (ev.pointerType === 'mouse') attackMouse = false; });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  /** Befehle für den nächsten Tick. */
  function collect() {
    let sx = 0;
    let sy = 0;
    let mag = 0;
    if (stickVec && Math.hypot(...stickVec) > DEAD) {
      [sx, sy] = stickVec;
      mag = Math.min(1, Math.hypot(sx, sy) / STICK_R);
    } else {
      if (keys.has('w') || keys.has('arrowup')) sy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) sy += 1;
      if (keys.has('a') || keys.has('arrowleft')) sx -= 1;
      if (keys.has('d') || keys.has('arrowright')) sx += 1;
      mag = sx || sy ? 1 : 0;
    }
    let dir = [0, 0];
    if (mag > 0) {
      const [wx, wy] = renderer.screenDirToWorld(sx, sy);
      dir = [Math.round(wx * FP * mag), Math.round(wy * FP * mag)];
    }
    const key = dir.join(',');
    if (key !== lastMove) { queue.push({ t: 'move', dir }); lastMove = key; }

    const atkOn = attackTouch || attackMouse;
    if (atkOn !== lastAttack) { queue.push({ t: 'attack', on: atkOn }); lastAttack = atkOn; }

    return queue.splice(0, queue.length);
  }

  /** Zielvorschau für die Darstellung. */
  function preview() {
    if (!aiming) return null;
    const k = ability(aiming.slot);
    if (!k) return null;
    if (aiming.kind === 'self') return { kind: 'self', range: k.kind === 'shield' ? 384 : k.range, el: k.el };
    if (!aiming.out) return null;
    return { kind: aiming.kind, aim: aimPoint(aiming), range: k.range, radius: k.radius || 0, el: k.el };
  }

  /** Nach einem Abstieg: offene Eingaben verwerfen. */
  function reset() { queue.length = 0; lastMove = ''; lastAttack = null; aiming = null; }

  return { collect, preview, reset, push: (c) => queue.push(c) };
}
