# Änderungen

Alle wichtigen Änderungen an Seelenriss. Die Version steht nur in `package.json`. Der Build schreibt sie nach `version.txt`.

## 0.8.1 – 31.12.2026

### Behoben

- War das Spiel in zwei Fenstern offen, zum Beispiel in der App und im Browser-Tab, überschrieb das ältere Fenster den neueren Stand. Jetzt gilt der neuere Stand. Das ältere Fenster lädt neu und zeigt das Titelbild.
- Wer das Spiel direkt nach einem Ereignis schloss, verlor manchmal den letzten Stand. Jetzt ist er sofort gespeichert.

## 0.8.0 – 28.12.2026

### Neu

- Wesen blicken in ihre Laufrichtung und haben eigene Bilder für Laufen, Anlauf, Angriff, Treffer und Erschöpfung.
- Waldriss mit drei Abschnitten: Waldrand, Dickicht und Waldherz haben eigene Farben, Bäume, Pflanzen und eigenes Licht.
- Jede Klasse hat eine Tracht: Schild und Schulterplatten, Köcher und Feder, langes Gewand, wehender Schal.
- Updates kommen von selbst an. Am Titelbild erscheint die neue Fassung sofort, sonst beim nächsten Start.

### Geändert

- Schwierigkeit: Heilen bringt fast die ganze Seele zurück, kostet aber mehr. Voll geladenes Bannen ist teuer. Wesen treffen schwächer. Bosse halten mehr aus, der erste Boss etwas weniger als die späteren.

## 0.7.0 – 28.12.2026

### Neu

- Seelensystem: Die Seele ist die einzige Leiste. Seelenkraft ist Vorrat und Einsatz für Fähigkeiten, Heilen und Bannen. Ist sie bei einer Niederlage zu knapp, stirbt der Charakter für immer.
- Gefahrenzonen, Seelenangriffe und Raub in beide Richtungen. Seelenkristalle und Kraftkristalle.
- Bilanz nach jeder Ebene. Ansage vor dem Riss, ob eine Niederlage endgültig ist.
- Titelbild mit Altershinweis, Klassen als Karten mit Figur, Vorschlag für den Namen.
- Rückstoß, Trefferpause, Wackeln, Vibration, neue Töne, Ansage für Bosse.
- Fähigkeiten zielen durch Ziehen auf dem Knopf.
- Sprache in den Einstellungen wählbar. Erfolge im Fenster „Charakter“.
- Pause im Riss. Der Lauf im Riss bleibt nach dem Schließen erhalten.

### Geändert

- Kämpfe neu abgestimmt. Bosse halten 30 bis 45 Sekunden statt 3 bis 7.
- Der Gildenriss hat Tiefe statt schwarzer Leere. Kampfknöpfe sind Pixelgrafik.
- Alte Spielstände werden übernommen.

### Behoben

- Eine Niederlage steht im Speicher, bevor das Spiel sie anzeigt. Schließen rettet den Charakter nicht mehr.
- Die Bildrate in der Diagnose rechnet mit echter Zeit. Langsame Geräte erschienen vorher zu schnell.

### Sicherheit

- Header mit Content-Security-Policy. Fremde Seiten können das Spiel nicht einbetten.

## 0.2.0 bis 0.2.2 – 26. bis 28.12.2026

- Zurück-Taste schließt zuerst Fenster. Offene Einstellungen halten das Spiel an.
- Updates kommen nur vollständig an: Jede Datei muss zu ihrem Fingerabdruck passen.
- truegames-core 0.14.0. Serverfehler stehen im Protokoll. Lizenz GPL-3.0.

## 0.1.0 – 22.12.2026

- Neustart mit begehbarer Welt und Pixelgrafik, Meilensteine M1 bis M6.
