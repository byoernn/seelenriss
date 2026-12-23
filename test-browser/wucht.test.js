// Kampfgefühl im Browser: Zielen durch Ziehen, Trefferpause, Boss-Ansage, Einstellungen.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten } from './hilfe.js';

let S, cdp;
before(async () => { S = await starten(); await S.held(); await S.ev(() => { window.__sr.game.world.gelernt = ["zone_boden", "raub_kraft", "raub_seele", "seelenangriff"]; }); cdp = await S.page.context().newCDPSession(S.page); });
after(async () => { await S.ende(); });
const ziehen = async (sel, dx, dy, zurueck = false) => {
  const b = await S.page.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, T = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p });
  await T('touchStart', [{ x, y }]); for (let i = 1; i <= 5; i++) await T('touchMove', [{ x: x + dx * i / 5, y: y + dy * i / 5 }]);
  if (zurueck) await T('touchMove', [{ x, y }]);
  await T('touchEnd', []);
};
const riss = (e = 1) => S.ev((e) => {
  const s = window.__sr, g = s.game; g.dialog = null; g.choice = null; s.enterRift('gilde', e); g.hint = null; g.hero.seelenkraft = 500; g.run.p.cds = [0, 0, 0];
  g.hero.crystals = [{ art: 'schuss', element: 'glut', stufe: 1, eigenschaften: [], schaden: 5, abklingen: 60, ziel: 'gegner', form: 'kriecher', huelle: 'ratte', biom: 'gilde', passiv: { art: 'tempo', wert: 1 }, schliff: 0, verschmolzen: 0 }, null, null];
}, e);

test('Kristall-Knopf: Ziehen zielt, zurück auf den Knopf bricht ab', async () => {
  await riss(); await S.warten(150);
  await ziehen('#btn-k0', -60, 0, true); await S.warten(120);
  assert.equal(await S.ev(() => window.__sr.game.hero.seelenkraft), 500, 'abgebrochen');
  await ziehen('#btn-k0', 0, -70); await S.warten(120);
  const v = await S.ev(() => { const g = window.__sr.game; return { sk: g.hero.seelenkraft, ...g.run.p.face }; });
  assert.ok(v.sk < 500 && Math.abs(v.x) < 0.01 && v.y < 0, JSON.stringify(v));
});

test('Boss tritt mit Namen auf, Treffer halten das Bild kurz an', async () => {
  await riss(5);
  await S.ev(() => { const r = window.__sr.game.run, m = r.mobs.find((q) => q.c.boss); r.p.iframes = 9999; r.p.x = m.x - 26; r.p.y = m.y; m.hp = m.hpMax = 1e6; });
  await S.page.waitForFunction(() => window.__sr.game.boss?.name);
  await S.ev(() => { const s = window.__sr; s.btn.hitHeld = true; s.maxPause = 0; const f = () => { s.maxPause = Math.max(s.maxPause, s.wuchtStand().pause); if (s.btn.hitHeld) requestAnimationFrame(f); }; f(); });
  await S.page.waitForFunction(() => window.__sr.maxPause > 0.02);
  await S.ev(() => { window.__sr.btn.hitHeld = false; });
});

test('Jeder Kampfknopf hat ein Pixelbild und einen Namen zum Vorlesen', async () => {
  const r = await S.ev(() => [...document.querySelectorAll('#combat button')].filter((b) => !b.hidden).map((b) => [b.id, !!b.querySelector('canvas'), b.getAttribute('aria-label')]));
  assert.ok(r.length >= 6); for (const [id, c, n] of r) assert.ok(c && n, id);
});

test('Wackeln lässt sich abschalten und bleibt gespeichert', async () => {
  await S.tippen('#btn-pause'); await S.tippen('#btn-pause-einst');
  await S.page.locator('#opt-wackeln').tap();
  assert.equal(await S.ev(() => JSON.parse(localStorage.getItem('seelenriss.einstellungen')).wackeln), false);
});
test('Keine Fehler in der Konsole', () => assert.deepEqual(S.fehler, []));
