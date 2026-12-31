// Zwei Fenster mit demselben Spielstand: Das ältere überschreibt den neueren Stand nie. Es lädt neu.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten } from './hilfe.js';

let S, zwei;
before(async () => { S = await starten(); await S.held(); });
after(async () => { await S.ende(); });
/** Der gespeicherte Stand, nicht der im Arbeitsspeicher. */
const stand = () => S.ev(() => new Promise((ok) => {
  const r = indexedDB.open('seelenriss');
  r.onsuccess = () => { const t = r.result.transaction(['world', 'characters']), w = t.objectStore('world').get('stand'), c = t.objectStore('characters').getAll(); t.oncomplete = () => { r.result.close(); ok({ w: w.result, c: c.result }); }; };
}));
const oeffnen = async () => {
  const p = await S.context.newPage(); p.on('pageerror', (e) => S.fehler.push(e.message));
  await p.goto(S.page.url()); await p.locator('#btn-start').tap(); await p.waitForFunction(() => window.__sr?.game && !window.__sr.game.titel);
  return p;
};
const reich = (p, xp) => p.evaluate(async (n) => { window.__sr.game.hero.heller = n; window.__sr.game.flags.kapitel2 = true; await window.__sr.persist(); }, xp);
const verstecken = (p) => p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
const titel = (p) => p.waitForFunction(() => window.__sr?.game.titel, null, { timeout: 8000 });

test('Ein Fenster speichert mehrmals gleichzeitig, ohne sich selbst für veraltet zu halten', async () => {
  await S.ev(async () => { window.__blieb = true; const g = window.__sr.game.hero; await Promise.all([1, 2, 3, 4].map((n) => { g.heller = n; return window.__sr.persist(); })); });
  await S.ev(() => dispatchEvent(new Event('focus'))); await S.warten(400);
  assert.equal((await stand()).c[0].heller, 4); assert.equal(await S.ev(() => window.__blieb), true, 'nicht neu geladen');
});

test('Ein Stand kurz vor dem Schließen kommt noch an', async () => {
  for (const n of [55, 56, 57]) { await S.ev((n) => { window.__sr.game.hero.heller = n; window.__sr.persist(); location.reload(); }, n).catch(() => {}); await titel(S.page); assert.equal((await stand()).c[0].heller, n); await S.los(); }
});

test('Älteres Fenster geht in den Hintergrund: Der neuere Stand bleibt', async () => {
  zwei = await oeffnen(); await reich(zwei, 777);
  await verstecken(S.page); await S.warten(500);
  const s = await stand();
  assert.equal(s.c[0].heller, 777); assert.equal(s.w.flags.kapitel2, true);
  await titel(S.page); await S.los();
  assert.equal(await S.ev(() => window.__sr.game.hero.heller), 777, 'zeigt nach dem Neuladen den neuen Stand');
});

test('Zurückkehren in ein älteres Fenster lädt den neuen Stand, auch am Titelbild', async () => {
  await reich(S.page, 888); await zwei.evaluate(() => dispatchEvent(new Event('focus'))); await titel(zwei);
  await reich(S.page, 999); await zwei.evaluate(() => dispatchEvent(new Event('focus')));
  await zwei.waitForFunction(() => window.__sr?.game.hero.heller === 999, null, { timeout: 8000 });
});

test('Der Fokus beim Öffnen löst kein Neuladen aus', async () => {
  const p = await S.context.newPage(); let mal = 0; p.on('load', () => mal++);
  await p.addInitScript(() => { const i = setInterval(() => dispatchEvent(new Event('focus')), 1); setTimeout(() => clearInterval(i), 1500); });
  await p.goto(S.page.url()); await p.locator('#btn-start').waitFor(); await S.warten(1800);
  assert.equal(mal, 1); await p.close();
});

test('Gelöschter Stand kommt aus dem anderen Fenster nicht zurück', async () => {
  await zwei.locator('#btn-start').tap(); await zwei.waitForFunction(() => !window.__sr.game.titel);
  zwei.on('dialog', (d) => d.accept()); await zwei.evaluate(() => document.getElementById('btn-wipe').click());
  await zwei.waitForFunction(() => window.__sr?.game.titel || window.__sr?.game.service);
  await S.ev(() => window.__sr.persist().catch(() => {})).catch(() => {}); await S.warten(500);
  const s = await stand().catch(async () => { await S.warten(800); return stand(); });
  assert.equal(s.w, undefined); assert.equal(s.c.length, 0);
});

test('Eine geladene Sicherung gilt nach dem Neuladen', async () => {
  await S.neuLaden(); await S.held(); await reich(S.page, 10);
  const { w, c } = await stand(); c[0].heller = 4321;
  await S.ev(() => { window.confirm = () => true; });
  const [wahl] = await Promise.all([S.page.waitForEvent('filechooser'), S.ev(() => document.getElementById('btn-sicherung-laden').click())]);
  await wahl.setFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ spiel: 'seelenriss', format: 1, datum: '2026-12-31', world: w, characters: c })) });
  await titel(S.page); await S.warten(400);
  assert.equal((await stand()).c[0].heller, 4321);
  assert.deepEqual(S.fehler, []);
});
