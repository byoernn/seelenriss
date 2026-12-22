// Charakter und Welt: Anlegen, Namen, Talentpfade, Truhen, Gedenktafel.
// Reine Funktionen. Zufall kommt über einen Startwert von außen.

import CL from '../content/klassen.json' with { type: 'json' };
import { newStory } from './story.js';
import { createRng, range } from '../sim/rng.js';

export const MAX_CHARS = 6;
export const CLASSES = ['klingenwacht', 'splitterschuetze'];
export const MODES = ['normal', 'hardcore'];
export const LOOKS = { body: 3, skin: 5, hair: 6, cloak: 6 };

// Kleine Sperrliste grober Wörter (Deutsch und Englisch), Regel aus truegames-core, Kapitel 8.6.
const BLOCK = ['arsch', 'fick', 'fotze', 'hure', 'nazi', 'hitler', 'wichser', 'fuck', 'shit', 'cunt', 'bitch', 'nigg', 'whore', 'slut', 'rape'];

/** Prüft einen Namen. Liefert null oder einen Fehlercode. */
export function checkName(name) {
  const n = name.trim();
  if (n.length < 1 || n.length > 16) return 'length';
  if (!/^[\p{L}\p{N} .,'!?-]+$/u.test(n)) return 'chars';
  if (/https?:|www\.|\.\w{2,3}\b/i.test(n)) return 'chars';
  const flat = n.toLowerCase().replace(/[^a-zäöüß]/g, '');
  if (BLOCK.some((b) => flat.includes(b))) return 'blocked';
  return null;
}

/** 3 zufällige Pfade aus den 6 Pfaden der Klasse. */
export function rollPaths(cls, seed) {
  const rng = createRng(seed);
  const all = [...CL[cls].paths];
  const out = [];
  while (out.length < 3) out.push(all.splice(range(rng, 0, all.length - 1), 1)[0]);
  return out;
}

export function newWorld() {
  return {
    v: 1,
    bestiary: { seen: { form: {}, el: {}, trait: {}, husk: {} }, known: { form: {}, el: {}, trait: {}, husk: {} } },
    memorial: [],
    chests: { normal: { items: [], crystals: [], anchors: 0 }, hardcore: { items: [], crystals: [], anchors: 0 } },
    nextCharId: 1,
  };
}

/**
 * Legt einen Charakter an.
 * @param {{ name, cls, mode, look, paths, seed }} o
 */
export function createCharacter(world, o) {
  return {
    v: 2,
    id: world.nextCharId++,
    name: o.name.trim(),
    cls: o.cls,
    mode: o.mode,
    look: o.look,
    paths: o.paths,
    level: 1, xp: 0,
    soul: 100,
    gold: 0, raw: 0, material: 0,
    bindCrystals: [1, 0, 0, 0],      // erster Bannkristall von Kaja Wendt (Prolog)
    slots: [null, null, null, null, null],
    box: [],
    nextCrystalId: 1,
    items: [],
    equip: { weapon: null, head: null, body: null, hands: null, feet: null, amulet: null, ring1: null, ring2: null },
    nextItemId: 1,
    talents: [],                    // in Reihenfolge des Lernens: { path, step, choice }
    anchor: false,
    story: newStory(),
    deepest: { gilde: 0, wald: 0 },
    count: { bound: 0, shattered: 0, runs: 0 },
    seed: o.seed >>> 0,
    runs: 0,
  };
}

/** Anzahl freigeschalteter Fassungen: 1 mit Kapitel 1 (nach dem Tutorial), 2 nach dem ersten Riss-Boss. */
export function settingsUnlocked(ch) {
  return (ch.story.tutorial ? 1 : 0) + (ch.story.rifts.gilde.bosses.length > 0 ? 1 : 0);
}

/** Eintrag für die Gedenktafel. */
export function memorialEntry(ch, cause) {
  return { name: ch.name, cls: ch.cls, mode: ch.mode, level: ch.level, deepest: ch.deepest.gilde, deepWald: ch.deepest.wald, cause };
}
