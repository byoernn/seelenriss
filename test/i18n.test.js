import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const de = JSON.parse(readFileSync('src/i18n/de.json', 'utf8'));
const en = JSON.parse(readFileSync('src/i18n/en.json', 'utf8'));
const B = JSON.parse(readFileSync('src/content/bausteine.json', 'utf8'));

test('de.json und en.json haben dieselben Schlüssel', () => {
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
});

test('alle festen Schlüssel aus index.html und Code existieren', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const keys = [...html.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map((m) => m[1]);
  const files = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => join('src', f));
  for (const f of files) keys.push(...[...readFileSync(f, 'utf8').matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]));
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

test('Klassen, Pfade, Bosse, Werte und Bestiarium haben Texte', () => {
  const CL = JSON.parse(readFileSync('src/content/klassen.json', 'utf8'));
  const T = JSON.parse(readFileSync('src/content/talente.json', 'utf8'));
  const R = JSON.parse(readFileSync('src/content/risse.json', 'utf8'));
  const I = JSON.parse(readFileSync('src/content/ausruestung.json', 'utf8'));
  const need = ['class.klingenwacht', 'class.splitterschuetze', 'mode.normal', 'mode.hardcore'];
  for (const p of Object.keys(T.paths)) {
    need.push('path.' + p, 'pathInfo.' + p);
    for (const st of T.paths[p]) for (const o of st) for (const k of Object.keys(o)) need.push('stat.' + k);
  }
  for (const r of ['gilde', 'wald']) for (const b of Object.values(R[r].bosses)) need.push('boss.' + b.id);
  need.push('rift.wald', 'rift.waldInfo', 'rift.waldLocked', 'town.enter.gilde', 'town.enter.wald');
  for (const list of Object.values(I.bases)) for (const b of list) need.push('stat.' + b.stat);
  for (const e of I.rissgezeichnet) need.push('effect.' + e.id, 'stat.' + e.stat);
  for (const w of Object.keys(CL.weapons)) need.push('weapon.' + w);
  for (const k of ['form', 'el', 'trait', 'husk']) {
    const list = k === 'trait' ? B.traits : Object.keys(B[k === 'el' ? 'elements' : k + 's']);
    for (const x of list) need.push('lore.' + k + '.' + x);
  }
  for (const k of need) assert.ok(k in de, k);
});

test('Szenen, Sprecher und Erinnerungsfetzen haben Texte in beiden Sprachen', async () => {
  const { SCENES } = await import('../src/game/story.js');
  const R = JSON.parse(readFileSync('src/content/risse.json', 'utf8'));
  const need = ['scene.next', 'scene.done', 'scene.memory', 'scene.anchor.carried', 'scene.anchor.chest', 'chapter.0', 'chapter.1', 'chapter.2', 'chapter.3'];
  for (const sc of SCENES) {
    need.push(`scene.${sc.id}.title`);
    sc.lines.forEach((who, i) => need.push('npc.name.' + who, `scene.${sc.id}.${i + 1}`));
    if (sc.memory) need.push(`memory.${sc.memory}.title`, `memory.${sc.memory}.text`);
  }
  for (const r of ['gilde', 'wald']) for (const sec of R[r].sections) need.push('section.' + sec.id);
  for (const k of need) {
    assert.ok(k in de, k);
    assert.ok(k in en, k);
  }
});
