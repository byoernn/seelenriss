// Simulation und Erzeugung müssen deterministisch bleiben (docs/architektur.md, 8.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const FORBIDDEN = [
  /Math\.random/, /\bDate\b/, /performance\./, /Math\.(sin|cos|tan|asin|acos|atan2?|exp|log\w*|pow|sqrt|cbrt|hypot)\b/,
  /\bdocument\b/, /\bwindow\b/, /\bnavigator\b/, /\*\*/,
];

for (const dir of ['src/sim', 'src/gen']) {
  for (const f of readdirSync(dir)) {
    test(`${dir}/${f} ist deterministisch`, () => {
      const code = readFileSync(join(dir, f), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const re of FORBIDDEN) assert.ok(!re.test(code), `${re} in ${dir}/${f}`);
    });
  }
}
