import test from 'node:test';
import assert from 'node:assert/strict';
import CL from '../src/content/klassen.json' with { type: 'json' };
import T from '../src/content/talente.json' with { type: 'json' };
import { newCharacter, KLASSEN } from '../src/game/soul.js';
import { KLASSEN as CODE_KLASSEN, buildVon, buildCode, buildLesen } from '../src/game/buildcode.js';
import { lernen } from '../src/game/talents.js';
import { werte } from '../src/game/stats.js';
import { createRift } from '../src/gen/rift.js';
import { createRun, step } from '../src/sim/combat.js';

test('Klassen: 4 Klassen, Reihenfolge fest, je 6 eigene Pfade mit 10 Stufen und 2 Gabelungen', () => {
  assert.deepEqual(KLASSEN, ['klingenwacht', 'splitterschuetze', 'nebelweber', 'klingenlaeufer']);
  assert.deepEqual(CODE_KLASSEN, KLASSEN);
  const alle = KLASSEN.flatMap((k) => CL[k].pfade);
  assert.equal(new Set(alle).size, 24);
  for (const p of alle) {
    const P = T.pfade[p];
    assert.equal(P.length, 10, p);
    P.forEach((s, i) => assert.equal(s.length, i === 3 || i === 7 ? 2 : 1, `${p} Stufe ${i + 1}`));
  }
});

test('Build-Code: neue Klassen hin und zurück', () => {
  for (const k of ['nebelweber', 'klingenlaeufer']) {
    const h = newCharacter(3, 'A', 'normal', { klasse: k, seed: 17 });
    h.level = 20;
    for (let i = 0; i < 8; i++) lernen(h, h.pfade[1], 1);
    const b = buildVon(h);
    assert.deepEqual(buildLesen(buildCode(b)).build, b);
  }
});

function lauf(klasse) {
  const h = newCharacter(1, 'T', 'normal', { klasse, seed: 5 });
  const { map, spawns } = createRift(1337, 'tutorial', 1, 1);
  const run = createRun(1337, map, h, spawns);
  const m = run.mobs[0];
  for (const o of run.mobs) if (o !== m) o.state = 'weg';
  m.hp = m.hpMax = 99999; m.state = 'jagt'; m.c.ruestung = 0;
  run.p.iframes = 99999;
  return { h, run, m };
}

test('Nebelweber: Waffe lädt keine Kristalle, Kristalle laden 30 % schneller, Nebelkugel', () => {
  const { h, run, m } = lauf('nebelweber');
  assert.equal(werte(h).ladung, 0);
  run.p.x = m.x - 40; run.p.y = m.y;
  run.p.cds[0] = 100;
  step(run, { hit: true });
  const s = run.shots.find((x) => x.seite === 'held');
  assert.ok(s.nebelkugel && !s.bolzen);
  for (let i = 0; i < 30; i++) step(run, {});
  assert.ok(m.hp < m.hpMax, 'Nebelkugel trifft');
  assert.equal(run.p.cds[0], 100 - 31);
  h.crystals[0] = { art: 'geschoss', element: 'glut', eigenschaften: [], schaden: 10, abklingen: 100, ziel: 'gegner', stufe: 1 };
  run.p.cds[0] = 0; h.seelenkraft = 100;
  step(run, { cast: 0 });
  assert.equal(run.p.cds[0], 70);
});

test('Klingenläufer: jeder 3. Treffer in Folge doppelt, schnelleres Ausweichen, wenig Rüstung', () => {
  const { h, run, m } = lauf('klingenlaeufer');
  const w = werte(h);
  assert.equal(w.ausweichen, 60);
  assert.ok(w.tempo > werte(newCharacter(2, 'K', 'normal', { klasse: 'klingenwacht' })).tempo);
  run.p.x = m.x - 14; run.p.y = m.y;
  const schaden = [];
  for (let n = 0; n < 6; n++) {
    const vor = m.hp;
    step(run, { hit: true });
    schaden.push(vor - m.hp);
    while (run.p.cdHit > 0) step(run, {});
  }
  assert.ok(schaden[2] > schaden[0] * 1.8 && schaden[5] > schaden[3] * 1.8, JSON.stringify(schaden));
  assert.ok(schaden[1] < schaden[0] * 1.3);
  assert.ok(run.events.some((e) => e.type === 'serie'));
});
