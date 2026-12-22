import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, hashState, weaponShare, FP } from '../src/sim/index.js';
import { createRng, next } from '../src/sim/rng.js';
import { isqrt } from '../src/sim/fixed.js';

/** Spielt einen Abstieg mit zufälligen, aber festen Befehlen. */
function play(seed, ticks, stress = false, from = null) {
  const state = from ?? createRun({ seed, stress });
  const input = createRng(seed ^ 0xabcdef);
  for (let i = 0; i < ticks; i++) {
    const cmds = [];
    const r = next(input) % 100;
    if (r < 10) cmds.push({ actor: 0, t: 'move', dir: [(next(input) % 513) - 256, (next(input) % 513) - 256] });
    if (r >= 10 && r < 14) cmds.push({ actor: 0, t: 'attack', on: next(input) % 2 === 0 });
    if (r === 20) cmds.push({ actor: 0, t: 'dodge' });
    if (r === 21) cmds.push({ actor: 0, t: 'crystal', slot: next(input) % 3, aim: null });
    if (r === 22) cmds.push({ actor: 0, t: 'crystal', slot: next(input) % 3, aim: [next(input) % (20 * FP), next(input) % (14 * FP)] });
    step(state, cmds);
  }
  return state;
}

test('gleiche Startwerte und Befehle ergeben die gleiche Prüfsumme', () => {
  const a = hashState(play(7, 10000));
  const b = hashState(play(7, 10000));
  assert.equal(a, b);
  assert.notEqual(a, hashState(play(8, 10000)));
});

test('Belastungsprobe bleibt deterministisch', () => {
  assert.equal(hashState(play(3, 2000, true)), hashState(play(3, 2000, true)));
});

test('gespeicherter Zustand läuft gleich weiter', () => {
  const s = play(11, 3000);
  const copy = JSON.parse(JSON.stringify(s));
  // Gleiche Folge von Befehlen ab hier: beide mit neuem Eingabestrom aus demselben Startwert.
  assert.equal(hashState(play(5, 3000, false, s)), hashState(play(5, 3000, false, copy)));
});

test('Zustand enthält nur Ganzzahlen', () => {
  const s = play(13, 5000);
  const walk = (v, path) => {
    if (typeof v === 'number') assert.ok(Number.isInteger(v), `${path} = ${v}`);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`);
  };
  walk(s, 'state');
});

test('das Wesen greift eine stehende Person an', () => {
  const s = createRun({ seed: 1 });
  for (let i = 0; i < 900; i++) step(s, []);
  const p = s.ents.find((e) => e.kind === 'player');
  assert.ok(p.hp < p.hpMax || s.ents.length > 0);
  let hurt = 0;
  const t = createRun({ seed: 1 });
  for (let i = 0; i < 900; i++) hurt += step(t, []).events.filter((e) => e.t === 'hurt').length;
  assert.ok(hurt > 0, 'kein Treffer in 30 s');
});

test('Waffenanteil nach docs/spiel.md', () => {
  assert.equal(weaponShare(1, 1), 20);
  assert.equal(weaponShare(1, 5), 20);
  assert.equal(weaponShare(4, 1), 50);
  assert.equal(weaponShare(9, 1), 100);
  assert.equal(weaponShare(30, 1), 100);
});

test('isqrt rechnet exakt', () => {
  for (const n of [0, 1, 2, 3, 4, 15, 16, 17, 65535, 65536, 1e9]) {
    const r = isqrt(n);
    assert.ok(r * r <= n && (r + 1) * (r + 1) > n, String(n));
  }
});
