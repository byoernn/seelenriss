// Baut die Seite nach dist/. Mit --serve: lokaler Server mit Neubau bei Änderungen.
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync } from 'node:fs';

const serve = process.argv.includes('--serve');
mkdirSync('dist', { recursive: true });
cpSync('public', 'dist', { recursive: true });

const options = {
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  outfile: 'dist/app.js',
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
  console.log('dist/ gebaut');
}
