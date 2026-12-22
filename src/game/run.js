// Abstieg vorbereiten und auswerten: Ausstattung bauen, Beute übernehmen,
// Zusammenbruch, Seelenreißen (normal und Hardcore), Bestiarium, Story.

import CL from '../content/klassen.json' with { type: 'json' };
import B from '../content/bausteine.json' with { type: 'json' };
import R from '../content/risse.json' with { type: 'json' };
import { talentStats } from './talents.js';
import { equipStats, materialize } from './equipment.js';
import { settingsUnlocked, memorialEntry } from './character.js';
import { riftStarts } from './story.js';

export const COLLAPSE_SOUL = 40;
export const SOUL_BASE = 100;
export const TEAR_SOUL = 50;

/** Werte aus Talenten und Ausrüstung zusammen. */
export function charStats(ch) {
  const out = { ...talentStats(ch) };
  for (const [k, v] of Object.entries(equipStats(ch))) out[k] = (out[k] || 0) + v;
  return out;
}

export function soulMax(ch) {
  return SOUL_BASE + (charStats(ch).soulMax || 0);
}

/** Ausstattung für die Simulation. */
export function buildLoadout(ch) {
  const stats = charStats(ch);
  return {
    cls: ch.cls, level: ch.level, xp: ch.xp, stats,
    slots: ch.slots.map((e) => (e ? { ...e, traits: [...e.traits] } : null)),
    settings: settingsUnlocked(ch),
    soul: ch.soul, soulMax: SOUL_BASE + (stats.soulMax || 0),
    bindCrystals: [...ch.bindCrystals],
    look: ch.look,
  };
}

/** Wo kann der Charakter den Gildenriss betreten? Ebene 1 und nach jedem freien Rastpunkt. */
export function guildStarts(ch) {
  return riftStarts(ch, 'gilde');
}

/** Herberge: Seele ganz auffüllen. */
export function rest(ch) {
  ch.soul = soulMax(ch);
}

/**
 * Übernimmt das Ergebnis eines Abstiegs.
 * @returns Zusammenfassung für den Ergebnis-Bildschirm. died = Charakter ist endgültig tot.
 */
export function applyRun(ch, world, state) {
  const p = state.ents.find((e) => e.id === state.playerId);
  const reason = state.result?.reason ?? 'anchor';
  const L = p.loot;
  const sum = {
    reason, rift: state.rift, layer: state.layer,
    raw: L.raw, material: L.material, gold: L.gold, bound: L.bound, shattered: L.shattered,
    essences: p.box.length, items: [], anchor: L.anchor, lostRaw: 0, lostMaterial: 0,
    levelBefore: ch.level, level: p.level, tear: null, died: false, bosses: [...state.bosses], mode: ch.mode,
  };
  ch.level = p.level;
  ch.xp = p.xp;
  ch.slots = p.slots;
  ch.box.push(...p.box);
  ch.nextCrystalId = Math.max(ch.nextCrystalId, p.nextCrystalId);
  ch.bindCrystals = p.bindCrystals;
  ch.soul = p.soul;
  ch.count.bound += L.bound;
  ch.count.shattered += L.shattered;
  ch.runs++;
  let raw = L.raw;
  let material = L.material;
  if (reason === 'collapse') {
    // Die Hälfte der Rohkristalle und des Materials bleibt im Riss.
    sum.lostRaw = raw - (raw >> 1);
    sum.lostMaterial = material - (material >> 1);
    raw >>= 1;
    material >>= 1;
    ch.soul -= COLLAPSE_SOUL;
  }
  ch.raw += raw;
  ch.material += material;
  ch.gold += L.gold;
  for (const drop of L.items) {
    const it = materialize(ch, drop);
    ch.items.push(it);
    sum.items.push(it);
  }
  if (L.anchor) {
    if (ch.anchor) world.chests[ch.mode].anchors++;
    else ch.anchor = true;
  }
  // Bestiarium gilt für das ganze Spiel.
  for (const book of ['seen', 'known']) {
    for (const k of Object.keys(L[book])) Object.assign(world.bestiary[book][k], L[book][k]);
  }
  // Story und Tiefe
  if (state.rift === 'tutorial' && reason === 'anchor') ch.story.tutorial = true;
  if (state.rift === 'gilde' || state.rift === 'wald') {
    ch.deepest[state.rift] = Math.max(ch.deepest[state.rift] || 0, state.layer);
    const rs = ch.story.rifts[state.rift];
    for (const b of state.bosses) {
      if (!rs.bosses.includes(b)) rs.bosses.push(b);
      if (!rs.havens.includes(b)) rs.havens.push(b);
    }
  }
  if (reason === 'soulTear' || ch.soul <= 0) {
    ch.soul = 0;
    sum.tear = soulTear(ch, world);
    sum.died = sum.tear.died;
  }
  return sum;
}

/**
 * Seelenreißen.
 * Normal: Seelenanker zerbricht, sonst nimmt der Riss die XP eines Aufstiegs (erst XP, dann Level).
 * Ohne Seelenkraft stirbt der Charakter für immer. Hardcore: sofort endgültiger Tod.
 */
export function soulTear(ch, world) {
  const before = { level: ch.level, xp: ch.xp };
  if (ch.mode === 'hardcore') return die(ch, world, before);
  if (ch.anchor) {
    ch.anchor = false;
    ch.soul = TEAR_SOUL;
    return { died: false, anchor: true, before, level: ch.level };
  }
  let loss = CL.xp[ch.level];
  while (loss > 0) {
    if (ch.xp >= loss) { ch.xp -= loss; loss = 0; break; }
    loss -= ch.xp;
    ch.xp = 0;
    if (ch.level === 1) return die(ch, world, before);
    ch.level--;
    ch.xp = CL.xp[ch.level];
  }
  ch.soul = TEAR_SOUL;
  return { died: false, anchor: false, before, level: ch.level };
}

function die(ch, world, before) {
  ch.dead = true;
  // Zahlen für den Fortschritt bleiben über den Tod hinaus.
  world.boundDead = (world.boundDead || 0) + ch.count.bound;
  world.deepestDead = Math.max(world.deepestDead || 0, ch.deepest.gilde);
  world.deepestWaldDead = Math.max(world.deepestWaldDead || 0, ch.deepest.wald || 0);
  world.memorial.push(memorialEntry(ch, 'soulTear'));
  return { died: true, before };
}

/** Anteil des Bestiariums in Prozent: Besiegen öffnet einen Eintrag, Bannen die Details. */
export function bestiaryPercent(world) {
  const all = { form: Object.keys(B.forms), el: Object.keys(B.elements), trait: B.traits, husk: Object.keys(B.husks) };
  let have = 0;
  let total = 0;
  for (const [k, list] of Object.entries(all)) {
    total += list.length * 2;
    for (const x of list) {
      if (world.bestiary.seen[k][x]) have++;
      if (world.bestiary.known[k][x]) have++;
    }
  }
  return Math.floor((have * 100) / total);
}

/** Truhe: Gegenstände, Kristalle und Seelenanker zwischen Charakter und Truhe seines Modus. */
export function toChest(ch, world, kind, id) {
  const chest = world.chests[ch.mode];
  if (kind === 'item') {
    const i = ch.items.findIndex((x) => x.id === id);
    if (i < 0) return false;
    chest.items.push(ch.items.splice(i, 1)[0]);
  } else {
    const i = ch.box.findIndex((x) => x.id === id);
    if (i < 0) return false;
    chest.crystals.push(ch.box.splice(i, 1)[0]);
  }
  return true;
}

export function fromChest(ch, world, kind, index) {
  const chest = world.chests[ch.mode];
  if (kind === 'item') {
    const it = chest.items.splice(index, 1)[0];
    if (!it) return false;
    it.id = ch.nextItemId++;
    ch.items.push(it);
  } else if (kind === 'crystal') {
    const c = chest.crystals.splice(index, 1)[0];
    if (!c) return false;
    c.id = ch.nextCrystalId++;
    ch.box.push(c);
  } else if (kind === 'anchor') {
    if (ch.anchor || chest.anchors < 1) return false;
    chest.anchors--;
    ch.anchor = true;
  }
  return true;
}
