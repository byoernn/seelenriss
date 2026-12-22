# Dokumentation

Stand: 22.12.2026 · Status: Entwurf (M0)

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

Der Inhaber hat die übrigen Punkte an Claude übertragen. Er kann jeden Punkt bis zur Abnahme (M0) ändern.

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

## Offene Punkte

- [ ] Marke: „Seelenriss“ im DPMAregister und bei EUIPO prüfen (Klassen 9, 28, 41). Google Play nach gleichnamigen Apps durchsuchen. Das macht der Inhaber.
- [ ] Abnahme des Designs (M0) durch den Inhaber.
