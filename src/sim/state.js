// Startzustand eines Abstiegs aus Startwert, Riss und Spielstand.

import K from '../content/klingenwacht.json' with { type: 'json' };
import { FP, div } from './fixed.js';
import { createRng, mix } from './rng.js';
import { createLayer, createStressLayer } from '../gen/rift.js';
import { abilityOf } from '../gen/ability.js';
import { addEntity, freeSpot } from './world.js';
import { spawnCreature } from './creatures.js';

export const PLAYER_R = 77;

/** Spielstand für einen neuen Charakter (Prototyp: ohne Anlegen). */
export function newProfile() {
  return {
    v: 1,
    level: 1, xp: 0,
    soul: 100, soulMax: 100,
    bindCrystals: 1,          // erster Bannkristall von Kaja Wendt (Prolog)
    raw: 0, material: 0,
    slots: [null, null, null],
    box: [],
    nextCrystalId: 1,
  };
}

export function hpMaxFor(level) {
  return K.hp + K.hpPerLevel * (level - 1);
}

/**
 * Erzeugt den Zustand eines Abstiegs.
 * @param {{ seed: number, rift?: 'tutorial'|'probe'|'stress', profile?: object, stress?: boolean }} opts
 */
export function createRun({ seed, rift = 'tutorial', profile = newProfile(), stress = false }) {
  if (stress) rift = 'stress';
  const prof = JSON.parse(JSON.stringify(profile));
  const state = {
    v: 2,
    tick: 0,
    seed,
    rift,
    layer: 1,
    phase: 'fight',          // fight | clear | done
    result: null,
    rng: createRng(mix(seed, 2)),
    map: null,
    waves: [],
    wave: -1,
    waveT: 0,
    nextId: 1,
    playerId: 0,
    ents: [],
  };
  const hpMax = hpMaxFor(prof.level);
  const p = addEntity(state, {
    kind: 'player',
    x: 0, y: 0, r: PLAYER_R,
    level: prof.level, xp: prof.xp,
    hp: hpMax, hpMax,
    soul: prof.soul, soulMax: prof.soulMax, soulT: 0,
    fx: FP, fy: 0,
    mx: 0, my: 0,
    atkHeld: false, atkCd: 0, atkAnim: 0,
    dodge: 0, dodgeCd: 0, ddx: 0, ddy: 0,
    slots: prof.slots, abs: [], cd: [0, 0, 0], cdMax: [0, 0, 0],
    box: prof.box, nextCrystalId: prof.nextCrystalId,
    pas: { regen: 0, tempo: 0, ruestung: 0, fokus: 0 },
    bindCrystals: prof.bindCrystals, bindHeld: false, bind: null,
    leap: null, whirl: 0, pulses: null,
    shield: 0, shieldT: 0, shieldBurst: 0, shieldEl: 'body',
    pull: null,
    st: { burn: 0, burnDmg: 0, slow: 0, weak: 0 },
    loot: { raw: 0, material: 0, shattered: 0, bound: 0 },
    start: [0, 0],
  });
  state.playerId = p.id;
  refreshCrystals(p);
  if (rift === 'stress') {
    p.hp = p.hpMax = 1000000;
    p.soul = p.soulMax = 1000000;
  }
  enterLayer(state, 1);
  return state;
}

/** Fähigkeiten und passive Boni aus den aktiven Plätzen neu berechnen. */
export function refreshCrystals(p) {
  p.abs = p.slots.map((e) => (e ? abilityOf(e) : null));
  const pas = { regen: 0, tempo: 0, ruestung: 0, fokus: 0 };
  for (const a of p.abs) if (a) pas[a.passive.type] += a.passive.value;
  p.pas = pas;
}

/** Baut eine Ebene auf und setzt die Person in die Mitte. */
export function enterLayer(state, layer) {
  const L = state.rift === 'stress' ? createStressLayer(state.seed) : createLayer(state.seed, state.rift, layer);
  state.layer = layer;
  state.map = L.map;
  state.waves = L.waves;
  state.wave = -1;
  state.waveT = 0;
  state.phase = 'fight';
  const p = state.ents.find((e) => e.id === state.playerId);
  state.ents = [p];
  p.x = div(L.map.w, 2) * FP + FP / 2;
  p.y = div(L.map.h, 2) * FP + FP / 2;
  p.start = [p.x, p.y];
  p.leap = null;
  p.bind = null;
  p.pull = null;
  p.pulses = null;
  nextWave(state);
}

export function nextWave(state) {
  state.wave++;
  state.waveT = 0;
  const p = state.ents.find((e) => e.id === state.playerId);
  for (const bs of state.waves[state.wave]) {
    const [x, y] = freeSpot(state, p.x, p.y, 5);
    const e = spawnCreature(state, bs, x, y);
    if (bs.hpPct !== 100) e.hp = div(e.hpMax * bs.hpPct, 100);
  }
}
