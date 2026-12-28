# Hinweise für Claude

- Spiel: `docs/spiel.md`. Architektur: `docs/architektur.md`. Status und offene Punkte: `docs/README.md`.
- Befehle: `npm test`, `npm run test:browser` (Playwright), `npm run build`, `npm run dev`.
- `src/sim` und `src/gen` sind rein und deterministisch: kein `Math.random`, keine Uhrzeit, kein DOM.
- Name, Wesen, Begriffe und Aussehen sind eigen. Nichts darf an bekannte Monster-Sammelspiele erinnern (`docs/spiel.md`, Kapitel 5).
- Committen, pushen und Cloudflare ändern nur auf ausdrückliche Anweisung des Inhabers. Geheimnisse nie ins Repo.
- Achtung: Jeder Push auf `main` deployt über Cloudflare Workers Builds. Katalog-Eintrag erst mit M5.
