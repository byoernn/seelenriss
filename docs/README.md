# Dokumentation

Stand: 22.12.2026 · Status: abgenommen (M0), M2 in Arbeit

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

## M2 Prototyp: Stand vom 22.12.2026

Gebaut:

- Stadt Hollerfurt als einfacher Bildschirm: Werte, Herberge (Seele auffüllen), Bannkristall veredeln, Kristall-Satz mit Kristallkasten.
- Tutorial-Riss: 1 Ebene, fest, 3 Wellen mit 5 Wesen. Kaja Wendt gibt Hinweise und den ersten Bannkristall.
- Probe-Riss (nur im Prototyp): zufällige Wesen aus allen 192 Grundarten und 4 Hüllen des Gildenrisses. Jede Ebene ist eine Stufe stärker. Am Ende jeder Ebene: Riss-Anker oder tiefer.
- Klingenwacht mit Schwert, Waffenanteil, Ausweichen, Level und XP.
- 6 Körperformen mit eigenem Verhalten, Aussehen und angesagten Angriffen. 4 Elemente mit Schwäche, Stärke und Zustand. 8 Eigenschaften im Verhalten der Wesen und als Abwandlung der Fähigkeit.
- Erschöpfung (höchstens 25 % Leben, 4 s Bannfenster), Bannen (1,2 s halten, bricht bei Schaden ab), Zerschlagen.
- Essenzkristall mit Fähigkeit, passivem Bonus und Schwerpunkt. 3 aktive Plätze.
- Seelenleiste: sinkt mit der Zeit und durch Seelenangriffe (violett). Zusammenbruch und Seelenreißen im normalen Modus.
- 34 Tests mit `npm test`.

Messung in Chromium ohne Grafikkarte, Pixel 7 quer, CPU 4-fach gedrosselt:

| Fall | Bilder pro Sekunde |
| --- | --- |
| Ebene mit 8 Wesen | 53 |
| Belastungsprobe mit 40 Wesen, Flächen und rund 200 Geschossen | 31 |

Die Belastungsprobe ist langsamer als in M1 (51). Ursache: Die Wesen haben jetzt mehr Leuchten, Ansagen am Boden und Flächen. Eine normale Welle hat höchstens 6 Wesen.

### Von Claude im Prototyp festgelegt (Startwerte, änderbar)

- Ein neu gebannter Essenzkristall kommt sofort in einen freien aktiven Platz. Wechseln geht nur in der Stadt und nach einer geschafften Ebene.
- Nach einer geschafften Ebene bekommt die Person 50 % Leben zurück.
- Veredeln: 3 Rohkristalle ergeben 1 Bannkristall Grad I.
- Die Herberge füllt die Seele kostenlos ganz auf.
- Klingenwacht: 150 Leben, +10 je Level. Schwert 40 Schaden, +4 je Level, 2 Schläge pro Sekunde.
- Eigenschaft „sammelt“ bei der Fähigkeit: Halten des Knopfs bis 1 s gibt bis zu doppelten Schaden.
- Eine Abwandlung, die zur Art nicht passt (zum Beispiel „prallt ab“ beim Wirbel), gibt +15 % Schaden.
- Spielstand liegt nur im Speicher. Neu laden beginnt einen neuen Charakter. Speichern kommt mit M3.

## Offene Punkte

- [ ] M2 auf dem Handy testen: Macht der Kampf mit Kristall-Fähigkeiten Spaß? Eine Testfassung liegt als Artifact vor.
- [ ] Heilen im Riss: Das Design nennt nur Regeneration und „zehrt“. Braucht es Heiltränke, Heilquellen oder nur die Heilung am Ende einer Ebene?
- [ ] Seele in der Stadt: sofort ganz voll, langsam füllen oder nur in der Herberge? Nach dem Seelenreißen steht sie laut Design auf 50.
- [ ] Seelenreißen ist bei kleinen Leveln fast immer tödlich. Beispiel: Level 3 mit 50 XP hat 433 XP Seelenkraft, der Riss nimmt 520. Ist das gewollt?
- [ ] M1 auf einem echten Handy testen. Dafür braucht es einen Deploy auf `seelenriss.byoernn.workers.dev` (Anweisung des Inhabers) oder `npm run dev` im lokalen Netz.
- [ ] Marke: „Seelenriss“ im DPMAregister und bei EUIPO prüfen (Klassen 9, 28, 41). Google Play nach gleichnamigen Apps durchsuchen. Das macht der Inhaber.
