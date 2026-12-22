// Schaden, Elemente, Zustände, Erschöpfung, Zerschlagen.

import B from '../content/bausteine.json' with { type: 'json' };
import { FP, div, len, norm } from './fixed.js';
import { range } from './rng.js';
import { addEntity, move } from './world.js';

export const EXHAUST_T = 120;      // Bannfenster 4 s
const STATUS_T = { burn: 90, slow: 60, weak: 90 };

/** Faktor in Prozent: stark +50 %, schwach −50 %. */
export function elementFactor(attackEl, targetEl) {
  if (!B.elements[attackEl] || !B.elements[targetEl]) return 100;
  if (B.elements[attackEl].strong === targetEl) return 150;
  if (B.elements[targetEl].strong === attackEl) return 50;
  return 100;
}

/**
 * Schaden an einem Wesen.
 * hit: { dmg, el, from:[x,y], mods?, status?: boolean }
 */
export function hitCreature(state, e, hit, events) {
  if (e.ai === 'gone') return 0;
  let dmg = div(hit.dmg * elementFactor(hit.el, e.el), 100);
  if (e.st.weak > 0) dmg = div(dmg * 125, 100);
  // Panzerer blocken von vorn 70 %.
  if (e.form === 'panzerer' && hit.from && e.ai !== 'exhausted') {
    const [dx, dy] = norm(hit.from[0] - e.x, hit.from[1] - e.y);
    if (dx * e.fx + dy * e.fy > div(FP * FP, 2)) dmg = div(dmg * 30, 100);
  }
  if (dmg < 1) dmg = 1;
  applyDamage(state, e, dmg, hit.el, events);
  if (hit.status !== false && e.ai !== 'gone') applyStatus(state, e, hit, events);
  return dmg;
}

function applyDamage(state, e, dmg, el, events) {
  e.hp -= dmg;
  events.push({ t: 'hit', id: e.id, dmg, el, x: e.x, y: e.y });
  const limit = div(e.hpMax, 4);
  if (e.ai === 'exhausted') {
    if (e.hp <= 0) shatter(state, e, events);
    return;
  }
  // Jedes Wesen geht durch die Erschöpfung: Ein großer Treffer lässt 1 Leben übrig.
  if (e.hp <= limit) {
    if (e.hp < 1) e.hp = 1;
    exhaust(state, e, events);
    return;
  }
  // Teilt sich bei halbem Leben einmal.
  if (e.traits.includes('teilt') && !e.small && e.hp * 2 <= e.hpMax) split(state, e, events);
}

function exhaust(state, e, events) {
  e.ai = 'exhausted';
  e.t = EXHAUST_T;
  e.tel = null;
  events.push({ t: 'exhausted', id: e.id, x: e.x, y: e.y });
  if (e.traits.includes('platzt')) {
    e.burstT = 15;
    e.tel = { type: 'circle', x: e.x, y: e.y, r: 384, soul: false };
  }
}

export function shatter(state, e, events) {
  e.hp = 0;
  e.ai = 'gone';
  e.t = 0;
  const raw = 1 + div(e.rank, 3) + (e.rarity === 'gewoehnlich' ? 0 : 1);
  const material = range(state.rng, 1, 2);
  const p = state.ents.find((x) => x.id === state.playerId);
  p.loot.raw += raw;
  p.loot.material += material;
  p.loot.shattered++;
  events.push({ t: 'shattered', id: e.id, x: e.x, y: e.y, raw, material, el: e.el, xp: xpFor(e) });
}

export function xpFor(e) {
  return 10 + 5 * e.rank + (e.rarity === 'alt' ? 20 : e.rarity === 'selten' ? 8 : 0);
}

function split(state, e, events) {
  e.small = true;
  e.r = div(e.r * 75, 100);
  const hp = e.hp;
  const clone = addEntity(state, { ...e, st: { ...e.st }, traits: [...e.traits], tel: null, hp, x: e.x + 40, y: e.y });
  clone.look = e.look + 1;
  move(state.map, clone, 60, 60);
  events.push({ t: 'split', id: e.id });
}

function applyStatus(state, e, hit, events) {
  const s = B.elements[hit.el]?.status;
  if (s === 'burn') { e.st.burn = STATUS_T.burn; e.st.burnDmg = Math.max(1, div(hit.dmg, 10)); }
  if (s === 'slow') e.st.slow = STATUS_T.slow;
  if (s === 'weak') e.st.weak = STATUS_T.weak;
  if (s === 'chain' && !hit.chained) {
    // Funke springt auf das nächste Wesen über, halber Schaden.
    let best = null;
    let bd = 3 * FP;
    for (const o of state.ents) {
      if (o === e || o.kind !== 'creature' || o.ai === 'gone') continue;
      const d = len(o.x - e.x, o.y - e.y);
      if (d < bd) { bd = d; best = o; }
    }
    if (best) {
      events.push({ t: 'chain', x1: e.x, y1: e.y, x2: best.x, y2: best.y });
      hitCreature(state, best, { dmg: div(hit.dmg, 2), el: hit.el, from: [e.x, e.y], chained: true }, events);
    }
  }
}

/** Zustände eines Wesens pro Tick. */
export function tickStatus(state, e, events) {
  const st = e.st;
  if (st.slow > 0) st.slow--;
  if (st.weak > 0) st.weak--;
  if (st.burn > 0) {
    st.burn--;
    if (st.burn % 10 === 0) applyDamage(state, e, st.burnDmg, 'glut', events);
  }
}

/** Schaden an der Person. soul: zusätzlicher Verlust an Seele. */
export function hurtPlayer(state, p, dmg, soul, el, events) {
  if (p.dodge > 0 || p.leap || state.phase !== 'fight') return 0;
  let d = div(dmg * (100 - Math.min(60, p.pas.ruestung)), 100);
  if (p.st.weak > 0) d = div(d * 125, 100);
  if (p.shield > 0) {
    const a = Math.min(p.shield, d);
    p.shield -= a;
    d -= a;
  }
  if (d < 0) d = 0;
  p.hp -= d;
  if (soul) p.soul -= soul;
  if (p.bind) { p.bind = null; events.push({ t: 'bindBroken' }); }
  const s = B.elements[el]?.status;
  if (s === 'burn') { p.st.burn = 60; p.st.burnDmg = 2; }
  if (s === 'slow') p.st.slow = 45;
  if (s === 'weak') p.st.weak = 60;
  events.push({ t: 'hurt', dmg: d, soul: soul || 0 });
  return d;
}
