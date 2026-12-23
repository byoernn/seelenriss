// Vertrauen: Pause, Fortsetzen, Niederlage und Tod, Knöpfe im Kampf. Echter Touch, Handy quer.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten } from './hilfe.js';

let S;
before(async () => { S = await starten(); });
after(async () => { await S.ende(); });
const tick = () => S.ev(() => window.__sr.game.run?.tick);
const steht = async () => { const a = await tick(); await S.warten(400); return (await tick()) === a; };

test('Auswahl beim Anlegen ist sichtbar und angesagt', async () => {
  const wahl = () => S.ev(() => [...document.querySelectorAll('#service-body [aria-pressed]')].filter((b) => /Nebelweber|Klingenwacht/.test(b.textContent)).map((b) => [b.getAttribute('aria-pressed'), getComputedStyle(b).borderImageSource]));
  let w = await wahl();
  assert.deepEqual(w.map((x) => x[0]), ['true', 'false']);
  assert.notEqual(w[0][1], w[1][1], 'gewählter Knopf sieht anders aus');
  const b = S.page.locator('#service-body button', { hasText: 'Nebelweber' });
  await b.scrollIntoViewIfNeeded(); await b.tap();
  w = await wahl();
  assert.deepEqual(w.map((x) => x[0]), ['false', 'true']);
  assert.equal(await S.page.locator('#opt-debug').count(), 0);
});

test('Pause: Knopf, Einstellungen, Hintergrund', async () => {
  await S.held(); await S.riss(); await S.warten(300);
  assert.equal(await steht(), false);
  await S.tippen('#btn-pause');
  assert.ok(await steht(), 'Pause hält an');
  await S.tippen('#btn-pause-einst');
  assert.ok(await S.page.locator('#settings').isVisible());
  await S.ev(() => { document.getElementById('settings').hidden = true; });
  assert.ok(await steht(), 'nach den Einstellungen noch Pause');
  await S.tippen('#btn-weiter');
  assert.equal(await steht(), false, 'läuft weiter');
  await S.ev(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  assert.ok(await S.page.locator('#pause').isVisible(), 'Rückkehr zeigt die Pause');
  await S.tippen('#btn-weiter');
  await S.page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await steht(), 'Hochformat hält an');
  await S.page.setViewportSize({ width: 844, height: 390 });
  await S.tippen('#btn-weiter');
});

test('Neu laden setzt den Abstieg genau fort', async () => {
  await S.riss('gilde', 3); await S.warten(200);
  const vorher = await S.ev(async () => {
    const g = window.__sr.game; g.hero.xp += 300; g.hero.seelenkraft += 300; g.hero.hp = 41; g.run.mobs[0].hp = 3; g.run.mobs[1].state = 'weg'; g.run.beute.roh = 7;
    window.__sr.pausieren(); await window.__sr.persist();
    return { xp: g.hero.xp, hp: g.hero.hp, tick: g.run.tick, roh: g.run.beute.roh, m: g.run.mobs.map((m) => [m.state, m.hp, m.x]) };
  });
  await S.neuLaden();
  await S.page.waitForFunction(() => window.__sr.game.run);
  const nachher = await S.ev(() => { const g = window.__sr.game; return { xp: g.hero.xp, hp: g.hero.hp, tick: g.run.tick, roh: g.run.beute.roh, m: g.run.mobs.map((m) => [m.state, m.hp, m.x]) }; });
  assert.deepEqual(nachher, vorher);
  assert.equal(await S.ev(() => window.__sr.game.ebene), 3);
  assert.ok(await S.page.locator('#pause').isVisible());
  await S.tippen('#btn-weiter');
});

test('Tagesriss: Neu laden behält den Versuch, der Charakter bleibt unverändert', async () => {
  await S.ev(() => { const g = window.__sr.game; g.run = null; g.mode = 'welt'; window.__sr.tagesriss(); });
  await S.page.locator('#choice button').first().tap();
  await S.page.waitForFunction(() => window.__sr.game.tages && window.__sr.game.run);
  await S.ev(async () => { window.__sr.game.hero.xp += 5000; window.__sr.pausieren(); await window.__sr.persist(); });
  await S.neuLaden(); await S.page.waitForFunction(() => window.__sr.game.run);
  const s = await S.ev(() => { const g = window.__sr.game; return { t: !!g.tages, plus: g.hero.xp - g.tages.snap.xp }; });
  assert.deepEqual(s, { t: true, plus: 5000 });
  await S.tippen('#btn-weiter');
  await S.ev(() => window.__sr.beenden('raus')); await S.page.waitForFunction(() => window.__sr.game.mode === 'welt');
});

test('Ein gehaltener Schlag zerschlägt nicht, ein neuer Druck schon', async () => {
  await S.riss();
  await S.ev(() => { const g = window.__sr.game, m = g.run.mobs[0]; for (const o of g.run.mobs.slice(1)) o.state = 'weg'; m.hp = Math.ceil(m.hpMax * 0.26); m.st = {}; g.run.p.x = m.x - 14; g.run.p.y = m.y; });
  await S.druecken('#btn-hit');
  await S.page.waitForFunction(() => window.__sr.game.run.mobs[0].state === 'erschoepft');
  await S.warten(1500);
  assert.equal(await S.ev(() => window.__sr.game.run.mobs[0].state), 'erschoepft');
  await S.loslassen(); await S.warten(80);
  await S.tippen('#btn-hit'); await S.warten(500);
  assert.equal(await S.ev(() => window.__sr.game.run.mobs[0].state), 'weg');
});

for (const [w, h] of [[844, 390], [640, 360]]) test(`Bannen verdeckt keinen anderen Knopf (${w} × ${h})`, async () => {
  await S.page.setViewportSize({ width: w, height: h });
  await S.riss();
  await S.ev(() => { const g = window.__sr.game, m = g.run.mobs[0]; for (const o of g.run.mobs.slice(1)) o.state = 'weg'; m.state = 'erschoepft'; m.t = 9000; g.run.p.x = m.x - 14; g.run.p.y = m.y; g.hero.seelenkraft = 900; g.hero.traenke = 2; g.hero.bannkristalle = 3; });
  await S.page.locator('#btn-bann').waitFor({ state: 'visible' });
  const drauf = await S.ev(() => {
    const k = [...document.querySelectorAll('#combat button, #btn-pause')].filter((b) => !b.hidden).map((b) => [b.id, b.getBoundingClientRect()]), r = [];
    for (const [a, A] of k) for (const [b, B] of k) if (a < b && A.left < B.right && A.right > B.left && A.top < B.bottom && A.bottom > B.top) {
      // runde Knöpfe: nur echte Überschneidung der Kreise zählt
      const d = Math.hypot(A.x + A.width / 2 - B.x - B.width / 2, A.y + A.height / 2 - B.y - B.height / 2);
      if (d < (Math.min(A.width, A.height) + Math.min(B.width, B.height)) / 2) r.push(a + '/' + b);
    }
    return r;
  });
  assert.deepEqual(drauf, []);
  await S.page.setViewportSize({ width: 844, height: 390 });
});

test('Tod steht im Speicher, bevor das Bild dunkel wird', async () => {
  await S.held('hardcore'); await S.riss();
  const id = await S.ev(() => window.__sr.game.hero.id);
  await S.ev(() => { const g = window.__sr.game; g.hero.soul = 1; g.hero.hp = 0; g.run.ende = 'seelenreissen'; });
  await S.page.waitForFunction(() => window.__sr.game.run?.zu);
  await S.neuLaden();
  await S.page.waitForFunction(() => window.__sr.game.service === 'neu');
  assert.ok(await S.ev(async (id) => (await window.__sr.api.characters()).find((h) => h.id === id).tot, id));
  assert.equal(await S.ev(() => window.__sr.game.world.gedenktafel.length), 1);
});

test('Keine Fehler in der Konsole', () => assert.deepEqual(S.fehler, []));
