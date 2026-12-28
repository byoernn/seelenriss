// Seelensystem im Browser: Kosten an den Knöpfen, Heilen, Kristalle, Bilanz, ehrliche Ansage, Niederlage. Echter Touch.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten } from './hilfe.js';

let S;
before(async () => { S = await starten({ sprache: 'en-US' }); });
after(async () => { await S.ende(); });
/** Riss ohne Gegner und ohne Zonen, mit bekanntem Vorrat. */
const ruhig = async (o = {}, art = 'gilde', ebene = 1) => {
  await S.riss(art, ebene);
  await S.ev((o) => {
    const g = window.__sr.game, r = g.run; g.hint = null; r.map.zonen = []; for (const m of r.mobs) m.state = 'weg';
    Object.assign(g.hero, { seelenkraft: 100, hp: 20, traenke: 1, seelenkristalle: 1, kraftkristalle: 1, crystals: [{ art: 'wirbel', element: 'glut', stufe: 3, eigenschaften: ['prallt'], schaden: 30, abklingen: 60, ziel: 'selbst', passiv: { art: 'tempo', wert: 0 } }, null, null] }, o);
  }, o);
  await S.warten(150);
};
const held = () => S.ev(() => { const h = window.__sr.game.hero; return { sk: h.seelenkraft, hp: h.hp, max: h.hpMax, tee: h.traenke, s: h.seelenkristalle, k: h.kraftkristalle, tot: h.tot }; });

test('Kosten stehen an den Knöpfen, Tippen setzt Seelenkraft ein', async () => {
  await S.held(); await ruhig();
  assert.equal(await S.page.locator('#btn-k0 .zahl').textContent(), '39');
  assert.equal(await S.page.locator('#btn-heilen .zahl').textContent(), '32');
  await S.tippen('#btn-k0'); await S.warten(150);
  assert.equal((await held()).sk, 61);
  await S.tippen('#btn-heilen'); await S.warten(150);
  const h = await held(); assert.equal(h.sk, 29); assert.equal(h.hp, Math.min(h.max, 20 + Math.round(h.max * 0.9)));
  await S.ev(() => { window.__sr.game.hero.seelenkraft = 3; }); await S.warten(150);
  assert.ok(await S.page.locator('#btn-k0.arm').count(), 'zu teuer: Knopf ist dunkel');
});

test('Tee, Seelenkristall und Kraftkristall: antippen, danach verschwindet der leere Knopf', async () => {
  await ruhig();
  for (const id of ['#btn-trank', '#btn-seelenkristall', '#btn-kraftkristall']) { await S.tippen(id); await S.warten(1150); assert.equal(await S.page.locator(id).isVisible(), false, id); }
  const h = await held(); assert.deepEqual([h.tee, h.s, h.k], [0, 0, 0]); assert.equal(h.sk, 120);
});

test('Kein Kampfknopf verdeckt einen anderen', async () => {
  for (const [w, h] of [[844, 390], [640, 360]]) {
    await S.page.setViewportSize({ width: w, height: h });
    await ruhig(); await S.ev(() => { document.getElementById('btn-bann').hidden = false; });
    const r = await S.ev(() => { document.getElementById('btn-bann').hidden = false; return [...document.querySelectorAll('#combat button')].filter((b) => !b.hidden).map((b) => { const q = b.getBoundingClientRect(); return [b.id, q.left + q.width / 2, q.top + q.height / 2, Math.min(q.width, q.height) / 2, q.left, q.top]; }); });
    for (const a of r) { assert.ok(a[4] >= 0 && a[5] >= 0, a[0]); for (const b of r) if (a[0] < b[0] && ![a[0], b[0]].includes('btn-dodge')) assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) >= a[3] + b[3], `${a[0]} ${b[0]}`); }
  }
  await S.page.setViewportSize({ width: 844, height: 390 });
});

test('Vor dem Riss und nach der Ebene: ehrliche Ansage und Bilanz', async () => {
  await S.ev(() => { const s = window.__sr, g = s.game; g.run = null; g.mode = 'welt'; g.world.lauf = null; g.hero.seelenkraft = 10; g.dialog = null; s.askGilde('gilde'); g.dialog.then(); g.dialog = null; });
  assert.match(await S.page.locator('#choice .frage').textContent(), /next defeat is final.*30.*10/);
  await S.ev(() => { document.getElementById('choice').hidden = true; window.__sr.game.choice = null; });
  await ruhig({ moosbeeren: 1 });
  await S.ev(() => { const r = window.__sr.game.run, z = r.map.objects.find((o) => o.type === 'herz'); r.bilanz = { gesammelt: 60, eingesetzt: 24, verloren: 0 }; r.p.x = z.x; r.p.y = z.y + 20; });
  await S.page.waitForSelector('#choice .frage');
  assert.match(await S.page.locator('#choice .frage').textContent(), /60 gathered, 24 spent, 0 lost, 100 left/);
  const b = S.page.locator('#choice button', { hasText: 'moss berry' }); await b.tap();
  assert.equal((await held()).sk, 104);
  assert.equal(await b.count(), 0, 'nur einmal je Ebene');
  await S.ev(() => { document.getElementById('choice').hidden = true; window.__sr.game.choice = null; });
});

test('Niederlage kostet Seelenkraft und nennt die Zahlen; im Tutorial kostet sie nichts', async () => {
  await ruhig({ seelenkraft: 100 });
  await S.ev(() => { const g = window.__sr.game; g.hero.hp = 0; g.run.ende = 'niederlage'; });
  await S.page.waitForFunction(() => window.__sr.game.mode === 'welt' && window.__sr.game.dialog);
  assert.match(await S.ev(() => window.__sr.game.dialog.lines.join(' ')), /takes 30 soul power. You have 70 left/);
  let h = await held(); assert.equal(h.sk, 70); assert.equal(h.hp, h.max); assert.equal(h.tot, false);
  await ruhig({ seelenkraft: 0 }, 'tutorial');
  await S.ev(() => { const g = window.__sr.game; g.hero.hp = 0; g.run.ende = 'niederlage'; });
  await S.page.waitForFunction(() => window.__sr.game.mode === 'welt' && window.__sr.game.dialog);
  h = await held(); assert.equal(h.sk, 0); assert.equal(h.tot, false);
});

test('Alter Spielstand mit Seelenleiste lädt und spielt weiter', async () => {
  await S.ev(async () => { const g = window.__sr.game; Object.assign(g.hero, { soul: 35 }); delete g.hero.seelenkristalle; delete g.hero.kraftkristalle; g.hero.seelenkraft = 77; g.world.lauf = null; await window.__sr.persist(); });
  await S.neuLaden();
  const h = await S.ev(() => { const h = window.__sr.game.hero; return [h.soul, h.seelenkraft, h.seelenkristalle, h.kraftkristalle]; });
  assert.deepEqual([h[0] ?? null, ...h.slice(1)], [null, 77, 1, 1]);
});

test('Keine Fehler in der Konsole', () => assert.deepEqual(S.fehler, []));
