import test from 'node:test';
import assert from 'node:assert/strict';
import W from '../src/content/wesen.json' with { type: 'json' };
import { bannChance, bannGrade, seelenstufe, expGleich, createRun, step } from '../src/sim/combat.js';
import { createRift } from '../src/gen/rift.js';
import { newCharacter } from '../src/game/soul.js';

const wesen = (stufe, o = {}) => ({ c: { stufe, ...o }, hp: 25, hpMax: 100 });
const held = (level, o = {}) => ({ xp: W.xp[level - 1], ...o });

test('Seelenstufe: passt zum Level, ohne Obergrenze, mit Nachkommastellen', () => {
  for (const L of [1, 10, 40, 65]) assert.equal(seelenstufe(W.xp[L - 1]), L);
  assert.ok(seelenstufe((W.xp[9] + W.xp[10]) / 2) > 10 && seelenstufe((W.xp[9] + W.xp[10]) / 2) < 11);
  assert.ok(seelenstufe(W.xp[65] * 3) > 80, 'über Level 65 hinaus');
  assert.ok(Math.abs(expGleich(2.5) - Math.exp(2.5)) < 1e-9);
});

test('Bannchance: Kurve, Güte, Restleben, Boss, Grenzen', () => {
  const h = held(20);
  const p = (s, g = 1, o, hp = 25) => bannChance(h, { ...wesen(s, o), hp }, g);
  assert.ok(Math.abs(p(20) - 0.242) < 0.002, 'gleich stark: 24 %');
  assert.ok(Math.abs(p(10) - 0.658) < 0.002);
  assert.ok(Math.abs(p(30) - 0.043) < 0.002);
  assert.equal(p(80), 0.01, 'nie unmöglich');
  assert.equal(p(1, 5), 0.9, 'nie sicher');
  assert.ok(Math.abs(p(20, 5) - 2 * p(20)) < 1e-9, 'Güte V verdoppelt');
  assert.ok(Math.abs(p(20, 1, {}, 0) - 1.5 * p(20)) < 1e-9, 'Restleben 0: ×1,5');
  assert.ok(Math.abs(p(20, 1, { boss: true }) - 0.6 * p(20)) < 1e-9);
  assert.ok(Math.abs(p(20, 1, { boss: true, story: 'faehrmann' }) - 0.5 * p(20)) < 1e-9);
  assert.equal(bannChance(h, wesen(5, { tutorial: true }), 1), 1);
});

test('Wahl des Bannkristalls: kleinster Grad ohne Verlust, sonst der beste', () => {
  const h = held(30, { bannkristalle: 3, bannkristalle3: 1, bannkristalle5: 1 });
  assert.equal(bannGrade(h, wesen(5)), 1, 'schwaches Wesen: 90 % schon mit I');
  assert.equal(bannGrade(h, wesen(40)), 5, 'starkes Wesen: der beste');
  assert.equal(bannGrade({ xp: 0 }, wesen(1)), 0, 'ohne Bannkristall');
});

test('Fehlschlag: Kristall weg, Wesen reißt sich los, Erfolg zeigt die Chance', () => {
  const h = newCharacter(1, 'T', 'normal', { seed: 4 });
  h.bannkristalle = 40; h.seelenkraft = 1e6;
  const { map, spawns } = createRift(99, 'gilde', 1, 1);
  const run = createRun(99, map, h, spawns, 1, 'gilde');
  const m = run.mobs[0];
  for (const o of run.mobs) if (o !== m) o.state = 'weg';
  m.c.stufe = 12; // deutlich stärker: viele Fehlschläge
  let fehl = 0, n = 0;
  while (m.state !== 'weg' && n++ < 40) {
    m.state = 'erschoepft'; m.t = 200; m.hp = Math.round(m.hpMax * 0.2);
    run.p.x = m.x + 20; run.p.y = m.y; run.p.bann = null;
    const vorher = h.bannkristalle;
    step(run, { bann: true }); step(run, {});
    assert.equal(h.bannkristalle, vorher - 1);
    if (m.state !== 'weg') { fehl++; assert.ok(m.hp > Math.round(m.hpMax * 0.2)); }
  }
  assert.equal(m.state, 'weg');
  assert.ok(fehl > 0, 'bei Abstand +11 schlägt der Bann meist fehl');
  const e = run.events.find((x) => x.type === 'gebannt');
  assert.ok(e.chance > 0 && e.chance <= 0.9);
});

test('Wahl des Bannkristalls bei kleiner Chance: der bessere Grad lohnt sich', () => {
  const h = held(1, { bannkristalle: 5, bannkristalle3: 1 });
  assert.equal(bannGrade(h, wesen(10)), 3);
});

test('Einsatz an Seelenkraft: tippen = kleinster Einsatz, halten = mehr, nie mehr als da ist', async () => {
  const { einsatzKosten, maxKraft, kannBannen } = await import('../src/sim/combat.js');
  const m = wesen(20);
  assert.equal(einsatzKosten(m, 0), 40, '10 % von 400');
  assert.equal(einsatzKosten(m, 1), 2000, '5-mal der Lohn: voller Einsatz ist Verschwendung');
  assert.equal(einsatzKosten(wesen(5, { tutorial: true }), 1), 0);
  const h = held(20, { seelenkraft: 10000, bannkristalle: 1 });
  assert.ok(Math.abs(bannChance(h, m, 1, 0, 1) - 1.5 * bannChance(h, m, 1)) < 1e-9);
  assert.equal(maxKraft(h, m), 1);
  const k = maxKraft({ ...h, seelenkraft: 300 }, m);
  assert.ok(k > 0 && k < 1 && einsatzKosten(m, k) <= 300);
  assert.ok(maxKraft({ ...h, seelenkraft: 40 }, m) >= 0, 'der letzte Einsatz ist erlaubt');
  assert.equal(maxKraft({ ...h, seelenkraft: 39 }, m), -1);
  assert.equal(kannBannen({ ...h, seelenkraft: 39 }, m), false);
  assert.ok(Math.abs(bannChance(h, { ...m, fehl: 2 }, 1) - 2 * bannChance(h, m, 1)) < 1e-9, 'Fehlschläge erhöhen die Chance');

  const lauf = (halten) => {
    const c = newCharacter(1, 'T', 'normal', { seed: 4 });
    c.bannkristalle = 5; c.seelenkraft = 5000;
    const { map, spawns } = createRift(99, 'gilde', 1, 1);
    const run = createRun(99, map, c, spawns, 1, 'gilde');
    const w = run.mobs[0];
    for (const o of run.mobs) if (o !== w) o.state = 'weg';
    w.state = 'erschoepft'; w.t = 999; w.hp = 1; run.p.x = w.x + 20; run.p.y = w.y;
    for (let i = 0; i < halten; i++) step(run, { bann: true });
    assert.equal(c.bannkristalle, 5, 'Halten wirft nicht');
    step(run, {});
    const e = run.events.find((x) => x.type === 'gebannt' || x.type === 'bann_fehl');
    if (e.type === 'bann_fehl') assert.equal(c.seelenkraft, 5000 - e.kosten, 'Einsatz ist auch bei Fehlschlag weg');
    else assert.ok(c.seelenkraft > 5000 - e.kosten, 'Erfolg gibt Seelenkraft dazu');
    return e;
  };
  const tipp = lauf(1), voll = lauf(200);
  assert.equal(tipp.kraft, 0); assert.equal(voll.kraft, 1);
  assert.ok(voll.kosten > tipp.kosten && tipp.kosten >= 1);
  assert.ok(voll.chance > tipp.chance);
});
