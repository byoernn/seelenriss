// Kampfgefühl: Rückstoß in der Simulation, Zwischenbilder ohne Einfluss auf die Simulation, Zielen von Hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRift } from '../src/gen/rift.js';
import { createRun, step } from '../src/sim/combat.js';
import { newCharacter } from '../src/game/soul.js';
import { merken, dazwischen } from '../src/render/zwischen.js';

function kampf(boss = false) {
  const { map, spawns } = createRift(11, 'gilde', 1, 1);
  const h = newCharacter(1, 'Test', 'normal', { klasse: 'klingenwacht' });
  const run = createRun(11, map, h, spawns.slice(0, 1), 1), m = run.mobs[0];
  m.c = { ...m.c, boss, eigenschaften: [] }; m.hp = m.hpMax = 1e6; m.st.verlangsamt = 1e6;
  run.p.x = m.x - 18; run.p.y = m.y; run.p.iframes = 999;
  return { run, m, h };
}
test('Ein Treffer stößt das Wesen etwa 3 Pixel zurück, einen Boss 1 Pixel', () => {
  for (const [boss, soll] of [[false, 3], [true, 1]]) {
    const { run, m } = kampf(boss); m.state = 'erholung'; m.t = 50; m.wach = true;
    const x = m.x; step(run, { hit: true });
    for (let i = 0; i < 4; i++) step(run, {});
    assert.ok(Math.abs(m.x - x - soll) < 0.3, `${boss}: ${m.x - x}`);
  }
});
test('Zwischenbilder zeigen Orte dazwischen und stellen die echten wieder her', () => {
  const { run } = kampf(); merken(run); const x = run.p.x; run.p.x += 4;
  let halb; dazwischen(run, 0.5, () => { halb = run.p.x; });
  assert.equal(halb, x + 2); assert.equal(run.p.x, x + 4);
  assert.throws(() => dazwischen(run, 0.5, () => { throw new Error('x'); })); assert.equal(run.p.x, x + 4);
  merken(run); run.p.x += 60; dazwischen(run, 0.5, () => { halb = run.p.x; }); assert.equal(halb, x + 64, 'Sprünge gleiten nicht');
});
test('Von Hand gezielt fliegt die Fähigkeit in die gewählte Richtung', () => {
  const { run, h } = kampf(); h.seelenkraft = 1000;
  h.crystals[0] = { art: 'schuss', element: 'glut', stufe: 1, eigenschaften: [], schaden: 10, abklingen: 30, ziel: 'gegner', passiv: { art: 'tempo', wert: 1 } };
  step(run, { cast: 0, ziel: { x: 0, y: -50 } });
  const s = run.shots[0]; assert.ok(Math.abs(s.vx) < 0.01 && s.vy < 0);
});
