// Browser-Test der Zurück-Taste mit dist/. Aufruf: npm run build && npm run e2e. Braucht Playwright.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = new URL('../../dist/', import.meta.url);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = createServer((q, r) => {
  const path = q.url.split('?')[0].replace(/\/$/, '/index.html');
  try { const body = readFileSync(new URL('.' + path, root)); r.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }); r.end(body); } catch { r.writeHead(404); r.end(); }
}).listen(0);
await new Promise((r) => server.once('listening', r));
const browser = await chromium.launch();
let failed = false;
try {
  const ctx = await browser.newContext({ viewport: { width: 839, height: 412 }, hasTouch: true, isMobile: true, locale: 'de-DE', serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.__sr); await page.waitForTimeout(1200);
  const cdp = await ctx.newCDPSession(page);
  const stelle = async () => (await cdp.send('Page.getNavigationHistory')).currentIndex, start = await stelle();
  const schritt = async (name, tun, soll) => {
    await tun(); await page.waitForTimeout(400);
    const ist = await page.evaluate(() => ({ mode: __sr.game.mode, settings: !document.getElementById('settings').hidden, service: !document.getElementById('service').hidden }));
    assert.deepEqual({ ...ist, tiefe: await stelle() - start }, { mode: 'welt', settings: false, service: false, ...soll }, name);
    console.log('ok', name);
  };
  const klick = (id) => () => page.evaluate((i) => document.getElementById(i).click(), id), zurueck = () => page.goBack();
  if (await page.evaluate(() => __sr.game.service === 'neu')) {
    await schritt('Pflichtfenster beim ersten Start liegt nicht im Stapel', () => {}, { service: true, tiefe: 0 });
    await page.fill('#neu-name', 'Tester');
    await page.evaluate(() => { [...document.querySelectorAll('#service-body button.primary')].at(-1).click(); });
    await page.waitForTimeout(600);
    if (await page.evaluate(() => !!__sr.game.service)) throw new Error('Pflichtfenster noch offen');
  }
  await page.evaluate(() => { __sr.game.dialog = null; __sr.game.flags.prolog = false; });
  await schritt('Welt', () => {}, { tiefe: 0 });
  await schritt('Einstellungen', klick('btn-gear'), { settings: true, tiefe: 1 });
  await schritt('Zurück schließt Einstellungen', zurueck, { tiefe: 0 });
  await schritt('Charakter', () => page.evaluate(() => __sr.openService('charakter')), { service: true, tiefe: 1 });
  await schritt('Zurück schließt Charakter', zurueck, { tiefe: 0 });
  await schritt('Riss', () => page.evaluate(() => { __sr.enterRift('gilde', 1); }), { mode: 'riss', tiefe: 1 });
  await schritt('Zurück hält den Riss an', zurueck, { mode: 'riss', settings: true, tiefe: 0 });
  await schritt('Weiter im Riss', klick('btn-close'), { mode: 'riss', tiefe: 1 });
  await schritt('Einstellungen im Riss', klick('btn-gear'), { mode: 'riss', settings: true, tiefe: 2 });
  await schritt('Zurück in den Riss', zurueck, { mode: 'riss', tiefe: 1 });
  assert.deepEqual(errors, []);
} catch (e) { failed = true; console.log('FEHLER', e.message); } finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
