// Fortschritt für die TrueGames-App: localStorage['truegames.progress'], Format v1.
// Beschreibung: truegames-catalog, docs/progress.md. Die App liest die Datei nur, das Spiel ist die Quelle.

import { bestiaryPercent } from '../game/run.js';
import { resonanceOf } from '../gen/resonance.js';
import { chapterOf } from '../game/story.js';

const CLASS = { klingenwacht: { de: 'Klingenwacht', en: 'Bladeward' }, splitterschuetze: { de: 'Splitterschütze', en: 'Shardshot' } };

// Erfolge aus docs/spiel.md, Kapitel 12. Eine id darf sich nie ändern.
export const ACHIEVEMENTS = [
  ['riftmancer', 'Werde Riftmancer', 'Become a Riftmancer'],
  ['bann_1', 'Banne dein erstes Wesen', 'Bind your first creature'],
  ['bann_100', 'Banne 100 Wesen', 'Bind 100 creatures'],
  ['kristalle_5', 'Fülle alle 5 Kristall-Plätze', 'Fill all 5 crystal slots'],
  ['resonanz', 'Löse eine Vollklang-Resonanz aus', 'Trigger a full resonance'],
  ['gilde_15', 'Erreiche Ebene 15 im Gildenriss', 'Reach depth 15 in the guild rift'],
  ['wald_15', 'Erreiche Ebene 15 im Waldriss', 'Reach depth 15 in the forest rift'],
  ['boss_wald', 'Besiege den Boss im Herz des Waldes', 'Defeat the boss at the heart of the forest'],
  ['anker', 'Finde einen Seelenanker', 'Find a soul anchor'],
  ['bestiarium_50', 'Fülle das Bestiarium zu 50 %', 'Fill the bestiary to 50%'],
  ['hardcore_20', 'Erreiche Level 20 im Hardcore-Modus', 'Reach level 20 in hardcore mode'],
  ['kapitel_2', 'Schließe Kapitel 2 ab', 'Complete chapter 2'],
];

/** Erfüllte Erfolge aus dem Spielstand. Die Welt merkt sich den Zeitpunkt der Freischaltung. */
function reached(world, chars) {
  const bound = chars.reduce((a, c) => a + c.count.bound, 0) + (world.boundDead || 0);
  const out = new Set();
  if (chars.some((c) => c.story.tutorial)) out.add('riftmancer');
  if (bound >= 1) out.add('bann_1');
  if (bound >= 100) out.add('bann_100');
  if (chars.some((c) => c.slots.every(Boolean))) out.add('kristalle_5');
  if (chars.some((c) => c.deepest.gilde >= 15)) out.add('gilde_15');
  if (chars.some((c) => (c.deepest.wald || 0) >= 15) || (world.deepestWaldDead || 0) >= 15) out.add('wald_15');
  if (chars.some((c) => c.story.rifts.wald.bosses.includes(15))) out.add('boss_wald');
  if (chars.some((c) => chapterOf(c) >= 3)) out.add('kapitel_2');
  if (chars.some((c) => c.anchor) || world.chests.normal.anchors + world.chests.hardcore.anchors > 0) out.add('anker');
  if (bestiaryPercent(world) >= 50) out.add('bestiarium_50');
  if (chars.some((c) => c.mode === 'hardcore' && c.level >= 20)) out.add('hardcore_20');
  if (chars.some((c) => resonanceOf(c.slots, 'gilde').list.some((r) => r.id === 'vollklang'))) out.add('resonanz');
  return out;
}

/** Baut die Datei. now: Zeitpunkt als ISO-Text in UTC. Trägt neue Freischaltungen in world.unlocked ein. */
export function buildProgress(world, chars, now) {
  world.unlocked = world.unlocked || {};
  for (const id of reached(world, chars)) if (!world.unlocked[id]) world.unlocked[id] = now;
  const best = chars.reduce((a, c) => (!a || c.level > a.level ? c : a), null);
  const bound = chars.reduce((a, c) => a + c.count.bound, 0) + (world.boundDead || 0);
  const deep = Math.max(0, ...chars.map((c) => c.deepest.gilde), world.deepestDead || 0);
  const highest = Math.max(0, ...chars.map((c) => c.level));
  const data = {
    v: 1,
    updatedAt: now,
    achievements: ACHIEVEMENTS.map(([id, de, en]) => ({ id, title: { de, en }, unlockedAt: world.unlocked[id] || null })),
    stats: {
      tiefe_gilde: { label: { de: 'Tiefste Ebene Gildenriss', en: 'Deepest guild rift depth' }, value: deep },
      tiefe_wald: { label: { de: 'Tiefste Ebene Waldriss', en: 'Deepest forest rift depth' }, value: Math.max(0, ...chars.map((c) => c.deepest.wald || 0), world.deepestWaldDead || 0) },
      bestiarium: { label: { de: 'Bestiarium in %', en: 'Bestiary in %' }, value: bestiaryPercent(world) },
      gebannt: { label: { de: 'Gebannte Wesen', en: 'Creatures bound' }, value: bound },
      hoechstes_level: { label: { de: 'Höchstes Level', en: 'Highest level' }, value: highest },
    },
  };
  if (best) {
    data.xp = best.xp;
    data.level = best.level;
    // Texte höchstens 60 Zeichen. Namen haben höchstens 16.
    data.levelTitle = { de: `${CLASS[best.cls].de} ${best.name}`, en: `${CLASS[best.cls].en} ${best.name}` };
  }
  return data;
}

export function writeProgress(world, chars) {
  try {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    localStorage.setItem('truegames.progress', JSON.stringify(buildProgress(world, chars, now)));
  } catch { /* ohne Speicher */ }
}
