// Startzustand eines Abstiegs aus Startwert, Riss und Ausstattung des Charakters.
// Die Ausstattung (loadout) baut der Spielstand (src/game) aus Level, Talenten und Ausrüstung.

import CL from '../content/klassen.json' with { type: 'json' };
import { FP, div } from './fixed.js';
import { createRng, mix } from './rng.js';
import { createLayer, createStressLayer } from '../gen/rift.js';
import { abilityOf } from '../gen/ability.js';
import { resonanceOf } from '../gen/resonance.js';
import { addEntity, freeSpot, spotInRoom } from './world.js';
import { spawnCreature, spawnBoss } from './creatures.js';

export const PLAYER_R = 77;
export const SLOTS = 5;          // 3 aktive Plätze, 2 Fassungen
export const ACTIVE = 3;

/** Ausstattung für Tests und die Belastungsprobe. */
export function defaultLoadout(cls = 'klingenwacht') {
  return {
    cls, level: 1, xp: 0, stats: {},
    slots: [null, null, null, null, null], settings: 0,
    soul: 100, soulMax: 100,
    bindCrystals: [1, 0, 0, 0],
    look: { cloak: 0, skin: 0, hair: 0, body: 0 },
  };
}

export function hpMaxOf(cls, level, stats) {
  const C = CL[cls];
  return div((C.hp + C.hpPerLevel * (level - 1) + (stats.hp || 0)) * (100 + (stats.hpPct || 0)), 100);
}

/**
 * Erzeugt den Zustand eines Abstiegs.
 * @param {{ seed: number, rift?: string, loadout?: object, startLayer?: number, stress?: boolean }} opts
 */
export function createRun({ seed, rift = 'tutorial', loadout = defaultLoadout(), startLayer = 1, stress = false }) {
  if (stress) rift = 'stress';
  const L = JSON.parse(JSON.stringify(loadout));
  const state = {
    v: 3,
    tick: 0,
    seed,
    rift,
    biome: 'gilde',
    layer: startLayer,
    startLayer,
    phase: 'fight',          // fight | clear | done
    canSwap: false,
    result: null,
    rng: createRng(mix(seed, 2)),
    map: null,
    waves: null,
    wave: -1,
    waveT: 0,
    exitRoom: 0,
    boss: null,
    haven: false,
    last: false,
    bosses: [],
    nextId: 1,
    playerId: 0,
    ents: [],
  };
  const hpMax = hpMaxOf(L.cls, L.level, L.stats);
  const p = addEntity(state, {
    kind: 'player',
    cls: L.cls, look: L.look,
    x: 0, y: 0, r: PLAYER_R,
    level: L.level, xp: L.xp, base: L.stats,
    hp: hpMax, hpMax,
    soul: L.soul, soulMax: L.soulMax, soulT: 0,
    fx: FP, fy: 0,
    mx: 0, my: 0,
    atkHeld: false, atkCd: 0, atkAnim: 0,
    dodge: 0, dodgeCd: 0, ddx: 0, ddy: 0,
    slots: L.slots, settings: L.settings, abs: [], cd: [0, 0, 0], cdMax: [0, 0, 0],
    box: [], nextCrystalId: 1,
    pas: newPassives(), res: null, hpBase: hpMax,
    bindCrystals: L.bindCrystals, bindHeld: false, bind: null,
    leap: null, whirl: 0, pulses: null,
    shield: 0, shieldT: 0, shieldBurst: 0, shieldEl: 'body',
    pull: null,
    st: { burn: 0, burnDmg: 0, slow: 0, weak: 0 },
    loot: newLoot(),
    start: [0, 0],
  });
  state.playerId = p.id;
  refreshCrystals(p, state.biome);
  if (rift === 'stress') {
    p.hp = p.hpMax = 1000000;
    p.soul = p.soulMax = 1000000;
  }
  enterLayer(state, startLayer);
  return state;
}

export function newLoot() {
  return {
    raw: 0, material: 0, gold: 0, shattered: 0, bound: 0,
    essences: [], items: [], anchor: false,
    seen: { form: {}, el: {}, trait: {}, husk: {} },
    known: { form: {}, el: {}, trait: {}, husk: {} },
  };
}

/** Fähigkeiten, passive Boni und Resonanz aus den Kristall-Plätzen neu berechnen. */
export function refreshCrystals(p, biome) {
  p.abs = p.slots.slice(0, ACTIVE).map((e) => (e ? abilityOf(e) : null));
  p.res = resonanceOf(p.slots, biome);
  const pas = newPassives();
  // Alle 5 Plätze geben passive Boni. Fassungen verstärken nichts.
  for (const e of p.slots) {
    if (!e) continue;
    const a = abilityOf(e);
    pas[a.passive.type] += a.passive.value;
  }
  if (p.res.passivePct) for (const k of Object.keys(pas)) pas[k] = div(pas[k] * (100 + p.res.passivePct), 100);
  p.pas = pas;
  // Ranke: mehr Leben. Neues Maximum, der Unterschied kommt zum aktuellen Leben dazu.
  const hpMax = div(p.hpBase * (100 + pas.leben), 100);
  if (hpMax !== p.hpMax) {
    p.hp = Math.max(1, p.hp + hpMax - p.hpMax);
    p.hpMax = hpMax;
  }
}

/** Passive Boni aller Hüllen. Gildenriss: regen, tempo, ruestung, fokus. Waldriss: leben, kraft, seele, elementwehr. */
export function newPassives() {
  return { regen: 0, tempo: 0, ruestung: 0, fokus: 0, leben: 0, kraft: 0, seele: 0, elementwehr: 0 };
}

/** Baut eine Ebene auf und setzt die Person an den Start. */
export function enterLayer(state, layer) {
  const L = state.rift === 'stress' ? createStressLayer(state.seed) : createLayer(state.seed, state.rift, layer);
  state.layer = layer;
  state.map = L.map;
  state.waves = L.waves;
  state.wave = -1;
  state.waveT = 0;
  state.phase = 'fight';
  state.canSwap = false;
  state.exitRoom = L.map.exit;
  state.haven = L.haven;
  state.last = L.last;
  state.biome = L.biome;
  state.boss = null;
  const p = state.ents.find((e) => e.id === state.playerId);
  state.ents = [p];
  refreshCrystals(p, state.biome);
  const sr = L.map.rooms[L.map.start];
  p.x = sr.cx * FP + FP / 2;
  p.y = sr.cy * FP + FP / 2;
  p.start = [p.x, p.y];
  p.leap = null;
  p.bind = null;
  p.pull = null;
  p.pulses = null;
  if (L.waves) nextWave(state);
  if (L.groups) {
    for (const g of L.groups) {
      const room = L.map.rooms[g.room];
      for (const bs of g.list) {
        const [x, y] = spotInRoom(state, room);
        const e = spawnCreature(state, bs, x, y);
        e.room = g.room;
        // Heimatpunkt: Mitte der Lichtung. Streuner und Rudel wandern um diesen Punkt.
        e.hx = room.cx * FP + FP / 2;
        e.hy = room.cy * FP + FP / 2;
      }
    }
  }
  if (L.boss) {
    const room = L.map.rooms[L.boss.room];
    const b = spawnBoss(state, L.boss, room.cx * FP + FP / 2, room.cy * FP + FP / 2);
    state.boss = b.id;
  }
  if (L.groups) {
    // Tore im Ausgangsraum. Sie öffnen sich, wenn der Raum leer ist.
    const er = L.map.rooms[L.map.exit];
    addEntity(state, { kind: 'portal', to: 'anchor', x: (er.x + 1) * FP + FP / 2, y: (er.y + 1) * FP + FP / 2, r: 128, open: false });
    if (!L.last) addEntity(state, { kind: 'portal', to: 'deeper', x: (er.x + er.w - 2) * FP + FP / 2, y: (er.y + er.h - 2) * FP + FP / 2, r: 128, open: false });
  }
}

export function nextWave(state) {
  state.wave++;
  state.waveT = 0;
  const p = state.ents.find((e) => e.id === state.playerId);
  for (const bs of state.waves[state.wave]) {
    const [x, y] = freeSpot(state, p.x, p.y, 5);
    const e = spawnCreature(state, bs, x, y);
    e.room = 0;
    e.ai = 'chase';
    if (bs.hpPct !== 100) e.hp = div(e.hpMax * bs.hpPct, 100);
  }
}
