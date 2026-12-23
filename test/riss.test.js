import test from 'node:test';
import assert from 'node:assert/strict';
import { createDungeon, checkDungeon } from '../src/gen/dungeon.js';
import { createRift } from '../src/gen/rift.js';
import { createCreature, abilityOf } from '../src/gen/creature.js';
import { createRun, step, weaponShare, elementFactor, roomClear } from '../src/sim/combat.js';
import { free } from '../src/world/world.js';

const idle = { mx: 0, my: 0, hit: false, dodge: false, cast: -1, bann: false };

test('Dungeon: alle Kammern verbunden, 200 Startwerte', () => {
  for (let s = 1; s <= 200; s++) {
    const d = createDungeon(s * 7919);
    assert.ok(d.rooms.length >= 4, `zu wenig Kammern bei ${s}`);
    assert.ok(checkDungeon(d), `nicht verbunden bei ${s}`);
  }
});

test('Riss: Start, Wesen und Rissherz stehen auf freiem Boden', () => {
  for (const [seed, art] of [[1337, 'tutorial'], [42, 'uebung'], [99, 'uebung'], [5, 'uebung']]) {
    const { map, spawns } = createRift(seed, art);
    assert.ok(free(map, map.start.x, map.start.y), 'Start frei');
    for (const s of spawns) assert.ok(free(map, s.x, s.y), `Wesen frei bei ${seed}`);
    assert.ok(spawns.length >= 4);
  }
});

test('Gleicher Startwert gibt das gleiche Wesen', () => {
  assert.deepEqual(createCreature(77, { stufe: 3 }), createCreature(77, { stufe: 3 }));
  const a = abilityOf(createCreature(5, { form: 'flatterer', element: 'frost', eigenschaft: 'teilt' }));
  assert.equal(a.art, 'schuss'); assert.equal(a.element, 'frost');
});

test('Waffenanteil und Elemente', () => {
  assert.equal(weaponShare(1, 1), 0.2);
  assert.equal(weaponShare(4, 1), 0.5);
  assert.equal(weaponShare(20, 1), 1);
  assert.equal(elementFactor('glut', 'moder'), 1.5);
  assert.equal(elementFactor('glut', 'frost'), 0.67);
  assert.equal(elementFactor('glut', 'funke'), 1);
});

function setup() {
  const { map, spawns } = createRift(1337, 'tutorial');
  const run = createRun(1337, map, newCharacter(1, 'T'), spawns);
  return run;
}

test('Erschöpfen, Bannen gibt eine Fähigkeit im Kristall', () => {
  const run = setup();
  const m = run.mobs[0];
  run.p.x = m.x; run.p.y = m.y + 14; // direkt davor
  let ticks = 0;
  while (m.state !== 'erschoepft' && ticks++ < 2000) { step(run, { ...idle, hit: true }); run.hero.hp = run.hero.hpMax; }
  assert.equal(m.state, 'erschoepft');
  for (let i = 0; i < 40; i++) step(run, { ...idle, bann: true });
  assert.equal(m.state, 'erschoepft', 'Halten lädt nur');
  step(run, idle); // Loslassen wirft
  assert.equal(m.state, 'weg');
  assert.ok(run.hero.crystals[0], 'Kristall belegt');
  assert.equal(run.hero.bannkristalle, 1);
});

test('Ein erschöpftes Wesen weiter schlagen zerschlägt es: Rohkristalle', () => {
  const run = setup();
  const m = run.mobs[0];
  run.p.x = m.x; run.p.y = m.y + 14;
  let n = 0;
  while (m.state !== 'weg' && n++ < 3000) { step(run, { ...idle, hit: true }); run.hero.hp = run.hero.hpMax; }
  assert.equal(m.state, 'weg');
  assert.ok(run.beute.roh >= 1);
  assert.ok(run.hero.xp > 0);
});

test('Zusammenbruch: Leben 0 → Seele −40, halbe Beute', () => {
  const run = setup();
  run.beute.roh = 5;
  const m = run.mobs[0];
  run.p.x = m.x; run.p.y = m.y + 10;
  run.hero.hp = 1;
  let n = 0;
  while (!run.ende && n++ < 3000) step(run, idle);
  assert.equal(run.ende, 'zusammenbruch');
  assert.equal(run.hero.soul, 60);
  assert.equal(run.beute.roh, 2);
});

test('Simulation ist deterministisch', () => {
  const play = () => {
    const run = setup();
    for (let i = 0; i < 900; i++) step(run, { mx: Math.sign(Math.sin(i / 40)), my: Math.sign(Math.cos(i / 55)), hit: i % 7 === 0, dodge: i % 90 === 0, cast: i % 50 === 0 ? 0 : -1, bann: i % 3 === 0 });
    return JSON.stringify([run.p.x, run.p.y, run.hero, run.mobs.map((m) => [m.x, m.y, m.hp, m.state])]);
  };
  assert.equal(play(), play());
});

test('Herz-Kammer ist erst frei, wenn ihre Wesen weg sind', () => {
  const run = setup();
  const core = run.map.dungeon.core.index;
  assert.equal(roomClear(run, core), false);
  for (const m of run.mobs) if (m.raum === core) m.state = 'weg';
  assert.equal(roomClear(run, core), true);
});

import { soulTear, newCharacter, migrate } from '../src/game/soul.js';
import { lernen as lernenT } from '../src/game/talents.js';
import { stufeFor, isBossLevel } from '../src/gen/rift.js';
import { flowField } from '../src/sim/combat.js';

test('Seelenreißen: Anker, dann Seelenkraft, Level bleibt; bei 0 Seelenkraft Tod; Hardcore sofort Tod', () => {
  const h = newCharacter(1, 'A'); h.xp = 1000; h.seelenkraft = 1000; h.level = 3; h.seelenanker = 1;
  assert.equal(soulTear(h), 'anker'); assert.equal(h.seelenanker, 0); assert.equal(h.soul, 50);
  assert.equal(soulTear(h), 'seelenkraft');
  assert.equal(h.seelenkraft, 1000 - Math.round(100 * 3 ** 1.5)); assert.equal(h.level, 3); assert.equal(h.xp, 1000);
  assert.equal(soulTear(h), 'tod'); assert.equal(h.seelenkraft, 0); assert.ok(h.tot);
  const z = newCharacter(2, 'B');
  assert.equal(soulTear(z), 'tod'); assert.ok(z.tot);
  const hc = newCharacter(3, 'C', 'hardcore'); hc.seelenanker = 1; hc.level = 9;
  assert.equal(soulTear(hc), 'tod');
});

test('Seelensplitter: binden, aus Rohkristallen, nur Splitter → Heller', async () => {
  const { binden, bindePreis, rohZuSplitter, wechseln, seeleGefaehrdet, G } = await import('../src/game/geld.js');
  const h = newCharacter(4, 'D'); h.level = 5; h.xp = 5000; h.seelenkraft = 2000; h.roh = 7;
  assert.equal(h.heller, G.startHeller);
  assert.ok(binden(h)); assert.equal(h.seelenkraft, 2000 - bindePreis(h)); assert.equal(h.splitter, 1); assert.equal(h.xp, 5000);
  assert.ok(rohZuSplitter(h)); assert.equal(h.roh, 2); assert.ok(!rohZuSplitter(h));
  assert.ok(wechseln(h)); assert.equal(h.heller, G.startHeller + G.hellerProSplitter); assert.equal(h.splitter, 1);
  h.seelenkraft = 100; assert.ok(seeleGefaehrdet(h)); h.seelenanker = 1; assert.ok(!seeleGefaehrdet(h));
  // Alter Spielstand: XP wird zur vorhandenen Seelenkraft
  const alt = { id: 9, name: 'E', modus: 'normal', klasse: 'klingenwacht', level: 4, xp: 900 };
  migrate(alt); assert.equal(alt.seelenkraft, 900); assert.equal(alt.splitter, 0);
});

test('Gildenriss: Stufe 1 bis 20, Boss auf Ebene 5, 10, 15', () => {
  assert.equal(stufeFor(1), 1); assert.equal(stufeFor(15), 20);
  assert.deepEqual([1, 5, 6, 10, 15].map(isBossLevel), [false, true, false, true, true]);
  for (const e of [1, 5, 9, 15]) {
    const { map, spawns, boss } = createRift(1000 + e, 'gilde', 1, e);
    assert.equal(boss, isBossLevel(e));
    if (boss) assert.ok(spawns.some((s) => s.c.boss));
    for (const s of spawns) assert.ok(free(map, s.x, s.y));
  }
});

test('Wegsuche: Jede Kammer hat einen Weg zum Start', () => {
  const { map } = createRift(4242, 'gilde', 1, 3);
  const f = flowField(map, map.start.x, map.start.y);
  for (const r of map.dungeon.rooms) assert.ok(f.dist[r.cy * map.w + r.cx] >= 0, 'Kammer erreichbar');
});

test('Splitterschütze: Bolzen treffen aus Abstand und erschöpfen ein Wesen', () => {
  const { map, spawns } = createRift(1337, 'tutorial');
  const run = createRun(1337, map, newCharacter(1, 'S', 'normal', { klasse: 'splitterschuetze' }), spawns);
  const m = run.mobs[0];
  run.p.x = m.x; run.p.y = m.y + 70; // Abstand, kein Nahkampf möglich
  let n = 0;
  while (m.state !== 'erschoepft' && m.state !== 'weg' && n++ < 3000) { step(run, { ...idle, hit: true }); run.hero.hp = run.hero.hpMax; }
  assert.ok(['erschoepft', 'weg'].includes(m.state), 'Bolzen haben getroffen');
});

test('Talente wirken im Kampf: Rüstung senkt den Schaden', () => {
  const play = (talente) => {
    const { map, spawns } = createRift(1337, 'tutorial');
    const h = newCharacter(1, 'T');
    h.pfade = ['bollwerk', 'jaeger', 'glutblut']; h.level = 10; h.xp = 9999;
    if (talente) for (let i = 0; i < 9; i++) lernenT(h, 'bollwerk');
    const run = createRun(1337, map, h, spawns);
    const m = run.mobs[0]; run.p.x = m.x; run.p.y = m.y + 10; m.state = 'jagt';
    let dmg = 0;
    for (let i = 0; i < 600; i++) { step(run, idle); for (const e of run.events) if (e.type === 'schaden') dmg += e.dmg; run.events.length = 0; run.hero.hp = run.hero.hpMax; }
    return dmg;
  };
  const ohne = play(false), mit = play(true);
  assert.ok(ohne > 0 && mit < ohne, `${mit} < ${ohne}`);
});
