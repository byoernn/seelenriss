// M4: Waldriss, Umland.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWald, checkWald } from '../src/gen/wald.js';
import { createRift, stufeWald } from '../src/gen/rift.js';
import { createRun, step, bannGrade } from '../src/sim/combat.js';
import { newCharacter } from '../src/game/soul.js';
import { WALDBODEN } from '../src/world/tiles.js';
import { free } from '../src/world/world.js';

test('Waldriss: alle Lichtungen erreichbar, genug Fläche', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const d = createWald(seed * 7919);
    assert.ok(d.rooms.length >= 5, `seed ${seed}: ${d.rooms.length} Lichtungen`);
    assert.ok(checkWald(d), `seed ${seed}`);
    const boden = d.tiles.filter((t) => t === WALDBODEN).length;
    assert.ok(boden > 500, `seed ${seed}: ${boden}`);
  }
});

test('Waldriss: Wesen stehen auf freiem Boden, Stufe 15 bis 40', () => {
  assert.equal(stufeWald(1), 15); assert.equal(stufeWald(15), 40);
  for (let ebene = 1; ebene <= 15; ebene++) {
    const { map, spawns, boss } = createRift(1000 + ebene, 'wald', 1, ebene);
    assert.equal(boss, ebene % 5 === 0);
    assert.ok(spawns.length >= 5);
    for (const s of spawns) {
      assert.ok(free(map, s.x, s.y), `Ebene ${ebene}: Wesen bei ${s.x},${s.y} steckt fest`);
      assert.ok(['wald'].includes(['ranke', 'pelz', 'pilz', 'rinde'].includes(s.c.huelle) ? 'wald' : 'x'));
      assert.ok(['streifen', 'rudel', 'lauern'].includes(s.verh));
    }
    assert.ok(free(map, map.start.x, map.start.y));
  }
});

test('Lauernde Wesen bleiben versteckt, bis man nah kommt', () => {
  const h = newCharacter(1, 'Test', 'normal', { seed: 3 });
  h.level = 20;
  const { map, spawns } = createRift(77, 'wald', 1, 2);
  const run = createRun(77, map, h, spawns, 2, 'wald');
  const m = run.mobs[0];
  m.verh = 'lauern'; m.versteckt = true; m.rudel = 0;
  run.p.x = m.x + 60; run.p.y = m.y;
  step(run, {});
  assert.equal(m.state, 'ruhe');
  run.p.x = m.x + 20;
  step(run, {});
  assert.equal(m.state, 'jagt');
  assert.equal(m.versteckt, false);
});

test('Bannkristall-Grade III und IV', () => {
  const h = { bannkristalle: 0, bannkristalle2: 0, bannkristalle3: 1, bannkristalle4: 1 };
  assert.equal(bannGrade(h, 25), 3);
  assert.equal(bannGrade(h, 35), 4);
  assert.equal(bannGrade(h, 41), 0);
});

test('Heiltrank heilt 40 % und wartet dann 10 s', async () => {
  const { TRANK, TICK } = await import('../src/sim/combat.js');
  const h = newCharacter(2, 'Test', 'normal', { seed: 4 });
  h.traenke = 2;
  const { map, spawns } = createRift(5, 'uebung', 1, 1);
  const run = createRun(5, map, h, [], 1);
  h.hp = 10;
  step(run, { trank: true });
  assert.equal(h.hp, 10 + Math.round(h.hpMax * TRANK.heilung));
  assert.equal(h.traenke, 1);
  step(run, { trank: true });
  assert.equal(h.traenke, 1);
  for (let i = 0; i < TRANK.abklingen * TICK; i++) step(run, {});
  step(run, { trank: true });
  assert.equal(h.traenke, 0);
});

test('Simulation und Erzeugung nutzen keine geräteabhängigen Funktionen', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const bad = /Math\.(random|sin|cos|tan|atan2?|hypot|exp|log|pow|cbrt)\b|\bDate\b|performance\./;
  for (const dir of ['src/sim', 'src/gen']) for (const f of readdirSync(dir)) {
    const code = readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!bad.test(code), `${dir}/${f}: ${code.match(bad)?.[0]}`);
  }
});
