# Runde 2: Schwierigkeit und Grafik

Stand: 28.12.2026 · Status: fertig, als Version 0.8.0 am 28.12.2026 freigegeben, Grundlage `8828476` (Version 0.7.0)

Auftrag über die Leitung vom 28.12.2026. Push nur auf `claude/qualitaet`. Nicht freigegeben: `main`, Merge, Pull Request, Tag, Release, Cloudflare, Secrets, andere Repos.

## Teil 1: Schwierigkeit

Ziel für den endgültigen Tod im Gildenriss: kluger Bot etwa 10 %, verschwenderischer Bot etwa 90 %. Der Kern bleibt (spiel.md, Kapitel 8). Verschwendung wird teurer, Haushalten lohnender. Bots und Ziele bleiben unverändert.

## Teil 2: Grafik

Reihenfolge, Stil und Auflösung bleiben. Lesbarkeit im Kampf geht vor Schmuck.

1. Kleine Wesen: klarere Umrisse, mehr Einzelheiten, Bilder für Laufen, Angriff und Treffer.
2. Wald: mehr Abwechslung bei Boden, Rand, Pflanzen und Licht je Abschnitt.
3. Klassen: auf einen Blick an Umriss und Farbe zu unterscheiden.

Bildrate vorher und nachher messen. Bildseite „Seelenriss vorher und nachher“ ergänzen.

## Nur messen

Kommt ein Tipp auf einen Knopf direkt nach einem schnellen Wisch auf dem Spielfeld an?

## Ergebnis

### Schwierigkeit

240 Charaktere je Bot, Spanne = 95 %. Die neuen Werte sind mit Startwerten gemessen, die beim Abstimmen nicht vorkamen.

| Messung | 0.7.0 | 0.8.0 | Ziel |
| --- | --- | --- | --- |
| Kluger Bot endgültig tot | 26 % (20 bis 31) | 13 % (9 bis 17) | etwa 10 % |
| Verschwenderischer Bot endgültig tot | 82 % (77 bis 87) | 84 % (79 bis 88) | etwa 90 % |
| Bosse auf Ebene 5 / 10 / 15 | 46 / 37 / 31 s | 50 / 51 / 48 s | 30 bis 60 s |

Das Ziel 90 % ist knapp verfehlt. Härtere Werte trafen auch den klugen Bot oder brachten ihn dazu, Ebene 1 rund 14-mal zu spielen (spiel.md, Kapitel 8).

### Grafik

Zeichenzeit je Bild im Browser dieses Rechners, Median: Gildenriss 4,8 bis 5,3 ms vorher und 5,3 ms nachher, Wald 3,4 bis 4,2 ms vorher und 4,0 bis 4,5 ms nachher. Für 60 Bilder je Sekunde sind 16,7 ms erlaubt. Laden einer Waldebene: 280 bis 311 ms vorher, 314 bis 392 ms nachher. Auf einem Handy ist beides nicht gemessen.

### Tipp nach Wisch

Je 8 Versuche mit 0, 20 und 60 ms Abstand, auf „Pause“ und „Ausweichen“: Ohne Nebenlast kamen alle 48 an. In einem früheren Lauf unter hoher Rechenlast kam einer von 24 nicht an. Gemessen mit nachgestellten Berührungen im Browser, nicht auf einem echten Handy.
