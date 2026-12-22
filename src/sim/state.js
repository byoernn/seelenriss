// Startzustand eines Abstiegs. Für M1: ein Testraum.

import { FP, div } from './fixed.js';
import { createRng, mix, range } from './rng.js';
import { createTestRoom, isWall } from '../gen/testroom.js';

export const PLAYER = { r: 77, hp: 100, level: 5 };
export const CREATURE = { r: 90, hp: 140, rank: 1 };

/**
 * Erzeugt den Zustand eines Abstiegs.
 * @param {{ seed: number, stress?: boolean }} opts
 */
export function createRun({ seed, stress = false }) {
  const map = createTestRoom(mix(seed, 1), stress ? 30 : 22, stress ? 22 : 16);
  const state = {
    v: 1,
    tick: 0,
    seed,
    stress,
    rng: createRng(mix(seed, 2)),
    map,
    nextId: 1,
    playerId: 0,
    ents: [],
  };
  const cx = div(map.w, 2) * FP + FP / 2;
  const cy = div(map.h, 2) * FP + FP / 2;
  const p = addEntity(state, {
    kind: 'player',
    x: cx, y: cy, r: PLAYER.r,
    hp: PLAYER.hp, hpMax: PLAYER.hp, level: PLAYER.level,
    fx: FP, fy: 0,           // Blickrichtung, Länge FP
    mx: 0, my: 0,            // Laufrichtung aus der Eingabe
    atkHeld: false, atkCd: 0, atkAnim: 0,
    dodge: 0, dodgeCd: 0, ddx: 0, ddy: 0,
    cd: [0, 0, 0], cdMax: [0, 0, 0],
    leap: null, whirl: 0,
    start: [cx, cy],
  });
  state.playerId = p.id;
  if (stress) {
    p.hp = p.hpMax = 1000000;
  }
  const count = stress ? 40 : 1;
  for (let i = 0; i < count; i++) spawnCreature(state, p);
  return state;
}

export function addEntity(state, ent) {
  ent.id = state.nextId++;
  state.ents.push(ent);
  return ent;
}

/** Freier Bodenpunkt mit Mindestabstand zur Person. */
export function freeSpot(state, p, minTiles) {
  const { map } = state;
  for (let i = 0; i < 40; i++) {
    const tx = range(state.rng, 1, map.w - 2);
    const ty = range(state.rng, 1, map.h - 2);
    if (isWall(map, tx, ty)) continue;
    const x = tx * FP + FP / 2;
    const y = ty * FP + FP / 2;
    const dx = div(x - p.x, FP);
    const dy = div(y - p.y, FP);
    if (dx * dx + dy * dy >= minTiles * minTiles) return [x, y];
  }
  return [FP + FP / 2, FP + FP / 2];
}

export function spawnCreature(state, p, ent) {
  const [x, y] = freeSpot(state, p, 5);
  const look = mix(state.seed, state.nextId * 7919);
  const data = {
    kind: 'creature',
    x, y, r: CREATURE.r,
    hp: CREATURE.hp, hpMax: CREATURE.hp, rank: CREATURE.rank,
    el: 'frost', look,
    ai: 'idle', t: 0, tx: 0, ty: 0, hitDone: false,
    fx: FP, fy: 0,
  };
  if (ent) return Object.assign(ent, data);
  return addEntity(state, data);
}
