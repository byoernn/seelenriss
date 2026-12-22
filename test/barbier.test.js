import test from 'node:test';
import assert from 'node:assert/strict';
import { FRISUREN, normAussehen, heldLook } from '../src/art/chars.js';
import { G } from '../src/game/geld.js';
import karte from '../src/content/karten/hollerfurt.json' with { type: 'json' };

test('Turban: wählbar, bleibt beim Laden erhalten', () => {
  const i = FRISUREN.indexOf('turban');
  assert.ok(i > 0);
  assert.equal(normAussehen({ frisur: i }).frisur, i);
  assert.equal(heldLook({ frisur: i }).frisur, 'turban');
});

test('Barbier: Person mit Dienst in Hollerfurt, Preis in Heller', () => {
  const obj = karte.layers.find((l) => l.type === 'objectgroup').objects;
  const jorek = obj.find((o) => o.name === 'jorek');
  assert.equal(jorek.properties.find((p) => p.name === 'dienst').value, 'barbier');
  assert.ok(obj.some((o) => o.type === 'haus' && o.name === 'barbier'));
  assert.ok(Number.isInteger(G.barbierHeller) && G.barbierHeller > 0);
});
