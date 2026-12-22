import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const de = JSON.parse(readFileSync('src/i18n/de.json', 'utf8'));
const en = JSON.parse(readFileSync('src/i18n/en.json', 'utf8'));

test('de.json und en.json haben dieselben Schlüssel', () => {
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
});

test('alle Schlüssel aus index.html und Code existieren', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const keys = [...html.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map((m) => m[1]);
  for (const f of ['src/main.js']) {
    keys.push(...[...readFileSync(f, 'utf8').matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]));
  }
  for (const k of keys) assert.ok(k in de, k);
});
