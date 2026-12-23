// Betrieb im Browser: Sprache wechseln ohne Verlust, Erfolge, Bildrate in echter Zeit, CSP. Echter Touch.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten } from './hilfe.js';

let S;
before(async () => { S = await starten(); await S.held(); });
after(async () => { await S.ende(); });
const sprache = async (k) => { await Promise.all([S.page.waitForEvent('load'), S.page.locator(`[data-sprache=${k}]`).tap()]); await S.page.locator('#btn-start').waitFor(); };

test('Sprache wechselt im Riss und auf dem Titelbild, der Lauf bleibt', async () => {
  await S.riss('gilde', 3); await S.warten(300);
  await S.tippen('#btn-pause'); await S.tippen('#btn-pause-einst');
  await sprache('en');
  assert.equal(await S.page.locator('#btn-start').textContent(), 'Continue');
  await S.tippen('#btn-titel-einst'); await sprache('de');
  assert.equal(await S.page.locator('#btn-start').textContent(), 'Weiterspielen');
  assert.equal(await S.ev(() => document.documentElement.lang), 'de');
  await S.los(); await S.warten(200);
  assert.deepEqual(await S.ev(() => [window.__sr.game.mode, window.__sr.game.ebene]), ['riss', 3]);
});

test('Erfolge stehen im Fenster Charakter, neue erscheinen als Band', async () => {
  await S.ev(async () => { const s = window.__sr, g = s.game; g.run = null; g.mode = 'welt'; g.dialog = null; g.hint = null; s.weiter?.(); g.erfolge = []; g.hero.level = 10; await s.persist(); });
  assert.ok(await S.ev(() => window.__sr.game.erfolge.some((e) => e.id === 'level10')));
  await S.ev(() => window.__sr.openService('charakter'));
  await S.page.getByRole('button', { name: 'Erfolge' }).tap();
  assert.equal(await S.page.locator('.karte').count(), 32);
  assert.ok(await S.page.locator('.karte:not(.leer)', { hasText: 'Level 10 erreicht' }).isVisible());
});

test('Bildrate rechnet mit echter Zeit: Bei 5 Bildern pro Sekunde zeigt sie keine 20', async () => {
  await S.ev(() => { const s = window.__sr; s.settings.fps = true; const r = window.requestAnimationFrame; window.requestAnimationFrame = (f) => setTimeout(() => r(f), 200); });
  await S.warten(2200);
  const n = parseInt(await S.page.locator('#fps').textContent(), 10);
  assert.ok(n > 0 && n <= 6, String(n));
});
test('Keine Fehler in der Konsole, auch nicht mit den Headern von Cloudflare', () => assert.deepEqual(S.fehler, []));
