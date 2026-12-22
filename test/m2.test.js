// Prototyp M2: Bausteine, Fähigkeiten, Bannen, Zerschlagen, Spielstand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, bindTarget, FP } from '../src/sim/index.js';
import { generateCreature, FORMS, ELEMENTS, TRAITS } from '../src/gen/creature.js';
import { abilityOf, essenceOf } from '../src/gen/ability.js';
import { applyRun, soulTear, buildLoadout } from '../src/game/run.js';
import { refine } from '../src/game/crystals.js';
import { newWorld, createCharacter } from '../src/game/character.js';

const newChar = (w = newWorld()) => createCharacter(w, { name: 'Test', cls: 'klingenwacht', mode: 'normal', look: {}, paths: ['bollwerk', 'jaeger', 'glutblut'], seed: 1 });
import { hitCreature } from '../src/sim/combat.js';

const player = (s) => s.ents.find((e) => e.kind === 'player');
const creatures = (s) => s.ents.filter((e) => e.kind === 'creature');

test('192 Grundarten: jede Kombination ergibt eine gültige Fähigkeit', () => {
  assert.equal(FORMS.length * ELEMENTS.length * TRAITS.length, 192);
  for (const form of FORMS) for (const el of ELEMENTS) for (const tr of TRAITS) {
    const c = generateCreature(1, { rank: 3, fixed: { form, el, traits: [tr], husk: 'ratte', rarity: 'gewoehnlich' } });
    const ab = abilityOf(essenceOf(c));
    assert.ok(Number.isInteger(ab.dmg) && ab.dmg > 0 && ab.cd > 0, `${form}/${el}/${tr}`);
    assert.ok(ab.passive.value >= 1);
  }
});

test('Schwerpunkt: Stufe stärkt die Fähigkeit, Seltenheit die passiven Boni', () => {
  const base = { form: 'flatterer', el: 'frost', traits: ['teilt'], husk: 'ratte', rarity: 'gewoehnlich', rank: 1, look: 1 };
  const a1 = abilityOf(base);
  const a5 = abilityOf({ ...base, rank: 5 });
  const alt = abilityOf({ ...base, rarity: 'alt' });
  assert.ok(a5.dmg > a1.dmg);
  assert.ok(alt.passive.value > a1.passive.value);
  assert.equal(alt.dmg, a1.dmg);
});

test('Bannen: Wesen erschöpfen, Knopf halten, Essenzkristall im freien Platz', () => {
  const s = createRun({ seed: 5, rift: 'tutorial' });
  const p = player(s);
  const c = creatures(s)[0];
  hitCreature(s, c, { dmg: 10000, el: 'body', from: null, status: false }, []);
  assert.equal(c.ai, 'exhausted');
  assert.equal(c.hp, 1);
  c.x = p.x + FP; c.y = p.y;
  assert.equal(bindTarget(s, p).id, c.id);
  let bound = null;
  step(s, [{ actor: 0, t: 'bind', on: true }]);
  for (let i = 0; i < 40 && !bound; i++) bound = step(s, []).events.find((e) => e.t === 'bound');
  assert.ok(bound, 'nicht gebannt');
  assert.deepEqual(p.bindCrystals, [0, 0, 0, 0]);
  assert.equal(p.slots[0].form, 'springer');
  assert.equal(p.abs[0].kind, 'leap');
});

test('Bannen bricht ab, wenn die Person Schaden nimmt', () => {
  const s = createRun({ seed: 5, rift: 'tutorial' });
  const p = player(s);
  const c = creatures(s)[0];
  hitCreature(s, c, { dmg: 10000, el: 'body', from: null, status: false }, []);
  c.x = p.x + FP; c.y = p.y;
  step(s, [{ actor: 0, t: 'bind', on: true }]);
  step(s, []);
  assert.ok(p.bind);
  const ev = [];
  // Ein Treffer von außen
  const { hurtPlayer } = awaitImport;
  hurtPlayer(s, p, 5, 0, 'glut', ev);
  assert.equal(p.bind, null);
  assert.ok(ev.some((e) => e.t === 'bindBroken'));
});
const awaitImport = await import('../src/sim/combat.js');

test('Zerschlagen: weiter schlagen gibt Rohkristalle und XP', () => {
  const s = createRun({ seed: 5, rift: 'tutorial' });
  const p = player(s);
  const c = creatures(s)[0];
  const ev = [];
  hitCreature(s, c, { dmg: 10000, el: 'body', from: null, status: false }, ev);
  hitCreature(s, c, { dmg: 5, el: 'body', from: null, status: false }, ev);
  const sh = ev.find((e) => e.t === 'shattered');
  assert.ok(sh && sh.xp > 0 && sh.raw > 0);
  assert.ok(p.loot.raw > 0);
});

test('Zusammenbruch: halbe Beute, Seele −40, Essenzen bleiben', () => {
  const world = newWorld();
  const prof = newChar(world);
  const s = createRun({ seed: 9, rift: 'probe', loadout: buildLoadout(prof) });
  const p = player(s);
  p.loot.raw = 7; p.loot.material = 4;
  p.box.push({ id: 99, form: 'wirbler', el: 'glut', traits: ['zieht'], husk: 'wachs', rarity: 'gewoehnlich', rank: 1, look: 1 });
  p.hp = 0;
  step(s, []);
  assert.equal(s.result.reason, 'collapse');
  const sum = applyRun(prof, world, s);
  assert.equal(prof.raw, 3);
  assert.equal(prof.material, 2);
  assert.equal(sum.lostRaw, 4);
  assert.equal(prof.soul, 60);
  assert.equal(prof.box.length, 1);
});

test('Seelenreißen nimmt erst XP, dann Level; ohne Seelenkraft endgültiger Tod', () => {
  // Level 5 braucht 1118 XP zum Aufstieg: 50 aus Level 5, 800 aus Level 4, 268 aus Level 3.
  const world = newWorld();
  const prof = { ...newChar(world), level: 5, xp: 50 };
  const r = soulTear(prof, world);
  assert.equal(r.died, false);
  assert.equal(prof.level, 3);
  assert.equal(prof.xp, 520 - 268);
  assert.equal(prof.soul, 50);
  const weak = { ...newChar(world), level: 3, xp: 50 };   // 433 XP Seelenkraft < 520
  assert.equal(soulTear(weak, world).died, true);
  assert.equal(world.memorial.length, 1);
});

test('Veredeln: 3 Rohkristalle werden 1 Bannkristall', () => {
  const prof = { ...newChar(), raw: 7 };
  assert.ok(refine(prof));
  assert.ok(refine(prof));
  assert.ok(!refine(prof));
  assert.deepEqual(prof.bindCrystals, [3, 0, 0, 0]);
  assert.equal(prof.raw, 1);
});

test('Probe-Riss: nach allen Wellen öffnen sich zwei Tore, tiefer erhöht die Stufe', () => {
  const s = createRun({ seed: 3, rift: 'probe' });
  const p = player(s);
  p.hp = p.hpMax = 1e6;
  let guard = 0;
  while (s.phase === 'fight' && guard++ < 2000) {
    for (const c of creatures(s)) c.ai = 'gone';
    step(s, []);
  }
  assert.equal(s.phase, 'clear');
  const portals = s.ents.filter((e) => e.kind === 'portal');
  assert.deepEqual(portals.map((e) => e.to).sort(), ['anchor', 'deeper']);
  const deeper = portals.find((e) => e.to === 'deeper');
  p.x = deeper.x; p.y = deeper.y;
  step(s, []);
  assert.equal(s.layer, 2);
  assert.ok(creatures(s).every((c) => c.rank >= 2));
});

test('Ganzer Tutorial-Riss mit einfachem Bot bleibt deterministisch', async () => {
  const { hashState } = await import('../src/sim/index.js');
  const run = () => {
    const s = createRun({ seed: 1, rift: 'tutorial' });
    for (let i = 0; i < 3000 && s.phase !== 'done'; i++) {
      const p = player(s);
      const c = creatures(s)[0];
      const cmds = [{ actor: 0, t: 'attack', on: true }];
      if (c) cmds.push({ actor: 0, t: 'move', dir: [Math.sign(c.x - p.x) * 200, Math.sign(c.y - p.y) * 200] });
      if (i % 25 === 0) cmds.push({ actor: 0, t: 'crystal', slot: 0, aim: null, hold: 10 });
      cmds.push({ actor: 0, t: 'bind', on: !!bindTarget(s, p) });
      step(s, cmds);
    }
    return hashState(s);
  };
  assert.equal(run(), run());
});
