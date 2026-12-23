import test from 'node:test';
import assert from 'node:assert/strict';
import { createRift, stufeGrund, stufeTief } from '../src/gen/rift.js';
import { createRun, step } from '../src/sim/combat.js';
import { newCharacter } from '../src/game/soul.js';
import W from '../src/content/wesen.json' with { type: 'json' };

test('Grund: 5 feste Ebenen, Sammlerin auf Ebene 5, Tiefer Grund ohne Grenze', () => {
  for (let e = 1; e <= 5; e++) {
    const a = createRift(7000 + e, 'grund', 1, e), b = createRift(7000 + e, 'grund', 1, e);
    assert.deepEqual(Array.from(a.map.tiles), Array.from(b.map.tiles));
    assert.equal(a.map.light, 'grund');
    assert.equal(a.spawns[0].c.stufe >= stufeGrund(e), true);
  }
  assert.equal(createRift(7004, 'grund', 1, 4).map.biom, 'moor');
  const s = createRift(7005, 'grund', 1, 5).spawns.find((x) => x.c.boss);
  assert.equal(s.c.story, 'sammlerin');
  assert.ok(s.c.stufe <= 70, 'Sammlerin muss bannbar (auflösbar) bleiben');
  assert.equal(stufeTief(30), 90);
});

test('Sammlerin: Echos bei 70 % und 45 %, zerbricht nicht, löst sich ohne Kristall auf', () => {
  const h = newCharacter(1, 'Test', 'normal', { seed: 5 });
  h.level = 60;
  const { map, spawns } = createRift(7005, 'grund', 1, 5);
  const run = createRun(7005, map, h, spawns, 5, 'grund');
  run.begleiter = { x: run.p.x, y: run.p.y, cd: 0 };
  const m = run.mobs.find((x) => x.c.story === 'sammlerin');
  for (const o of run.mobs) if (o !== m) o.state = 'weg';
  run.p.x = m.x + 30; run.p.y = m.y; run.p.iframes = 99999;
  const n0 = run.mobs.length;
  m.hp = Math.round(m.hpMax * 0.69) + 1; m.state = 'jagt';
  run.shots.push({ seite: 'held', x: m.x, y: m.y - 6, vx: 0, vy: 0, r: 4, rest: 5, dmg: 10, el: null, hit: new Set() });
  step(run, {});
  assert.equal(run.mobs.length, n0 + 1);
  assert.equal(run.mobs.at(-1).c.name, 'Grauhirsch');
  // Kaja gibt im Kampf einen Schild
  assert.ok(run.p.shield > 0 || run.events.some((e) => e.type === 'kaja'));
  // erschöpft: Waffentreffer zerbricht sie nicht
  m.state = 'erschoepft'; m.t = 999; m.hp = 10;
  run.shots.push({ seite: 'held', x: m.x, y: m.y - 6, vx: 0, vy: 0, r: 4, rest: 5, dmg: 10, el: null, hit: new Set() });
  step(run, {});
  assert.equal(m.state, 'erschoepft');
  // Auflösen: Bann-Kanal ohne Bannkristall
  const kristalle = h.crystals.filter(Boolean).length;
  run.p.x = m.x + 20;
  for (let i = 0; i < 120 && m.state !== 'weg'; i++) step(run, { bann: true });
  assert.equal(m.state, 'weg');
  assert.ok(run.events.some((e) => e.type === 'aufgeloest'));
  assert.equal(h.crystals.filter(Boolean).length, kristalle);
  assert.ok(run.mobs.filter((o) => o.echo).every((o) => o.state === 'weg'));
  assert.equal(W.grund.ebenen, 5);
});
