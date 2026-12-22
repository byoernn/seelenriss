# Dokumentation

Stand: 22.12.2026 · Status: abgenommen (M0), M1 in Arbeit

| Datei | Inhalt |
| --- | --- |
| [spiel.md](spiel.md) | Lore, Charakter, Kampf, Wesen, Kristalle, Risse, Seele und Tod, Bildschirme, Daten, Tests, Meilensteine |
| [architektur.md](architektur.md) | Architektur des Spiels nach arc42, Glossar |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die Schreibregeln in `truegames-core` |

## Namensprüfung (22.12.2026)

Websuche nach „Seelenriss“ als Spiel, App und Marke:

- Kein Spiel und keine App mit diesem Namen gefunden.
- Zwei Bücher heißen „Seelenriss“: ein Sachbuch von Ines Geipel (Klett-Cotta, 2010) und ein Thriller von Hanna Winter (Ullstein, 2013). Quellen: [perlentaucher.de](https://perlentaucher.de/buch/ines-geipel/seelenriss.html), [lesejury.de](https://www.lesejury.de/hanna-winter/buecher/seelenriss/9783548283678), abgerufen am 22.12.2026. Buchtitel haben Werktitelschutz. Verwechslung mit einem Spiel ist wenig wahrscheinlich (prüfen).
- „Riftmancer“: kein Spiel gefunden. Ähnlich klingen „Rift Wizard“, „Riftbound“, „Riftforce“ und „Riftwalker“.
- Nicht geprüft: DPMAregister, EUIPO eSearch, Google Play. Diese Register waren aus der Session nicht erreichbar.

## Entscheidungen vom 22.12.2026

- Repo `byoernn/seelenriss` ist privat angelegt.
- Die Risse öffnen sich in eine andere Dimension, die Wesen stammen von dort. Wesen aus Seelenfragmenten dieser Welt kommen später als neues Phänomen dazu.
- Katalog-Kategorie `abenteuer`. Eine andere Session legt sie im Katalog an.
- Seelenriss ist ein Eigenname und bleibt in allen Sprachen gleich.
- Keine Boni nur für einen Abstieg. Den Zufall bringt die prozedurale Erzeugung von Karten, Wesen und Beute. Das Spiel ist ein Action-Adventure-RPG.
- Zusammenbruch bei 0 Leben: Der Riss wirft hinaus, die Seelenleiste sinkt um 40, die Hälfte der Rohstoffe aus dem Abstieg bleibt im Riss.
- 5 Kristall-Plätze: 3 aktive Plätze mit Knopf und 2 Fassungen nur mit passiven Boni. Fassungen verstärken nichts. Fassung 1 kommt mit Kapitel 1, Fassung 2 mit dem ersten Riss-Boss.
- Schwerpunkt: Körperform, Eigenschaft und Stufe bestimmen die Stärke der Fähigkeit, Hülle und Seltenheit die Stärke der passiven Boni.

## Von Claude festgelegt (22.12.2026, im Auftrag des Inhabers)

Der Inhaber hat die übrigen Punkte an Claude übertragen. Der Inhaber hat das Design am 22.12.2026 abgenommen.

- Story: Wesen aus Seelenfragmenten dieser Welt erscheinen ab dem Ende von Kapitel 2.
- Talentbaum: 6 Pfade pro Klasse. Beim Anlegen darf man die 3 Pfade einmal neu würfeln.
- Klassen für Version 1: Klingenwacht (Bladeward) und Splitterschütze (Shardshot).
- Verlorene Level: Die zuletzt gelernten Talente ruhen, bis das Level zurück ist.
- Seelenanker: höchstens 1 pro Charakter, weitere in der Truhe.
- Kristalle: Verschmelzen, Schleifen und Auflösen gibt es.
- Waffentreffer senken die Abklingzeit aller Kristalle um 0,15 s.
- Version 1 und Katalog-Eintrag erst mit dem Waldriss (M4).
- Hosting: Cloudflare Workers mit Assets. Deploy nur auf Anweisung des Inhabers.
- Sicherungsdatei: auch für Hardcore-Charaktere, nur als Ganzes mit Prüfsumme.
- Grafikstil: leuchtende, halb durchsichtige Wesen aus Teilen. Claude erzeugt Grafik und Musik im Code.
- Bis zu 6 Charaktere pro Gerät, je eine Truhe für normale und für Hardcore-Charaktere.
- Namen: Stadt Hollerfurt; Ysolde Marr, Ansgar Kiel, Berit Esse, Fenno Lautwein, Olm Brakel, Kaja Wendt, Tamas Rell.
- Englische Begriffe: architektur.md, Kapitel 12.
- Technik: esbuild zum Bauen, Zufallsgenerator `sfc32`.
- Zahlen in spiel.md mit „Startwert für das Balancing“ prüft der Prototyp (M2).

## M1 Technik-Probe: Stand vom 22.12.2026

Gebaut: Simulation mit 30 Ticks pro Sekunde in Festkomma, Testraum aus einem Startwert, ein Wesen (Springer, Frost) mit angesagtem Sprungangriff, Waffe mit Zielhilfe und Waffenanteil, 3 Kristalle (Geschoss, Wirbel, Sprung) mit Ziehen zum Zielen, Ausweichen, isometrisches Canvas mit Interpolation, Touch, Tastatur und Maus, Deutsch und Englisch. Die Belastungsprobe unter `#/stress` zeigt 40 Wesen und rund 200 Geschosse.

Messung in Chromium ohne Grafikkarte, Pixel 7 quer, Playwright:

| Fall | Bilder pro Sekunde | Simulation pro Bild | Zeichnen pro Bild |
| --- | --- | --- | --- |
| Testraum | 60 | 0,02 ms | 0,4 ms |
| Belastungsprobe | 60 | 0,1 ms | 0,8 ms |
| Belastungsprobe, CPU 4-fach gedrosselt | 51 (Auflösung automatisch auf 65 % gesenkt) | 0,5 ms | 3,8 ms |

Tests: 17 Tests mit `npm test` bestehen, darunter Prüfsumme nach 10.000 Ticks, Fortsetzen eines gespeicherten Zustands, nur Ganzzahlen im Zustand, Verbotsliste für `src/sim` und `src/gen`, gleiche Sprachschlüssel.

Noch offen für M1: Messung auf einem echten Mittelklasse-Handy und einem alten Handy, Prüfsumme in Firefox und WebKit.

## Offene Punkte

- [ ] M1 auf einem echten Handy testen. Dafür braucht es einen Deploy auf `seelenriss.byoernn.workers.dev` (Anweisung des Inhabers) oder `npm run dev` im lokalen Netz.
- [ ] Marke: „Seelenriss“ im DPMAregister und bei EUIPO prüfen (Klassen 9, 28, 41). Google Play nach gleichnamigen Apps durchsuchen. Das macht der Inhaber.
