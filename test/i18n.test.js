import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const de = JSON.parse(readFileSync('src/i18n/de.json', 'utf8'));
const en = JSON.parse(readFileSync('src/i18n/en.json', 'utf8'));
const B = JSON.parse(readFileSync('src/content/bausteine.json', 'utf8'));

test('de.json und en.json haben dieselben Schlüssel', () => {
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
});

test('alle festen Schlüssel aus index.html und Code existieren', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const keys = [...html.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map((m) => m[1]);
  keys.push(...[...readFileSync('src/main.js', 'utf8').matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]));
  for (const k of keys) if (!k.endsWith('.')) assert.ok(k in de, k);
});

test('jeder Baustein und jede Fähigkeit hat einen Text', () => {
  const need = [
    ...Object.keys(B.forms).map((x) => 'form.' + x),
    ...Object.keys(B.elements).map((x) => 'el.' + x),
    ...B.traits.map((x) => 'trait.' + x),
    ...Object.keys(B.husks).map((x) => 'husk.' + x),
    ...Object.keys(B.abilities).map((x) => 'kind.' + x),
    ...Object.keys(B.passives).map((x) => 'pas.' + x),
    'rarity.gewoehnlich', 'rarity.selten', 'rarity.alt',
    'result.anchor', 'result.collapse', 'result.soulTear',
  ];
  for (const k of need) assert.ok(k in de, k);
});
