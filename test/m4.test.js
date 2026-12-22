// Version 1 (M4): Waldriss, offene Karten, Verhalten im Wald, Story bis Kapitel 2, Seelenanker, PWA.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRun, step, hashState, defaultLoadout, FP } from '../src/sim/index.js';
import { createLayer, rankOf, sectionOf } from '../src/gen/rift.js';
import { createForest, checkForest } from '../src/gen/forest.js';
import { abilityOf } from '../src/gen/ability.js';
import { generateCreature } from '../src/gen/creature.js';
import { refreshCrystals } from '../src/sim/state.js';
import { newWorld, createCharacter, rollPaths, settingsUnlocked } from '../src/game/character.js';
import { applyRun } from '../src/game/run.js';
import { chapterOf, riftOpen, riftStarts, pendingScenes, seeScene, migrateChar } from '../src/game/story.js';
import R from '../src/content/risse.json' with { type: 'json' };

function newChar(w, mode = 'normal') {
  return createCharacter(w, { name: 'Mira', cls: 'klingenwacht', mode, look: { body: 0, skin: 0, hair: 0, cloak: 0 }, paths: rollPaths('klingenwacht', 1), seed: 1 });
}

test('Waldkarten: jede Lichtung erreichbar, gleicher Startwert ergibt dieselbe Karte', () => {
  for (let seed = 1; seed <= 30; seed++) {
    for (const layer of [1, 7, 12, 15]) {
      const L = createLayer(seed, 'wald', layer);
      assert.ok(checkForest(L.map), `seed ${seed} Ebene ${layer}`);
      assert.equal(L.biome, 'wald');
      assert.ok(L.map.rooms.length >= 6);
    }
  }
  assert.deepEqual(createForest(77).tiles, createForest(77).tiles);
});

test('Waldkarte ist offen: mehr Boden außerhalb der Lichtungen als im Gildenriss', () => {
  const m = createLayer(3, 'wald', 3).map;
  let open = 0;
  for (let i = 0; i < m.tiles.length; i++) if (m.tiles[i] === 0 && m.roomOf[i] < 0) open++;
  assert.ok(open > m.w * m.h * 0.15, 'offene Flächen ' + open);
});

test('Waldriss: Stufen 15 bis 39, Abschnitte, Bosse auf 5, 10, 15', () => {
  assert.equal(rankOf('wald', 1), 15);
  assert.equal(rankOf('wald', 15), 39);
  assert.equal(sectionOf('wald', 1), 'waldrand');
  assert.equal(sectionOf('wald', 6), 'dickicht');
  assert.equal(sectionOf('wald', 11), 'herz');
  for (const l of [5, 10, 15]) assert.equal(createLayer(9, 'wald', l).boss.id, R.wald.bosses[l].id);
  const L = createLayer(9, 'wald', 3);
  for (const g of L.groups) for (const c of g.list) assert.ok(['ranke', 'pelz', 'pilz', 'rinde'].includes(c.husk));
});

test('Verhalten: Lauerer versteckt, Rudel wacht gemeinsam auf, Streuner wandern', () => {
  // Ebene mit allen drei Verhaltensarten suchen
  let s = null;
  for (let seed = 1; seed < 60 && !s; seed++) {
    const L = createLayer(seed, 'wald', 4);
    const kinds = new Set(L.groups.map((g) => g.list[0].behave));
    if (kinds.has('lurk') && kinds.has('pack') && kinds.has('roam')) s = createRun({ seed, rift: 'wald', startLayer: 4, loadout: { ...defaultLoadout(), level: 20 } });
  }
  assert.ok(s, 'Ebene mit Rudel, Streuner und Lauerer');
  const lurk = s.ents.find((e) => e.behave === 'lurk');
  assert.equal(lurk.hidden, true);
  const roam = s.ents.find((e) => e.behave === 'roam');
  const x0 = roam.x;
  const y0 = roam.y;
  const p = s.ents.find((e) => e.kind === 'player');
  p.x = 2 * FP; p.y = 2 * FP;          // weit weg, niemand bemerkt die Person
  for (let i = 0; i < 120; i++) step(s, []);
  assert.ok(roam.x !== x0 || roam.y !== y0, 'Streuner bewegt sich');
  // Rudel: einer bemerkt die Person, alle jagen
  const pack = s.ents.filter((e) => e.behave === 'pack' && e.pack === s.ents.find((x) => x.behave === 'pack').pack);
  p.x = pack[0].x + 3 * FP; p.y = pack[0].y;
  const { events } = step(s, []);
  assert.ok(pack.every((e) => e.ai !== 'idle'), 'ganzes Rudel jagt');
  assert.ok(events.some((e) => e.t === 'howl'));
  // Lauerer: zeigt sich erst ganz nah
  p.x = lurk.x + 3 * FP; p.y = lurk.y;
  step(s, []);
  if (lurk.ai === 'idle') assert.equal(lurk.hidden, true);
  p.x = lurk.x + FP; p.y = lurk.y;
  const r2 = step(s, []);
  assert.equal(lurk.hidden, false);
  assert.ok(r2.events.some((e) => e.t === 'lurk'));
});

test('Waldriss ist deterministisch', () => {
  const run = () => {
    const s = createRun({ seed: 5, rift: 'wald', startLayer: 2, loadout: { ...defaultLoadout(), level: 18 } });
    for (let i = 0; i < 600; i++) step(s, [{ actor: 0, t: 'move', dir: [i % 200 < 100 ? 256 : -256, 64] }, { actor: 0, t: 'attack', on: i % 3 === 0 }]);
    return hashState(s);
  };
  assert.equal(run(), run());
});

test('Wald-Hüllen geben ihre passiven Boni', () => {
  const s = createRun({ seed: 1, rift: 'wald', loadout: { ...defaultLoadout(), level: 20 } });
  const p = s.ents.find((e) => e.kind === 'player');
  const base = p.hpMax;
  const ess = (husk, i) => ({ ...generateCreature(300 + i, { rank: 16, fixed: { husk, rarity: 'gewoehnlich' } }), id: i, polish: 0, fused: 0, core: null });
  p.slots = [ess('ranke', 1), ess('pelz', 2), ess('pilz', 3), ess('rinde', 4), null];
  refreshCrystals(p, 'wald');
  assert.ok(p.pas.leben > 0 && p.pas.kraft > 0 && p.pas.seele > 0 && p.pas.elementwehr > 0);
  assert.ok(p.hpMax > base, 'Ranke erhöht das Leben');
  assert.equal(abilityOf(p.slots[2]).passive.type, 'seele');
});

test('Story: Kapitel 1 öffnet den Waldriss, Kapitel 2 endet mit dem Erinnerungsfetzen', () => {
  const w = newWorld();
  const ch = newChar(w);
  assert.equal(chapterOf(ch), 0);
  assert.deepEqual(pendingScenes(ch).map((s) => s.id), ['prolog']);
  seeScene(ch, w, 'prolog');
  ch.story.tutorial = true;
  assert.equal(chapterOf(ch), 1);
  assert.equal(riftOpen(ch, 'wald'), false);
  assert.deepEqual(pendingScenes(ch).map((s) => s.id), ['gilde']);
  seeScene(ch, w, 'gilde');
  ch.story.rifts.gilde.bosses.push(5, 10, 15);
  ch.story.rifts.gilde.havens.push(5, 10, 15);
  assert.equal(chapterOf(ch), 2);
  assert.ok(riftOpen(ch, 'wald'));
  assert.deepEqual(riftStarts(ch, 'gilde'), [1, 6, 11]);
  assert.equal(settingsUnlocked(ch), 2);
  for (const sc of pendingScenes(ch)) {
    const got = seeScene(ch, w, sc.id);
    if (sc.id === 'kapitel2') assert.equal(got.anchor, 'carried', 'Story-Auftrag gibt einen Seelenanker');
  }
  assert.ok(ch.anchor);
  // Boss 15 im Wald über applyRun
  const s = createRun({ seed: 2, rift: 'wald', startLayer: 15, loadout: { ...defaultLoadout(), level: 38 } });
  s.bosses.push(15);
  s.phase = 'done';
  s.result = { reason: 'anchor', layer: 15 };
  applyRun(ch, w, s);
  assert.equal(chapterOf(ch), 3);
  assert.equal(ch.deepest.wald, 15);
  assert.deepEqual(pendingScenes(ch).map((x) => x.id), ['wald15']);
  const got = seeScene(ch, w, 'wald15');
  assert.equal(got.memory, 'tamas');
  assert.deepEqual(ch.story.memories, ['tamas']);
  assert.equal(pendingScenes(ch).length, 0);
  // Zweiter Anker aus einer Szene kommt in die Truhe, nicht doppelt an den Charakter
  ch.story.scenes = ch.story.scenes.filter((x) => x !== 'kapitel2');
  assert.equal(seeScene(ch, w, 'kapitel2').anchor, 'chest');
  assert.equal(w.chests.normal.anchors, 1);
});

test('Spielstand aus M3 wird übernommen', () => {
  const old = {
    v: 1, story: { tutorial: true, bosses: [5], havens: [5] }, deepest: { gilde: 7 },
  };
  const ch = migrateChar(old);
  assert.deepEqual(ch.story.rifts.gilde, { bosses: [5], havens: [5] });
  assert.deepEqual(ch.story.rifts.wald, { bosses: [], havens: [] });
  assert.deepEqual(ch.story.scenes, ['prolog']);
  assert.equal(ch.deepest.wald, 0);
  assert.equal(ch.story.bosses, undefined);
});

test('Tiefe Ebenen können einen Seelenanker geben', () => {
  let found = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const s = createRun({ seed, rift: 'gilde', startLayer: 11, loadout: { ...defaultLoadout(), level: 20 } });
    s.ents = s.ents.filter((e) => e.kind !== 'creature' || e.room !== s.exitRoom);
    const { events } = step(s, []);
    if (events.some((e) => e.t === 'anchor')) found++;
  }
  assert.ok(found > 0 && found < 20, 'etwa 3 % ' + found);
});

test('PWA: Manifest, Symbole und Service Worker', () => {
  const m = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
  assert.equal(m.orientation, 'landscape');
  for (const i of m.icons) assert.ok(existsSync('public/' + i.src), i.src);
  const html = readFileSync('public/index.html', 'utf8');
  assert.ok(html.includes('manifest.webmanifest'));
  const sw = readFileSync('tools/sw.template.js', 'utf8');
  assert.ok(sw.includes('__FILES__') && sw.includes('caches.match'));
});
