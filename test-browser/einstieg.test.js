// Einstieg: Titelbild, Altershinweis, Klasse mit Figur, Name mit Vorschlag, Aussehen überspringbar. Echter Touch.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten } from './hilfe.js';

let S;
before(async () => { S = await starten({ titel: true }); });
after(async () => { await S.ende(); });

test('Titelbild mit Altershinweis vor dem ersten Start, die Welt steht so lange', async () => {
  assert.match(await S.page.locator('#titel-alter').textContent(), /Ab 12 Jahren.*für immer sterben/);
  assert.ok(await S.page.locator('#titel-alter').isVisible());
  assert.equal(await S.page.locator('#btn-start').textContent(), 'Spielen');
  assert.equal(await S.page.locator('#btn-gear').isVisible(), false);
  assert.equal(await S.ev(() => window.__sr.game.service || window.__sr.game.dialog), null);
});

test('Einstellungen vom Titelbild zeigen Info mit Altersangabe', async () => {
  await S.tippen('#btn-titel-einst');
  assert.equal(await S.page.locator('#settings p', { hasText: 'Ab 12 Jahren' }).count(), 1);
  await S.page.locator('#btn-close').tap();
  assert.ok(await S.page.locator('#titel').isVisible());
});

test('Mit 3 Berührungen zum Charakter: Spielen, Weiter, Anlegen', async () => {
  await S.los();
  assert.equal(await S.page.locator('.klassen canvas').count(), 4, 'jede Klasse zeigt ihre Figur');
  await S.page.locator('[data-klasse=klingenlaeufer]').tap();
  await S.tippen('#service-body .primary');
  const name = await S.page.locator('#neu-name').inputValue();
  assert.ok(name.length > 1, 'Name vorgeschlagen');
  await S.page.getByRole('button', { name: 'Vorschlag' }).tap();
  const neu = await S.page.locator('#neu-name').inputValue(); assert.notEqual(neu, name);
  // Der Hinweis auf den endgültigen Tod ist ohne Scrollen zu sehen.
  const h = await S.page.locator('.anlegen .hint', { hasText: 'für immer' }).boundingBox(), f = await S.page.locator('.fuss').boundingBox();
  assert.ok(h.y + h.height <= f.y + 1, JSON.stringify([h, f]));
  await S.tippen('#service-body .primary');
  await S.page.waitForFunction(() => !!window.__sr.game.dialog, null, { timeout: 8000 });
  assert.deepEqual(await S.ev(() => [window.__sr.game.hero.name, window.__sr.game.hero.klasse]), [neu, 'klingenlaeufer']);
});

test('Beim nächsten Start nennt das Titelbild den Charakter', async () => {
  await S.held(); await S.page.reload(); await S.page.locator('#btn-start').waitFor();
  assert.equal(await S.page.locator('#btn-start').textContent(), 'Weiterspielen');
  assert.match(await S.page.locator('#titel-stand').textContent(), /Runa · Klingenwacht · (Level|Lv) 1/);
  await S.los(); assert.equal(await S.ev(() => window.__sr.game.service || null), null);
});
test('Keine Fehler in der Konsole', () => assert.deepEqual(S.fehler, []));
