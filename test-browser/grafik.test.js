// Grafik: Jede Form hat eigene Bewegungsbilder, jede Klasse einen eigenen Umriss, jeder Waldabschnitt ein eigenes Bild.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten } from './hilfe.js';

let S;
before(async () => { S = await starten(); await S.held(); });
after(async () => { await S.ende(); });

test('Wesen: Laufen, Anlauf, Angriff, Treffer und Erschöpfung sehen verschieden aus', async () => {
  const r = await S.ev(() => {
    const bild = (b) => { const a = b.cv.getContext('2d').getImageData(0, 0, b.cv.width, b.cv.height).data; let h = 0, rand = 0; for (let i = 0; i < a.length; i += 4) { h = (h * 31 + a[i] + a[i + 1] * 3 + a[i + 3]) | 0; const x = i / 4 % b.cv.width, y = Math.floor(i / 4 / b.cv.width); if (a[i + 3] > 200 && (x === 0 || y === 0 || x === b.cv.width - 1 || y === b.cv.height - 1)) rand++; } return [h, rand]; };
    return ['kriecher', 'flatterer', 'springer', 'panzerer', 'schlaengler', 'wirbler'].map((form) => {
      const F = window.__sr.creatureFrames({ form, huelle: 'ratte', element: 'glut', seed: 5 });
      const b = [['ruhe', 0], ['lauf', 0], ['lauf', 1], ['lauf', 2], ['lauf', 3], ['anlauf', 0], ['angriff', 0], ['treffer', 0], ['erschoepft', 0]].map(([a, n]) => bild(F.bild(a, n)));
      return { form, arten: new Set([0, 5, 6, 7, 8].map((i) => b[i][0])).size, lauf: new Set(b.slice(1, 5).map((q) => q[0])).size, rand: b.reduce((s, q) => s + q[1], 0) };
    });
  });
  for (const f of r) { assert.equal(f.arten, 5, `${f.form}: fünf Zustände`); assert.ok(f.lauf >= 3, `${f.form}: Laufbilder ${f.lauf}`); assert.equal(f.rand, 0, `${f.form}: am Bildrand abgeschnitten`); }
});

test('Klassen: Umrisse unterscheiden sich in jeder Blickrichtung deutlich', async () => {
  const r = await S.ev(() => {
    const K = ['klingenwacht', 'splitterschuetze', 'nebelweber', 'klingenlaeufer'], aus = { haut: 1, frisur: 0, haar: 2, form: 0, bart: 0, brille: false, kleidung: 0 }, out = [];
    for (let dir = 0; dir < 4; dir++) {
      const m = K.map((k) => { const c = window.__sr.charFrames(window.__sr.heldLook(aus, k))[dir][0].cv, a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return Array.from({ length: a.length / 4 }, (_, i) => a[i * 4 + 3] > 200); });
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) out.push([K[a], K[b], dir, m[a].filter((v, i) => v !== m[b][i]).length]);
    }
    return out;
  });
  for (const [a, b, dir, n] of r) assert.ok(n >= 45, `${a} und ${b}, Richtung ${dir}: nur ${n} Pixel verschieden`);
});

test('Wald: Waldrand, Dickicht und Waldherz haben eigene Farben', async () => {
  const farbe = [];
  for (const ebene of [2, 7, 12]) {
    await S.ev((e) => { window.__sr.game.dialog = null; window.__sr.enterRift('wald', e); }, ebene); await S.warten(300);
    farbe.push(await S.ev(() => { const c = window.__sr.game.riftScene.ground.canvas, a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = [0, 0, 0]; let n = 0; for (let i = 0; i < a.length; i += 404) { n++; for (let k = 0; k < 3; k++) s[k] += a[i + k]; } return s.map((v) => v / n); }));
  }
  const ab = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) assert.ok(ab(farbe[a], farbe[b]) > 14, `Abschnitte ${a} und ${b}: Abstand ${ab(farbe[a], farbe[b]).toFixed(1)}`);
  assert.deepEqual(S.fehler, []);
});
