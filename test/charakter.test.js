// M3 Teil 2: Klassen, Talente, Ausrüstung, Werte, Resonanz, Kristalle verbessern, Namen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, migrate, pruefeName } from '../src/game/soul.js';
import { wuerfelPfade, lernen, kannLernen, talentWerte, ruhend, PFADE } from '../src/game/talents.js';
import { erzeuge, anlegen, fertigen, verbessern, zerlegen, ausruestungWerte } from '../src/game/items.js';
import { werte, resonanz } from '../src/game/stats.js';
import { schleifen, verschmelzen, passtZusammen, aufloesenWert } from '../src/game/crystals.js';
import { createCreature, abilityOf } from '../src/gen/creature.js';
import CL from '../src/content/klassen.json' with { type: 'json' };

test('Pfade: 3 verschiedene aus den 6 der Klasse, gleicher Startwert gleich', () => {
  for (const k of ['klingenwacht', 'splitterschuetze']) for (let s = 1; s < 50; s++) {
    const p = wuerfelPfade(k, s);
    assert.equal(new Set(p).size, 3);
    for (const x of p) assert.ok(CL[k].pfade.includes(x) && PFADE[x]);
    assert.deepEqual(p, wuerfelPfade(k, s));
  }
});

test('Talente: 1 Punkt je Level, Gabelung, ruhende Talente nach Levelverlust', () => {
  const h = newCharacter(1, 'Test');
  const p = h.pfade[0];
  assert.equal(kannLernen(h, p), false);
  h.level = 5;
  for (let i = 0; i < 4; i++) assert.ok(lernen(h, p, 1));
  assert.equal(kannLernen(h, p), false);
  assert.equal(h.talente[3].wahl, 1, 'Stufe 4 ist eine Gabelung');
  assert.ok(Object.keys(talentWerte(h)).length > 0);
  h.level = 3;
  assert.equal(ruhend(h), 2);
  assert.equal(lernen(h, 'gibtsnicht'), false);
});

test('Klassen: Splitterschütze hat weniger Leben und eine Armbrust', () => {
  const a = newCharacter(1, 'A', 'normal', { klasse: 'klingenwacht' });
  const b = newCharacter(2, 'B', 'normal', { klasse: 'splitterschuetze' });
  assert.ok(werte(b).hpMax < werte(a).hpMax);
  assert.ok(werte(b).waffe.geschoss > 0 && !werte(a).waffe.geschoss);
});

test('Ausrüstung: erzeugen, anlegen, Werte, Schmiede', () => {
  const h = newCharacter(1, 'Test');
  const g = erzeuge(42, { level: 3, platz: 'kopf' });
  assert.equal(g.platz, 'kopf');
  assert.deepEqual(g, erzeuge(42, { level: 3, platz: 'kopf' }));
  h.inventar.push(g);
  const vor = werte(h).hpMax;
  assert.ok(anlegen(h, 'kopf', 0));
  assert.equal(h.inventar.length, 0);
  assert.ok(Object.keys(ausruestungWerte(h)).length >= 1);
  if (g.werte.leben) assert.ok(werte(h).hpMax > vor);
  h.material = 100;
  const r = fertigen(h, 'ring1');
  assert.equal(r.platz, 'ring');
  assert.ok(anlegen(h, 'ring2', h.inventar.indexOf(r)));
  assert.ok(verbessern(h, h.ausruestung.ring2));
  assert.equal(h.ausruestung.ring2.stufe, 1);
  h.inventar.push(erzeuge(7, { level: 1 }));
  const m = h.material;
  assert.ok(zerlegen(h, 0));
  assert.ok(h.material > m);
});

test('Resonanz: Gleichklang bei 3 Kristallen eines Elements, Vielklang bei 4 Elementen', () => {
  const h = newCharacter(1, 'Test');
  const k = (el, form) => abilityOf(createCreature(1, { element: el, form, stufe: 1 }));
  h.crystals = [k('glut', 'kriecher'), k('glut', 'flatterer'), k('glut', 'springer')];
  assert.ok(resonanz(h).some((r) => r.id === 'gleichklang' && r.element === 'glut'));
  assert.equal(werte(h).b.el_glut, 15);
  h.fassungFrei = 2;
  h.crystals = [k('glut', 'kriecher'), k('frost', 'kriecher'), k('funke', 'kriecher')];
  h.fassungen = [k('moder', 'flatterer'), null];
  const r = resonanz(h);
  assert.ok(r.some((x) => x.id === 'vielklang'));
  assert.ok(r.some((x) => x.id === 'formklang' && x.art === 'welle'));
});

test('Kristalle: schleifen, verschmelzen, auflösen', () => {
  const h = newCharacter(1, 'Test');
  const a = abilityOf(createCreature(3, { element: 'frost', form: 'flatterer', stufe: 2 }));
  const b = abilityOf(createCreature(4, { element: 'frost', form: 'flatterer', stufe: 4 }));
  const c = abilityOf(createCreature(5, { element: 'glut', form: 'flatterer', stufe: 4 }));
  h.roh = 3;
  assert.ok(schleifen(h, a));
  assert.equal(a.schliff, 1); assert.equal(h.roh, 0);
  assert.equal(schleifen(h, a), false);
  assert.ok(passtZusammen(a, b)); assert.equal(passtZusammen(a, c), false);
  const n = verschmelzen(a, b, b.eigenschaften[0]);
  assert.equal(n.stufe, 5); assert.equal(n.verschmolzen, 1);
  assert.deepEqual(n.eigenschaften, [b.eigenschaften[0]]);
  assert.ok(n.schaden > a.schaden);
  assert.ok(aufloesenWert(n) >= 2);
});

test('Namen: Länge, Zeichen, Sperrliste', () => {
  assert.equal(pruefeName('Ilka'), null);
  assert.equal(pruefeName(''), 'laenge');
  assert.equal(pruefeName('x'.repeat(17)), 'laenge');
  assert.equal(pruefeName('a<b>'), 'zeichen');
  assert.equal(pruefeName('www.test.de'), 'zeichen');
  assert.equal(pruefeName('Fuckface'), 'gesperrt');
});

test('Alter Spielstand aus M3 Teil 1 wird ergänzt', () => {
  const alt = { id: 1, name: 'Alt', modus: 'normal', level: 4, xp: 600, crystals: [null, null, null], fassungen: [null, null], kasten: [], roh: 3 };
  const h = migrate(alt);
  assert.equal(h.klasse, 'klingenwacht');
  assert.equal(h.pfade.length, 3);
  assert.deepEqual(h.talente, []);
  assert.equal(h.material, 0);
  assert.equal(h.level, 4);
});

test('Seelenspiegel wirkt erst nach dem Boss und nur einmal', async () => {
  const { newCharacter } = await import('../src/game/soul.js');
  const { lernen, spiegeln, spiegelBereit } = await import('../src/game/talents.js');
  const h = newCharacter(9, 'Test', 'normal', { klasse: 'klingenwacht', seed: 5 });
  h.level = 4; lernen(h, h.pfade[0]); lernen(h, h.pfade[1]);
  h.spiegel = 'bereit';
  assert.equal(spiegelBereit(h), false);
  assert.equal(spiegeln(h), false);
  h.bossBesiegt = true;
  assert.equal(spiegeln(h), true);
  assert.equal(h.talente.length, 0);
  assert.equal(h.spiegel, 'leer');
  lernen(h, h.pfade[0]);
  assert.equal(spiegeln(h), false);
});
