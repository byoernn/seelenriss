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

## Offene Punkte

Entscheidungen des Inhabers:

- [ ] Marke: „Seelenriss“ im DPMAregister und bei EUIPO prüfen (Klassen 9, 28, 41). Google Play nach gleichnamigen Apps durchsuchen.
- [ ] Story: Ab wann entstehen Wesen aus Seelenfragmenten dieser Welt? Vorschlag: am Ende von Kapitel 2 (spiel.md, 2).
- [ ] Talentpfade: 6 Pfade pro Klasse? Einmal neu würfeln beim Anlegen?
- [ ] Klassen für Version 1: Klingenwacht und Splitterschütze?
- [ ] Verlorene Level: Die zuletzt gelernten Talente ruhen?
- [ ] Seelenanker: höchstens 1 pro Charakter, Quellen wie in spiel.md, 8?
- [ ] Kristalle verschmelzen und schleifen (spiel.md, 6)?
- [ ] Waffentreffer senken die Abklingzeit der Kristalle?
- [ ] Version 1 und Katalog erst mit Waldriss (M4)?
- [ ] Hosting: Cloudflare Workers mit Assets oder GitHub Pages?
- [ ] Sicherungsdatei für Hardcore-Charaktere erlauben?
- [ ] Grafikstil: leuchtende, halb durchsichtige Wesen aus Teilen? Wer erstellt Kacheln und Musik?
- [ ] Bis zu 6 Charaktere pro Gerät, gemeinsame Truhe nur zwischen Charakteren desselben Modus?
- [ ] Namen von Stadt und Figuren.
- [ ] Englisches Glossar der Spielbegriffe.
