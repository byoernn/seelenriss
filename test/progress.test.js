import test from 'node:test';
import assert from 'node:assert/strict';
import { fortschritt, ERFOLGE } from '../src/save/progress.js';
import { sicherungErstellen, sicherungPruefen } from '../src/save/sicherung.js';

const welt = () => ({ flags: { prolog: true, tutorial: false }, bestiar: {}, gedenktafel: [] });
const held = (o = {}) => ({ id: 1, name: 'Ilka', klasse: 'klingenwacht', xp: 0, level: 1, ...o });
const ZEIT = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;

test('Fortschritt v1: Regeln aus truegames-catalog/docs/progress.md', () => {
  const p = fortschritt(welt(), held(), 1, '2026-12-22T10:00:00.123Z');
  assert.equal(p.v, 1); assert.match(p.updatedAt, ZEIT);
  assert.ok(Number.isInteger(p.xp) && p.xp >= 0 && Number.isInteger(p.level));
  const text = (x) => { assert.ok(x.de && x.de.length <= 60, JSON.stringify(x)); if ('en' in x) assert.ok(x.en && x.en.length <= 60, JSON.stringify(x)); };
  text(p.levelTitle);
  const ids = new Set();
  for (const a of p.achievements) { assert.match(a.id, /^[a-z0-9_]{1,40}$/); assert.ok(!ids.has(a.id)); ids.add(a.id); text(a.title); assert.equal(a.unlockedAt, null); }
  assert.ok(Object.keys(p.stats).length <= 10);
  for (const [k, s] of Object.entries(p.stats)) { assert.match(k, /^[A-Za-z0-9_]{1,40}$/); text(s.label); assert.ok(Number.isInteger(s.value)); }
  assert.ok(Buffer.byteLength(JSON.stringify(p)) < 64 * 1024);
});

test('Erfolge: einmal freigeschaltet, behalten sie ihren Zeitpunkt, auch für andere Charaktere', () => {
  const w = welt();
  w.flags.prolog = false; w.flags.tutorial = true;
  let p = fortschritt(w, held({ bossBesiegt: true, level: 10 }), 1, '2026-12-22T10:00:00Z');
  const an = (p) => Object.fromEntries(p.achievements.map((a) => [a.id, a.unlockedAt]));
  assert.equal(an(p).erster_boss, '2026-12-22T10:00:00Z');
  assert.equal(an(p).level10, '2026-12-22T10:00:00Z');
  p = fortschritt(w, held({ id: 2, level: 1 }), 2, '2026-12-23T10:00:00Z');
  assert.equal(an(p).erster_boss, '2026-12-22T10:00:00Z');
  assert.equal(an(p).kapitel2, null);
  assert.equal(p.achievements.length, ERFOLGE.length);
});

test('Sicherung: eigene Datei gültig, fremde oder kaputte Dateien abgelehnt', () => {
  const s = JSON.parse(JSON.stringify(sicherungErstellen({ ...welt(), aktiv: 1 }, [held()])));
  assert.equal(sicherungPruefen(s), null);
  assert.equal(sicherungPruefen({ spiel: 'anderes' }), 'fremd');
  assert.equal(sicherungPruefen({ ...s, format: 2 }), 'version');
  assert.equal(sicherungPruefen({ ...s, characters: [{ id: 'x' }] }), 'kaputt');
  const ohneAktiv = { ...s, world: { ...s.world, aktiv: 9 } };
  assert.equal(sicherungPruefen(ohneAktiv), null); assert.equal(ohneAktiv.world.aktiv, 1);
});

test('Erfolge aus M6: Wagnis, Vertrauen, Enden', () => {
  const w = { flags: { prolog: false, bannWagnis: true, ende: 'vergeben', allein: true, rianZurueck: true }, bestiar: {}, vertrauen: { kaja: 2, ysolde: 3, tamas: 2, fenno: 2, mara: 2, ottlieb: 2 } };
  const p = fortschritt(w, { level: 1, xp: 0, klasse: 'klingenwacht' }, 1, '2026-12-23T12:00:00Z');
  const an = new Set(p.achievements.filter((a) => a.unlockedAt).map((a) => a.id));
  for (const id of ['bann_wagnis', 'vertrauen', 'ende', 'ende_vergeben', 'ende_allein', 'rian']) assert.ok(an.has(id), id);
  for (const a of p.achievements) assert.ok(a.title.de && a.title.en, a.id);
});

test('Finale wiederholt: jedes gewählte Ende bleibt als Erfolg', () => {
  const w = { flags: { prolog: false, ende: 'siegel' }, enden: ['heim', 'hueten', 'siegel'], bestiar: {} };
  const p = fortschritt(w, { level: 1, xp: 0, klasse: 'klingenwacht' }, 1, '2026-12-23T12:00:00Z');
  const an = new Set(p.achievements.filter((a) => a.unlockedAt).map((a) => a.id));
  for (const id of ['ende_heim', 'ende_siegel', 'ende_hueten']) assert.ok(an.has(id), id);
  assert.ok(!an.has('ende_vergeben'));
});
