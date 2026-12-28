# Seelenriss

Ein Action-Rollenspiel in Echtzeit, isometrisch und im Querformat. In Rissen leben Seelenwesen aus Bausteinen. Wer sie bannt, gewinnt ihre Essenz als Kristall-Fähigkeit. Wer im Riss scheitert, riskiert seine Seele. Läuft offline als Web-App, ohne Werbung, ohne Käufe, ohne Tracking.

Status: Neustart am 22.12.2026 mit begehbarer Welt, Pixelgrafik und Röhren-Effekt. M4 abgenommen, M5 in Arbeit (Branch `neustart`): Kapitel 3, Finale, Tiefer Grund, 4 Klassen. Der erste Anlauf liegt im Git-Verlauf (Commit `e8d6c54`).

## Schnellstart

1. Führe `npm install` aus.
2. Führe `npm test` aus.
3. Führe `npm run dev` aus und öffne `http://localhost:8000/`. Mit `#debug` zeigt das Spiel die Kollision.

`npm run build` baut die Seite nach `dist/`, mit Service Worker für den Start ohne Netz. `node tools/karten.mjs` schreibt die erste Fassung der Karten neu (überschreibt Änderungen aus Tiled).

- Doku: [docs/README.md](docs/README.md)
- Später für Koop: [truegames-core](https://github.com/byoernn/truegames-core)

## Lizenz

© 2026 byoernn. Der Code und die eigenen Inhalte stehen unter der [GNU General Public License 3.0](LICENSE).
