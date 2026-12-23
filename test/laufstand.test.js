// Stand eines laufenden Abstiegs und die Regel „nur ein neuer Druck zerschlägt“.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRift } from '../src/gen/rift.js';
import { createRun, step } from '../src/sim/combat.js';
import { laufSichern, laufLaden } from '../src/sim/laufstand.js';
import { newCharacter } from '../src/game/soul.js';

const idle = { mx: 0, my: 0, hit: false, dodge: false, cast: -1, bann: false };
const bauen = (hero, seed = 77, ebene = 3, art = 'gilde') => { const { map, spawns } = createRift(seed, art, 1, ebene); return createRun(seed, map, hero, spawns, ebene, art); };
const eingabe = (i) => ({ mx: i % 80 < 40 ? 1 : -1, my: i % 50 < 25 ? 1 : -1, hit: i % 9 === 0, dodge: i % 120 === 0, cast: -1, bann: false });
const bild = (r) => JSON.stringify([r.tick, r.p.x, r.p.y, r.hero.hp, r.mobs.map((m) => [m.x, m.y, m.hp, m.state]), r.beute]);

for (const art of ['gilde', 'wald', 'moor']) test(`Gesicherter Abstieg läuft genauso weiter (${art})`, () => {
  const a = bauen(newCharacter(1, 'A'), 77, 3, art);
  const m = a.mobs[0]; a.p.x = m.x - 30; a.p.y = m.y;
  let i = 0;
  // Sichern, wenn keine Geschosse und Bewegungen laufen, denn die verfallen
  while (i < 400 || a.shots.length || a.fx.length || a.p.dodge || a.p.swing || a.p.shot) { a.hero.hp = 1e6; step(a, i < 400 ? eingabe(i) : idle); if (++i > 3000) break; }
  // Die Wegsuche entsteht alle 10 Ticks neu
  while (a.tick % 10 !== 0) { a.hero.hp = 1e6; step(a, idle); }
  assert.equal(a.ende, null);
  a.shots = []; a.fx = [];
  const s = JSON.parse(JSON.stringify(laufSichern(a)));
  const b = bauen(JSON.parse(JSON.stringify(a.hero)), 77, 3, art);
  assert.ok(laufLaden(b, s));
  for (let k = 0; k < 300; k++) { step(a, eingabe(k)); step(b, eingabe(k)); }
  assert.equal(bild(b), bild(a));
});

test('Ein Stand für eine andere Karte wird nicht geladen', () => {
  const s = laufSichern(bauen(newCharacter(1, 'A'), 77));
  const b = bauen(newCharacter(1, 'A'), 78), vorher = bild(b);
  assert.equal(laufLaden(b, s), false);
  assert.equal(laufLaden(b, null), false);
  assert.equal(bild(b), vorher);
});

test('Gehaltener Schlag lässt ein erschöpftes Wesen stehen, ein neuer Druck zerschlägt es', () => {
  const run = bauen(newCharacter(1, 'A'), 77, 1);
  const m = run.mobs[0];
  for (const o of run.mobs) if (o !== m) o.state = 'weg';
  run.p.x = m.x; run.p.y = m.y + 14; m.hp = Math.ceil(m.hpMax * 0.3);
  const tick = (o) => { run.hero.hp = 1e6; step(run, { ...idle, ...o }); };
  let n = 0;
  while (m.state !== 'erschoepft' && n++ < 1000) tick({ hit: true, halten: true });
  assert.equal(m.state, 'erschoepft');
  for (let i = 0; i < 60; i++) tick({ hit: true, halten: true });
  assert.equal(m.state, 'erschoepft');
  while (run.p.cdHit > 1) tick({});
  tick({ hit: true });
  assert.equal(m.state, 'weg');
});
