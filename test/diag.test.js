import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
// Der Kern importiert 'cloudflare:workers' für seine Durable Objects. In Node genügt ein Platzhalter.
const STUB = 'data:text/javascript,export class DurableObject {}';
register(`data:text/javascript,export async function resolve(s, c, n) { return s === 'cloudflare:workers' ? { url: ${JSON.stringify(STUB)}, shortCircuit: true } : n(s, c); }`);
const { default: worker, SPIEL_ID } = await import('../src/worker.js');
const diagRoute = (r, env) => worker.fetch(r, { ASSETS: { fetch: () => new Response('asset') }, ...env });
import { initDiag, setDiag, log, diagOn, diagText, diagRun } from '../src/diag/log.js';

const req = (body, type = 'application/json') => new Request('https://x/api/v1/diag', { method: 'POST', headers: { 'content-type': type, 'CF-Connecting-IP': '1.2.3.4' }, body });

test('Diagnose-Route: ohne Binding 404, falscher Typ 415, sonst weiter mit service seelenriss', async () => {
  assert.equal((await diagRoute(req('{}'), {})).status, 404);
  let got = null;
  const env = { TG_SALT: 'geheim', DIAG: { ingest: async (p, o) => { got = { p, o }; return { status: 200, body: { run: 'X', accepted: 1, rejected: 0 } }; } } };
  assert.equal((await diagRoute(req('{}', 'text/plain'), env)).status, 415);
  assert.equal((await diagRoute(req('kaputt'), env)).status, 400);
  assert.equal((await diagRoute(req('x'.repeat(70 * 1024)), env)).status, 413);
  const r = await diagRoute(req('{"resourceLogs":[]}'), env);
  assert.equal(r.status, 200);
  assert.equal(got.o.service, SPIEL_ID);
  assert.match(got.o.ipKey, /^[0-9a-f]{32}$/);
  assert.equal(await (await worker.fetch(new Request('https://x/karte.png'), { ASSETS: { fetch: () => new Response('asset') } })).text(), 'asset');
  assert.equal((await worker.fetch(new Request('https://x/api/v1/games'), {})).status, 404);
});

test('Diagnose-Route: unerwarteter Fehler ist server_error, die Ursache steht nur im Protokoll', async (t) => {
  for (const cause of [new TypeError('kaputt'), 'text', undefined]) {
    const log = t.mock.method(console, 'error', () => {});
    const r = await diagRoute(req('{"resourceLogs":["inhalt"]}'), { TG_SALT: 'geheim', DIAG: { ingest: () => Promise.reject(cause) } });
    assert.equal(r.status, 500);
    assert.deepEqual(await r.json(), { error: 'server_error' });
    assert.equal(log.mock.callCount(), 1);
    const [code, grund] = log.mock.calls[0].arguments;
    assert.equal(code, 'server_error');
    if (cause instanceof Error) assert.match(grund, /TypeError: kaputt[\s\S]*diag\.test\.js/); else assert.equal(grund, cause);
    assert.doesNotMatch(JSON.stringify(log.mock.calls[0].arguments), /geheim|1\.2\.3\.4|inhalt/);
    log.mock.restore();
  }
  const log = t.mock.method(console, 'error', () => {});
  await diagRoute(req('kaputt'), { DIAG: {} }); // Ablehnung, kein Fehler des Servers
  assert.equal(log.mock.callCount(), 0);
});

test('Diagnose im Client: aus als Standard, Einträge im OTLP-Format, Daten im body', () => {
  initDiag({ endpoint: null });
  assert.equal(diagOn(), false);
  log('riss_rein', { art: 'wald', ebene: 3 });
  setDiag(true);
  assert.match(diagRun(), /^[23456789A-HJKMNP-Z]{10}$/);
  log('riss_rein', { art: 'wald', ebene: 3 });
  const req = JSON.parse(diagText());
  const recs = req.resourceLogs[0].scopeLogs[0].logRecords;
  const r = recs.find((x) => x.attributes.some((a) => a.key === 'event.name' && a.value.stringValue === 'riss_rein'));
  assert.equal(r.severityText, 'INFO');
  assert.deepEqual(JSON.parse(r.body.stringValue), { art: 'wald', ebene: 3 });
  assert.ok(req.resourceLogs[0].resource.attributes.some((a) => a.key === 'service.name' && a.value.stringValue === 'seelenriss'));
  setDiag(false);
  assert.equal(diagOn(), false);
});
