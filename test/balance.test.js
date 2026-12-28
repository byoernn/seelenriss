// Balancing: Haushalten muss sich lohnen. Kleine Stichprobe mit festen Startwerten, die große Messung macht tools/balance.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leben } from '../tools/balance.mjs';

test('Kluge Spieler kommen durch den Gildenriss, Verschwendung endet oft im endgültigen Tod', () => {
  const L = (bot) => ['klingenwacht', 'klingenlaeufer'].flatMap((k) => [0, 1, 2, 3, 4].map((i) => leben(k, bot, 5000 + i * 7919, ['gilde'])));
  const klug = L('klug'), wild = L('verschwender'), tot = (a) => a.filter((e) => e.tot).length;
  assert.ok(tot(klug) <= 3, `klug tot: ${tot(klug)}/10`);
  assert.ok(tot(wild) >= 7, `verschwenderisch tot: ${tot(wild)}/10`);
  const schleifen = klug.reduce((s, e) => s + e.verlauf.filter((v) => v[0] === 'gilde1').length, 0) / klug.length;
  assert.ok(schleifen <= 3, `kluger Bot spielt Ebene 1 im Mittel ${schleifen}-mal: Der Vorrat wächst nicht`);
  const boss = klug.flatMap((e) => e.stat.boss.map((b) => b[2])), schnitt = boss.reduce((s, x) => s + x, 0) / boss.length;
  assert.ok(schnitt >= 25 && schnitt <= 60, `Boss dauert im Mittel ${Math.round(schnitt)} s`);
});
