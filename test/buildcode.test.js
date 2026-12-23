import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVon, buildCode, buildLesen, vorlageFuer, KLASSEN } from '../src/game/buildcode.js';
import { newCharacter } from '../src/game/soul.js';
import { lernen } from '../src/game/talents.js';

function held() {
  const h = newCharacter(7, 'Ilka', 'normal', { klasse: 'splitterschuetze', seed: 99 });
  h.level = 14;
  for (let i = 0; i < 6; i++) lernen(h, h.pfade[0], 1);
  for (let i = 0; i < 4; i++) lernen(h, h.pfade[2], 1);
  h.crystals[0] = { form: 'springer', element: 'frost', huelle: 'pelz' };
  h.fassungen[1] = { form: 'wirbler', element: 'moder', huelle: 'rinde' };
  return h;
}

test('Build-Code: Hin und zurück, Format und Länge', () => {
  const h = held(), b = buildVon(h), code = buildCode(b);
  assert.match(code, /^SR1(-[0-9A-HJKMNP-TV-Z]{4}){5}$/);
  assert.deepEqual(buildLesen(code).build, b);
  assert.deepEqual(buildLesen(code.toLowerCase().replace(/-/g, ' ')).build, b);
  assert.ok(!JSON.stringify(b).includes('Ilka'));
});

test('Build-Code: Tippfehler, fremder Text, unmöglicher Inhalt', () => {
  const code = buildCode(buildVon(held()));
  const i = code.length - 3, c = code[i] === 'A' ? 'B' : 'A';
  assert.equal(buildLesen(code.slice(0, i) + c + code.slice(i + 1)).fehler, 'pruefsumme');
  assert.equal(buildLesen('hallo').fehler, 'format');
  assert.equal(buildLesen('').fehler, 'format');
  const b = buildVon(held()); b.level = 3; // 10 Talente mit Level 3 geht nicht
  assert.equal(buildLesen(buildCode(b)).fehler, 'inhalt');
});

test('Vorlage: nur gleiche Klasse und eigene Pfade', () => {
  const h = held(), b = buildVon(h);
  assert.deepEqual(Object.keys(vorlageFuer(h, b)).sort(), [h.pfade[0], h.pfade[2]].sort());
  const k = newCharacter(8, 'Mo', 'normal', { klasse: 'klingenwacht' });
  assert.equal(vorlageFuer(k, b), null);
  assert.ok(KLASSEN.length <= 8);
});
