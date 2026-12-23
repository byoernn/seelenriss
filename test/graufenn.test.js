import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadMap, free } from '../src/world/world.js';

const karte = (n) => loadMap(JSON.parse(readFileSync(new URL(`../src/content/karten/${n}.json`, import.meta.url))));

test('Graufenn: Moosbeeren, Moorriss und Häuser sind über Wege und Stege erreichbar', () => {
  const m = karte('graufenn'), S = 4, seen = new Set(), q = [[m.start.x, m.start.y]];
  const key = (x, y) => `${Math.round(x / S)},${Math.round(y / S)}`;
  seen.add(key(m.start.x, m.start.y));
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (seen.has(k) || !free(m, nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  const nah = (x, y) => { for (let j = -16; j <= 16; j += S) for (let i = -16; i <= 16; i += S) if (seen.has(key(x + i, y + j))) return true; return false; };
  const ziele = m.objects.filter((o) => o.type === 'kraut' || o.type === 'riss' || o.type === 'person' || o.type === 'fund');
  assert.ok(ziele.length >= 10);
  for (const o of ziele) assert.ok(nah(o.x, o.y + 4), `${o.type} ${o.name || o.art || ''} bei ${o.x},${o.y} nicht erreichbar`);
  assert.ok(m.doors.some((d) => d.ziel === 'hollerfelder') && m.doors.some((d) => d.ziel === 'fennhaus'));
});

test('Hollerfelder: Weg ins Graufenn erst nach Kapitel 2', () => {
  const m = karte('hollerfelder'), d = m.doors.find((x) => x.ziel === 'graufenn');
  assert.equal(d.flag, 'kapitel2_ende');
  assert.ok(m.objects.some((o) => o.type === 'stamm' && o.ohne === 'kapitel2_ende'));
});
