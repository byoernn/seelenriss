# Seelenriss

Ein Action-Rollenspiel in Echtzeit, isometrisch und im Querformat. In Rissen leben Seelenwesen aus Bausteinen. Wer sie bannt, gewinnt ihre Essenz als Kristall-Fähigkeit. Wer im Riss scheitert, riskiert seine Seele. Läuft offline als Web-App, ohne Werbung, ohne Käufe, ohne Tracking.

Status: Design abgenommen (M0). M1 Technik-Probe, M2 Prototyp, M3 erster spielbarer Stand und M4 Version 1 gebaut. Läuft unter https://seelenriss.byoernn.workers.dev/ (Deploy bei jedem Push auf `main`).

## Schnellstart

1. Führe `npm install` aus.
2. Führe `npm test` aus.
3. Führe `npm run dev` aus und öffne `http://localhost:8000/`. Die Belastungsprobe liegt unter `#/stress`.

`npm run build` baut die Seite nach `dist/`, mit Service Worker für den Start ohne Netz. `node tools/build.mjs --test` baut die Testfassung nach `dist-test/` (mit Testcharakter für den Waldriss, nie veröffentlichen).

- Doku: [docs/README.md](docs/README.md)
- Später für Koop: [truegames-core](https://github.com/byoernn/truegames-core)
