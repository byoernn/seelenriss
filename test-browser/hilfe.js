// Hilfen für die Browser-Tests: kleiner Server für dist-test/ und ein Handy im Querformat mit echtem Touch.
// Playwright muss auf dem Rechner da sein (global oder im Projekt), es steht nicht in package.json.
import http from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const DIR = new URL('../dist-test/', import.meta.url).pathname;
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.otf': 'font/otf', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };

/** Header aus dist-test/_headers für alle Dateien, wie auf Cloudflare. */
export const headerLesen = (s) => { const o = {}; let an = false; for (const z of s.split('\n')) { if (/^\S/.test(z)) an = z.trim() === '/*'; else if (an && z.includes(':')) { const i = z.indexOf(':'); o[z.slice(0, i).trim()] = z.slice(i + 1).trim(); } } return o; };
export async function starten({ w = 844, h = 390, sprache = 'de-DE', kopf = {}, titel = false, ersatz = null } = {}) {
  kopf = { ...headerLesen(readFileSync(join(DIR, '_headers'), 'utf8')), ...kopf };
  const server = http.createServer((q, a) => {
    let p = q.url.split('?')[0];
    if (p.endsWith('/')) p += 'index.html';
    const f = join(DIR, p);
    if (!existsSync(f)) { a.statusCode = 404; return a.end(); }
    a.writeHead(200, { 'content-type': TYP[extname(f)] || 'application/octet-stream', ...kopf });
    a.end(ersatz?.get(p) ?? readFileSync(f)); // ersatz: neue Fassung einzelner Dateien (Update-Test)
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale: sprache });
  const page = await context.newPage(), fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await page.goto(`http://localhost:${server.address().port}/`);
  /** Vom Titelbild ins Spiel. */
  const los = async () => {
    await page.locator('#btn-start').tap();
    await page.waitForFunction(() => window.__sr?.game.service || !window.__sr?.game.flags.prolog);
  };
  if (titel) await page.locator('#btn-start').waitFor(); else await los();
  const cdp = await context.newCDPSession(page);
  const S = {
    page, context, cdp, fehler, los,
    ev: (f, a) => page.evaluate(f, a),
    warten: (ms) => page.waitForTimeout(ms),
    mitte: async (s) => { const b = await page.locator(s).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; },
    tippen: async (s) => { const m = await S.mitte(s); await page.touchscreen.tap(m.x, m.y); },
    druecken: async (s) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [await S.mitte(s)] }),
    loslassen: () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
    /** Legt einen Charakter an und überspringt Prolog und Tutorial. */
    held: (modus = 'normal', klasse = 'klingenwacht') => page.evaluate(async ([modus, klasse]) => {
      const s = window.__sr;
      await s.api.createHero({ name: 'Runa', klasse, modus, aussehen: { haut: 1, frisur: 0, haar: 2, form: 0, bart: 0, brille: false, kleidung: 0 } });
      Object.assign(s.game.flags, { prolog: false, tutorial: true, kapitel1: true });
      document.getElementById('service').hidden = true; s.game.service = null; s.game.dialog = null;
      await s.persist();
    }, [modus, klasse]),
    riss: (art = 'gilde', ebene = 1) => page.evaluate(([a, e]) => { window.__sr.game.dialog = null; window.__sr.enterRift(a, e); }, [art, ebene]),
    neuLaden: async () => { await page.reload(); await los(); },
    ende: async () => { await browser.close(); server.close(); },
  };
  return S;
}
