// Worker von Seelenriss auf Cloudflare: nur die Diagnose-Route, alles andere aus den statischen Dateien.
// Die Route kommt aus truegames-core (handleDiag, docs/diagnose.md, Kapitel 6.1). createGameWorker() folgt mit dem Online-Teil (M6).
//   POST /api/v1/diag   OTLP/HTTP JSON → Service Binding DIAG (truegames-diag) → { run, accepted, rejected }
// Secret TG_SALT (Salz für den IP-Hash der Ratenbegrenzung) setzt nur der Inhaber.
import { handleDiag } from 'truegames-core/server';

export const SPIEL_ID = 'seelenriss';
const json = (data, status) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/v1/diag') {
      try { return await handleDiag(request, env, { service: SPIEL_ID }); } catch (e) {
        // Ursache nur ins Protokoll, ohne Inhalt, Adresse und Kopfzeilen der Anfrage
        console.error('server_error', e?.stack || e);
        return json({ error: 'server_error' }, 500);
      }
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);
    return env.ASSETS.fetch(request);
  },
};
