import test from 'node:test';
import assert from 'node:assert/strict';
import { STUECKE } from '../src/audio/klang.js';

test('Musik: alle Stücke vollständig, Noten im hörbaren Bereich, eigene Stücke für Fenn, Moor und Grund', () => {
  for (const k of ['stadt', 'umland', 'gilde', 'wald', 'fenn', 'moor', 'grund']) assert.ok(STUECKE[k], k);
  for (const [k, s] of Object.entries(STUECKE)) {
    assert.equal(s.noten.length, s.akk.length, k);
    for (const t of s.noten) {
      assert.equal(t.length, 8, k);
      for (const n of t) if (n !== null) assert.ok(n >= 55 && n <= 84 && Number.isInteger(n), `${k}: ${n}`);
    }
    for (const a of s.akk) for (const n of a) assert.ok(n >= 21 && n <= 72 && Number.isInteger(n), `${k}: ${n}`);
  }
});
