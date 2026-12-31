# Dokumentation

Stand: 31.12.2026 · Status: Version 0.8.1 (Runde 2 und Schutz bei zwei Fenstern) ist auf `main` und geht darüber live.

| Datei | Inhalt |
| --- | --- |
| [spiel.md](spiel.md) | Lore, Charakter, Kampf, Wesen, Kristalle, Risse, Seele und Tod, Bildschirme, Daten, Tests, Meilensteine |
| [m5.md](m5.md) | M5: Kapitel 3, Finale, Klassen, Tagesriss, Build-Codes (Story und 2 Klassen abgenommen am 23.12.2026) |
| [runde2.md](runde2.md) | Runde 2: Auftrag und Ergebnis zu Schwierigkeit und Grafik |
| [architektur.md](architektur.md) | Architektur des Spiels nach arc42, Glossar |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die Schreibregeln in `truegames-core` |

## Runde 2: offen (28.12.2026)

- [x] Version 0.8.0 nach `main` bringen (Freigabe des Inhabers vom 28.12.2026).
- [x] Bannen mit vollem Kraftbalken kostet das 5-Fache statt das 1,5-Fache (Wert vom 23.12.2026). Mit 0.8.0 freigegeben.
- [ ] Bildrate und Schwierigkeit am Handy prüfen.

## Neustart: offene Fragen (22.12.2026)

- [ ] Neues Design abnehmen: spiel.md (Kapitel 1, 2, 4, 10, 11, 14) und architektur.md (Kapitel 8.2 und 9).
- [x] Umland (Antwort vom 22.12.2026): Zu Beginn Wildtiere jagen und Kräuter sammeln. Der Hollerwald wird in Kapitel 2 durch Seelennebel zum Waldriss. Danach kämpft man nur im Riss.
- [ ] Auflösung: **Vorschlag:** Grafik in 480 × 270, Ausgabe in voller Geräte-Auflösung (Handy 1080p: 4-fach).
- [x] Röhren-Effekt (Antwort vom 22.12.2026): weiche Kanten und Leuchten wie Composite, keine Streifen. **Vorschlag:** Standard „leicht“.
- [ ] Größe: **Vorschlag:** Hollerfurt 2 × 2 Bildschirme mit 9 Orten (spiel.md, Stadtplan), Umland 3 × 3 Bildschirme.
- [ ] Neue Person Wilma Tann, Kräuterkundige, für Heiltränke. Damit ist auch die alte Frage „Heilen im Riss“ beantwortet: mit Heiltränken.

Die offenen Punkte des ersten Anlaufs weiter unten gelten weiter, soweit sie Regeln betreffen. Punkte zur Menü-Stadt sind durch den Neustart erledigt.

## M4 Version 1 (Neustart): Stand vom 22.12.2026, in Arbeit

Gebaut:
- Umland Hollerfelder (90 × 50 Kacheln): Weg vom Stadttor nach Osten, Felder mit Korn und Rüben, Bach mit Brücke, Gehöft mit Bauer, Hollerwald. Übergang über den Kartenrand am Stadttor.
- Hollerkraut am Wegrand: Laufen sammelt es ein. Es wächst nach 5 Minuten nach. Wilma braut aus 3 Hollerkraut einen Heiltrank (höchstens 5). Im Riss heilt der Trank 40 % des Lebens, danach 10 s Abklingzeit (Taste H oder grüner Knopf).
- Waldriss: 15 Ebenen, Stufe der Wesen 15 bis 40. Lichtungen als Kreise, Pfade dazwischen, zellulärer Automat glättet die Ränder. Dichte Baumkronen als Wand, Moosboden mit Nebelflecken, leuchtende Pilze. Lichtstimmung je Abschnitt (Waldrand, Dickicht, Herz des Waldes).
- Wald-Hüllen mit sichtbaren Teilen: Ranke (Leben), Pelz (Kraft), Pilz (Seele), Rinde (Elementwehr).
- Verhalten im Waldriss: Wesen streifen umher. Rudel folgen dem ersten Tier und greifen gemeinsam an. Ranken- und Pilzwesen lauern als Busch.
- Bannkristall Grad III (30 Rohkristalle, ab Level 18) und Grad IV (50, ab Level 28).
- Kapitel 2 „Der stille Wald“: Ysolde schickt dich los, sobald ein Charakter den Rastpunkt nach Ebene 10 des Gildenrisses erreicht hat. Der Waldriss öffnet sich am Ende des Weges. Auf Ebene 5 wartet der Grauhirsch, das erste Wesen mit einem Erinnerungsfetzen (Worte des Jägers Tamas Rell). Wer ihn bannt, bekommt einen Kernkristall (Jäger +15 %, Schaden +20 %). Hinter dem Rissherz liegt Tamas. Er lebt, hat aber Erinnerungen verloren. Ysolde schließt das Kapitel und gibt einen Seelenanker.
- Seelenspiegel: Ysolde gibt ihn mit Kapitel 1. Er setzt einmal alle Talente zurück, erst nach dem ersten besiegten Riss-Boss. Benutzen ist freiwillig.
- Aussehen: Hautton, Frisur, Haarfarbe, Körperform, Bart, Brille, Kleidung, Vorschau in 3 Richtungen, zufälliger Start (spiel.md, Kapitel 3).
- Musik als Notendaten mit eigenen Melodien: Stadt, Umland, Gildenriss, Waldriss. Töne für Schlag, Treffer, Schaden, Kristall, Bannen, Level, Kraut. Musik und Töne getrennt: aus, leise, laut.
- XP-Kurve korrigiert: 100 · L^1,5 gilt jetzt je Level, wie in spiel.md beschrieben. Vorher war es die Summe. Level 40 braucht jetzt 417.495 XP statt 25.298.
- Test: Simulation und Erzeugung nutzen keine geräteabhängigen Funktionen (Kapitel 8 der Architektur).
- Prüfung des Aussehens durch einen Agenten, umgesetzt: hellere dunkle Haarfarben und dunkelster Hautton (Kontrast zum Umriss mindestens 2 : 1), Stoppeln in Haarfarbe, Brille mit hellem Rahmen, Auswahl mit `aria-pressed`, Vorschau mit Beschriftung, Farbfelder 44 × 44 px, Fokus bleibt nach der Wahl. Texte ohne Geschlecht für die Spielfigur („Du gehörst jetzt zu uns.“).
- Diagnose-Protokoll im Format des OpenTelemetry-Log-Datenmodells (Timestamp, SeverityText, SeverityNumber, Body, Attributes).
- 38 Tests.

Teil 2 (Antwort des Inhabers vom 22.12.2026: Variante B, dazu Seelenkraft als Quelle der Splitter):
- Seelenkraft ersetzt XP. Das Spiel zeigt vorhandene und gesamte Seelenkraft. Das Level folgt der gesamten Seelenkraft und sinkt nie.
- Seelenreißen nimmt Seelenkraft (Schritt des Levels), kein Level. Bei 0 Seelenkraft: endgültiger Tod.
- Heller und Seelensplitter mit den Werten aus spiel.md, Kapitel 3. Alte Spielstände: XP wird zur vorhandenen Seelenkraft.
- 39 Tests.

Teil 3 (Antwort des Inhabers vom 22.12.2026: Startwerte der Währung passen, Nebel heißt Seelennebel):
- Seelennebel in den Hollerfeldern ab Kapitel 2: violette und türkise Schwaden aus Pixeln, dicht im Hollerwald, dünner bis zum Bach, am dichtesten am Waldriss. Funken aus Seelenkraft steigen am Riss auf. Um die Spielfigur wird der Nebel dünner. Beim ersten Anblick erscheint ein Hinweis.
- Vor dem Waldriss steht kein Baum mehr. Vorher verdeckte eine Baumkrone den Riss.

Teil 4 (Antwort des Inhabers vom 22.12.2026: Diagnose umstellen):
- Diagnose mit dem gemeinsamen Baustein aus truegames-core 0.6.1 (Abschnitt Diagnose).
- Worker `src/worker.js` mit der Route `POST /api/v1/diag`. Alles andere kommt weiter aus den statischen Dateien.
- 41 Tests.

Teil 5: Pixel-Fenster (Vorschlag aus M3, umgesetzt am 22.12.2026):
- Die Fenster der Dienste, der Einstellungen und der Auswahl haben Rahmen und Knöpfe als Pixelgrafik und nutzen die eigene Pixelschrift.
- Von Claude festgelegt: Die Fenster bleiben HTML und werden nicht ins Canvas gezeichnet. Grund: Vorlesen, Tastatur, Fokus, Eingabe des Namens und Übersetzung funktionieren weiter. Nur das Aussehen ist Pixelgrafik.
- Der Build erzeugt aus der Pixelschrift die Webschrift `fonts/seelenriss-pixel.otf` (Werkzeug `opentype.js`, nur beim Build). Sie liegt beim Spiel, kein fremder Host.
- Ein Schriftpixel ist immer eine ganze Zahl von Gerätepixeln: etwa 1,5 CSS-Pixel für Text, 2,2 für Überschriften. So bleiben die Kanten scharf.
- Rahmen: Goldleiste mit Licht oben links, Steine in Türkis in den Ecken. Knöpfe: dunkel, gewählt türkis, Hauptknopf gold, Gefahr rot.
- Korrektur der Pixelschrift, auch im Spiel: „a“ saß eine Zeile zu tief, „ä“, „ö“ und „ü“ hatten keinen Abstand zu den Punkten. Neu: „←“ und „−“.

Teil 6: Barbier und Turban (Vorschlag des Agenten, umgesetzt am 22.12.2026):
- Neue Person Jorek Kammer, Barbier, in der Barbierstube in Hollerfurt. Sie ersetzt das Wohnhaus neben der Kräuterstube, mit Schild (Schere).
- Beim Barbier ändert man Frisur, Haarfarbe, Bart und Brille. Die Vorschau zeigt den Entwurf. „Übernehmen“ kostet 10 Heller (`waehrung.barbierHeller`), „Wie vorher“ verwirft den Entwurf. Hautton, Körperform und Kleidung bleiben.
- Turban als 2. Kopfbedeckung neben dem Kopftuch: runde Wicklung in der Farbe des Umhangs, schräge Bahn, Nadel mit Stein vorn. Er gilt auch für das zufällige Aussehen.
- Von Claude festgelegt (Startwert, änderbar): Preis 10 Heller. Grund: kleiner Ausgabezweck für Heller, ohne Einfluss auf die Stärke.
- Korrektur aus Teil 5: Die Farbfelder (Haut, Haar, Kleidung) waren in den Pixel-Fenstern dunkel. Sie zeigen wieder ihre Farbe.

Teil 7: Fortschritt für die App und Sicherung als Datei (aus dem Plan in `spiel.md`, Kapitel 13, am 22.12.2026):
- `localStorage['truegames.progress']` im Format v1 (truegames-catalog, `docs/progress.md`). Das Spiel schreibt die Datei bei jedem Speichern neu.
  - Level und Seelenkraft (`xp`) des aktiven Charakters, die Klasse als Titel.
  - 14 Erfolge für das ganze Spiel (ab Teil 8: 15). Der Zeitpunkt der Freischaltung steht in `world.erfolge`.
  - 5 Werte: tiefste Ebene in Gilden- und Waldriss (Rekord über alle Charaktere), Bestiarium in %, Charaktere, Gefallene.
  - Eine echte Datei aus dem Browser besteht `tools/check-progress.mjs` des Katalogs. Darum ist `truegamesProgress: true` im Eintrag richtig.
  - „Spielstand löschen“ löscht auch diese Datei.
- Sicherung in den Einstellungen: „Speichern“ lädt `seelenriss-sicherung-<Datum>.json` herunter, „Laden“ ersetzt nach Rückfrage den ganzen Stand. Das Fenster „Neuer Charakter“ bietet „Sicherung laden“ auch an, für ein neues Gerät.
- Ab truegames-core v0.8.0 laufen Speichern und Laden über `truegames-core/files` (`saveFile`, `openFile`). In der TrueGames-App ab Version 0.7.0 geht die Datei an `window.TrueGames`, im Browser kommt sie als Download (Antwort des Inhabers vom 23.12.2026: „Sicherung umstellen“).
- `saveInfo` im Katalog-Eintrag korrigiert: Die Sicherung steht in den Einstellungen, nicht unter Info.

Teil 8: Marktstand des Händlers (Antwort des Inhabers vom 22.12.2026: „Laden wie vorgeschlagen“):
- Der Händler auf dem Markt hat jetzt einen Dienst (`laden`). Regel aus der Analyse zur Währung: Heller kaufen nur Aussehen, nie Stärke für den Riss.
- Kleidung: 6 neue Farben als Händlerware zu je 40 Heller. Gekaufte und die 6 Start-Farben wechselt man hier kostenlos. Beim Anlegen gibt es nur die Start-Farben.
- Ankauf: Material aus den Rissen für 2 Heller pro Stück, höchstens 20 Stück pro Tag. Kein Zeitdruck: Material bleibt einfach im Gepäck.
- Von Claude festgelegt, Abweichung vom Vorschlag: „Mehr Platz im Kristallkasten“ entfällt. Grund: Der Kristallkasten (jetzt Lagerkristall) hat keine Grenze. Eine neue Grenze nur für den Laden wäre Kaufdruck, und den verbieten die Katalog-Regeln.
- Kristallkasten heißt jetzt Lagerkristall (Wunsch des Inhabers vom 22.12.2026). Nur Texte und Glossar, im Code bleibt `kasten`.
- Neuer Erfolg `haendler` („Neue Kleidung vom Markt“), jetzt 15 Erfolge.
- Startwerte in `wesen.json` unter `waehrung`: `kleidHeller` 40, `materialHeller` 2, `ankaufProTag` 20.

## M5

Antwort des Inhabers vom 23.12.2026: „Story passt, 2 Klassen, starte mit den Build-Codes“. Plan und offene Fragen: [m5.md](m5.md).

Teil 1: Build-Codes.
- Fenster „Charakter“, Reiter „Werte“: Build-Code und Knopf „Build-Code kopieren“.
- Archiv bei Fenno: „Build-Code lesen“ zeigt Klasse, Level, Pfade, Gabelungen und Kristalle. Ein falsch abgetippter Code meldet einen Fehler.
- „Als Vorlage markieren“ geht nur für die gleiche Klasse und nur für eigene Pfade. Ein Code gibt nie Talente, Kristalle oder Level.

Teil 2: Tagesriss.
- Kellertreppe im Gildenhaus, ab Kapitel 1: „Tagesriss“. Ein Abstieg pro Tag mit festem Startwert aus dem Datum, ohne Netz.
- Kein Seelenreißen, kein Tod: Der Charakter kommt so zurück, wie er hineinging. Nur der erste Versuch des Tages zählt und gibt Seelensplitter und Material.
- Serie von Tagen in Folge, 2 neue Erfolge, neuer Wert für die App. Keine Rangliste mit anderen Personen.

Teil 3: Graufenn.
- Neues Gebiet nördlich der Hollerfelder: Moor mit Stegen, Inseln, Schilf und Weiden. Bis zum Ende von Kapitel 2 sperrt ein umgestürzter Baum den Weg.
- Weiler Fennhaus mit Mara, Linn und Ottlieb (Haus mit Innenraum). Ihre Gespräche deuten auf Kapitel 3 hin.
- Moosbeeren und das Moor-Rezept bei Wilma (Heiltränke heilen 55 %).

Teil 4: Moorriss.
- Dritter Riss im Graufenn mit 15 Ebenen: Inseln im Wasser und Stege, Stufe 40 bis 65.
- 4 neue Hüllen (Glas, Schlick, Irrlicht, Schuppe), Abtauchen, 3 Bosse.
- Bannkristall V, Höchstlevel 65.

Teil 5: Kapitel 3.
- Fenno findet Berichte über Altfenn, Mara öffnet den Moorriss, Rians Stimme auf Ebene 10, Kaja erzählt von ihrem Bruder.
- Der Fährmann auf Ebene 15, danach der Spalt zum Grund. Kaja schließt das Kapitel ab.
- Linns Weidenpfeife als kleiner Auftrag. 3 neue Erfolge, 1 neuer Wert.

Teil 6: Finale und Tiefer Grund.
- 5 feste Ebenen im Grund mit Kaja als Begleiterin. Die Sammlerin ruft Echos und wird aufgelöst, nicht gebannt.
- Festes Ende mit Abspann. Danach der Tiefe Grund ohne Ende.

Teil 7: Klassen Nebelweber (Stab) und Klingenläufer (Doppelklingen) mit je 6 Pfaden.

Teil 8: Musik für Graufenn, Moorriss und Grund, neuer Katalog-Eintrag mit 6 Bildern, [Prüfliste für Version 1](pruefliste.md).

Entwurf M6 ([m6.md](m6.md)): Bannen nach Seelenkraft mit Chance in Prozent (Teil 1 umgesetzt), Wahl am Schluss mit Vertrauen pro Person (Teil 2 umgesetzt), verborgene Enden (Teil 3 umgesetzt).

Noch offen in M4:
- Wildtiere jagen: später, nicht in M4 (Antwort des Inhabers vom 22.12.2026).
- Abnahme von M4 und Deploy auf `main`: nur auf Anweisung des Inhabers. Vorher Secret `TG_SALT` setzen.

Von Claude in M4 festgelegt (Startwerte):
- Kapitel 2 beginnt mit dem Rastpunkt nach Ebene 10 des Gildenrisses. Grund: Danach reicht das Level für Ebene 1 im Waldriss.
- Wildtiere und Kräuter: Nur Kräuter sind gebaut. Der Heiltrank braucht darum nur Hollerkraut, kein Leder.
- Der Grauhirsch ist ein Springer mit Geweih in Grau. Er erscheint nur, bis Kapitel 2 abgeschlossen ist.

### Analyse Währung (Agent, 22.12.2026)

Frage des Inhabers: Münzen und Münzschnüre als alte Währung, Kristalle als Tauschmittel, später eine Währung aus Seelenkraft?

Ergebnis der Analyse:
- Seelenkraft ist heute XP und Level. Als Geld würde jeder Kauf Fortschritt kosten, und ein Seelenreißen träfe doppelt. Das fühlt sich schlecht an.
- Empfehlung: **Variante B.** Heller (1 Münzschnur = 100 Heller) für Alltagsgüter. Dazu Seelensplitter als 2. Währung, getrennt von XP. Die Gilde zahlt Splitter für Ebenen (2) und Bosse (15). In der Schleiferei werden 5 Rohkristalle zu 1 Splitter. Tausch nur Splitter → Heller (1 → 20). So bringt Farmen im Umland keine Macht für den Riss.
- Story: Am Ende von Kapitel 1 prägt die Gilde Splitter-Münzen. Händler misstrauen ihnen erst, in Kapitel 2 nimmt der Markt sie an.
- Später möglich (Variante C): ein Seelengefäß als freiwilliger Vorrat aus XP. Es fängt ein Seelenreißen zuerst ab.
- Regeln gegen Endlos-Schleifen: Ankauf höchstens 40 % des Verkaufspreises, Kräuter wachsen nach, Ankauf pro Tag begrenzt.

Antwort des Inhabers (22.12.2026): Variante B umsetzen. Seelenkraft kann man zusätzlich zu Splittern binden. Seelenkraft summiert sich, das Level ist ein Erfolg ab einer Menge. Bei 0 Seelenkraft ist es vorbei. Umgesetzt in M4 Teil 2.

Von Claude festgelegt (Startwerte, änderbar): Währung pro Charakter. Splitter gehen beim Zusammenbruch nicht verloren, weil die Gilde sie sofort zahlt. Der Seelenspiegel bleibt einmalig.

Offene Fragen an den Inhaber:
1. Startwerte der Währung: passen (Antwort des Inhabers vom 22.12.2026).
2. Wildtiere: später (Antwort des Inhabers vom 22.12.2026).
3. Laden für Heller: ja, wie vorgeschlagen (Antwort des Inhabers vom 22.12.2026). Umgesetzt in M4 Teil 8.

## Diagnose (22.12.2026, gemeinsamer Baustein aus truegames-core)

Seit M4 Teil 4 nutzt Seelenriss den gemeinsamen Baustein (truegames-core 0.6.1, `docs/diagnose.md`). Die Route im Worker ist `handleDiag()` aus `truegames-core/server`. Vorher hatte das Spiel ein eigenes Protokoll nur auf dem Gerät.

- Aus als Standard. Einschalten: Schalter „Diagnose“ in den Einstellungen oder `?diag=1` in der Adresse. Das Spiel fragt dann einmal nach.
- Solange sie läuft, zeigt ein Band oben „Diagnose aktiv“ mit Lauf-ID, „Datei speichern“ und „Beenden“. Nach 24 Stunden endet sie von selbst.
- Format: OTLP/JSON. Der Baustein erfasst Fehler, Ladezeiten und Netzfehler selbst. Das Spiel schreibt dazu seine Ereignisse (Start, Karten, Risse, Kampf, Dienste) mit `event.name` = Typ und kurzem JSON im `body`. Bilder pro Sekunde gehen als Messwert `perf.fps`.
- Keine Namen, kein Freitext, keine Spielstände im Protokoll.
- Versand an `/api/v1/diag` beim eigenen Worker. Der Worker leitet per Service Binding `DIAG` an `truegames-diag` weiter. Dort bleiben die Einträge höchstens 7 Tage.
- Datei speichern: `truegames-diag-seelenriss-<Lauf-ID>.json`. In der TrueGames-App gehen die Einträge an `window.TrueGames`.
- Datenschutztext aus truegames-core, `docs/diagnose.md`, Kapitel 10, steht in den Einstellungen unter dem Schalter (Englisch wie Käsekästchen 0.8.0). Ergänzt ist ein Satz zu Fehlern des Servers (0.2.2). Seelenriss hat keine eigene Info-Seite.
- Testfassung als Artifact: Diagnose ist an, ohne Versand. Die Einträge gehen in die Datenbank des Artifacts (Sammlung `diagnose`).

Voraussetzungen vor dem Deploy (Inhaber):
- [x] `truegames-diag` erlaubt `seelenriss` (Meldung der TrueGames-Session vom 22.12.2026).
- [x] Secret `TG_SALT` im Worker `seelenriss` gesetzt (Salz für den IP-Hash der Ratenbegrenzung), geprüft am 28.12.2026.
- [ ] Workers Builds muss `truegames-core` von GitHub installieren können, wie bei Käsekästchen.

## M3 Teil 2: Stand vom 22.12.2026

Gebaut:
- Charakter anlegen: Name (Regeln aus `truegames-core`, Kapitel 8.6), Klasse, Modus, 6 Farbsätze, 3 Talentpfade mit 1-mal neu würfeln. Beim ersten Start vor dem Prolog und nach dem endgültigen Tod.
- 2 Klassen: Klingenwacht (Schwert, 150 Leben, Ladung 5) und Splitterschütze (Armbrust mit Bolzen, Reichweite 130, 120 Leben, Tempo +8 %, Ladung 3).
- Talentbaum: 12 Pfade, je Klasse 6, je 10 Stufen, Gabelung auf Stufe 4 und 8. 1 Talentpunkt je Level. Nach Levelverlust ruhen die zuletzt gelernten Talente.
- Werte aus Klasse, Level, Talenten, Ausrüstung, Kristallen und Resonanz (`src/game/stats.js`). Rüstung, Elementwehr, Seelenschutz, Jäger, Bannfenster und Bann-Tempo wirken jetzt im Kampf.
- Ausrüstung: 8 Plätze, 3 Seltenheiten, 5 rissgezeichnete Effekte. Beute: 7 % je Wesen, 25 % bei seltenen Wesen, Boss sicher. Material aus zerschlagenen Wesen.
- Schmiede (Berit, neuer Innenraum): fertigen, verbessern bis +5, zerlegen.
- Herberge (Olm): Charaktere wechseln, neuer Charakter (höchstens 6), Truhe je Modus, Gedenktafel.
- Archiv (Fenno, neuer Innenraum): Bestiarium mit Körperformen, Elementen, Eigenschaften und Hüllen, Anteil in Prozent.
- Kristallschleiferei: Schleifen (Rohkristalle, bis Schliff 5), Verschmelzen (Eigenschaft nach Wahl), Auflösen gibt die Hälfte der Schliff-Kosten zurück.
- Resonanz: Gleichklang, Vollklang, Vielklang, Formklang, Biomklang.
- Charakter-Fenster über den Knopf ☰ oben rechts: Werte, Talente, Ausrüstung. Der Knopf leuchtet bei freien Talentpunkten.
- Englisch: alle neuen Texte. Alte Spielstände aus Teil 1 werden ergänzt (Klingenwacht, 3 gewürfelte Pfade).
- 31 Tests.

Von Claude in Teil 2 festgelegt (Startwerte):
- Es gibt noch kein Gold. Material ersetzt es in der Schmiede: fertigen 4 + Level/2, verbessern 3 je Stufe.
- Formklang gibt +25 % Schaden der Art. Biomklang wirkt erst mit mehreren Biomen, heute gibt es nur den Gildenriss.
- Vollklang verlängert die Zustände noch nicht.
- Fokus heißt im Spiel „Abklingzeit“. „Kristallkraft“ erhöht den Schaden der Fähigkeiten.
- Die Talentdaten stammen aus dem ersten Anlauf und sind nicht abgestimmt.

Antworten des Inhabers (22.12.2026):
1. Währung: Münzen als alte Währung, Kristalle oder Seelenkraft als neue. Ein Agent hat die Idee geprüft (Abschnitt M4).
2. Talente zurücksetzen: nur sehr begrenzt. Umgesetzt als Seelenspiegel (Abschnitt M4).
3. Aussehen: ein paar Wahlmöglichkeiten nach Recherche. Umgesetzt in M4.

## M3 Teil 1: Stand vom 22.12.2026

Gebaut:
- Gildenhaus und Kristallschleiferei als Innenräume. Ysolde gibt Kapitel 1 und Fassung 1. Ansgar öffnet die Schleiferei.
- Gildenriss über die Kellertreppe im Gildenhaus: 15 Ebenen, Stufe der Wesen 1 bis 20. Abschnitte Keller, Gewölbe und Kanalisation mit eigener Lichtfarbe.
- Am Rissherz jeder Ebene: tiefer gehen oder mit dem Riss-Anker zurück. Riss-Boss auf Ebene 5, 10 und 15, danach Rastpunkt (Seele +30, später Start von dort).
- Wegsuche: Wesen finden durch Gänge zur Figur (Breitensuche über die Kacheln).
- Seelenreißen im normalen und im Hardcore-Modus, Gedenktafel, neuer Charakter nach dem endgültigen Tod. Warnung an der Kellertreppe bei wenig Seelenkraft.
- Seelenleiste sinkt tiefer schneller: je 5 Ebenen 1 Punkt pro Minute mehr.
- Kristallschleiferei: Bannkristall I (5 Rohkristalle) und II (15 Rohkristalle, ab Level 8) veredeln, Kristalle einsetzen in 3 aktive Plätze und 2 Fassungen, Kristallkasten, Auflösen (+2 Rohkristalle).
- Bannkristall Grad I bannt bis Stufe 10, Grad II bis Stufe 20.
- Speichern in IndexedDB: Welt (Fortschritt, Gedenktafel, Bestiarium) und Charakter. Das Spiel speichert beim Verlassen eines Risses und nach Diensten. „Spielstand löschen“ in den Einstellungen.
- Bestiarium wird schon gezählt (gebannt, zerschlagen, höchste Stufe). Die Ansicht kommt mit dem Archiv.

Von Claude in M3 festgelegt (Startwerte):
- Fassung 1 gibt es beim ersten Gespräch mit Ysolde (Beginn von Kapitel 1), Fassung 2 nach dem ersten Riss-Boss.
- Riss-Boss: 3,2-faches Leben, 2 Stufen über der Ebene, Chance 10 % auf einen Seelenanker.
- Die Fenster der Dienste sind in Teil 1 HTML-Fenster über dem Bild, nicht Pixelgrafik im Canvas. Grund: schneller gebaut und gut lesbar. Vorschlag: Mit M4 als Pixel-Fenster umsetzen.
- Es gab in Teil 1 einen Charakter, Modus normal. Teil 2 ergänzt Charakter anlegen mit Klasse und Modus.

## M2 Prototyp (Neustart): Stand vom 22.12.2026

Gebaut:
- Hollerfurt ganz: Stadtmauer mit Tor und 2 Türmen, 8 Häuser, 9 Personen mit Gesprächen, Archiv und Kräuterstube neu.
- Prolog: Ein Riss bricht auf dem Marktplatz auf. Kaja gibt 2 Bannkristalle und führt in den Riss.
- Tutorial-Riss: 5 Kammern mit festen Wesen. Hinweise erscheinen beim ersten Wesen, beim ersten Angriff, beim Erschöpfen, nach dem Bannen.
- Riss-Ebenen als Kachelkarte aus Kammern und Gängen. Jede Kammer ist erreichbar (Test mit 200 Startwerten).
- Kampf: Schlag mit Zielhilfe, Ausweichen mit kurzer Unverwundbarkeit, 3 Kristall-Plätze mit 6 Fähigkeiten, 4 Elemente mit Zuständen, Waffenanteil nach Level.
- Wesen aus Pixel-Teilen: 6 Körperformen, 4 Elemente als Farben, 4 Hüllen als Oberfläche. Starke Angriffe zeigen vorher eine rote Fläche, Seelenangriffe eine violette.
- Bannen (1,2 s halten) oder Zerschlagen (Rohkristalle). Rissherz schließt den Riss, wenn seine Kammer frei ist.
- Leben- und Seelenleiste. Zusammenbruch: zurück in die Stadt, Seele −40, halbe Beute.
- Eigene Pixelschrift für alle Texte im Spiel.

Gemessen: 17 Tests grün. Ein Testspieler (Programm) schafft das Tutorial in etwa 15 s Kampfzeit und einen Übungsriss auf Level 2 in 15 bis 20 s. Ein Mensch braucht länger, weil er laufen muss.

Von Claude in M2 festgelegt (Startwerte, Inhaber kann ändern):
- Nach dem Tutorial bleibt ein **Übungsriss** auf dem Marktplatz offen. Jedes Mal mit neuem Startwert. Grund: Bis der Gildenriss in M3 kommt, braucht der Prototyp einen Ort zum Kämpfen.
- Die Wesen im Tutorial haben 40 bis 50 % Leben, im Übungsriss 70 %. Grund: Mit 20 % Waffenanteil dauert der Kampf sonst zu lange.
- Waffe und Kristalle zielen von selbst auf das nächste Wesen. Grund: Auf dem Handy gibt es keinen zweiten Stick zum Zielen.
- Läuft das Bannfenster (4 s) ab, erholt sich das Wesen mit 40 % Leben.
- Die Simulation rechnet mit Gleitkomma, nur mit Grundrechenarten und Wurzel. Diese Rechnungen sind in JavaScript auf jedem Gerät gleich. Festkomma ist dafür nicht nötig.
- Wesen laufen direkt auf die Figur zu, ohne Wegsuche. Wegsuche kommt mit dem Gildenriss.
- M2 speichert nichts. Jeder Start beginnt mit dem Prolog.

Noch nicht in M2:
- Eigenschaften der Wesen wirken erst teilweise auf ihr Verhalten (platzt, teilt und prallt bei Geschossen). „Teilt sich bei halbem Leben“ fehlt.
- Seelenreißen bei Seele 0, Rastpunkte, Bosse, Ebenen-Tiefe.
- Gebäude innen (außer Herberge) und Dienste: kommen mit M3.

Offen:
- [ ] Test durch den Inhaber: Macht Erkunden und Kämpfen Spaß? Sind die Knöpfe gut erreichbar?
- [ ] Vorschlag: Eine Update-Funktion in der TrueGames-App, damit neue Stände leicht aufs Handy kommen. Weitergegeben an die TrueGames-Session am 22.12.2026.

## M1 Grafik-Probe (Neustart): Stand vom 22.12.2026

Gebaut:
- Hollerfurt als Kachelkarte mit 60 × 34 Kacheln: Marktplatz, 6 Häuser, Fluss mit Brücke, Wege, Bäume, Beete, Laternen.
- Herberge mit Innenraum: Tresen, Wirt Olm, Kamin mit Feuer, Tische mit Kerzen, Treppe. Hinein und hinaus durch die Tür.
- Freie Bewegung mit Kollision. Die Figur gleitet an Hindernissen entlang und rutscht um Ecken.
- Figuren mit 4 Richtungen und Laufbildern. Gespräche mit Kaja, dem Händler, Olm und einem Schild.
- Röhren-Effekt in WebGL2 mit 3 Stufen, Einstellung bleibt auf dem Gerät. Ohne WebGL2 ein einfaches Bild.
- Licht: Tönung pro Ort, Laternen, Fenster und Kamin leuchten. Rauch, Feuer und Wasser bewegen sich.

Gemessen (Chromium, Pixel 7 quer, Software-Grafik ohne GPU): 7 ms pro Bild bei 4-fach gedrosselter CPU. 8 Tests grün. Die Messung auf einem echten Handy ist offen.

Von Claude in M1 festgelegt:
- Breite des kleinen Bildes: 270 Zeilen, Breite 400 bis 640 Pixel nach Seitenverhältnis. Auf Handys mit 20:9 sind das 600 Pixel.
- Bewegung in der Welt mit Gleitkomma. Die Welt braucht keinen Determinismus. Die Simulation der Risse (ab M2) rechnet weiter in Festkomma.
- Texte im Textfenster nutzen in M1 die Systemschrift. Die eigene Pixelschrift kommt in M2.
- Die Karten erzeugt `tools/karten.mjs` als erste Fassung. Danach pflegt man sie in Tiled. Ein neuer Lauf des Skripts überschreibt sie.
- Ist die Figur hinter einem Haus, verdeckt das Dach sie ganz. Vorschlag für M2: Umriss der Figur durchscheinen lassen.

Offen:
- [x] Test auf dem Handy durch den Inhaber: abgenommen am 22.12.2026 („Sieht gut aus“).
- [x] Katalog-Bilder in `catalog/assets/` zeigen das aktuelle Spiel (seit M5 Teil 8).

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

## M3 Erster spielbarer Stand: Stand vom 22.12.2026

Gebaut:

- Titel, Charaktere (bis zu 6, Löschen, Gedenktafel), Charakter anlegen (Klasse, Modus, Aussehen, Name mit Filter, 3 Pfade mit einmal neu würfeln).
- Stadt Hollerfurt mit 6 Gebäuden: Gildenhaus (Risse betreten), Charakter (Werte, Talente, Seelenanker), Kristallschleiferei, Schmiede, Herberge (Rasten, Truhe), Archiv (Bestiarium).
- 2 Klassen: Klingenwacht (Schwert) und Splitterschütze (Armbrust mit Bolzen). Je Klasse 6 Pfade mit 10 Stufen und 2 Gabelungen.
- Werte aus Level, Talenten und Ausrüstung. Ausrüstung in 8 Plätzen mit 3 Seltenheiten. Schmiede: Fertigen, Verbessern (höchstens 5 Stufen), Zerlegen.
- Gildenriss: 15 Ebenen in 3 Abschnitten (Keller, Gewölbe, Kanalisation mit Wasser). Räume und Gänge aus einem Startwert. Wesen warten in ihrem Raum und greifen gemeinsam an. Die Tore öffnen sich, wenn der Ausgangsraum leer ist.
- 3 Riss-Bosse auf Ebene 5, 10 und 15 mit Muster aus Angriff, Herbeirufen und Seelenwelle. Danach ein Rastpunkt. Ein erreichter Rastpunkt ist danach direkt erreichbar.
- 5 Kristall-Plätze: 3 aktive Plätze und 2 Fassungen. Resonanz: Gleichklang, Vollklang, Vielklang, Formklang, Biomklang.
- Bannkristalle Grad I bis IV. Verschmelzen, Schleifen, Auflösen.
- Bestiarium mit Anteil in Prozent. Seelenreißen im normalen Modus (Seelenanker, dann Seelenkraft) und im Hardcore-Modus (endgültiger Tod).
- Speichern in IndexedDB: Charaktere, Welt, laufender Abstieg. Neu laden setzt am Anfang der Ebene fort. Sicherungsdatei mit SHA-256-Prüfsumme unter Info.
- Deutsch und Englisch, Umschalten unter Einstellungen. Altershinweis beim ersten Start und unter Info.
- `localStorage['truegames.progress']` im Format v1 aus `truegames-catalog/docs/progress.md`: 12 Erfolge aus spiel.md (gesperrte mit `unlockedAt: null`), 5 Werte, Level und Titel des Charakters mit dem höchsten Level. Die Prüfung `check-progress` des Katalogs besteht die Datei. Den Zeitpunkt einer Freischaltung speichert die Welt.
- 53 Tests mit `npm test`. Ein Browser-Bot spielt Tutorial und Gildenriss über 3 Ebenen, lädt mitten im Abstieg neu und kehrt mit dem Anker zurück. Fehler in der Konsole: keine.

Messung in Chromium ohne Grafikkarte, Pixel 7 quer, CPU 4-fach gedrosselt:

| Fall | Bilder pro Sekunde |
| --- | --- |
| Gildenriss Ebene 11, alle Wesen der Ebene greifen gleichzeitig an | 54 |
| Belastungsprobe mit 40 Wesen und rund 200 Geschossen | 31 |

Der Boden liegt jetzt in Blöcken zu 8 × 8 Kacheln im Speicher. Das Spiel zeichnet nur Wände, die an Boden grenzen.

### Von Claude in M3 festgelegt (Startwerte, änderbar)

- **Vorschlag:** Die Stadt ist in M3 ein Menü mit Gebäuden. Das Design nennt eine begehbare Stadt. Die begehbare Stadt kann in M4 oder später kommen.
- Splitterschütze: 120 Leben, +8 je Level, Tempo 38. Armbrust 34 Schaden, +3 je Level, 1,5 Schüsse pro Sekunde, Reichweite 6 Kacheln. Ein Treffer senkt die Abklingzeit der Kristalle um 0,1 s (Klingenwacht 0,2 s).
- Talentpunkte: 1 je Level ab Level 2. Mit Level 31 sind alle 30 Stufen gelernt.
- Grade der Bannkristalle: I bis Stufe 10, II bis 20, III bis 30, IV bis 40. Kosten I: 3 Rohkristalle; II: 6 und 40 Gold; III: 10 und 120 Gold; IV: 16 und 300 Gold.
- Bosse: 900, 1500 und 2300 Leben. Bannen dauert doppelt so lang. Ein gebannter Boss gibt einen Kernkristall mit +25 % Stärke. Jeder Boss gibt ein rissgezeichnetes Teil und mit 10 % einen Seelenanker.
- Rastpunkt: Seele +30, Kristalle wechseln. Nach jeder geschafften Ebene: 50 % Leben zurück.
- Gold: jedes besiegte Wesen gibt Gold. Normale Wesen geben mit 6 % ein Teil Ausrüstung.
- Verschmelzen: gleiche Körperform und gleiches Element, Stufe +1, 1 Eigenschaft nach Wahl, höchstens 5-mal. Schleifen: +6 % je Stufe, höchstens 5. Auflösen gibt die Hälfte der Kosten zurück.
- Schmiede: Fertigen kostet 4 Material und 15 Gold je Level. Verbessern: +10 % je Stufe.
- Im Tutorial-Riss reißt die Seele nicht. Grund: Ein neuer Charakter mit Level 1 würde sonst sofort für immer sterben.
- Rastpunkte gelten pro Charakter, nicht für die ganze Welt.
- Formklang gibt +20 % Schaden für Fähigkeiten dieser Körperform. Größere Schilde und ähnliche Wirkungen kommen später.

## M4 Version 1: Stand vom 22.12.2026

Gebaut:

- Waldriss: 15 Ebenen in 3 Abschnitten (Waldrand, Dickicht, Herz des Waldes), Wesen von Stufe 15 bis 39.
- Offene Karten: Lichtungen als Kreise, Pfade dazwischen, Bäume und Felsen füllen den Rest. Ein zellulärer Automat glättet die Ränder. Teiche ab dem Dickicht. Jede Karte prüft beim Erzeugen, dass jede Lichtung erreichbar ist.
- Eigene Wesen-Bausteine: 4 Hüllen des Waldes mit passiven Boni. Ranke: Leben. Pelz: Kraft (Waffenschaden). Pilz: weniger Verlust an Seele. Rinde: weniger Schaden durch Elemente.
- Verhalten im Wald: Rudel jagen gemeinsam, sobald einer die Person bemerkt. Streuner wandern allein umher. Lauerer sehen aus wie Pflanzen und zeigen sich erst aus 2 Kacheln Abstand.
- 3 Riss-Bosse im Wald: Moosweber (Ebene 5), Rudelmutter (10), Sporenherz (15). Danach je ein Rastpunkt.
- Story bis Kapitel 2 mit 8 Szenen (Prolog, Gilde, 2 Szenen im Gildenriss, Kapitel 2, 3 Szenen im Waldriss). Die Stadt zeigt eine Szene einmal, sobald ihre Bedingung erfüllt ist. Unter Gildenhaus lässt sich die Geschichte nachlesen.
- Kapitel 1 endet mit dem Boss auf Ebene 15 im Gildenriss. Danach öffnet sich der Waldriss. Kapitel 2 endet mit dem Sporenherz. Dessen Kernkristall trägt den ersten Erinnerungsfetzen. Das Archiv zeigt ihn.
- Seelenanker aus 3 Quellen: Riss-Bosse (10 %), Story-Auftrag am Ende von Kapitel 1, tiefe Ebenen ab Ebene 11 (3 % je geschaffter Ebene).
- Erfolge `wald_15`, `boss_wald`, `kapitel_2` und Wert `tiefe_wald` in `truegames.progress`.
- PWA: Manifest, Symbole, Service Worker. Der Build schreibt `sw.js` mit allen Dateien und einer Version aus ihrem Inhalt. Eine neue Version löscht den alten Cache.
- Testfassung (`node tools/build.mjs --test`, Ordner `dist-test/`): Knopf „Testcharakter: Waldriss“ im Titel. Der Charakter steht direkt vor Kapitel 2. Der Build für die Veröffentlichung enthält ihn nicht.
- Katalog-Eintrag vorbereitet in `catalog/` (Eintrag und Bilder). `npm run validate` im Katalog besteht ihn. Er kommt erst mit fertiger Story in den Katalog, also mit M5 (Entscheidung vom 22.12.2026).
- Spielstände aus M3 übernimmt das Spiel beim Laden (Story je Riss, gesehene Szenen).
- 66 Tests mit `npm test`. Ein Bot spielt Wald-Ebenen und alle 3 Wald-Bosse mit beiden Klassen. Browser-Test: Szene, Belohnung, Waldriss, Rudel, Boss, Ergebnis. Fehler in der Konsole: keine.

Messung in Chromium ohne Grafikkarte, Pixel 7 quer, CPU 4-fach gedrosselt:

| Fall | Bilder pro Sekunde |
| --- | --- |
| Waldriss Ebene 15, alle Wesen der Ebene greifen an | 48 |
| Waldriss Ebene 3, alle Wesen der Ebene greifen an | 47 |

Der Wald zeichnet 2 Reihen Bäume hinter dem Rand der Lichtungen. Die Zeichenzeit liegt bei rund 3 ms pro Bild.

### Von Claude in M4 festgelegt (Startwerte, änderbar)

- Story: Tamas Rell lebt. Das Herz des Waldes hat ein Stück seiner Seele genommen. Daraus ist das Sporenherz entstanden. Tamas fehlen die letzten Tage. Fenno liest seine Erinnerungen aus dem Kernkristall vor. So beginnt das Phänomen der Wesen aus Seelen dieser Welt, wie in spiel.md, Kapitel 2, geplant. Grund: kein Tod einer Figur in Version 1 (ab 12).
- Spuren in Kapitel 2: Tamas' Jagdhorn beim Moosweber, sein Mantel bei der Rudelmutter.
- Story-Auftrag: Der Seelenanker am Ende von Kapitel 1 ist der einzige Auftrag in Version 1. Trägt der Charakter schon einen, kommt der neue in die Truhe.
- Wald-Bosse: 5800, 7200 und 12500 Leben. Ein erschöpfter Boss bleibt 8 s erschöpft (statt 4 s) und nimmt doppelten Schaden. Ohne Bannen erholt er sich auf 30 % Leben. Grund: Mit 4 s ließ sich das Restleben großer Bosse nicht schaffen. Das gilt auch für die Bosse im Gildenriss.
- Wald-Ebenen: 54 × 40 bis 66 × 48 Kacheln, 8 bis 10 Lichtungen. Gruppen: 40 % Rudel (3 bis 5 Wesen), 30 % Streuner (1 bis 2), 30 % Lauerer (2 bis 3). Der Ausgang wird immer von einem Rudel bewacht.
- Sichtweite: Rudel 5 Kacheln, Streuner 4, Lauerer 2. Ein Treffer weckt jedes Wesen.
- Wald-Hüllen: Grundwert 6 % wie die Hüllen im Gildenriss. Obergrenzen: Schaden durch Elemente höchstens −40 %, Verlust an Seele höchstens −75 % zusammen mit der Ausrüstung.
- Die Rollen in der Stadt folgen spiel.md: Ansgar Kiel schleift Kristalle, Berit Esse schmiedet. In M3 waren die Texte vertauscht.
- Katalog-Eintrag: Kategorie `abenteuer`, USK 12, 15 Minuten pro Runde, quer, offline, `truegamesProgress: true`. `iapCheckedVersion` muss nach dem Commit den Commit-Hash bekommen.

## Offene Punkte

Neues Seelensystem (23.12.2026), von Claude festgelegt und leicht zu ändern:

- [ ] **Vorschlag:** Im Tutorial-Riss kostet die erste Niederlage nichts, Kaja zieht den Charakter heraus.
- [ ] **Vorschlag:** Der Seelenanker bezahlt eine ganze Niederlage. Im Hardcore-Modus ist jede Niederlage endgültig, der Anker hilft dort nicht.
- [ ] **Vorschlag:** Boni auf die alte Seelenleiste heißen jetzt „Sparsamkeit“ (2 Punkte = 1 % weniger Kosten). Seelenschutz wirkt gegen Seelenangriffe, Raub und Gefahrenzonen.
- [ ] **Vorschlag:** Abstimmung mit dem Balancing-Simulator: kluger Bot 23 % endgültig tot, verschwenderischer Bot 76 %, Ziel war 10 und 90 % (spiel.md, Kapitel 8). Fühlt sich das am Handy richtig an?
- [ ] Vibration, Trefferpause und Zielen durch Ziehen am echten Handy prüfen.
- [x] Version 0.7.0 für diesen Stand, live seit 28.12.2026. Header in `public/_headers` nach dem Deploy an der echten Adresse prüfen.
- [ ] **Vorschlag:** Titelbild bei jedem Start, Namensvorschlag aus 20 eigenen Namen.
- [ ] **Vorschlag:** Regeneration wirkt nur im Kampf. Sonst füllt Warten die Seele kostenlos.
- [ ] Andere Riftmancer als Gegner und Wildtiere sind noch nicht gebaut.

Weitere Punkte:

- [ ] M4 auf dem Handy testen. Die Testfassung liegt als Artifact vor, mit Testcharakter für den Waldriss. Der Speicher im Artifact kann fehlen, dann zeigt der Titel einen Hinweis.
- [x] Deploy am 22.12.2026 auf https://seelenriss.byoernn.workers.dev/ über Cloudflare Workers Builds. Cloudflare baut bei jedem Push auf `main` neu. Geprüft: Die Dateien sind gleich dem lokalen Build. Neu laden ohne Netz startet das Spiel, ein Charakter lässt sich anlegen.
- [ ] Start ohne Netz auf dem Handy prüfen: Seite einmal öffnen, zum Startbildschirm hinzufügen, im Flugmodus starten.
- [ ] Katalog: Entscheidung vom 22.12.2026: Der Eintrag kommt erst in den Katalog, wenn die Story fertig ist. Bis dahin bleibt er in `catalog/` und wird gepflegt. Das Repo muss vorher öffentlich sein, weil der Eintrag `sourceUrl` nennt.
- [ ] Story (Vorschlag oben): Passt, dass Tamas lebt und nur seine Erinnerungen verliert?
- [ ] Stadt als Menü (Vorschlag oben): Reicht das für Version 1, oder muss die begehbare Stadt vorher kommen?
- [x] Neu laden im Riss (23.12.2026): Der Abstieg geht an derselben Stelle weiter. Niederlage und Tod stehen im Speicher, bevor das Spiel sie zeigt.
- [ ] Rastpunkte: pro Charakter (so gebaut) oder für die ganze Welt (Tabelle in spiel.md, Kapitel 12)?
- [x] (23.12.2026: Heilen kostet Seelenkraft, dazu Tee und Kristalle) Heilen im Riss: Das Design nennt nur Regeneration und „zehrt“. Braucht es Heiltränke, Heilquellen oder nur die Heilung am Ende einer Ebene?
- [x] (überholt am 23.12.2026, neues Seelensystem) Seele in der Stadt: sofort ganz voll, langsam füllen oder nur in der Herberge? Nach dem Seelenreißen steht sie laut Design auf 50.
- [x] (23.12.2026: gewollt, auch auf Level 1) Seelenreißen ist bei kleinen Leveln fast immer tödlich. Beispiel: Level 3 mit 50 XP hat 433 XP Seelenkraft, der Riss nimmt 520. Ist das gewollt?
- [ ] M1 auf einem echten Handy messen: https://seelenriss.byoernn.workers.dev/ öffnen, Belastungsprobe unter `#stress`.
- [ ] Marke: „Seelenriss“ im DPMAregister und bei EUIPO prüfen (Klassen 9, 28, 41). Google Play nach gleichnamigen Apps durchsuchen. Das macht der Inhaber.
