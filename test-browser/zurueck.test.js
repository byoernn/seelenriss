// Zurück-Taste: schließt zuerst Fenster, im Riss öffnet sie die Pause. Das nächste „Zurück“ verlässt das Spiel.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten } from './hilfe.js';

let S, start;
const stelle = async () => (await S.cdp.send('Page.getNavigationHistory')).currentIndex;
const schritt = async (name, tun, soll) => {
  await tun(); await S.warten(400);
  const ist = await S.ev(() => ({ mode: __sr.game.mode, ...Object.fromEntries(['settings', 'service', 'pause', 'titel'].map((i) => [i, !document.getElementById(i).hidden])) }));
  assert.deepEqual({ ...ist, tiefe: await stelle() - start }, { mode: 'welt', settings: false, service: false, pause: false, titel: false, ...soll }, name);
};
const tipp = (s) => () => S.page.locator(s).tap(), zurueck = () => S.page.goBack();
before(async () => { S = await starten({ titel: true }); start = await stelle(); });
after(async () => { await S.ende(); });

test('Titelbild und Welt', async () => {
  await schritt('Einstellungen am Titelbild', tipp('#btn-titel-einst'), { titel: true, settings: true, tiefe: 1 });
  await schritt('Zurück zum Titelbild', zurueck, { titel: true, tiefe: 0 });
  await schritt('Pflichtfenster liegt nicht im Stapel', () => S.los(), { service: true, tiefe: 0 });
  await S.held();
  await schritt('Einstellungen', tipp('#btn-gear'), { settings: true, tiefe: 1 });
  await schritt('Zurück schließt Einstellungen', zurueck, { tiefe: 0 });
  await schritt('Charakter', tipp('#btn-char'), { service: true, tiefe: 1 });
  await schritt('Zurück schließt Charakter', zurueck, { tiefe: 0 });
});
test('Riss', async () => {
  await schritt('Riss', () => S.riss(), { mode: 'riss', tiefe: 1 });
  await schritt('Zurück hält den Riss an', zurueck, { mode: 'riss', pause: true, tiefe: 0 });
  await schritt('Weiter', tipp('#btn-weiter'), { mode: 'riss', tiefe: 1 });
  await schritt('Pause', tipp('#btn-pause'), { mode: 'riss', pause: true, tiefe: 0 });
  await schritt('Einstellungen in der Pause', tipp('#btn-pause-einst'), { mode: 'riss', pause: true, settings: true, tiefe: 1 });
  await schritt('Zurück in die Pause', zurueck, { mode: 'riss', pause: true, tiefe: 0 });
  assert.deepEqual(S.fehler, []);
});
