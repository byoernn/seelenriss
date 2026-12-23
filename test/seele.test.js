// Seelensystem (docs/spiel.md, Kapitel 8): Einsatz, Niederlage, Raub, Kristalle, Gefahrenzonen, alte Stände.
import test from 'node:test';
import assert from 'node:assert/strict';
import W from '../src/content/wesen.json' with { type: 'json' };
import { createRift } from '../src/gen/rift.js';
import { createRun, step, TICK, faehigkeitKosten, heilenKosten, zoneBei, levelFor } from '../src/sim/combat.js';
import { newCharacter, niederlage, migrate } from '../src/game/soul.js';
import { niederlageKosten, niederlageEndgueltig, kristallSchleifen } from '../src/game/geld.js';
import { werte } from '../src/game/stats.js';
import { free } from '../src/world/world.js';

const S = W.seele;
const held = (level = 1, o = {}, modus = 'normal') => { const h = Object.assign(newCharacter(1, 'T', modus, { seed: 3 }), { level, xp: W.xp[level - 1] }, o); h.hpMax = werte(h).hpMax; h.hp = h.hpMax; return h; };
function kampf(h, eig = ['prallt'], o = {}) {
  const { map, spawns } = createRift(99, 'gilde', 1, 1);
  const run = createRun(99, map, h, spawns, 1, 'gilde'), m = run.mobs[0];
  map.zonen = [];
  for (const x of run.mobs) if (x !== m) x.state = 'weg';
  Object.assign(m.c, { eigenschaften: eig, seelenangriff: false, selten: false, stufe: 4, form: 'wirbler', huelle: 'ratte', element: 'glut' }, o);
  run.p.x = m.x + 12; run.p.y = m.y;
  return { run, m };
}
const zauber = (o = {}) => ({ art: 'wirbel', element: 'funke', eigenschaften: ['prallt'], schaden: 30, abklingen: 30, ziel: 'selbst', stufe: 5, passiv: { art: 'tempo', wert: 0 }, ...o });

test('Niederlage: Anker, dann Seelenkraft, sonst Tod; Hardcore immer Tod; Tutorial verliert nichts', () => {
  const h = held(3, { seelenkraft: 500, seelenanker: 1 }), k = niederlageKosten(h);
  assert.equal(k, Math.round(S.niederlage * 100 * 3 ** S.niederlageHoch));
  assert.equal(niederlage(h), 'anker'); assert.equal(h.seelenkraft, 500);
  h.hp = 0;
  assert.equal(niederlage(h), 'seelenkraft'); assert.equal(h.seelenkraft, 500 - k); assert.equal(h.hp, h.hpMax); assert.equal(h.level, 3);
  h.seelenkraft = k; assert.equal(niederlageEndgueltig(h), false); assert.equal(niederlage(h), 'seelenkraft'); assert.equal(h.seelenkraft, 0); assert.ok(!h.tot, 'Seelenkraft 0 allein tötet nicht');
  assert.ok(niederlageEndgueltig(h)); assert.equal(niederlage(h), 'tod'); assert.ok(h.tot);
  const neu = held(1); assert.equal(niederlage(neu, true), 'geschont'); assert.equal(niederlage(neu), 'tod', 'auch auf Level 1');
  assert.equal(niederlage(held(9, { seelenkraft: 1e6, seelenanker: 1 }, 'hardcore')), 'tod');
});

test('Fähigkeit und Heilen kosten Seelenkraft, der Waffenschlag nicht; Sparsamkeit senkt die Kosten', () => {
  const h = held(5, { seelenkraft: 200 }); h.crystals[0] = zauber(); const F = Math.round(S.faehigkeit * 100), H = Math.round(S.heilenKosten * 100);
  const { run, m } = kampf(h); m.hp = m.hpMax = 1e6;
  assert.equal(faehigkeitKosten(run.w, h.crystals[0]), F);
  step(run, { hit: true }); assert.equal(h.seelenkraft, 200);
  step(run, { cast: 0 }); assert.equal(h.seelenkraft, 200 - F); assert.equal(run.bilanz.eingesetzt, F);
  h.hp = 1; run.p.iframes = 999;
  step(run, { heilen: true }); assert.equal(h.seelenkraft, 200 - F - H); assert.equal(h.hp, 1 + Math.round(h.hpMax * S.heilen));
  for (let i = 0; i < 40; i++) step(run, {});
  h.seelenkraft = H - 1; step(run, { heilen: true }); assert.equal(h.seelenkraft, H - 1, 'reicht nicht'); assert.ok(run.events.some((e) => e.type === 'zu_wenig'));
  h.seelenkraft = 19; run.p.cds[0] = 0; const hp = m.hp;
  step(run, { cast: 0 }); assert.equal(h.seelenkraft, 19); assert.equal(m.hp, hp);
  const w = { ...run.w, sparsamkeit: 40 };
  assert.equal(faehigkeitKosten(w, h.crystals[0]), Math.round(F * 0.6)); assert.equal(heilenKosten(w, h), Math.round(H * 0.6));
});

test('Seelenangriff nimmt Seelenkraft, nie mehr als da ist; Zeit im Riss kostet nichts', () => {
  const h = held(5, { seelenkraft: 11 });
  const { run, m } = kampf(h, ['prallt'], { seelenangriff: true, stufe: 4 });
  for (let i = 0; i < 400 && !run.events.some((e) => e.type === 'schaden'); i++) step(run, {});
  assert.equal(h.seelenkraft, 11 - 8);
  h.hp = h.hpMax; run.events = [];
  for (let i = 0; i < 400 && !run.events.some((e) => e.type === 'schaden'); i++) step(run, {});
  assert.equal(h.seelenkraft, 0); assert.equal(run.bilanz.verloren, 11);
  m.state = 'weg'; h.hp = 20; h.seelenkraft = 50;
  for (let i = 0; i < 3000; i++) step(run, {});
  assert.equal(h.hp, 20); assert.equal(h.seelenkraft, 50);
});

test('Raub durch Wesen: Der Dieb trägt die Beute, der Sieger bekommt sie zurück, ohne Level', () => {
  const h = held(5, { seelenkraft: 100 });
  const { run, m } = kampf(h, ['zehrt', 'sammelt']);
  m.hp = m.hpMax - 60;
  for (let i = 0; i < 400 && !m.dieb; i++) step(run, {});
  assert.equal(m.dieb.kraft, 8); assert.equal(h.seelenkraft, 92); assert.ok(m.dieb.seele > 0); assert.ok(m.hp > m.hpMax - 60);
  const xp = h.xp, hp = h.hp, seele = m.dieb.seele;
  m.state = 'erschoepft'; m.hp = 1; m.t = 99; m.seit = -99; run.p.x = m.x + 12; run.p.y = m.y; run.p.cdHit = 0;
  step(run, { hit: true });
  assert.equal(m.state, 'weg');
  assert.equal(h.seelenkraft, 100 + 80); assert.equal(h.xp, xp + 80, 'zurückgeholte Kraft zählt nicht');
  assert.equal(h.hp, Math.min(h.hpMax, hp + seele)); assert.equal(run.bilanz.verloren, 0);
});

test('Raub durch Kristalle: Seele aus Schaden, Seelenkraft aus dem Lohn, nie mehr als das Ziel hat', () => {
  const h = held(5, { seelenkraft: 1000, hp: 10 }); h.crystals[0] = zauber({ eigenschaften: ['zehrt', 'sammelt'], abklingen: 1 });
  const { run, m } = kampf(h); m.hp = m.hpMax = 1e6; run.p.iframes = 9999; h.hp = 10;
  const xp = h.xp;
  for (let i = 0; i < 60; i++) { run.p.x = m.x + 12; run.p.y = m.y; run.p.cds[0] = 0; step(run, { cast: 0 }); }
  assert.ok(h.hp > 10); assert.equal(h.xp - xp, 40, 'höchstens die Hälfte des Lohns von 80');
  m.state = 'erschoepft'; m.hp = 1; m.t = 99; m.seit = -99; run.p.cdHit = 0;
  step(run, { hit: true });
  assert.equal(h.xp - xp, 80, 'Raub und Rest ergeben zusammen den Lohn');
});

test('Seelenkristall und Kraftkristall: schleifen, Obergrenze, Wirkung ohne Level', () => {
  const h = held(5, { roh: 60, seelenkristalle: 0, kraftkristalle: 0 });
  assert.ok(kristallSchleifen(h, 'seele') && kristallSchleifen(h, 'seele')); assert.ok(!kristallSchleifen(h, 'seele'), 'höchstens 2');
  assert.ok(kristallSchleifen(h, 'kraft')); assert.equal(h.roh, 60 - 3 * S.kristallRoh);
  const { run, m } = kampf(h); m.state = 'weg'; h.hp = 1; const { xp } = h;
  step(run, { seelenkristall: true }); assert.equal(h.hp, 1 + Math.round(h.hpMax * 0.5));
  for (let i = 0; i < 40; i++) step(run, {});
  step(run, { kraftkristall: true }); assert.equal(h.seelenkraft, 100); assert.equal(h.xp, xp); assert.equal(h.kraftkristalle, 0);
});

test('Gefahrenzonen: Boden sofort, Nebel wirkt nach, Atemnot mit Frist; sie können töten', () => {
  const probe = (art, ticks, drin = ticks) => {
    const h = held(1); const { run, m } = kampf(h); m.state = 'weg';
    run.map.zonen = [{ art, x: run.p.x, y: run.p.y, r: 30 }];
    for (let i = 0; i < ticks; i++) { if (i === drin) run.map.zonen = []; step(run, {}); }
    return { run, h, weg: h.hpMax - h.hp };
  };
  assert.equal(probe('boden', TICK).weg, 6, '4 % von 150');
  assert.equal(probe('atem', 2 * TICK).weg, 0); assert.ok(probe('atem', 3 * TICK).weg > 0);
  assert.ok(probe('nebel', 3 * TICK, TICK).weg > probe('nebel', TICK).weg); assert.equal(probe('nebel', 9 * TICK, TICK).weg, probe('nebel', 4 * TICK, TICK).weg);
  assert.equal(probe('boden', 60 * TICK).run.ende, 'niederlage');
});

test('Gefahrenzonen liegen nie am Start oder Rissherz, fehlen im Tutorial und sind umgehbar', () => {
  assert.deepEqual(createRift(1337, 'tutorial').map.zonen, []);
  let n = 0;
  for (const art of ['gilde', 'wald', 'moor']) for (let s = 1; s <= 30; s++) {
    const { map } = createRift(s * 131, art, 1, 1 + s % 15), herz = map.objects.find((o) => o.type === 'herz');
    n += map.zonen.length;
    assert.ok(!zoneBei(map, map.start.x, map.start.y) && !zoneBei(map, herz.x, herz.y + 14));
    for (const z of map.zonen) assert.ok(free(map, z.x, z.y));
    assert.deepEqual(createRift(s * 131, art, 1, 1 + s % 15).map.zonen, map.zonen);
  }
  assert.ok(n > 150);
});

test('Alter Spielstand: Seelenleiste entfällt, Werte bleiben, je ein Kristall als Ausgleich', () => {
  const alt = { id: 4, name: 'Alt', modus: 'normal', klasse: 'nebelweber', level: 5, xp: 1900, seelenkraft: 600, soul: 35, hp: 90, hpMax: 147, traenke: 3, seelenanker: 1, crystals: [null, null, null], roh: 4 };
  const h = migrate(alt);
  assert.equal('soul' in h, false); assert.equal(h.seelenkristalle, 1); assert.equal(h.kraftkristalle, 1);
  assert.deepEqual([h.level, h.xp, h.seelenkraft, h.traenke, h.seelenanker, h.roh], [5, 1900, 600, 3, 1, 4]);
  h.seelenkristalle = 0; migrate(h); assert.equal(h.seelenkristalle, 0, 'nur einmal');
  assert.equal(levelFor(h.xp), 5);
});
