// Betrieb: Version aus einer Quelle, Header, Sprachwahl.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { waehleSprache } from '../src/i18n/index.js';
import { VERSION } from '../src/diag/log.js';
import { ERFOLGE } from '../src/save/progress.js';
import de from '../src/i18n/de.json' with { type: 'json' };
import en from '../src/i18n/en.json' with { type: 'json' };
const lies = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Version: package.json, package-lock.json und oberster Eintrag im CHANGELOG sind gleich', () => {
  const v = JSON.parse(lies('package.json')).version, lock = JSON.parse(lies('package-lock.json'));
  assert.equal(VERSION, v); assert.equal(lock.version, v); assert.equal(lock.packages[''].version, v);
  assert.equal(lies('CHANGELOG.md').match(/^## (\S+)/m)[1], v);
});
test('Header: strenge CSP ohne Einbettung und ohne unsafe', () => {
  const h = lies('public/_headers'), csp = h.match(/Content-Security-Policy: (.*)/)[1];
  for (const x of ["default-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'none'"]) assert.ok(csp.includes(x), x);
  assert.doesNotMatch(csp, /unsafe|https?:|\*/);
});
test('Sprache: Einstellung vor Gerät, sonst Deutsch oder Englisch', () => {
  assert.equal(waehleSprache('en', ['de-DE']), 'en'); assert.equal(waehleSprache(null, ['fr-FR', 'de-CH', 'en']), 'de');
  assert.equal(waehleSprache(null, ['fr-FR']), 'en'); assert.equal(waehleSprache('xx', []), 'de');
});
test('Kataloge haben dieselben Schlüssel, jeder Erfolg hat einen Titel', () => {
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
  for (const [id] of ERFOLGE) assert.ok(de['erfolg.' + id] && en['erfolg.' + id], id);
});
