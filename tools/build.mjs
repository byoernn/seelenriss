// Baut die Seite nach dist/. Mit --serve: lokaler Server mit Neubau bei Änderungen.
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { schreibeSchrift } from './schrift.mjs';
import { stamp } from './sw-hashes.mjs';

const serve = process.argv.includes('--serve');
// --test: Testfassung mit Testcharakter für den Waldriss, Ausgabe nach dist-test/. Nie veröffentlichen.
const testBuild = process.argv.includes('--test');
const out = testBuild ? 'dist-test' : 'dist';
if (!serve) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync('public', out, { recursive: true });
schreibeSchrift(out);
// Eine Quelle für die Version: package.json. Diagnose, Einstellungen und version.txt lesen sie dort.
writeFileSync(join(out, 'version.txt'), JSON.parse(readFileSync('package.json', 'utf8')).version + '\n');

const options = {
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  outfile: out + '/app.js',
  define: { __TEST__: String(testBuild || serve) },
  minify: !serve,
  sourcemap: serve,
  loader: { '.json': 'json' },
};

if (serve) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: 'dist', port: 8000 });
  console.log(`http://localhost:${port}/`);
} else {
  await esbuild.build(options);
  writeServiceWorker();
  console.log(out + '/ gebaut');
}

/** Schreibt dist/sw.js mit allen Dateien, ihren Fingerabdrücken und einer Version aus ihrem Inhalt. */
function writeServiceWorker() {
  const files = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (!f.endsWith('.map') && f !== 'sw.js' && f !== '_headers' && f !== 'version.txt') files.push(relative(out, p).split('\\').join('/'));
    }
  };
  walk(out);
  files.sort();
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
  const version = hash.digest('hex').slice(0, 12);
  const list = ['./', ...files.filter((f) => f !== 'index.html')].concat(['index.html']);
  const tpl = readFileSync('tools/sw.template.js', 'utf8');
  const sw = tpl.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(list));
  writeFileSync(out + '/sw.js', stamp(sw, (f) => readFileSync(join(out, f))));
}
