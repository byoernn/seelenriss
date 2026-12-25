import test from 'node:test';
import assert from 'node:assert/strict';
import opentype from 'opentype.js';
import { baueSchrift } from '../tools/schrift.mjs';
import { GLYPHEN } from '../src/art/font.js';

test('Webschrift aus der Pixelschrift: gültig, alle Zeichen, Grundlinie unter Zeile 7', () => {
  const buf = baueSchrift();
  const f = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
  assert.equal(f.names.fontFamily.en, 'Seelenriss Pixel');
  for (const ch of Object.keys(GLYPHEN)) assert.ok(f.charToGlyphIndex(ch) > 0, ch);
  const H = f.charToGlyph('H').getBoundingBox();
  assert.deepEqual([H.y1, H.y2], [0, 700]);
  const a = f.charToGlyph('a').getBoundingBox();
  assert.equal(a.y1, 0, '„a“ steht auf der Grundlinie');
});

test('Schrift: gleicher Inhalt zu jeder Uhrzeit', async () => {
  const a = baueSchrift();
  await new Promise((r) => setTimeout(r, 1100));
  assert.ok(a.equals(baueSchrift()));
});
