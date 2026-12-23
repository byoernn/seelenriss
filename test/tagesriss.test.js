import test from 'node:test';
import assert from 'node:assert/strict';
import { tagesInfo, ebenenSeed, versuchEnde, tagesStand, REGELN } from '../src/game/tagesriss.js';

test('Tagesriss: gleicher Tag, gleicher Riss; andere Tage wechseln', () => {
  const a = tagesInfo('2026-12-23'), b = tagesInfo('2026-12-23');
  assert.deepEqual(a, b);
  assert.equal(ebenenSeed(a, 3), ebenenSeed(b, 3));
  assert.notEqual(ebenenSeed(a, 3), ebenenSeed(a, 4));
  const tage = Array.from({ length: 30 }, (_, i) => tagesInfo(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)));
  assert.ok(new Set(tage.map((x) => x.art)).size === 2 && new Set(tage.map((x) => x.regel)).size === REGELN.length);
  assert.ok(tage.every((x) => tagesInfo(x.tag, false).art === 'gilde'));
});

test('Tagesriss: nur der erste Versuch zählt, Serie über Tage', () => {
  const w = {};
  assert.deepEqual(versuchEnde(w, '2026-12-23', 4, 300).belohnung, { splitter: 4, material: 8 });
  assert.equal(versuchEnde(w, '2026-12-23', 9, 100).gewertet, false);
  assert.equal(w.tagesriss.ebene, 4);
  versuchEnde(w, '2026-12-24', 2, 50); assert.equal(w.tagesriss.serie, 2);
  versuchEnde(w, '2026-12-26', 2, 50); assert.equal(w.tagesriss.serie, 1);
  assert.equal(w.tagesriss.besteSerie, 2);
  tagesStand(w, '2026-12-28'); assert.equal(w.tagesriss.serie, 0);
});
