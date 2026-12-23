import test from 'node:test';
import assert from 'node:assert/strict';
import de from '../src/i18n/de.json' with { type: 'json' };
import en from '../src/i18n/en.json' with { type: 'json' };
import { FRAGEN, PERSONEN, GESCHENKE, frageOffen, antworten, tat, vertrauen, gruss, geschenk, geschenkNehmen, ruf, ladenPreis } from '../src/game/vertrauen.js';

test('Vertrauen: Antworten zählen einmal, Grenzen −3 bis +3', () => {
  const w = {};
  assert.equal(vertrauen(w, 'kaja'), 0);
  assert.ok(frageOffen(w, 'talk.kaja_prolog'));
  assert.ok(antworten(w, 'talk.kaja_prolog', 'mit'));
  assert.equal(vertrauen(w, 'kaja'), 1);
  assert.equal(antworten(w, 'talk.kaja_prolog', 'mit'), false, 'nur einmal');
  assert.equal(frageOffen(w, 'talk.kaja_prolog'), false);
  assert.equal(antworten(w, 'talk.kaja_rian', 'gibtsnicht'), false);
  for (const k of ['talk.kaja_rian', 'talk.kaja_grund']) antworten(w, k, 'ehrlich') || antworten(w, k, 'zusammen');
  assert.equal(vertrauen(w, 'kaja'), 3);
  assert.equal(gruss(w, 'kaja'), 'gruss.kaja_hoch');
  assert.ok(tat(w, 'pfeife')); assert.equal(tat(w, 'pfeife'), false);
  assert.equal(vertrauen(w, 'ottlieb'), 1);
});

test('Geschenke, Ruf und Preise', () => {
  const w = { vertrauen: { ysolde: 3, ottlieb: 2, fenno: 1 } }, h = { seelenanker: 0, moosbeeren: 0 };
  assert.ok(geschenk(w, 'ysolde'));
  assert.equal(geschenk(w, 'fenno'), null);
  assert.ok(geschenkNehmen(w, h, 'ysolde'));
  assert.equal(h.seelenanker, 1);
  assert.equal(geschenkNehmen(w, h, 'ysolde'), false, 'nur einmal');
  assert.equal(ruf(w), 6);
  assert.equal(ladenPreis(w, 40), 36);
  assert.equal(ladenPreis({ vertrauen: { kaja: -3, ysolde: -3 } }, 40), 44);
  assert.equal(ladenPreis({}, 40), 40);
});

test('Jede Antwort, jeder Gruß und jedes Geschenk hat Text in beiden Sprachen', () => {
  for (const L of [de, en]) {
    for (const [key, F] of Object.entries(FRAGEN)) {
      assert.ok(L[key], key);
      assert.ok(PERSONEN.includes(F.wer));
      for (const a of F.antworten) for (const s of ['', '_r']) assert.ok(L[`antwort.${key.slice(5)}.${a.id}${s}`], `antwort.${key.slice(5)}.${a.id}${s}`);
    }
    for (const p of PERSONEN) for (const s of ['_hoch', '_tief']) assert.ok(L[`gruss.${p}${s}`]);
    for (const g of GESCHENKE) assert.ok(L['geschenk.' + g.wer]);
    for (const e of ['heim', 'siegel', 'hueten']) assert.ok(L['ui.ende_' + e]);
    for (const k of ['story.wahl', 'story.finale_siegel', 'story.finale_hueten', 'story.abspann_siegel', 'story.abspann_hueten', 'talk.kaja_wahl', 'talk.ysolde_finale_siegel', 'talk.ysolde_finale_hueten', 'talk.tamas_finale_siegel', 'titel.hueter']) assert.ok(L[k], k);
  }
});

test('Verborgene Enden: Texte für „Allein“, „Die Sammlerin spricht“ und „Rian kehrt zurück“', () => {
  for (const L of [de, en]) {
    for (const k of ['story.sammlerin_spricht', 'ui.ende_vergeben', 'story.finale_vergeben', 'story.abspann_vergeben', 'talk.ysolde_finale_vergeben', 'story.rian_zurueck', 'talk.rian', 'talk.kaja_rian_da', 'story.abspann_allein', 'talk.kaja_finale_allein', 'story.wahl_allein', 'story.grund_raus_allein', 'story.echo_hirsch_allein', 'story.echo_faehrmann_allein']) assert.ok(L[k], k);
    for (let i = 1; i <= 5; i++) assert.ok(L[`story.grund_${i}_allein`]);
    for (const e of ['', '_siegel', '_hueten', '_vergeben']) assert.ok(L[`story.finale${e}_allein`], e);
  }
});
