// Baut aus der Pixelschrift (src/art/font.js) eine Webschrift für die HTML-Fenster.
// Ein Schriftpixel = 100 Einheiten, 1 em = 10 Pixel (eine Zeile). Grundlinie unter Zeile 7.
// Zusammenhängende Pixel einer Zeile werden ein Rechteck. Ausgabe: <out>/fonts/seelenriss-pixel.otf
import opentype from 'opentype.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { GLYPHEN } from '../src/art/font.js';

const U = 100, BASE = 7;

export function baueSchrift() {
  const notdef = new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 4 * U, path: new opentype.Path() });
  const glyphs = [notdef, new opentype.Glyph({ name: 'space', unicode: 32, advanceWidth: 3 * U, path: new opentype.Path() })];
  for (const [ch, s] of Object.entries(GLYPHEN)) {
    const rows = s.split('|');
    const w = Math.max(1, ...rows.map((r) => r.length));
    const path = new opentype.Path();
    rows.forEach((r, j) => {
      const y1 = (BASE - j) * U, y0 = y1 - U;
      for (let i = 0; i < r.length; i++) {
        if (r[i] !== '#') continue;
        let k = i; while (r[k + 1] === '#') k++;
        path.moveTo(i * U, y0); path.lineTo((k + 1) * U, y0); path.lineTo((k + 1) * U, y1); path.lineTo(i * U, y1); path.close();
        i = k;
      }
    });
    glyphs.push(new opentype.Glyph({ name: 'u' + ch.codePointAt(0).toString(16), unicode: ch.codePointAt(0), advanceWidth: (w + 1) * U, path }));
  }
  const font = new opentype.Font({ familyName: 'Seelenriss Pixel', styleName: 'Regular', unitsPerEm: 10 * U, ascender: 8 * U, descender: -2 * U, glyphs });
  // opentype.js schreibt die aktuelle Uhrzeit in die Datei. Feste Zeit, damit jeder Build dieselbe Schrift und Version ergibt.
  const RealDate = globalThis.Date;
  globalThis.Date = class extends RealDate { constructor() { super(0); } };
  try { return Buffer.from(font.toArrayBuffer()); } finally { globalThis.Date = RealDate; }
}

export function schreibeSchrift(out) {
  mkdirSync(out + '/fonts', { recursive: true });
  writeFileSync(out + '/fonts/seelenriss-pixel.otf', baueSchrift());
}
