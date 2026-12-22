// Ein Tick der Simulation (1/30 s).
// Deterministisch: kein Math.random, keine Uhrzeit, nur Ganzzahlen.
// step verändert den Zustand an Ort und Stelle (schneller als Kopieren)
// und liefert die Ereignisse dieses Ticks.

import { FP, div, len, norm } from './fixed.js';
import { next, range, chance } from './rng.js';
import R from '../content/risse.json' with { type: 'json' };
import { addEntity, separate, wallAt, getPlayer, roomAt } from './world.js';
import { hitCreature, hurtPlayer } from './combat.js';
import { updateCreature } from './creatures.js';
import { applyCommand, updatePlayer, gainXp, abilityHit, endEffects, weaponHit, chargeFromHit } from './player.js';
import { enterLayer, nextWave } from './state.js';

const WAVE_PAUSE = 45;           // 1,5 s bis zur nächsten Welle
const SOUL_TICK = 1800;          // 1 Minute
const CLEAR_HEAL = 50;           // Ebene geschafft gibt 50 % Leben zurück (Startwert)
const HAVEN_SOUL = 30;           // Rastpunkt füllt die Seele um 30 Punkte
const PORTAL_R = 128;

export function step(state, commands = []) {
  const events = [];
  const p = getPlayer(state);
  if (state.phase === 'done') { state.tick++; return { state, events }; }
  for (const c of commands) if (c.actor === 0) applyCommand(state, p, c, events);

  updatePlayer(state, p, events);
  wakeRoom(state, p, events);
  for (const e of state.ents) {
    if (e.kind === 'creature') updateCreature(state, e, p, events);
  }
  for (const e of state.ents) {
    if (e.kind === 'shot') updateShot(state, e, p, events);
    else if (e.kind === 'hazard') updateHazard(state, e, p, events);
  }
  separate(state);
  if (state.rift === 'stress') stressShots(state);

  for (const ev of events) if (ev.xp) gainXp(state, p, ev.xp, events);
  state.ents = state.ents.filter((e) => !e.dead && !(e.kind === 'creature' && e.ai === 'gone'));

  updateRift(state, p, events);
  state.tick++;
  return { state, events };
}

/** Wellen, Ausgänge, Seelenleiste und Ende des Abstiegs. */
function updateRift(state, p, events) {
  if (state.rift !== 'stress' && ++p.soulT >= SOUL_TICK) {
    p.soulT = 0;
    p.soul -= 1 + div(state.layer - 1, 5);
  }
  // Im Tutorial-Riss reißt die Seele nicht. Ein neuer Charakter darf dort nicht für immer sterben.
  if (state.rift === 'tutorial' && p.soul < 1) p.soul = 1;
  if (p.soul <= 0) { p.soul = 0; finish(state, p, 'soulTear', events); return; }
  if (p.hp <= 0) { p.hp = 0; finish(state, p, 'collapse', events); return; }

  if (!state.waves) { updateDungeon(state, p, events); return; }
  if (state.phase === 'fight') {
    const alive = state.ents.some((e) => e.kind === 'creature');
    if (alive) return;
    if (state.wave < state.waves.length - 1) {
      if (++state.waveT >= WAVE_PAUSE) { nextWave(state); events.push({ t: 'wave', n: state.wave }); }
      return;
    }
    state.phase = 'clear';
    state.canSwap = true;
    p.hp = Math.min(p.hpMax, p.hp + div(p.hpMax * CLEAR_HEAL, 100));
    p.bind = null;
    state.ents = state.ents.filter((e) => e.kind === 'player');
    addEntity(state, { kind: 'portal', to: 'anchor', x: p.start[0] - 2 * FP, y: p.start[1] + 2 * FP, r: PORTAL_R });
    if (state.rift === 'probe') {
      addEntity(state, { kind: 'portal', to: 'deeper', x: p.start[0] + 2 * FP, y: p.start[1] - 2 * FP, r: PORTAL_R });
    }
    events.push({ t: 'cleared', layer: state.layer });
    return;
  }
  if (state.phase === 'clear') {
    for (const e of state.ents) {
      if (e.kind !== 'portal' || len(e.x - p.x, e.y - p.y) > e.r + p.r) continue;
      if (e.to === 'anchor') finish(state, p, 'anchor', events);
      else { enterLayer(state, state.layer + 1); events.push({ t: 'layer', layer: state.layer }); }
      return;
    }
  }
}

/** Wesen in einem Raum greifen gemeinsam an, sobald die Person den Raum betritt. */
function wakeRoom(state, p, events) {
  if (state.waves || state.biome !== 'gilde') return;
  const room = roomAt(state.map, p.x, p.y);
  if (room < 0) return;
  let woke = false;
  for (const e of state.ents) {
    if (e.kind === 'creature' && e.ai === 'idle' && e.room === room) { e.ai = 'chase'; woke = true; }
  }
  if (woke) events.push({ t: 'ambush', room });
}

/** Gildenriss: Tore öffnen sich, wenn der Ausgangsraum leer ist. Nach einem Boss folgt der Rastpunkt. */
function updateDungeon(state, p, events) {
  if (state.phase === 'fight') {
    const guarded = state.ents.some((e) => e.kind === 'creature' && e.room === state.exitRoom);
    if (guarded) return;
    state.phase = 'clear';
    p.hp = Math.min(p.hpMax, p.hp + div(p.hpMax * CLEAR_HEAL, 100));
    for (const e of state.ents) if (e.kind === 'portal') e.open = true;
    // Tiefe Ebenen: kleine Chance auf einen Seelenanker.
    if (state.layer >= R.deepAnchor.from && !p.loot.anchor && chance(state.rng, R.deepAnchor.chance)) {
      p.loot.anchor = true;
      events.push({ t: 'anchor', x: p.x, y: p.y });
    }
    if (state.haven) {
      state.canSwap = true;
      p.soul = Math.min(p.soulMax, p.soul + HAVEN_SOUL);
      events.push({ t: 'haven', layer: state.layer });
    }
    events.push({ t: 'cleared', layer: state.layer });
    return;
  }
  if (state.phase === 'clear') {
    for (const e of state.ents) {
      if (e.kind !== 'portal' || !e.open || len(e.x - p.x, e.y - p.y) > e.r + p.r) continue;
      if (e.to === 'anchor') finish(state, p, 'anchor', events);
      else { enterLayer(state, state.layer + 1); events.push({ t: 'layer', layer: state.layer }); }
      return;
    }
  }
}

function finish(state, p, reason, events) {
  state.phase = 'done';
  state.result = { reason, layer: state.layer };
  p.bind = null;
  events.push({ t: 'done', reason });
}

function updateShot(state, s, p, events) {
  const nx = s.x + s.vx;
  const ny = s.y + s.vy;
  if (!s.pierceWalls && wallAt(state.map, nx, ny)) {
    if (s.bounce > 0) {
      s.bounce--;
      const bx = wallAt(state.map, nx, s.y);
      const by = wallAt(state.map, s.x, ny);
      if (bx) s.vx = -s.vx;
      if (by) s.vy = -s.vy;
      if (!bx && !by) { s.vx = -s.vx; s.vy = -s.vy; }
      s.hits = [];
      return;
    }
    endShot(state, s, p, events);
    return;
  }
  s.x = nx;
  s.y = ny;
  if (--s.life <= 0) { endShot(state, s, p, events); return; }
  if (s.team === 0) {
    for (const e of state.ents) {
      if (e.kind !== 'creature' || e.ai === 'gone' || s.hits.includes(e.id)) continue;
      if (len(e.x - s.x, e.y - s.y) > e.r + s.r) continue;
      if (s.wpn) { weaponHit(state, p, e, s.dmg, [p.x, p.y], events); chargeFromHit(p); }
      else abilityHit(state, p, e, s.dmg, s.el, s.mods, [s.x - s.vx * 4, s.y - s.vy * 4], p.x, p.y, events);
      if (s.pierce) s.hits.push(e.id);
      else { endShot(state, s, p, events); return; }
    }
  } else if (len(p.x - s.x, p.y - s.y) <= p.r + s.r && !p.dodge && !p.leap) {
    hurtPlayer(state, p, s.dmg, s.soul, s.el, events);
    s.dead = true;
  }
}

function endShot(state, s, p, events) {
  s.dead = true;
  if (s.team === 0) endEffects(state, p, s.mods, s.el, s.dmg, s.x, s.y, events);
}

function updateHazard(state, h, p, events) {
  if (--h.life <= 0) { h.dead = true; return; }
  if (h.life % 10 !== 0) return;
  if (h.team === 0) {
    for (const e of [...state.ents]) {
      if (e.kind === 'creature' && e.ai !== 'gone' && len(e.x - h.x, e.y - h.y) <= h.r + e.r) {
        hitCreature(state, e, { dmg: h.dmg, el: h.el, from: null, status: false }, events);
      }
    }
  } else if (len(p.x - h.x, p.y - h.y) <= h.r + p.r && !p.leap) {
    hurtPlayer(state, p, h.dmg, 0, h.el, events);
  }
}

/** Belastungsprobe: Wesen feuern laufend harmlose Geschosse (etwa 200 gleichzeitig). */
function stressShots(state) {
  const cs = state.ents.filter((e) => e.kind === 'creature' && e.ai !== 'gone');
  if (cs.length === 0) return;
  for (let i = 0; i < 4; i++) {
    const c = cs[next(state.rng) % cs.length];
    const [vx, vy] = norm(range(state.rng, -100, 100), range(state.rng, -100, 100));
    addEntity(state, {
      kind: 'shot', team: 1, el: c.el,
      x: c.x, y: c.y, vx: div(vx * 40, FP), vy: div(vy * 40, FP),
      r: 30, life: 50, dmg: 0, soul: 0, bounce: 0, pierce: false, pierceWalls: false, mods: {}, hits: [],
    });
  }
}
