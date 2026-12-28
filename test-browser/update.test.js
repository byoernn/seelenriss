// Update: Eine neue Fassung auf dem Server kommt ohne Zutun an, der Spielstand bleibt.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { starten } from './hilfe.js';

let S; const ersatz = new Map();
before(async () => { S = await starten({ ersatz }); });
after(async () => { await S.ende(); });
test('Neue Fassung erscheint am Titelbild von selbst', async () => {
  await S.held(); await S.page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const lies = (f) => S.ev(async (f) => (await fetch(f, { cache: 'reload' })).text(), f);
  // Neue Fassung nachbilden: geänderte index.html mit passendem Fingerabdruck und neuem Cache-Namen
  const roh = await S.ev(async () => (await (await caches.match('index.html')).text()));
  const neu = roh.replace('<title>Seelenriss</title>', '<title>Seelenriss neu</title>');
  const h = (t) => createHash('sha256').update(t).digest('hex').slice(0, 16);
  const sw = (await lies('sw.js')).replaceAll(h(roh), h(neu)).replace(/const VERSION = '[^']*'/, "const VERSION = 'neu'");
  ersatz.set('/index.html', neu); ersatz.set('/sw.js', sw);
  await S.page.reload(); await S.page.waitForFunction(() => document.title === 'Seelenriss neu', null, { timeout: 12000 });
  await S.los(); assert.equal(await S.ev(() => window.__sr.game.hero.name), 'Runa');
});
