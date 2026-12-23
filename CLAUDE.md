# Hinweise für Claude

- Antworte auf Deutsch.
- Doku nach arc42 auf Deutsch, Schreibregeln in `truegames-core/docs/schreibregeln.md`. Spiel: `docs/spiel.md`. Architektur: `docs/architektur.md`. Neue Fachbegriffe zuerst ins Glossar (`docs/architektur.md`, Kapitel 12).
- Offene Punkte: `docs/README.md`.
- Befehle: `npm test`, `npm run test:browser` (Playwright), `npm run build`, `npm run dev`.
- `src/sim` und `src/gen` sind rein und deterministisch: kein `Math.random`, keine Uhrzeit, kein DOM.
- Name, Wesen, Begriffe und Aussehen sind eigen. Nichts darf an bekannte Monster-Sammelspiele erinnern (`docs/spiel.md`, Kapitel 5).
- Committen, pushen und Cloudflare ändern nur auf ausdrückliche Anweisung des Inhabers. Geheimnisse nie ins Repo.
- Status: Neustart, M2 abgenommen, M3 gebaut, M4 in Arbeit (Branch `neustart`). Achtung: Jeder Push auf `main` deployt über Cloudflare Workers Builds. Katalog-Eintrag erst mit M5.
