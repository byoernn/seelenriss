# Prüfliste für Version 1 (M5)

Diese Liste gilt vor dem Merge nach `main` und vor der Aufnahme in den Katalog. Ein Haken bedeutet: geprüft, mit Datum und Prüfer. Claude prüft im Browser als Handy (Chromium, Pixel 7 quer). Der Inhaber prüft auf dem echten Handy.

## 1. Automatische Prüfungen

- [x] `npm test`: 67 Tests grün (Claude, 23.12.2026).
- [x] `npm run build` baut `dist/` ohne Fehler (Claude, 23.12.2026).
- [x] Katalog: `npm run validate` besteht den Eintrag `catalog/seelenriss.json` mit den Bildern aus `catalog/assets/` (Claude, 23.12.2026).
- [x] Katalog: `npm run check-progress` besteht eine echte Datei aus dem Browser: 32 Erfolge, 8 Werte (Claude, 23.12.2026, M6).

## 2. Geschichte von Anfang bis Ende

Jeder Schritt muss ohne Fehler auf der Seite laufen. Die Testfassung hat Knöpfe, die zu den Kapiteln springen.

- [x] Prolog und Tutorial-Riss (Claude, M3).
- [x] Kapitel 1: Gildenriss bis Ebene 5, erster Boss (Claude, M3).
- [x] Kapitel 2: Hollerfelder, Waldriss, Grauhirsch, Tamas (Claude, M4).
- [x] Kapitel 3: Graufenn, Moorriss, Fährmann, Kaja (Claude, 23.12.2026).
- [x] Finale: Grund mit 5 Ebenen, Kaja als Begleiterin, Sammlerin, Abspann, Epilog (Claude, 23.12.2026).
- [x] Tiefer Grund öffnet sich nach dem Finale (Claude, 23.12.2026).
- [ ] Ganze Geschichte ohne Testknöpfe auf dem echten Handy (Inhaber).

## 3. Klassen und Systeme

- [x] Alle 4 Klassen: Anlegen, Waffe, Figur in 4 Richtungen (Claude, 23.12.2026).
- [x] Build-Codes: Teilen, Lesen, Vorlage (Claude, M5 Teil 1).
- [x] Tagesriss: gleicher Riss für alle an einem Tag, Serie (Claude, M5 Teil 2).
- [ ] Hardcore: Tod im Riss löscht den Charakter, der Friedhof zeigt ihn (Inhaber).
- [ ] Balancing: Jede Klasse schafft das Finale mit Level 55 bis 60 (Inhaber).

## 4. Technik

- [x] Start ohne Netz nach dem ersten Start (Service Worker) (Claude, M4).
- [x] Keine Anfragen an fremde Hosts. Schriften liegen im Spiel (Claude, M4).
- [x] Sicherung als Datei speichern und laden (Claude, M4).
- [ ] Firefox und Safari (WebKit) (offen).
- [ ] Android-WebView in der TrueGames-App mit Touch (Inhaber).
- [ ] Musik: Graufenn, Moorriss und Grund klingen passend, nicht zu laut (Inhaber).
- [ ] Leistung: mindestens 50 Bilder pro Sekunde auf dem Handy des Inhabers. Der Diagnosemodus zeigt den Wert (Inhaber).

## 5. Inhalt und Katalog-Regeln

- [x] Keine Werbung, keine Käufe, keine kaufbare Währung (Claude, M4).
- [x] Kein Tracking. Der Diagnosemodus speichert nur lokal (Claude, M3).
- [x] Hinweis zur Altersfreigabe ab 12 auf dem Titelbild und unter Info (Claude, 23.12.2026; der Haken aus M3 war falsch, der Hinweis fehlte).
- [x] Kein Blut, keine Story-Figur stirbt auf dem Bildschirm (Claude, 23.12.2026).
- [x] Eigene Namen und eigenes Aussehen, keine fremden Marken (Claude, 23.12.2026).
- [x] Katalog-Bilder zeigen das aktuelle Spiel: Markt, Waldriss, Moorriss, Grund, Graufenn, Gildenriss (Claude, 23.12.2026).

## 6. Freigabe und Deploy

Diese Schritte darf nur der Inhaber anstoßen.

1. Der Inhaber setzt das Secret `TG_SALT` im Worker `seelenriss`.
2. Der Inhaber gibt den Merge von `neustart` nach `main` frei. Der Push auf `main` deployt über Cloudflare Workers Builds.
3. Claude prüft die Seite `https://seelenriss.byoernn.workers.dev/` nach dem Deploy.
4. Der Inhaber schaltet das Repo öffentlich. Der Katalog-Eintrag nennt `sourceUrl`.
5. Claude trägt den Commit in `iapCheckedVersion` ein und legt nach Freigabe einen PR im Katalog an: `entries/seelenriss.json` und `assets/seelenriss/`.
6. Claude meldet der Core-Session die Live-Version.
