import test from 'node:test';
import assert from 'node:assert/strict';
import { ankaufRest, materialVerkaufen, besitztKleid, kleidNehmen } from '../src/game/laden.js';
import { KLEIDUNG, KLEIDUNG_START, zufallsAussehen, normAussehen } from '../src/art/chars.js';
import { G } from '../src/game/geld.js';

const held = () => ({ heller: 100, material: 30, aussehen: { kleidung: 0 } });

test('Ankauf: Preis pro Stück, Grenze pro Tag, neuer Tag setzt zurück', () => {
  const h = held();
  assert.equal(materialVerkaufen(h, 5, '2026-12-22'), 5);
  assert.equal(h.heller, 100 + 5 * G.materialHeller);
  assert.equal(materialVerkaufen(h, 100, '2026-12-22'), G.ankaufProTag - 5);
  assert.equal(ankaufRest(h, '2026-12-22'), 0);
  assert.equal(materialVerkaufen(h, 1, '2026-12-22'), 0);
  assert.equal(ankaufRest(h, '2026-12-23'), G.ankaufProTag);
});

test('Kleidung: Start-Kleidung frei, Händlerware einmal kaufen, nie beim Anlegen', () => {
  const h = held();
  assert.ok(besitztKleid(h, KLEIDUNG_START - 1) && !besitztKleid(h, KLEIDUNG_START));
  assert.ok(kleidNehmen(h, 3)); assert.equal(h.heller, 100);
  assert.ok(kleidNehmen(h, KLEIDUNG_START)); assert.equal(h.heller, 100 - G.kleidHeller);
  assert.ok(kleidNehmen(h, 1) && kleidNehmen(h, KLEIDUNG_START)); assert.equal(h.heller, 100 - G.kleidHeller);
  h.heller = 0; assert.equal(kleidNehmen(h, KLEIDUNG_START + 1), false);
  assert.equal(normAussehen({ kleidung: KLEIDUNG.length - 1 }).kleidung, KLEIDUNG.length - 1);
  for (let i = 0; i < 200; i++) assert.ok(zufallsAussehen().kleidung < KLEIDUNG_START);
});
