# Seelenriss – Spielbeschreibung

Stand: 22.12.2026 · Status: Neustart, M2 abgenommen, M3 gebaut, M4 in Arbeit · Schreibregeln: [schreibregeln.md](schreibregeln.md)

Seelenriss ist ein Action-Rollenspiel in Echtzeit für das Querformat, in Pixelgrafik schräg von oben, mit einem Bild wie auf einem Röhrenmonitor. Man läuft frei durch eine Stadt und ihr Umland. In Rissen leben Seelenwesen, die das Spiel aus Bausteinen erzeugt. Wer im Riss bestehen will, braucht ihre Kraft: Geschwächte Wesen bannt man in Kristalle, und ihre Essenz gibt Fähigkeiten. Im Riss kann einem aber auch die eigene Seele herausgerissen werden.

Diese Datei beschreibt das Spiel. Die Architektur steht in [architektur.md](architektur.md). Begriffe stehen im Glossar, [architektur.md](architektur.md), Kapitel 12. Alles mit „Vorschlag:“ ist noch nicht entschieden und steht in den offenen Punkten ([README.md](README.md)).

### Neustart vom 22.12.2026

Der erste Anlauf (Meilensteine M1 bis M4) hatte eine Stadt aus Menüs und isometrische Vektorgrafik. Das passt nicht zum Spiel, das der Inhaber will: ein klassisches Rollenspiel mit begehbarer Welt. Der Inhaber hat am 22.12.2026 entschieden:

| Thema | Entscheidung |
| --- | --- |
| Perspektive | Schräg von oben, wie klassische 16-Bit-Rollenspiele. Nicht isometrisch. |
| Grafik | Pixelgrafik mit Röhrenmonitor-Effekt für ein Retro-Bild |
| Welt | Begehbare Stadt und begehbares Umland. Die Risse liegen als Eingänge in der Welt. |
| Bewegung | Frei, nicht in Kacheln. Die Karten sind Kachelkarten. |
| Risse | Prozedural erzeugte Dungeons |
| Code | Neu von Grund auf. Ideen, Regeln und Texte aus dem ersten Anlauf bleiben. |
| Live-Seite | Der Inhaber nimmt den Worker `seelenriss` vom Netz, bis der neue Stand gut ist. |

Der Stand des ersten Anlaufs bleibt im Git-Verlauf (Commit `e8d6c54`).

Quellen: Ideen-Dokument „TrueGames Spielideen“ (C. Seelenriss, F. Gemeinsamer Online-Dienst), Repo `truegames-core` (Architektur, Schreibregeln), Repo `truegames-catalog` (`CONTRIBUTING.md`), Vorbild Repo `kaesekaestchen`.

## 1. Überblick

### Feste Entscheidungen des Inhabers

| Thema | Entscheidung |
| --- | --- |
| Name | Seelenriss, als Eigenname in allen Sprachen gleich. Riftmancer heißen in der Spielwelt die Menschen, die die Risse herausfordern. |
| Genre | Action-Rollenspiel in Echtzeit, Querformat, Pixelgrafik schräg von oben (2.5D durch Ebenen und Tiefensortierung) |
| Steuerung | Wie in Arena-Spielen: Stick links; rechts Waffenangriff, 3 Kristall-Knöpfe mit Ziehen zum Zielen, Ausweichen |
| Fähigkeiten | Der normale Angriff kommt von der Waffe. Aktive Fähigkeiten kommen nur aus Kristallen. 5 Kristall-Plätze: 3 aktive Plätze mit Knopf, 2 Fassungen nur mit passiven Boni (Entscheidung vom 22.12.2026). |
| Kristalle | Bringen auch Boni und passive Effekte und sind zentral für die Story |
| Talentbaum | Passiv. Jede Klasse hat mehrere Pfade, jeder Charakter bekommt zufällig 3. |
| Ausrüstung | Zweitrangig, aber wichtig |
| Wesen | Prozedural aus Bausteinen. Geschwächte Wesen bannt man mit veredelten Kristallen, dann bleibt nur ihre Essenz. Getötete Wesen geben Rohkristalle und Material. |
| Begleiter | Keine |
| Kraft | Ohne die Kraft der Wesen besteht man im Riss nicht. Ein sehr hohes Level besiegt kleine Wesen auch so. |
| Seele und Tod | Entscheidung vom 23.12.2026: Die Seele ist die einzige Leiste. Seelenkraft ist Vorrat und Einsatz zugleich. Eine Niederlage kostet Seelenkraft. Reicht sie nicht, stirbt der Charakter für immer, auch auf Level 1 (Kapitel 8). Hardcore: Jede Niederlage ist endgültig. |
| Welt zum Start | Begehbare Anfängerstadt mit Tutorial-Riss, verwalteter Riss unter der Gilde, begehbares Umland mit dem Waldriss |
| Mehrspieler | Einzelspieler zuerst. Koop bleibt offen und kommt später über den CoreService. |
| Rahmen | Web-Spiel, offline, ohne Werbung, ohne Käufe, ohne Demo, ohne Tracking, ohne Fremd-Hosts. Ab 13, voraussichtlich USK 12. Unabhängig von der TrueGames-App. |
| Eigenständigkeit | Name, Wesen, Begriffe und Aussehen sind eigen. Nichts darf an bekannte Monster-Sammelspiele erinnern. |

### Säulen des Spiels

1. **Was dich bedroht, wird deine Kraft.** Jedes Wesen zeigt im Kampf, welche Fähigkeit es als Essenz gibt. Wer ein Wesen kennt, weiß, was er bannt.
2. **Bannen oder Zerschlagen.** Bei jedem geschwächten Wesen entscheidet man: Essenz für die Kristalle oder Rohkristalle und Material.
3. **Seelenkraft ist Einsatz.** Je stärker die Gegner werden, desto mehr Seelenkraft muss man einsetzen, um mehr zu erhalten. Wer haushaltet, kommt durch. Wer verschwendet, verliert seinen Charakter.
4. **Kurz spielbar, lange motivierend.** Ein Abstieg dauert 10 bis 20 Minuten. Bestiarium, tiefste Ebene und Kristall-Satz tragen über Wochen.

### Spielablauf

```
Stadt ◀──▶ Umland ──▶ Riss-Eingang ──▶ Ebene 1 ──▶ … ──▶ Riss-Anker ──▶ zurück am Eingang
  ▲   (laufen, reden,     (Abstieg)      │ kämpfen, bannen, zerschlagen        │
  │    Gebäude betreten)                 ▼                                     │
  └──── veredeln, schmieden, Kristalle einsetzen, Talente ◀────── Beute ───────┘
```

- Stadt und Umland sind feste, von Hand gebaute Kachelkarten. Man läuft frei, redet mit Personen und betritt Gebäude.
- Die Dienste der Stadt liegen in Gebäuden. Man geht zur Person hin und spricht sie an. Erst dann öffnet sich das Fenster für den Dienst.
- Risse sind prozedurale Dungeons. Ein Eingang in der Welt führt hinein, der Riss-Anker führt zurück zum Eingang.

## 2. Welt und Lore

### Die Risse

Risse sind Wunden in der Welt. Durch sie sickert eine andere Dimension ein. Ein Riss verändert den Ort, an dem er aufbricht, und bringt Seelenwesen hervor. Je tiefer man in einen Riss steigt, desto fremder und gefährlicher wird er.

Im Riss kann einem die eigene Seele herausgerissen werden. Das ist die Gefahr, die dem Spiel den Namen gibt. Pflanzen und Tiere, die nah an einem Riss leben, nehmen etwas Seelenkraft auf.

### Riftmancer

Riftmancer heißen die Menschen, die sich trauen, die Risse herauszufordern. Sie tragen Kristalle, in denen die Essenz gebannter Wesen ruht. Nur mit dieser Kraft bestehen sie im Riss. Die Person am Gerät wird im Tutorial zum Riftmancer.

### Story-Kern

Entscheidung vom 22.12.2026: Die Risse öffnen sich in eine andere Dimension. Die Seelenwesen stammen von dort. Sie bestehen aus Seelenkraft dieser fremden Welt. Darum gibt ihre Essenz Kraft.

Ausbau für später: Mit der Zeit entstehen neue Wesen aus Seelenfragmenten dieser Welt, also aus Seelen, die ein Riss herausgerissen hat. Solche Wesen tragen Erinnerungsfetzen ihrer früheren Person. Die Gilde bemerkt das als neues, beunruhigendes Phänomen. Es beginnt am Ende von Kapitel 2 und trägt spätere Kapitel.

| Kapitel | Inhalt | Ort |
| --- | --- | --- |
| Prolog | Ein Riss bricht auf dem Marktplatz auf. Die Riftmancerin Kaja Wendt rettet die Person am Gerät und gibt ihr den ersten Bannkristall. | Tutorial-Riss |
| 1. Die Gilde | Die Gilde nimmt die Person auf. Im Gildenriss lernt sie die fremde Dimension und ihre Wesen kennen. | Gildenriss |
| 2. Der stille Wald | Der Wald vor der Stadt ist ganz zum Riss geworden. Der Gildenjäger Tamas Rell ist dort verschwunden. Seine Spur führt zum ersten Riss-Boss. Dort trifft die Person das erste Wesen mit einem Erinnerungsfetzen. | Waldriss |
| Später | Was ist die andere Dimension? Warum öffnet sie sich? Warum entstehen Wesen aus Seelen dieser Welt? | weitere Risse |

Story-Kristalle: Bestimmte Wesen sind fest vorgegeben und nicht prozedural. Wer sie bannt, bekommt einen Kernkristall mit eigener Fähigkeit. Kernkristalle tragen Wissen über die andere Dimension, später auch Erinnerungsfetzen. Ein Kernkristall passt in einen aktiven Platz oder eine Fassung. So tragen Kristalle die Story.

Die Darstellung bleibt ab 12: Seelen und Wesen sind Licht, Nebel und Splitter. Es gibt kein Blut und keine Leichen.

### Orte zum Start

| Ort | Inhalt |
| --- | --- |
| Hollerfurt (Anfängerstadt) | Kompakte, begehbare Stadt mit Mauer, etwa 2 × 2 Bildschirme (60 × 34 Kacheln). Von Tor zu Tor läuft man etwa 15 Sekunden. Orte: siehe „Stadtplan“. |
| Hollerfelder (Umland) | Begehbares Umland vor dem Stadttor, etwa 3 × 3 Bildschirme: Felder, ein Bach mit Brücke, ein Gehöft, Wege und der Hollerwald. Zu Beginn ist die Person noch ein normaler Mensch: Sie jagt Wildtiere und sammelt Kräuter. Wildtiere geben Leder und Fleisch, Kräuter werden zu Hollertee. |
| Hollerwald | Zu Beginn ein echter Wald mit Wildtieren und Kräutern. In Kapitel 2 sammelt sich dort Seelenkraft als Seelennebel. Der Wald wird Schritt für Schritt zum Waldriss. Die Wildtiere fliehen, danach kämpft man nur noch im Riss. |
| Graufenn (ab M5) | Moor nördlich der Hollerfelder, etwa 3 × 3 Bildschirme. Stege verbinden Inseln im dunklen Wasser. Weiler Fennhaus mit 3 Personen, Moosbeeren. Offen nach dem Ende von Kapitel 2. Details: [m5.md](m5.md). |
| Tutorial-Riss | Bricht im Prolog auf dem Marktplatz auf. Eine kurze Ebene mit festen Wesen. Lehrt Laufen, Waffe, Ausweichen, Kristall und das erste Bannen. |
| Gildenriss | Verwalteter Riss unter der Stadt, der Standard-Dungeon. Der Eingang liegt im Keller des Gildenhauses. Keller, Gewölbe und Kanalisation mit Gängen, Türen und Kammern. Klassische Wesen: Schleim-, Ratten- und Knochengeister. |
| Waldriss | Der Hollerwald, nachdem der Seelennebel ihn zum Riss gemacht hat. Der Eingang liegt dort, wo vorher der Waldweg begann. Offene Lichtungen statt Gängen. Andere Wesen: Pflanzen-, Tier- und Pilzgeister mit anderen Verhaltensmustern. |

### Stadtplan Hollerfurt

| Ort | Wozu | Person |
| --- | --- | --- |
| Marktplatz | Mitte der Stadt, Tutorial-Riss im Prolog, Brunnen, Händler | Kaja Wendt |
| Gildenhaus | Story-Aufträge; im Keller der Eingang zum Gildenriss | Ysolde Marr |
| Kristallschleiferei | Kristalle veredeln, einsetzen, verschmelzen; Seelenkristalle und Kraftkristalle schleifen | Ansgar Kiel |
| Schmiede | Ausrüstung fertigen und verbessern | Berit Esse |
| Kräuterstube | Hollertee aus Kräutern, Leder und Fleisch verkaufen | Wilma Tann (neu) |
| Barbierstube | Frisur, Haarfarbe, Bart und Brille ändern, für 10 Heller | Jorek Kammer (neu) |
| Marktstand | Kleidung (6 neue Farben zu je 40 Heller, nur Aussehen), Ankauf von Material (2 Heller pro Stück, 20 pro Tag) | Händler |
| Herberge | Speichern, Charakter wechseln, Truhe | Olm Brakel |
| Archiv | Bestiarium, Erinnerungsfetzen | Fenno Lautwein |
| Stadttor | Weg ins Umland | Torwache |
| 3 bis 4 Wohnhäuser | Personen mit kurzen Gesprächen, kleine Aufträge | Bewohner |

Innenräume haben nur die Häuser mit einer Person. Die übrigen Häuser sind Kulisse.

Weitere Risse kommen später als eigene Biome dazu. Ein Biom bringt neue Bausteine für Wesen, Karten und Story. Der Kern des Spiels ändert sich dafür nicht.

### Personen in der Stadt

| Figur | Aufgabe |
| --- | --- |
| Ysolde Marr, Gildenmeisterin | Führt die Gilde, gibt Story-Aufträge, öffnet den Gildenriss |
| Ansgar Kiel, Kristallschleifer | Veredelt Rohkristalle zu Bannkristallen, setzt Kristalle ein und aus |
| Berit Esse, Schmiedin | Fertigt und verbessert Waffen und Ausrüstung aus Material |
| Fenno Lautwein, Archivar | Führt das Bestiarium, liest Erinnerungsfetzen vor |
| Olm Brakel, Wirt der Herberge | Speichern, Charakter wechseln, Truhe |
| Wilma Tann, Kräuterkundige | Kocht Hollertee aus Kräutern, kauft Leder und Fleisch |
| Kaja Wendt, Riftmancerin | Rettet die Person im Prolog, führt durch das Tutorial. In Kapitel 3 erzählt sie von ihrem Bruder Rian. |
| Tamas Rell, Gildenjäger | Verschwindet im Waldriss (Kapitel 2) |

## 3. Charakter

### Anlegen

Das Anlegen braucht 2 Schritte. Alles außer der Klasse ist vorbelegt.

1. Klasse wählen. Jede Klasse zeigt ihre Figur groß mit Waffe.
2. Namen annehmen oder ändern: 1 bis 16 Zeichen, Regeln wie in `truegames-core`, Kapitel 8.6. Das Spiel schlägt einen Namen vor.
3. Modus wählen: Normal oder Hardcore. Der Modus lässt sich später nicht ändern. Der Text darunter sagt ehrlich, wann der Charakter für immer stirbt.
4. Aussehen ändern, wenn gewünscht (Entscheidung vom 22.12.2026, nach einer Recherche zu Inklusion):
   - Hautton: 8 Stufen, unabhängig von Haaren und Kleidung.
   - Frisur: 9 Arten (kurz, lang, Glatze, Fade, Afro, Locken, Zöpfe, Kopftuch, Turban), für jede Körperform.
   - Später ändern: beim Barbier Jorek Kammer in Hollerfurt (Frisur, Haarfarbe, Bart, Brille). Hautton, Körperform und Kleidung bleiben.
   - Haarfarbe: 8, darunter Grau und 2 Fantasiefarben.
   - Körperform: schmal oder kräftig. Es gibt keine Geschlechtswahl.
   - Bart: keiner, Stoppeln oder Vollbart, für jede Körperform.
   - Brille: ja oder nein.
   - Kleidung: 6 Farbsätze.
   - Das Aussehen startet zufällig. Augenfarbe und Gesichtsform sind bei 16 × 24 Pixeln nicht sichtbar und fehlen darum.
   - Texte sprechen die Figur mit „du“ an. Personen sprechen nicht in der 3. Person über die Figur. Darum sind keine Pronomen nötig.
5. Das Spiel würfelt 3 Talentpfade der Klasse und zeigt sie an. Einmal neu würfeln ist erlaubt.

Bis zu 6 Charaktere pro Gerät. Hardcore-Charaktere tragen ein eigenes Zeichen. Normale und Hardcore-Charaktere haben je eine eigene Truhe. So bekommt kein Hardcore-Charakter Gegenstände von einem normalen Charakter.

### Klassen

Die Klasse legt die Waffengattung, die Grundwerte und die möglichen Talentpfade fest. Der Prototyp hat 1 Klasse, der erste spielbare Stand 2.

| Klasse | Waffe | Rolle |
| --- | --- | --- |
| Klingenwacht | Schwert und Schild, Nahkampf | Robust, Waffentreffer laden Kristalle schneller |
| Splitterschütze | Armbrust, Fernkampf | Beweglich, trifft aus Abstand, weniger Leben |
| Nebelweber (M5) | Stab, Nebelkugeln auf kurze Distanz | Wenig Leben. Waffentreffer laden keine Kristalle, Kristalle laden 30 % schneller |
| Klingenläufer (M5) | Doppelklingen, Nahkampf | Sehr schnell, wenig Rüstung (60 %). Jeder 3. Treffer in Folge trifft doppelt, Ausweichen nach 2 s statt 3 s bereit |

Jede Klasse trägt eine **Tracht**, die man an Umriss und Farbe erkennt: Klingenwacht mit Schild, Schulterplatten und Umhang in Rot, Splitterschütze mit Köcher und Feder in Grün, Nebelweber mit langem Gewand und hohem Kragen in Violett, Klingenläufer mit wehendem Schal in Orange. Haut, Haare und Kleidung bleiben frei wählbar.
| Später | Stab, Doppelklingen, Wurfscheiben | |

### Werte

| Wert | Wirkung |
| --- | --- |
| Seele | Die einzige Leiste. Bei 0 ist der Kampf verloren (Kapitel 8). |
| Sparsamkeit | Senkt die Kosten der Kristall-Fähigkeiten und des Heilens, höchstens 40 % |
| Seelenschutz | Senkt den Verlust durch Seelenangriffe, Raub und Gefahrenzonen, höchstens 60 % |
| Kraft | Schaden der Waffe |
| Fokus | Schaden und Abklingzeit der Kristall-Fähigkeiten |
| Rüstung | Senkt erlittenen Schaden |
| Tempo | Laufgeschwindigkeit, Ausweichen |

Werte wachsen mit dem Level, mit Talenten, Ausrüstung und Kristall-Boni.

### Seelenkraft und Level

Entscheidung vom 22.12.2026: Es gibt keine XP. Der Charakter sammelt Seelenkraft.

- Nur Seelenwesen und andere Riftmancer geben Seelenkraft, ob gebannt oder zerschlagen. Normale Gegner wie Wildtiere (noch nicht gebaut) geben keine.
- Das Spiel zeigt 2 Werte: die vorhandene Seelenkraft und die gesamte Seelenkraft.
- Das Level ist ein Erfolg: Ab einer Menge gesamter Seelenkraft stärkt sich die Seele. Das erklärt Talentpunkte und Grundwerte. Das Level sinkt nie, und man kann es nicht kaufen.
- Nur neue Seelenkraft zählt für das Level. Seelenkraft aus Kraftkristallen, Essen und zurückgeholtem Raub zählt nicht.
- Die vorhandene Seelenkraft setzt man ein: für Kristall-Fähigkeiten, Heilen, Bannen und Seelensplitter (Kapitel 8).
- Höchstlevel zum Start: 40, ab M5: 65. Startwert für das Balancing: Seelenkraft für Level L → L+1 = 100 · L^1,5, gerundet.
- Jedes Level gibt 1 Talentpunkt und Grundwerte.

### Währung

Entscheidung vom 22.12.2026 (Variante B, mit Seelenkraft):

| Währung | Herkunft | Wofür |
| --- | --- | --- |
| Heller (100 Heller = 1 Münzschnur) | Startgeld 50 Heller, Hollerkraut verkaufen (3 Heller), Seelensplitter tauschen | Alltagsgüter, zum Beispiel Hollertee (10 Heller) |
| Seelensplitter | Gilde: 2 je neue Ebene, 15 je Boss. Kristallschleiferei: Seelenkraft binden (20 · Level je Splitter) oder 5 Rohkristalle | Schleifen ab Schliff 3 (1, 2, 3 Splitter), Tausch in 20 Heller |

- Getauscht wird nur Splitter → Heller. So bringt Farmen im Umland keine Kraft für den Riss.
- Wer Seelenkraft bindet, hat weniger für Fähigkeiten und für eine Niederlage. Das Fenster warnt, wenn danach eine Niederlage den Tod bedeutet.
- Lore: Am Ende von Kapitel 1 prägt die Gilde die ersten Splitter-Münzen. Die Händler trauen ihnen erst nicht.

### Talentbaum

Der Talentbaum ist passiv. Er gibt nur Werte und passive Effekte, keine aktiven Fähigkeiten.

- Jede Klasse hat 6 Pfade. Ein Pfad hat 10 Talente in einer Reihe mit 2 Gabelungen.
- Jeder Charakter bekommt beim Anlegen zufällig 3 Pfade. Die Auswahl gilt für immer. So spielt sich jeder Charakter anders.
- Beispiel Klingenwacht: Bollwerk (Rüstung, Blocken), Klingentanz (Angriffstempo), Kristallschliff (Abklingzeit), Seelenhüter (Sparsamkeit, Seelenschutz), Glutblut (Feuer-Essenzen), Jäger (Schaden gegen erschöpfte Wesen).
- Talente bringen auch Bann-Effekte, zum Beispiel ein längeres Bannfenster.

Beim Anlegen darf man die 3 Pfade einmal neu würfeln. Danach gilt die Auswahl.

### Ausrüstung

Ausrüstung ist zweitrangig, aber wichtig. Sie bringt Werte und kleine Effekte, aber keine aktiven Fähigkeiten.

| Platz | Beispiele |
| --- | --- |
| Waffe | Bestimmt den normalen Angriff: Reichweite, Tempo, Schaden |
| Kopf, Körper, Hände, Füße | Seele, Rüstung, Tempo |
| Amulett | Sparsamkeit, Fokus |
| 2 Ringe | Kleine Effekte, zum Beispiel „+10 % Frostschaden“ |

- Ausrüstung findet man im Riss oder lässt sie in der Schmiede aus Material fertigen.
- Seltenheit: gewöhnlich, verstärkt, rissgezeichnet. Rissgezeichnete Teile haben einen besonderen Effekt.
- Die Schmiede verbessert Teile mit Material, höchstens 5 Stufen.
- Heller und Seelensplitter gibt es nur im Spiel. Sie sind nie käuflich.

## 4. Kampf und Steuerung

### Touch (Querformat)

```
┌──────────────────────────────────────────────────────────────┐
│ [Seele ███████░░ 112]  ◆ Seelenkraft 240      Ebene 3   [II] │
│                                                              │
│                                                              │
│                         Spielfeld                            │
│                                                   (K2)  (K3) │
│    ╭───╮                      [Bannen]     (K1)              │
│    │ ● │  Stick              (T) (S)            ╭─────╮     │
│    ╰───╯                     (H) (R)      (A)   │ Waffe│    │
│                                                 ╰─────╯     │
└──────────────────────────────────────────────────────────────┘
K1–K3 = Kristall-Knöpfe der aktiven Plätze im Bogen · A = Ausweichen · II = Pause
H = Heilen · T = Hollertee · S = Seelenkristall · R = Kraftkristall
```

- **Links:** Virtueller Stick erscheint dort, wo der Daumen aufsetzt (linke Bildhälfte).
- **Waffe:** Halten greift dauernd an. Die Zielhilfe wählt das nächste Wesen in Blickrichtung. Ein gehaltener Schlag trifft kein erschöpftes Wesen. Nur ein neuer Druck zerschlägt es.
- **Kristall-Knopf:** Ziehen zeigt Richtung, Fläche oder Ziel. Loslassen löst aus. Zurück auf den Knopf ziehen bricht ab. Kurz antippen zielt automatisch.
- **Ausweichen:** Rolle in Laufrichtung, 0,4 s unverwundbar, 3 s Abklingzeit.
- **Bannen:** Der Knopf erscheint nur, wenn ein erschöpftes Wesen in Reichweite ist (Kapitel 6). Er hat einen eigenen Platz und verdeckt keinen anderen Knopf.
- **Heilen:** Wandelt Seelenkraft in Seele um (Kapitel 8). Tee und Kristalle erscheinen nur, wenn der Charakter welche trägt.
- **Kosten:** Jeder Kristall-Knopf und der Knopf „Heilen“ zeigen ihre Kosten in Seelenkraft. Reicht die Seelenkraft nicht, ist der Knopf dunkel.
- Knöpfe sind Pixelgrafik: ein Zeichen für die Wirkung, die Farbe des Elements und die Zahl. Sie zeigen die Abklingzeit als dunklen Kreis. Größe und Lage sind in den Einstellungen änderbar.

### Wucht

| Mittel | Regel |
| --- | --- |
| Rückstoß | Ein Treffer schiebt das Wesen 3 Pixel weg, einen Boss 1 Pixel. Nahkämpfer stoßen nie aus der eigenen Reichweite. |
| Trefferpause | Das Bild steht kurz still: 45 ms bei einem Treffer, 70 ms bei Schaden, 90 ms beim Zerschlagen, 250 ms beim Sieg über einen Boss. |
| Splitter | Jeder Treffer sprüht Splitter in Stoßrichtung, in der Farbe des Elements. |
| Wackeln | 1 bis 4 Pixel, höchstens 0,5 s. Abschaltbar. Aus, wenn das Gerät „Bewegungen reduzieren“ meldet. |
| Vibration | Kurz bei Schaden, Erschöpfung, Sieg und Niederlage. Abschaltbar. |
| Töne | Eigene Töne auch für Ausweichen, Erschöpfung, Boss und Niederlage |

Ein Boss tritt mit einem Band auf, das Name und Stufe nennt. Bosse sind 3-mal so groß wie andere Wesen und tragen Seelensplitter auf dem Rücken. Verdeckt ein Wesen den Charakter, scheint dessen helle Kontur durch.

### In Stadt und Umland

- Laufen mit dem Stick, frei in alle Richtungen. Die Figur blickt in 4 Richtungen.
- Der Waffen-Knopf wird zum Knopf **Sprechen**, sobald eine Person, Tür, Truhe oder ein Riss-Eingang nah ist. Ein Zeichen über dem Ziel zeigt das an.
- In der Stadt gibt es keine Kristall-Knöpfe und keinen Kampf.
- Gespräche erscheinen als Textfenster unten mit Bild der Person. Tippen zeigt die nächste Zeile.

### Tastatur, Maus und Gamepad

| Aktion | Tastatur und Maus | Gamepad |
| --- | --- | --- |
| Laufen | WASD | linker Stick |
| Waffe | linke Maustaste (zielt zur Maus) | R2 |
| Kristall 1–3 | 1–3 oder Q, E, R | L1, R1, Y |
| Ausweichen | Leertaste | A |
| Bannen | G | L2 |
| Heilen, Tee, Seelenkristall, Kraftkristall | R, H, 4, 5 | – |
| Pause, Menü | Esc | Start |

Tastatur und Gamepad kommen mit dem ersten spielbaren Stand.

### Schaden und Riss-Resistenz

Wesen haben eine Riss-Resistenz gegen normale Waffen. Kristall-Fähigkeiten wirken voll. So besteht man ohne Kristallkraft nicht im Riss.

**Waffenanteil:** Eine Waffe macht `w = 20 % + 10 % × (Level des Charakters − Stufe des Wesens)`, mindestens 20 %, höchstens 100 %. Ein Wesen 8 Level darunter nimmt also vollen Waffenschaden. So trägt ein sehr hohes Level die Kraft schon in sich und besiegt kleine Wesen auch ohne Kristalle.

| Vorsprung | Waffenanteil |
| --- | --- |
| 0 oder weniger | 20 % |
| 3 | 50 % |
| 5 | 70 % |
| 8 oder mehr | 100 % |

**Waffe lädt Kristalle:** Jeder Waffentreffer senkt die Abklingzeit aller Kristalle um 0,15 s. So bleibt die Waffe auch gegen starke Wesen wichtig.

**Schadensarten:** Körper (Waffe) und die 4 Elemente. Jedes Wesen hat eine Schwäche und eine Stärke aus seinem Element. Es gibt keinen großen Typen-Kreis, nur je 1 Schwäche und 1 Stärke pro Element.

| Element | Wirkung | Stark gegen | Schwach gegen |
| --- | --- | --- | --- |
| Glut | Brennt nach | Moder | Frost |
| Frost | Verlangsamt | Glut | Funke |
| Funke | Springt über | Frost | Moder |
| Moder | Schwächt Rüstung | Funke | Glut |

**Zustände:** brennt, verlangsamt, geschwächt, betäubt, gebunden. Ein Zustand dauert höchstens 4 s. Bosse sind gegen betäubt und gebunden halb so empfindlich.

### Pause

Seelenriss ist ein Einzelspieler-Spiel. Darum darf man jederzeit pausieren. Der Riss hält in diesen Fällen an:

- Die Person tippt auf den Knopf „Pause“ oder drückt Esc oder P.
- Die Einstellungen sind offen.
- Das Spiel geht in den Hintergrund. Nach der Rückkehr zeigt es das Pausenfenster.
- Das Gerät steht im Hochformat.
- Ein unterbrochener Abstieg geht nach dem Neuladen weiter.

## 5. Seelenwesen

### Bausteine

Jedes Wesen entsteht aus 4 Bausteinen und einem Startwert. Dieselben Bausteine mit demselben Startwert ergeben immer dasselbe Wesen.

| Baustein | Bestimmt im Kampf | Bestimmt die Essenz |
| --- | --- | --- |
| Körperform | Gestalt, Bewegung, Angriffsart | Art der Kristall-Fähigkeit |
| Element | Farbe, Schadensart, Schwäche | Schadensart der Fähigkeit |
| Eigenschaft (1 bis 2) | Besonderes Verhalten | Abwandlung der Fähigkeit |
| Hülle (je Biom) | Aussehen, Material, Name | Passiver Bonus des Kristalls |

Zum Prototyp: 6 Körperformen × 4 Elemente × 8 Eigenschaften = 192 Grundarten, dazu die Hüllen des Bioms.

### Körperformen

| Körperform | Verhalten im Kampf | Fähigkeit als Essenz |
| --- | --- | --- |
| Kriecher | Langsam, flach, greift mit Wellen am Boden an | Bodenwelle in einer Richtung |
| Flatterer | Schwebt, hält Abstand, schießt | Geschoss |
| Springer | Duckt sich und springt auf das Ziel | Sprung an einen Zielpunkt mit Aufprall |
| Panzerer | Gedrungen, blockt von vorn | Schild oder Barriere |
| Schlängler | Lang, peitscht in einer Linie | Strahl oder Peitsche in einer Linie |
| Wirbler | Kreist um sich, greift ringsum an | Wirbel um den Charakter |

### Eigenschaften

| Eigenschaft | Verhalten des Wesens | Abwandlung der Fähigkeit |
| --- | --- | --- |
| teilt sich | Spaltet sich bei halbem Leben in 2 kleine Wesen | Mehrfach: 3 kleinere Treffer |
| prallt ab | Geschosse prallen von Wänden ab | Prallt bis zu 2-mal ab |
| durchdringt | Angriffe gehen durch Hindernisse | Durchdringt Ziele |
| platzt | Explodiert beim Erschöpfen | Platzt am Ende in einer Fläche |
| zehrt | Raubt mit jedem Treffer Seele und heilt sich damit | Raubt dem Wesen Seele: 10 % des Schadens |
| sammelt | Raubt mit jedem Treffer Seelenkraft | Stärkerer Treffer. Raubt dem Wesen Seelenkraft |
| zieht | Zieht das Ziel zu sich | Zieht Wesen zusammen |
| hinterlässt | Lässt eine Spur aus seinem Element | Lässt eine Fläche für 3 s zurück |

Seltene Wesen haben 2 Eigenschaften. Ihre Essenz hat dann beide Abwandlungen.

### Hüllen

Die Hülle ist der Biom-Baustein. Sie bestimmt Aussehen, Namen und den passiven Bonus des Kristalls.

| Biom | Hülle | Passiver Bonus |
| --- | --- | --- |
| Gildenriss | Schleim | Seele regeneriert im Kampf |
| Gildenriss | Ratte | Tempo |
| Gildenriss | Knochen | Rüstung |
| Gildenriss | Wachs | Fokus |
| Waldriss | Ranke | Seele |
| Waldriss | Pelz | Kraft |
| Waldriss | Pilz | Sparsamkeit |
| Waldriss | Rinde | Rüstung gegen Elemente |

### Stufe und Seltenheit

- Jedes Wesen hat eine Stufe. Die Stufe hängt vom Riss und von der Ebene ab.
- Seltenheit: gewöhnlich, selten (2 Eigenschaften), alt (stärker, größer, eigener Name). Ein altes Wesen gibt eine stärkere Essenz.
- Bosse sind fest vorgegeben und haben eigene Muster.

### Namen

Wesen bekommen Namen aus Silben ihrer Hülle und ihres Elements, zum Beispiel „Glutschleimer“ oder „Frostrankling“. Der Name nennt kein reales Tier mit Wortspiel. Alte Wesen bekommen einen Beinamen.

### Verhalten

Jede Körperform hat ein Grundverhalten. Eigenschaften fügen Bausteine hinzu. Biome verändern das Gruppenverhalten:

- Gildenriss: Wesen warten in Kammern und greifen in Gruppen an, sobald man die Tür öffnet.
- Waldriss: Wesen streifen umher, jagen in Rudeln oder lauern versteckt als Pflanze.

Jedes Wesen kündigt starke Angriffe an, mit Leuchten und Bodenmarkierung. Man kann allen starken Angriffen ausweichen.

### Bestiarium

Das Archiv führt ein Bestiarium. Es zählt Körperform, Element, Eigenschaft und Hülle getrennt. Ein Eintrag öffnet sich beim ersten Besiegen, Details beim ersten Bannen. Das Bestiarium zeigt den Anteil in Prozent. Es hat keine Nummern.

### Eigenständigkeit

Seelenriss darf nicht an bekannte Monster-Sammelspiele erinnern. Darum gilt:

| Nicht so | Sondern so |
| --- | --- |
| Wesen fangen, sammeln, ausbilden | Wesen bannen. Nur ihre Essenz bleibt. |
| Wesen kämpfen für die Person | Keine Begleiter. Die Person kämpft selbst. |
| Ball oder Gerät werfen | Kristall in der Hand, Bannen als Kanalisieren mit Leuchtfaden |
| Entwicklung in Stufen | Keine Entwicklung. Essenzen lassen sich nur verschmelzen (Kapitel 6). |
| Niedliche Taschenwesen | Geisterhafte Wesen aus Licht, Nebel und Hülle |
| Nummerierter Katalog | Handgeschriebenes Gildenarchiv ohne Nummern |
| Trainer, Arena, Orden | Riftmancer, Gilde, Ebenen im Riss |
| Typ, Monster, Team | Element, Wesen, Kristall-Satz |

Auch zu Action-Rollenspielen mit Rissen hält das Spiel Abstand: keine Begriffe wie „Großer Riss“ oder „Seelenstein“.

## 6. Kristalle und Essenz

### Kreislauf

```
Wesen zerschlagen ──▶ Rohkristalle + Material ──▶ Kristallschleiferei
                                                     │ veredeln
                                                     ▼
Wesen erschöpfen ──▶ bannen (Bannkristall) ──▶ Essenzkristall ──▶ Kristall-Platz
```

| Kristall | Herkunft | Nutzen |
| --- | --- | --- |
| Rohkristall | Zerschlagene Wesen | Rohstoff für Bannkristalle, Verbessern |
| Bannkristall | In der Stadt aus Rohkristallen veredelt | Bannt ein erschöpftes Wesen |
| Essenzkristall | Bannkristall nach dem Bannen | Fähigkeit und passive Boni in einem Kristall-Platz |
| Kernkristall | Story-Wesen | Wie Essenzkristall, dazu ein Erinnerungsfetzen |
| Seelenkristall | In der Kristallschleiferei aus Rohkristallen, dazu von Riss-Bossen | Füllt im Riss die Seele um 50 %. Höchstens 2 tragbar |
| Kraftkristall | In der Kristallschleiferei aus Rohkristallen, dazu von Riss-Bossen | Gibt im Riss Seelenkraft: 20 · Level. Höchstens 2 tragbar |

### Bannen

1. Ein Wesen mit höchstens 25 % Leben ist erschöpft. Es taumelt und leuchtet. Das Bannfenster dauert 4 s.
2. Der Knopf „Bannen“ erscheint. Tippen wirft den Bannkristall sofort. Halten lädt den Kraftbalken (1,2 s), Loslassen wirft.
3. Wenn die Person während des Ladens Schaden nimmt, bricht das Laden ab. Der Bannkristall bleibt erhalten.
4. Gelingt das Bannen, löst sich das Wesen auf. Der Bannkristall wird zum Essenzkristall.

Entscheidung vom 23.12.2026 (ab M6, Details in `m6.md`, Kapitel 2): Das Bannen hat eine **Bannchance**.
- Am Ende des Kanals verbraucht das Spiel einen Bannkristall und würfelt.
- Die Chance hängt vom Abstand zwischen der Stufe des Wesens und der **Seelenstufe** ab. Die Seelenstufe ist das Level aus der gesamten Seelenkraft, ohne Obergrenze.
- Gleich stark: 24 % mit Bannkristall I. 10 Stufen schwächer: 66 %. 10 Stufen stärker: 4 %. Immer mindestens 1 %, höchstens 90 %.
- Der Grad des Bannkristalls ist eine **Güte**: I ×1, II ×1,25, III ×1,5, IV ×1,75, V ×2. Jeder Bannkristall passt auf jedes Wesen.
- Wenig Restleben erhöht die Chance bis ×1,5. Seltene Wesen ×0,8, Bosse ×0,6, Story-Wesen ×0,5. Das Talent „Bannkraft“ erhöht die Chance.
- Fehlschlag: Das Wesen reißt sich los, bekommt 10 % Leben zurück, und das Bannfenster verliert 1 s. Jeder Fehlschlag erhöht die Chance beim selben Wesen um die Hälfte des Grundwerts (Startwert vom 23.12.2026).
- Das Spiel zeigt die Chance über dem erschöpften Wesen. Es nimmt den kleinsten Bannkristall, der fast so gut ist wie der beste vorhandene.
- Ein gebanntes Wesen gibt mehr Seelenkraft, wenn es stärker ist: ×2 bei 10 Stufen über der Seelenstufe, ×0,5 bei 10 Stufen darunter.
- Jeder Bann kostet einen Einsatz an Seelenkraft. Tippen wirft sofort mit dem kleinsten Einsatz. Halten lädt einen Kraftbalken bis Chance ×1,5, Loslassen wirft. Der volle Balken kostet das 5-Fache der Seelenkraft, die das Wesen bei Erfolg bringt, der leere ein Zehntel. Der Einsatz ist auch bei Fehlschlag weg. Er ist nie höher als die vorhandene Seelenkraft.
- Im Tutorial gelingt das Bannen immer. Die Sammlerin wird aufgelöst, nicht gebannt.

Wenn man auf das erschöpfte Wesen neu schlägt, wird es zerschlagen. Ein gehaltener Schlag, Brand, Spuren und springende Funken zerschlagen es nicht. Es gibt dann Rohkristalle und Material. Beides gibt Seelenkraft.

### Kristall-Plätze

Entscheidung vom 22.12.2026: Der Charakter hat 5 Kristall-Plätze, davon 3 aktive Plätze und 2 Fassungen.

| Platz | Wirkung des Essenzkristalls | Knopf |
| --- | --- | --- |
| Aktiver Platz (3) | Aktive Fähigkeit und 1 bis 2 passive Boni | ja |
| Fassung (2) | Nur die 1 bis 2 passiven Boni, ohne Verstärkung | nein |

- Alle 5 Kristalle zählen für die Resonanz.
- Begründung: Auf dem Handy erreicht der rechte Daumen Waffe, Ausweichen, Bannen und 3 Kristall-Knöpfe sicher. 5 Kristalle erhalten trotzdem Bauvielfalt und Resonanz.
- Fassungen verstärken nichts. Man muss abwägen, welcher Kristall wohin passt. Ein Kristall mit starken passiven Boni gehört eher in eine Fassung. Ein Kristall mit starker Fähigkeit gehört in einen aktiven Platz, in einer Fassung verschenkt er seine Stärke.
- Jeder Essenzkristall hat einen Schwerpunkt. Körperform, Eigenschaft und Stufe bestimmen die Stärke der Fähigkeit. Hülle und Seltenheit bestimmen die Stärke der passiven Boni. Die Kristallschleiferei zeigt beide Werte nebeneinander.
- Die 3 aktiven Plätze gibt es ab dem Tutorial. Fassung 1 kommt mit Kapitel 1, Fassung 2 mit dem ersten Riss-Boss.
- Kristalle wechselt man in der Stadt und an Rastpunkten im Riss.
- Nicht eingesetzte Essenzkristalle ruhen im Lagerkristall, einem großen Kristall in der Schleiferei. Er hat keine Grenze.

### Vom Wesen zur Fähigkeit

Die Fähigkeit ergibt sich aus den Bausteinen. Beispiel: Ein Flatterer aus Frost mit „teilt sich“ in Ratten-Hülle gibt „Frost-Geschoss, 3-fach, verlangsamt; passiv +6 % Tempo“.

| Teil der Fähigkeit | Quelle |
| --- | --- |
| Art (Geschoss, Welle, Sprung, Schild, Strahl, Wirbel) | Körperform |
| Schadensart und Zustand | Element |
| Abwandlung | Eigenschaft |
| Passiver Bonus | Hülle |
| Stärke | Stufe und Seltenheit des Wesens |
| Abklingzeit | Art, 4 bis 14 s |

Jede Fähigkeit hat eine sichtbare Zielform: Linie, Kegel, Kreis am Zielpunkt oder um sich.

### Resonanz

Bestimmte Kombinationen im Satz aus 5 Kristallen geben Zusatzboni. Aktive Plätze und Fassungen zählen gleich.

| Resonanz | Bedingung | Bonus (Startwert für das Balancing) |
| --- | --- | --- |
| Gleichklang | 3 Kristalle eines Elements | +15 % Schaden dieses Elements |
| Vollklang | 5 Kristalle eines Elements | +30 %, Zustände dauern länger |
| Vielklang | 4 verschiedene Elemente | Abklingzeit −10 % |
| Formklang | 3 gleiche Körperformen | Die Art wird stärker, zum Beispiel größere Schilde |
| Biomklang | 3 Hüllen eines Bioms | Passive Boni +50 % in diesem Biom |

### Kristalle verbessern

- **Verschmelzen.** 2 Essenzkristalle derselben Körperform und desselben Elements verschmelzen zu 1 Kristall. Er hat die höhere Stufe plus 1 und behält 1 Eigenschaft nach Wahl. Ein Kristall verschmilzt höchstens 5-mal.
- **Schleifen:** Rohkristalle erhöhen die Stärke eines Essenzkristalls um eine Schliffstufe, höchstens 5.
- **Auflösen:** Ein Essenzkristall wird zu Rohkristallen. Das gibt die Hälfte der Kosten zurück.

## 7. Risse und Abstieg

### Aufbau

- Ein Abstieg ist ein Gang in einen Riss, vom Betreten bis zur Rückkehr in die Stadt.
- Ein Riss hat Ebenen. Jede Ebene ist eine Karte aus dem Startwert des Abstiegs.
- Am Ende jeder Ebene gibt es 2 Wege: tiefer gehen oder mit dem Riss-Anker in die Stadt zurückkehren.
- Alle 5 Ebenen gibt es einen Rastpunkt mit Riss-Boss davor. Ein besiegter Rastpunkt ist danach direkt erreichbar.
- Eine Ebene dauert 3 bis 5 Minuten.

| Riss | Ebenen zum Start | Stufe der Wesen | Karten |
| --- | --- | --- | --- |
| Tutorial-Riss | 1 | 1 bis 2 | Fest |
| Gildenriss | 15 (Keller, Gewölbe, Kanalisation) | 1 bis 20 | Räume und Gänge mit Türen |
| Waldriss | 15 (Waldrand, Dickicht, Herz des Waldes) | 15 bis 40 | Lichtungen und Pfade, offene Flächen |
| Moorriss (ab M5) | 15 (Schilfrand, Altfenn, Tiefes Wasser) | 40 bis 65 | Inseln im Wasser, Stege dazwischen |

### Kartenerzeugung

- Gildenriss: Räume auf einem Raster, verbunden durch Gänge. Ein Baum aus Räumen garantiert, dass jeder Raum erreichbar ist. Schleifen kommen dazu.
- Waldriss: Lichtungen als Kreise, Pfade dazwischen, Bäume und Felsen füllen den Rest. Zellulärer Automat glättet die Ränder.
- Moorriss: Inseln als Kreise im Wasser. Die Wege laufen als L-Form von Insel zu Insel, auf Land als Erde, über Wasser als Steg. Von 2 möglichen L-Formen gewinnt die mit weniger Wasser und mehr Abstand zu anderen Stegen.
- Jede Karte prüft beim Erzeugen: Ausgang erreichbar, Mindestgröße, keine eingeschlossenen Wesen.

### Zufall im Riss

Entscheidung vom 22.12.2026: Den Zufall bringt die prozedurale Erzeugung von Karten, Wesen und Beute. Es gibt keine Boni, die nur für einen Abstieg gelten. Seelenriss spielt sich wie ein Action-Adventure-RPG: Fortschritt kommt aus Level, Kristallen, Talenten und Ausrüstung.

### Belohnung

- Wesen geben Seelenkraft, Rohkristalle, Material und manchmal Ausrüstung.
- Am Rissherz zeigt das Spiel die Bilanz der Ebene: gesammelt, eingesetzt, verloren, übrig.
- Tiefere Ebenen geben mehr und seltenere Beute.
- Riss-Bosse geben Kernkristalle, rissgezeichnete Ausrüstung und mit kleiner Chance einen Seelenanker.

## 8. Seele, Seelenkraft und Tod

Entscheidung des Inhabers vom 23.12.2026: „Desto stärker die Gegner werden desto mehr Seelenkraft muss man einsetzen um mehr zu erhalten. Mit einem guten balancing sollte diese Mechanik gerade den Reiz des Spiels ausmachen und sich von klassischen adventure RPG abheben.“ Diese Regeln ersetzen die 2 Leisten Leben und Seele vom 22.12.2026.

### Drei Größen

| Größe | Bedeutung | Anzeige |
| --- | --- | --- |
| Seele | Die einzige Leiste. Treffer und Gefahrenzonen senken sie. Bei 0 ist der Kampf verloren. | Leiste |
| Seelenkraft | Vorrat. Wer Fähigkeiten nutzt, heilt, bannt oder Splitter bindet, setzt ihn ein. | Zahl neben der Leiste |
| Level | Erfolg für die gesamte gesammelte Seelenkraft. Sinkt nie. | Zahl |

Seelenkraft 0 allein tötet nicht. Sie macht aber die nächste Niederlage endgültig.

### Einsatz von Seelenkraft

Die Zahlen sind mit dem Balancing-Simulator abgestimmt (Abschnitt „Abstimmung“ unten). Sie stehen in `src/content/wesen.json`, Abschnitt `seele`.

| Einsatz | Kosten |
| --- | --- |
| Schlag mit der Waffe | Kostenlos |
| Kristall-Fähigkeit | 65 % von (20 · Stufe des Kristalls). Ein normales Wesen derselben Stufe bringt also 1 bis 2 Fähigkeiten. |
| Heilen: 90 % der Seele | 160 % von (20 · Level), jederzeit. Wer zu früh heilt, verschenkt den Überschuss. |
| Bannen | Einsatz nach Kraftbalken (Kapitel 6) |
| 1 Seelensplitter | 20 · Level |
| Niederlage | 30 · Level² |

„Sparsamkeit“ aus Talenten, Ausrüstung und Kristallen senkt die Kosten für Fähigkeiten und Heilen.

### Niederlage

Wenn die Seele auf 0 fällt, wirft der Riss den Charakter hinaus. Die Hälfte der Rohkristalle und des Materials aus dieser Ebene bleibt im Riss. Essenzkristalle, Ausrüstung und Level bleiben. Dann gilt:

1. **Hardcore-Modus:** Der Charakter ist für immer tot.
2. **Seelenanker:** Er zerbricht und bezahlt die Niederlage. Der Charakter verliert keine Seelenkraft.
3. **Genug Seelenkraft:** Der Riss nimmt die Kosten der Niederlage. Der Charakter erwacht mit voller Seele am Eingang.
4. **Zu wenig Seelenkraft:** Der Charakter ist für immer tot. Das gilt auch auf Level 1.

**Tutorial-Riss (Vorschlag):** Beim ersten Mal zieht Kaja den Charakter heraus. Er verliert nichts. Grund: Niemand soll sterben, bevor das Spiel die Regel erklärt hat.

**Endgültiger Tod:** Der Charakter kommt auf die Gedenktafel in der Herberge, mit Name, Klasse, Level, tiefster Ebene und Ursache. Seine Kristalle und Ausrüstung sind verloren. Das Bestiarium gilt für das ganze Spiel und bleibt.

**Ehrliche Ansage:** Vor jedem Riss, im Pausenfenster und im Charakter-Fenster steht, ob der Charakter die nächste Niederlage übersteht. Ist sie endgültig, ist die Zahl der Seelenkraft im Kampf rot.

### Seelenangriffe und Raub

- **Seelenangriffe:** Seltene Wesen und alle Bosse greifen violett an. Ein Treffer nimmt zusätzlich Seelenkraft: 10 % von (20 · Stufe), Bosse 20 %. Diese Seelenkraft ist verloren.
- **Raub durch Wesen:** Wesen mit „zehrt“ rauben Seele. Wesen mit „sammelt“ rauben Seelenkraft. Ein Zeichen über dem Wesen zeigt die Beute. Wer den Dieb besiegt, bekommt alles zurück.
- **Raub durch den Charakter:** Kristalle mit „zehrt“ rauben Seele. Kristalle mit „sammelt“ rauben Seelenkraft aus dem Lohn des Wesens. Der Lohn beim Besiegen sinkt um diesen Teil.
- Geraubt wird nie mehr, als das Ziel hat.

### Quellen im Riss

| Quelle | Wirkung | Vorrat |
| --- | --- | --- |
| Seelenkristall | Seele +50 % | höchstens 2 |
| Kraftkristall | Seelenkraft +20 · Level | höchstens 2 |
| Hollertee aus 3 Hollerkraut (früher Heiltrank) | Seele +15 %, mit Moor-Rezept +22 %, danach 10 s warten | höchstens 5 |
| Moosbeere essen, am Rissherz, 1-mal je Ebene | Seelenkraft +4 · Level | – |
| Rastpunkt, beim ersten Erreichen | Seele +50 % | – |
| Aufstieg um ein Level | Seele voll | – |

Die Stadt füllt die Seele ganz. Seelenkraft kommt nur aus besiegten Wesen.

### Gefahrenzonen

Zeit im Riss kostet nichts. Dafür gibt es Zonen, die Seele abziehen, solange man darin steht. Sie töten auch. Jede Zone hat eine eigene Farbe und Bewegung und einen klaren Rand. Beim ersten Mal erklärt sie ein Hinweis.

| Zone | Riss | Wirkung |
| --- | --- | --- |
| Schädlicher Boden | Gildenriss | 4 % der Seele pro Sekunde, sofort |
| Giftnebel | Waldriss | 3 % pro Sekunde, wirkt 2 s nach |
| Atemnot (Sumpfgas) | Moorriss | Die ersten 2 s sind frei, dann 7 % pro Sekunde |

Der Grund und der Tiefe Grund nutzen die Zone ihrer Bauart. Zonen liegen nie am Start, am Rissherz oder in ganzer Breite auf einem Weg. Wesen spüren sie nicht.

### Seelenanker

- Der Seelenanker bezahlt im normalen Modus eine Niederlage.
- Er ist selten, wird nur erspielt und ist nie käuflich.
- Quellen: Riss-Bosse mit kleiner Chance, Story-Aufträge, tiefe Ebenen.
- Ein Charakter trägt höchstens 1 Seelenanker. Weitere liegen in der Truhe seines Modus.

### Abstimmung

Ziel des Inhabers: Haushalten entscheidet. Kluge Spieler kommen durch. Verschwendung führt oft zum endgültigen Tod. Ein Boss dauert 30 bis 60 s.

`tools/balance.mjs` spielt Charaktere mit dem echten Kampf-Code von Level 1 durch die Risse. Beide Bots weichen gleich gut aus. Der kluge Bot spart Fähigkeiten auf, heilt spät und kehrt vor dem Boss um, wenn er eine Niederlage nicht übersteht. Der verschwenderische Bot nutzt jede Fähigkeit, heilt früh, bannt mit voller Kraft und bindet die Hälfte seiner Seelenkraft zu Splittern.

Gildenriss, 60 Charaktere je Klasse und Bot (480 Läufe, 28.12.2026). Runde 2 ist mit Startwerten gemessen, die beim Abstimmen nicht vorkamen (`node tools/balance.mjs --laeufe 60 --ab 240`). Die Spanne ist der Bereich, in dem der wahre Wert mit 95 % Sicherheit liegt.

| Messwert | Version 0.7.0 | Runde 2 |
| --- | --- | --- |
| Endgültig tot, kluger Bot (Ziel: 10 %) | 26 % (20 bis 31) | 13 % (9 bis 17) |
| Endgültig tot, verschwenderischer Bot (Ziel: 90 %) | 82 % (77 bis 87) | 84 % (79 bis 88) |
| Dauer der Bosse auf Ebene 5 / 10 / 15, kluger Bot | 46 / 37 / 31 s | 50 / 51 / 48 s |
| Wie oft der kluge Bot Ebene 1 spielt (Schleifen) | 1,5-mal | 1,5-mal |

| Wert | Startwert | Version 0.7.0 | Runde 2 |
| --- | --- | --- | --- |
| Schaden der Wesen auf Stufe 1 | ×2,5 | ×0,9 | ×0,54 |
| Schaden je weiterer Stufe | +8 % | +28 % | +32 % |
| Leben der Bosse, zusätzlich | ×1 | ×2,6 | ×3,8 |
| Erster Boss (Ebene 5): Leben / Schaden, zusätzlich | – | – | ×0,7 / ×0,85 |
| Kosten einer Fähigkeit | 20 % | 65 % | 65 % |
| Heilen: Wirkung / Kosten | 40 % / 50 % | 60 % / 90 % | 90 % / 160 % |
| Bannen mit vollem Balken, Kosten | ×1,5 | ×1,5 | ×5 |
| Kosten einer Niederlage | 40 · Level^1,5 | 30 · Level² | 30 · Level² |

Weitere Werte, seit Version 0.7.0 unverändert:

| Wert | Startwert | Abgestimmt |
| --- | --- | --- |
| Seele auf Level 0: Splitterschütze, Nebelweber | 120, 105 | 145, 125 |
| Waldriss: Leben der Wesen | ×0,85 | ×1,05 |
| Moorriss: Leben / Schaden der Wesen | ×0,85 / ×1 | ×0,9 / ×0,7 |

Grund für Runde 2: Heilen ist eine große, teure Entscheidung. Wer bis zum richtigen Moment wartet, bekommt fast die ganze Seele zurück. Wer früh heilt, verschenkt das meiste. Volle Kraftbalken beim Bannen sind teuer. Dafür treffen die Wesen schwächer und die Bosse halten mehr aus. Der erste Boss ist milder: In einer Zwischenmessung fielen dort 33 von 42 Toden des klugen Bots.

Verworfen: Fähigkeiten für 120 %. Damit starben 11 % der klugen und 96 % der verschwenderischen Bots, aber der kluge Bot spielte Ebene 1 rund 14-mal, um Vorrat zu sammeln. Ab etwa 80 % beginnt dieses Schleifen. Der Test `test/balance.test.js` prüft es.

Das Ziel 90 % für Verschwendung ist knapp verfehlt. Härtere Werte trafen in den Messungen auch den klugen Bot oder führten zum Schleifen.

Grund für den flachen Anfang: Mit den Startwerten lag mindestens die Hälfte der endgültigen Tode auf Ebene 1, bevor jemand haushalten konnte. Die späten Risse halten mit: Ein kluger Bot verliert je Ebene meist die 1- bis 4-fache Seele und trägt Seelenkraft für 2 bis 3 Niederlagen. Grenze: Der Bot ist kein Mensch. Die Werte brauchen eine Probe am Handy.

### Alte Spielstände

Charaktere aus der Zeit davor behalten Seelenkraft, Level, Kristalle und Ausrüstung. Das Feld der Seelenleiste entfällt. Heiltränke werden zu Hollertee. Als Ausgleich bekommt jeder Charakter einmal 1 Seelenkristall und 1 Kraftkristall. Boni auf die alte Seelenleiste wirken jetzt als Sparsamkeit: 2 Punkte sind 1 % weniger Kosten.

## 9. Mehrspieler offen halten

Der Start ist ein Einzelspieler-Spiel. Koop kommt später über den TrueGames CoreService. Die Technik ist von Anfang an darauf vorbereitet (Details in [architektur.md](architektur.md), Kapitel 8.1):

- Die Spiellogik ist von der Darstellung getrennt und läuft in festen Ticks.
- Eingaben sind Befehle an die Simulation, nicht direkt an die Figur.
- Aller Zufall kommt aus Startwerten. Zwei Geräte erzeugen dieselbe Welt.

Für Koop braucht der Kern eine Echtzeit-Schnittstelle. Sie ist in `truegames-core` nur vorgesehen (Entscheidung E3). Ob Koop über den Server oder direkt zwischen Geräten läuft, entscheidet der Inhaber später. Das Plugin von Seelenriss braucht dann: Eingaben, Startwerte der Risse, Abgleich der Welt, Beute verteilen.

## 10. Bildschirme

Das Spiel ist eine Seite ohne Routen. Das Spielfeld zeichnet ein Canvas. Fenster und Menüs sind HTML mit Pixelrahmen und Pixelschrift, damit sie zum Bild passen.

| Bildschirm | Weg | Inhalt |
| --- | --- | --- |
| Titel | bei jedem Start | Spielen oder Weiterspielen mit Name und Level, Einstellungen, Altershinweis |
| Charaktere | Herberge in der Stadt | Bis zu 6 Charaktere, Neu, Gedenktafel |
| Charakter anlegen | Fenster nach dem Titelbild und in der Herberge | Klasse, Name, Modus, Aussehen, Pfade |
| Welt | nach dem Titelbild | Begehbare Stadt, Innenräume und Umland als Kachelkarten. Dienste öffnen sich als Fenster über der Karte. |
| Riss | Riss-Eingang in der Welt | Prozeduraler Dungeon mit Kampf-Steuerung |
| Charakter | Menü im Spiel | Werte, Talente, Ausrüstung, Erfolge, Resonanz. Ein neuer Erfolg erscheint als Band oben. |
| Kristallschleiferei | in der Stadt | Veredeln, Einsetzen, Verschmelzen, Schleifen, Auflösen |
| Schmiede | in der Stadt | Fertigen, Verbessern |
| Archiv | in der Stadt | Bestiarium, Erinnerungsfetzen |
| Einstellungen | Zahnrad, Pause oder Titelbild | Sprache, Röhren-Effekt, Musik, Ton, Vibration, Bildschirmwackeln, Bildrate, Diagnose, Sicherung, Daten löschen |
| Info | Abschnitt in den Einstellungen | Altersangabe, Datenschutz, Version |

Das Spiel beginnt immer mit dem Titelbild: Hollerfurt bei Nacht, darüber der Riss, davor der eigene Charakter. Das Titelbild und der Abschnitt „Info“ in den Einstellungen zeigen einen Hinweis: „Ab 12 Jahren. Fantasy-Kämpfe ohne Blut. Ein Charakter kann für immer sterben.“ Das verlangt `truegames-catalog`, `CONTRIBUTING.md`, ab `usk: 6`.

## 11. Grafik und Ton

### Stil

- Pixelgrafik schräg von oben. Kacheln mit 16 × 16 Pixel, Figuren mit 16 × 24 Pixel in 4 Richtungen.
- Die Grafik entsteht in 480 × 270 Pixel (16:9), also 30 × 17 Kacheln. Das ist genau ein Viertel von 1080p und die Hälfte von 540p.
- Ausgabe in voller Auflösung des Geräts: ein Handy mit 2400 × 1080 zeigt das Bild 4-fach, ein Bildschirm mit 1280 × 720 rund 2,7-fach. Der Röhren-Effekt glättet dabei die Kanten, darum braucht es keine ganzzahlige Vergrößerung.
- Andere Seitenverhältnisse zeigen etwas mehr Karte, zum Beispiel 20:9 auf vielen Handys.
- 2.5D durch Ebenen: Boden, Objekte und Figuren nach Bildschirm-y sortiert, Dächer und Baumkronen über der Figur. Betritt man ein Haus, blendet das Dach aus oder ein Innenraum lädt.
- Eine eigene Palette mit 32 Farben. Die Stadt ist warm und hell. Risse sind dunkel, gedeckt und von leuchtenden Nähten durchzogen.
- Wesen bestehen aus Pixel-Teilen: Rumpf, Glieder, Kopf, Muster. Das Spiel setzt sie aus dem Startwert zusammen und färbt sie nach Element und Hülle. Jedes Wesen hat einen leuchtenden Kern. Es blickt in seine Laufrichtung und hat eigene Bilder für Ruhe, Laufen, Anlauf, Angriff, Treffer und Erschöpfung.
- Der Waldriss hat drei Abschnitte. Waldrand (Ebene 1 bis 5): Laubbäume, Birken, Farn und Lichtstrahlen. Dickicht (6 bis 10): Tannen, Wurzeln und Glühkäfer. Waldherz (11 bis 15): kahle Seelenbäume, leuchtende Pilze und Sporen. Der Schmuck bleibt dunkler als Wesen und Ankündigungen.
- Treffer zeigen Funken und Splitter aus Pixeln. Besiegte Wesen lösen sich in Licht auf.
- Elemente haben neben der Farbe ein eigenes Zeichen und Muster. Farbe ist nie das einzige Merkmal.
- Schrift: eine eigene Pixelschrift mit Umlauten und ß.

### Kachelkarten mit Detail

Ziel: Die Welt darf nicht wie ein Raster aus Blöcken aussehen. Die Karte ist ein Raster, das Bild nicht. Dafür gelten diese Regeln:

| Regel | Umsetzung |
| --- | --- |
| Übergänge im Doppelraster | Die Grafik liegt um eine halbe Kachel versetzt zum Daten-Raster. Jede Grafik-Kachel zeigt die Ecke zwischen 4 Feldern. Für 2 Boden-Arten reichen 16 Kacheln. Kanten von Wegen, Wasser und Pflaster verlaufen weich und mitten durch die Kacheln. |
| Variation | Jede Boden-Art hat mehrere Varianten pro Kachel. Dazu kommt ein Rauschen über mehrere Kacheln, damit keine Wiederholung sichtbar ist. |
| Freie Requisiten | Bäume, Büsche, Steine, Blumen, Fässer, Stände sind Sprites an freien Pixel-Positionen, nicht an Kacheln gebunden. Sie liegen in Tiled als Objekte. |
| Große Formen | Häuser und Bäume sind größer als eine Kachel und überdecken das Raster. |
| Licht | Ein fester Lichteinfall von links oben. Jede Form hat Licht-Seite, Schatten-Seite und einen Schlagschatten nach rechts unten. |
| Farbrampen | Pro Material 4 bis 6 Töne. Dunkle Töne gehen ins Blaue, helle ins Gelbe. Keine schwarzen Umrisse, sondern der dunkelste Ton des Materials. |
| Kanten | Gras wirft am Wegrand einen dunklen Saum, Wasser hat helle Ufer-Gischt. |
| Lichtfarbe | Eine Farbtönung pro Ort und Tageszeit, dazu Lichtquellen (Laternen, Fenster, Risse) mit weichem Schein. |
| Bewegung | Wasser, Gras, Rauch und Laternen sind leicht animiert. |

### Röhrenmonitor-Effekt

Ziel: Das Bild wirkt wie Pixelgrafik auf einem Fernseher mit Composite-Signal. Die Pixel verschmelzen weich miteinander, Raster aus Punkten (Dithering) werden zu Mischfarben. Erst auf modernen Bildschirmen sah alte Pixelgrafik kantig aus. Der Effekt hat keine Streifen und keine Zeilen.

| Teil | Wirkung |
| --- | --- |
| Weiche Kanten | Unschärfe vor allem waagerecht, wie beim Composite-Signal. Senkrecht nur leicht. |
| Leuchten | Helle Pixel strahlen in die Umgebung, abhängig von ihrer Helligkeit (Kerne der Wesen, Risse, Funken, Fenster) |
| Farbsaum | Rot und Blau minimal versetzt |
| Wölbung | Leicht gewölbtes Bild mit abgerundeten Ecken und dunklem Rand |

- Einstellung „Röhren-Effekt“: aus, leicht (Standard), stark. „Aus“ zeigt scharfe Pixel.
- Kein Flimmern, kein Bildrauschen, keine Zeilen, keine Lochmaske. „Bewegungen reduzieren“ schaltet auch das Leuchten bei Treffern ab.
- Ohne WebGL2 zeigt das Spiel das Bild mit einfacher Glättung.
- Die Grafik nutzt Dithering bewusst, weil der Effekt es zu Mischfarben verschmilzt.

### Herkunft der Grafik

Alle Grafik ist eigen oder gemeinfrei (CC0) mit Quellenliste in `public/LIZENZEN.md`. Es gibt keine Grafik von bekannten Spielen, auch nicht als Platzhalter.

Claude zeichnet die Pixelgrafik für Version 1 selbst: Kacheln, Figuren und Teile der Wesen als Pixel-Raster in Textdateien, ein Skript baut daraus den Atlas. Die Karten von Stadt und Umland entstehen im freien Editor Tiled (Format JSON). Der Inhaber kann einzelne Grafiken später durch eigene ersetzen.

### Ton

- Effekte mit der Web Audio API, zum Teil erzeugt, zum Teil eigene Aufnahmen oder CC0.
- Musik: eine ruhige Stadtmusik, je eine Spur für Hollerfelder und Graufenn und je Riss eine Spur (Gilde, Wald, Moor, Grund). Alles als Notendaten im Spiel und mit der Web Audio API gespielt.
- Ton und Musik sind getrennt regelbar. Standard: an, aber erst nach der ersten Berührung.

## 12. Daten und Fortschritt

### Speicher auf dem Gerät

| Ort | Inhalt |
| --- | --- |
| IndexedDB `seelenriss`, Speicher `characters` | Je Charakter: Werte, Ausrüstung, Kristalle, Talente, Modus, Seelenanker |
| IndexedDB, Speicher `world` | Bestiarium, Gedenktafel, Truhe, freie Rastpunkte, Story-Fortschritt |
| IndexedDB, Speicher `world`, Feld `lauf` | Laufender Abstieg: Riss, Ebene, Startwert, Wesen, Beute, Stand des Zufalls. Im Tagesriss auch der Charakter im Riss. |
| `localStorage` `sr.v1.settings` | Einstellungen |
| `localStorage` `sr.v1.lang` | Sprache |
| `localStorage` `truegames.progress` | Fortschritt für die TrueGames-App |

- Das Spiel speichert beim Betreten und Verlassen jeder Ebene, in der Stadt nach jeder Aktion und bei jeder Pause.
- Im Riss speichert es nach Treffern und Siegen höchstens einmal pro Sekunde, sonst alle 5 Sekunden.
- Ein Abstieg setzt nach dem Neuladen an derselben Stelle fort. Leben der Wesen, Beute und Zufall bleiben gleich. Geschosse in der Luft verfallen.
- Das Ergebnis eines Abstiegs steht im Speicher, bevor das Spiel es zeigt. Das gilt auch für Niederlage und Tod. Neu laden ändert daran nichts.
- Wenn das Speichern fehlschlägt, zeigt das Spiel einen Hinweis.
- Daten sichern: Unter Info lädt man eine Sicherungsdatei herunter und liest sie wieder ein. Hardcore-Charaktere lassen sich nur als Ganzes sichern, mit Prüfsumme.

### Fortschritt für die TrueGames-App (`truegames.progress` v1)

Das Spiel schreibt `localStorage['truegames.progress']` im Format v1 aus dem Repo `truegames-catalog`. Es schreibt die Datei bei jedem Speichern neu.

- `xp` und `level`: vom Charakter mit dem höchsten Level. `levelTitle`: Klasse und Name, zum Beispiel `{ de: "Klingenwacht Mira", en: "Bladeward Mira" }`.
- Erfolge (Auszug):

| Erfolg (`id`) | Deutsch | Englisch |
| --- | --- | --- |
| `riftmancer` | Werde Riftmancer | Become a Riftmancer |
| `bann_1` | Banne dein erstes Wesen | Bind your first creature |
| `bann_100` | Banne 100 Wesen | Bind 100 creatures |
| `kristalle_5` | Fülle alle 5 Kristall-Plätze | Fill all 5 crystal slots |
| `resonanz` | Löse eine Vollklang-Resonanz aus | Trigger a full resonance |
| `gilde_15` | Erreiche Ebene 15 im Gildenriss | Reach depth 15 in the guild rift |
| `wald_15` | Erreiche Ebene 15 im Waldriss | Reach depth 15 in the forest rift |
| `boss_wald` | Besiege den Boss im Herz des Waldes | Defeat the boss at the heart of the forest |
| `anker` | Finde einen Seelenanker | Find a soul anchor |
| `bestiarium_50` | Fülle das Bestiarium zu 50 % | Fill the bestiary to 50% |
| `hardcore_20` | Erreiche Level 20 im Hardcore-Modus | Reach level 20 in hardcore mode |
| `kapitel_2` | Schließe Kapitel 2 ab | Complete chapter 2 |

| Zahl (`stats`) | Bezeichnung de / en |
| --- | --- |
| `tiefe_gilde` | Tiefste Ebene Gildenriss / Deepest guild rift depth |
| `tiefe_wald` | Tiefste Ebene Waldriss / Deepest forest rift depth |
| `bestiarium` | Bestiarium in % / Bestiary in % |
| `gebannt` | Gebannte Wesen / Creatures bound |
| `hoechstes_level` | Höchstes Level / Highest level |

Die englischen Begriffe stehen in [architektur.md](architektur.md), Kapitel 12.

## 13. Repo, Katalog und Tests

### Repo `seelenriss`

```
src/sim/      Simulation (rein): Ticks, Befehle, Kampf, Zustände, Wesen-Verhalten
src/gen/      Erzeugung aus Startwerten: Wesen, Karten, Beute, Namen
src/content/  Daten als JSON: Bausteine, Klassen, Pfade, Ausrüstung, Story
src/render/   Pixelbild in niedriger Auflösung, Kachelkarten, Wesen aus Pixel-Teilen, Röhren-Shader (WebGL2)
src/world/    Stadt, Innenräume, Umland: Karten aus Tiled, Personen, Gespräche, Übergänge
src/input/    Touch, Tastatur, Maus, Gamepad → Befehle
src/ui/       Fenster und Menüs als Pixelgrafik, HUD
src/audio/    Web Audio
src/save/     IndexedDB, Sicherung, truegames.progress
src/i18n/     de.json, en.json
docs/         spiel.md, architektur.md
public/       Schriften, Icons, Service Worker, LIZENZEN.md
test/         Simulation, Erzeugung, Balancing, E2E
tools/        Balancing-Simulator, Inhalts-Prüfung
```

### Katalog-Eintrag (Entwurf)

- `id: seelenriss`, `type: pwa`, `orientation: landscape`, `durationMin: 20`, `offline: true`, `ageRating.usk: 12`, `isOwnTitle: true`, `hasDemoOrLite: false`, `inGameAds: false`.
- Titel: `{ de: "Seelenriss", en: "Seelenriss" }`. Seelenriss ist ein Eigenname und bleibt in allen Sprachen gleich.
- Kategorie: `abenteuer`. Eine andere Session legt diese Kategorie im Katalog an.
- `web.allowedHosts`: nur der Spiel-Host.
- `saveInfo`: „Spielstand nur auf diesem Gerät. Sicherung als Datei in den Einstellungen. Ein Charakter kann für immer sterben.“
- Fortschritt für die App (`truegames.progress`, Format v1): Level und Seelenkraft des aktiven Charakters, Klasse als Titel, 15 Erfolge für das ganze Spiel, 5 Werte (tiefste Ebene in Gilden- und Waldriss, Bestiarium, Charaktere, Gefallene).
- `truegamesProgress: true`.
- Der Eintrag kommt erst mit Version 1 (M4). Das Spiel muss dann vollständig sein, eine Demo ist ausgeschlossen.

### Tests

| Ebene | Was | Werkzeug |
| --- | --- | --- |
| Simulation | Gleiche Befehle und Startwerte ergeben gleiche Prüfsumme nach 10.000 Ticks | `node --test` |
| Determinismus | Prüfsumme gleich in Chromium, Firefox und WebKit | Playwright |
| Erzeugung | 10.000 Karten: Ausgang erreichbar, keine eingeschlossenen Wesen; alle Bausteine ergeben gültige Wesen und Fähigkeiten | `node --test` |
| Balancing | Simulierte Abstiege mit Bot: Zeit pro Ebene, Boss-Dauer, Anteil toter Charaktere in Zielbereichen | `tools/`, Node |
| Seele | Niederlage in allen Fällen: mit Anker, genug und zu wenig Seelenkraft, Level 1, Hardcore, Tutorial; Kosten, Raub, Gefahrenzonen | `node --test` |
| Speichern | Neuladen in jeder Phase; Hardcore-Tod überlebt Schließen der Seite | Playwright |
| Leistung | 60 Bilder pro Sekunde mit 40 Wesen und 200 Geschossen auf dem Referenzgerät | Playwright, Messung auf Gerät |
| Sprachen | Gleiche Schlüssel in `de.json` und `en.json`, kein fest eingebauter Text | `node --test` |
| Fortschritt | `truegames.progress` besteht `tools/check-progress.mjs` | Node |
| Datenschutz | Nur eigener Host, keine Cookies | Playwright-Netzwerkprüfung |
| Offline | Start ohne Netz nach dem ersten Besuch | Playwright, Service Worker |
| Touch | Steuerung in Chrome-Geräteemulation und in der Android-WebView | Playwright, Gerät |

## 14. Meilensteine

Erster Anlauf (verworfen am 22.12.2026): M1 Technik-Probe, M2 Prototyp, M3 erster spielbarer Stand und M4 mit Waldriss waren gebaut. Der Stand liegt im Git-Verlauf, Commit `e8d6c54`.

Neustart:

1. **M0** Neues Design: Der Inhaber hat am 22.12.2026 die Arbeit freigegeben („Du kannst deine Arbeit fortsetzen“). Die Vorschläge zu Auflösung, Röhren-Effekt und Größe gelten damit als angenommen.
2. **M1** Grafik-Probe (abgenommen am 22.12.2026: „Sieht gut aus“): Ein Teil von Hollerfurt als Kachelkarte, eine Figur läuft frei mit Kollision, Pixelgrafik mit Röhren-Effekt, Touch-Stick, ein Haus mit Innenraum. Klärt: Gefällt der Stil, und läuft es flüssig auf einem Mittelklasse-Handy?
3. **M2** Prototyp (abgenommen am 22.12.2026: „Ja weiter so“): ganz Hollerfurt mit Personen und Gesprächen, Prolog, Tutorial-Riss als prozeduraler Dungeon, Kampf mit Waffe und Kristallen, Wesen aus Pixel-Teilen, Bannen oder Zerschlagen, Seelenleiste. Klärt: Macht Erkunden und Kämpfen Spaß?
4. **M3** Erster spielbarer Stand (gebaut am 22.12.2026, Teil 1: Gildenriss, Schleiferei, Seelenreißen, Speichern; Teil 2: Klassen, Talente, Ausrüstung, Herberge, Archiv, Resonanz): Dienste in den Gebäuden (Kristallschleiferei, Schmiede, Archiv, Herberge), Gildenriss, 2 Klassen mit Talentbaum, Bestiarium, Seelenreißen in beiden Modi, Speichern, Deutsch und Englisch.
5. **M4** Version 1: Umland Hollerfelder, Waldriss mit eigenen Wesen, Story bis Kapitel 2, Riss-Bosse, Seelenanker, Musik, PWA offline. Danach Deploy auf Anweisung des Inhabers.
6. **M5** Story fertig: Kapitel 3 mit drittem Riss und neuem Gebiet, Abschluss der Geschichte, weitere Klassen, Tagesriss, Build-Codes.
   - Entscheidung vom 22.12.2026: Seelenriss kommt erst in den TrueGames-Katalog, wenn die Story fertig ist. Grund: Der Katalog verlangt ein vollständiges Spiel ohne gesperrte Inhalte.
   - Entscheidung vom 22.12.2026: Die Story gilt als fertig mit **M5**. Erst mit M5 kommt der Eintrag in den Katalog.
7. **M6** Koop, wenn `truegames-core` eine Echtzeit-Schnittstelle hat.
