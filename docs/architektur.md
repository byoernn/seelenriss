# Seelenriss – Architektur

Stand: 22.12.2026 · Status: Neustart, M3 gebaut, M4 in Arbeit · Gliederung: arc42 · Schreibregeln: [schreibregeln.md](schreibregeln.md)

Diese Datei beschreibt die Architektur des Spiels. Regeln, Inhalte und Bildschirme stehen in [spiel.md](spiel.md). Version 1 braucht keinen Server. Koop kommt später über den TrueGames CoreService, siehe [Architektur von truegames-core](https://github.com/byoernn/truegames-core/blob/main/docs/architektur.md).

## 1. Einführung und Ziele

Seelenriss ist ein offline spielbares Action-Rollenspiel im Browser, isometrisch und im Querformat. Wesen und Karten entstehen aus Bausteinen und Startwerten.

| Priorität | Ziel | Bedeutung |
| --- | --- | --- |
| 1 | Flüssig auf dem Handy | 60 Bilder pro Sekunde auf einem Mittelklasse-Handy, mindestens 30 auf einem alten |
| 2 | Sicher ab 13, datensparsam | Kein Tracking, keine Fremd-Hosts, keine Käufe, USK 12 |
| 3 | Offline | Läuft als PWA ohne Netz, Spielstand nur auf dem Gerät |
| 4 | Deterministisch | Gleiche Startwerte und Befehle ergeben die gleiche Welt. Grundlage für Koop, Tagesriss und Tests. |
| 5 | Erweiterbar | Neue Risse, Bausteine und Klassen sind Daten, kein neuer Kern-Code |

Beteiligte: Inhaber (entscheidet), Spielende ab 13 (Touch, Tastatur, Gamepad), TrueGames-App (WebView, liest `truegames.progress`), `truegames-core` (später Koop).

## 2. Randbedingungen

- Web-Spiel, läuft in aktuellen Browsern und in der Android-WebView. Unabhängig von der TrueGames-App.
- Keine Fremd-Hosts zur Laufzeit. Schriften, Grafik und Ton liegen im Spiel. Content-Security-Policy `default-src 'self'`.
- Keine Werbung, keine Käufe, keine Demo, kein Tracking. Kuratierungsregeln in `truegames-catalog`, `CONTRIBUTING.md`.
- Deutsch und Englisch ab Version 1. Kein sichtbarer Text im Code.
- Keine Laufzeit-Bibliotheken von Dritten. Werkzeuge zum Bauen und Testen sind erlaubt.
- Hosting kostenlos auf Cloudflare Workers mit statischen Assets, wie `wichtel-app`. Anfragen an statische Assets sind im Free-Plan frei und unbegrenzt.
- Repos anlegen, committen, pushen und Cloudflare ändern nur auf ausdrückliche Anweisung des Inhabers.

## 3. Kontextabgrenzung

```
 Person ── Browser / TrueGames-WebView
              │  Seite und Assets (HTTPS), danach offline
              ▼
   ┌────────────────────────────┐
   │ Seelenriss (PWA)            │── IndexedDB, localStorage (nur auf dem Gerät)
   │ Simulation, Erzeugung,      │
   │ Darstellung, Menüs          │
   └────────────────────────────┘
              ┆ später (M6): WebSocket
              ▼
   Spiel-Worker mit truegames-core (Echtzeit-API) · truegames-id
```

| Nachbar | Schnittstelle | Ab |
| --- | --- | --- |
| Browser, WebView | HTTPS für Assets, Service Worker | M1 |
| TrueGames-App | liest `localStorage['truegames.progress']` | M4 |
| `truegames-catalog` | Katalog-Eintrag | M4 |
| `truegames-core`, `truegames-id` | Echtzeit-API, Anmeldung | M6 |

Nicht Teil des Systems in Version 1: Server, Konten, Ranglisten, Cloud-Speicher, Chat.

## 4. Lösungsstrategie

| Ziel | Lösung |
| --- | --- |
| Flüssig | Simulation mit festen 30 Ticks pro Sekunde, Darstellung mit `requestAnimationFrame` und Interpolation. Canvas 2D mit vorgerenderten Teilen, Sichtfeld-Ausschnitt, Objekt-Pools. |
| Deterministisch | Reine Simulation ohne `Math.random`, ohne Uhrzeit, ohne Gleitkomma-Funktionen der Engine. Eigener Zufallsgenerator mit getrennten Strömen. |
| Erweiterbar | Inhalte als JSON-Daten mit Schema. Wesen, Fähigkeiten und Karten entstehen aus Bausteinen. |
| Offline | PWA mit Service Worker, alle Assets im Cache, Spielstand in IndexedDB |
| Koop später | Eingaben als Befehle mit Tick-Nummer, serialisierbarer Zustand mit Prüfsumme |

## 5. Bausteinsicht

| Baustein | Ordner | Aufgabe | Darf nutzen |
| --- | --- | --- | --- |
| Simulation | `src/sim/` | Kampf im Riss mit 30 Ticks pro Sekunde, Zufall mit Startwert. Reine Funktionen. | `world`, `gen`, `content` |
| Erzeugung | `src/gen/` | Riss-Ebenen (Kammern und Gänge), Gefahrenzonen (`zonen.js`), Seelenwesen aus Bausteinen, Fähigkeit aus der Essenz | `sim/rng`, `world`, `content` |
| Welt | `src/world/` | Karten laden (Tiled-JSON), Kollision, freie Bewegung, Türen, Gespräche. Reine Funktionen. | `content` |
| Grafik | `src/art/` | Erzeugte Pixelgrafik: Titelbild (`titel.js`), Boden mit weichen Übergängen, Requisiten, Figuren mit Laufbildern, Wesen aus Pixel-Teilen (`creatures.js`), Wald je Abschnitt (`wald.js`), Tracht je Klasse (`chars.js`), Pixelschrift, Farbrampen | `world` |
| Darstellung | `src/render/` | Szene ins kleine Bild zeichnen (Sortierung, Licht, Animation, Seelennebel), Kampf-Effekte und Leisten, Ausgabe mit Röhren-Shader | `art`, `world`, `content` |
| Eingabe | `src/input/` | Touch-Stick, Tastatur → Richtung und Aktion | – |
| Inhalte | `src/content/` | Karten im Format von Tiled, Bausteine der Wesen und Startwerte (`wesen.json`) | – |
| Texte | `src/i18n/` | `de.json`, `en.json` | – |
| Spielschleife | `src/main.js` | Zustand, Übergänge, Textfenster, Einstellungen | alle |
| Werkzeuge | `tools/` | Build mit Service Worker, erste Fassung der Karten (`karten.mjs`), App-Symbole, Webschrift aus der Pixelschrift (`schrift.mjs`) | – |
| Spielstand | `src/game/` | Charakter, Niederlage (`soul.js`), Gedenktafel, Werte (`stats.js`), Talente, Ausrüstung (`items.js`), Kristalle verbessern, Kosten und Vorrat (`geld.js`). Reine Funktionen. | `sim`, `content` |
| Speicher | `src/save/` | IndexedDB `seelenriss` mit den Speichern `characters` und `world`. Fortschritt für die App (`progress.js`, `localStorage['truegames.progress']`), Sicherung als Datei (`sicherung.js`, Speichern und Öffnen über `truegames-core/files`) | `game`, `truegames-core` |
| Diagnose | `src/diag/` | Hülle um `createDiag()` aus truegames-core: Ereignisse des Spiels als OTLP-LogRecords, Band, Datei-Export. Aus als Standard. | `truegames-core/client` |
| Worker | `src/worker.js` | Route `POST /api/v1/diag` mit `handleDiag()` aus dem Kern: leitet per Service Binding `DIAG` an `truegames-diag` weiter. Sonst statische Dateien. | `truegames-core/server` |
| Fenster | `src/ui/` | Dienste in der Stadt (Kristallschleiferei, Schmiede, Herberge, Archiv, Kräuterstube, Barbierstube), Charakter, Charakter anlegen. Pixel-Fenster: Rahmen und Knöpfe als Pixelgrafik (`pixelrahmen.js`) | `game`, `content`, `art` |
| Klang | `src/audio/` | Musik als Notendaten und kurze Töne mit der Web Audio API. Startet nach der ersten Berührung. | – |

Regel: `sim`, `gen` und `content` kennen kein DOM, kein Canvas und keine Browser-Schnittstelle. Sie laufen auch in Node und im Web Worker. Das ist die Grundlage für Tests, Balancing und Koop.

### Schnittstelle der Simulation

```js
// rein und deterministisch
const state = createRun({ seed, character, rift, depth });
const { state: next, events } = step(state, commands);   // 1 Tick = 1/30 s
// commands: [{ tick, actor, t: 'move', dir: [dx, dy] },
//            { tick, actor, t: 'attack', aim: [x, y] },
//            { tick, actor, t: 'crystal', slot: 2, aim: [x, y] },   // slot 0–2
//            { tick, actor, t: 'dodge' }, { tick, actor, t: 'bind', target: id }]
// events: [{ t: 'hit', ... }, { t: 'exhausted', id }, { t: 'bound', id, crystal }, { t: 'soulTear', ... }]
hash(state);  // Prüfsumme für Tests und später Koop
```

`step` verändert den Zustand an Ort und Stelle und liefert ihn zurück. Das ist schneller als Kopieren. Wer einen Stand festhalten will, kopiert ihn vorher (`structuredClone`).

`actor` ist im Einzelspiel immer 0. Die Darstellung liest den Zustand nur. Ton und Oberfläche reagieren auf `events`.

## 6. Laufzeitsicht

### Spielschleife

1. `requestAnimationFrame` ruft die Schleife auf.
2. Die Eingabe sammelt Befehle für den nächsten Tick.
3. Solange genug Zeit angesammelt ist, läuft `step` mit 1/30 s, höchstens 4-mal pro Bild.
4. Die Darstellung zeichnet zwischen dem letzten und dem aktuellen Zustand, interpoliert.
5. Ereignisse gehen an Ton, HUD und Vibration.

### Abstieg

1. Die Person betritt einen Riss. Das Spiel erzeugt den Startwert des Abstiegs und speichert ihn.
2. Ein Web Worker erzeugt die Karte der Ebene und die Wesen. Die Oberfläche zeigt einen kurzen Übergang.
3. Die Simulation läuft. Das Spiel speichert den laufenden Abstieg mit `laufSichern()` (`src/sim/laufstand.js`) in `world.lauf`. Beim Neuladen baut es die Karte aus dem Startwert und setzt den Stand mit `laufLaden()` ein. Passt die Prüfsumme der Karte nicht, beginnt die Ebene von vorn.
4. Am Riss-Anker kehrt die Person in die Stadt zurück. Der Abstieg endet.

### Niederlage

1. Die Simulation setzt `run.ende`.
2. `beenden()` rechnet sofort ab und schreibt Welt und Charakter in einer Transaktion.
3. Erst danach wird das Bild dunkel, und die Oberfläche zeigt das Ergebnis.

## 7. Verteilungssicht

- Worker `seelenriss` mit statischen Assets unter `seelenriss.byoernn.workers.dev`. Server-Code nur für die Diagnose-Route, bis M6 der Online-Teil kommt.
- Verworfen: GitHub Pages wie `polimetris`. Für Koop braucht es später ohnehin einen Worker, und der Katalog-Host würde wechseln.
- Bauen mit esbuild zu statischen Dateien. Achtung: Deploy nur auf ausdrückliche Anweisung des Inhabers.
- Größe: erster Download höchstens 8 MB, Musik wird nachgeladen und gecacht.
- `wrangler.toml` beschreibt den Worker `src/worker.js` mit Assets aus `dist/` (`run_worker_first` nur für `/api/*`) und dem Service Binding `DIAG` an `truegames-diag`. Workers Logs speichert unerwartete Fehler des Servers höchstens 7 Tage (`truegames-core`, `docs/betrieb.md`). Secret `TG_SALT` setzt nur der Inhaber. Cloudflare Workers Builds ist mit dem Repo verbunden (seit 22.12.2026): Build-Befehl `npm run build`, Deploy-Befehl `npx wrangler deploy`. Jeder Push auf `main` deployt neu.
- Version: Sie steht nur in `package.json`. Diagnose und Einstellungen lesen sie dort, der Build schreibt `version.txt`. Jede Änderung für Spielende bekommt einen Eintrag in `CHANGELOG.md`. Ein Test vergleicht beide.
- Header: `public/_headers` setzt die Content-Security-Policy (nur eigener Host, keine Einbettung in fremde Seiten), `nosniff` und `same-origin`. Die Browser-Tests laufen mit denselben Headern.
- Start ohne Netz: Der Build schreibt `dist/sw.js`. Der Service Worker hält alle Dateien im Cache. Die Version ist ein Hash über alle Dateien. Eine neue Version löscht den alten Cache. Das Spiel fragt beim Start und bei der Rückkehr nach einer neuen Version, höchstens einmal pro Minute. Am Titelbild lädt es sich dann neu. Der Service Worker übernimmt sie nur, wenn jede Datei zu ihrem Fingerabdruck passt (gekürzte SHA-256-Prüfsumme, `HASHES`, geschrieben von `tools/build.mjs`; Regel: `truegames-core/docs/versionen.md`). Das Spiel meldet den Service Worker nur über `https` oder `localhost` an.
- Testfassung: `node tools/build.mjs --test` baut nach `dist-test/`, mit `__TEST__ = true`. Sie darf nicht veröffentlicht werden.
- Katalog-Eintrag: `catalog/seelenriss.json` und `catalog/assets/`. Er kommt erst in `truegames-catalog`, wenn die Story fertig ist (spiel.md, Kapitel 14).

## 8. Querschnittliche Konzepte

### 8.1 Determinismus

- **Zufall:** Eigener Generator `sfc32` mit 32-Bit-Ganzzahlen. Getrennte Ströme pro Zweck: Karte, Wesen, Beute, Kampf. So ändert ein neuer Beutewurf nicht die Karte.
- **Startwerte:** Abstieg-Startwert → Ebene-Startwert = Hash(Abstieg, Ebene) → Wesen-Startwert = Hash(Ebene, Index).
- **Rechnen:** Positionen und Werte als Ganzzahlen in Festkomma (1/256 Pixel). Winkel und Wurzeln über eigene Tabellen. `Math.sin` und ähnliche Funktionen dürfen in `sim` nicht vorkommen, weil Browser sie verschieden runden dürfen.
- **Reihenfolge:** Wesen haben fortlaufende IDs. Schleifen laufen in ID-Reihenfolge. Kein `Map` mit Objekt-Schlüsseln für Spiellogik.
- **Prüfung:** Ein Lint-Test verbietet `Math.random`, `Date`, `performance` und `Math.sin` usw. in `src/sim` und `src/gen`.

### 8.2 Darstellung

- Ansicht schräg von oben: Kacheln mit 16 × 16 Pixel. Ebenen Boden, Objekte, Dach. Figuren und Objekte sortiert nach dem Fußpunkt (Bildschirm-y).
- Das Spiel zeichnet in ein Canvas mit 480 × 270 Pixel. Ein WebGL2-Shader vergrößert es auf die volle Geräte-Auflösung und legt den Röhren-Effekt darüber: waagerechte Unschärfe, Leuchten nach Helligkeit, Farbsaum, Wölbung (spiel.md, Kapitel 11). Das Leuchten nutzt eine verkleinerte, unscharfe Kopie des Bildes.
- Kamera folgt der Figur auf ganzen Pixeln, damit nichts flimmert.
- Kacheln und Wände: Atlas als Bild, pro Biom. Statische Ebenen werden einmal in Chunks aus 16 × 16 Kacheln vorgerendert (`OffscreenCanvas`).
- Wesen aus Teilen: Jedes Teil ist ein Pixel-Raster. Das Spiel färbt jedes Teil pro Element und Hülle einmal in einen Atlas um. Animation verschiebt die Teile um ganze Pixel.
- Leuchten mit `globalCompositeOperation = 'lighter'` und vorgerenderten Lichtflecken.
- Ohne WebGL2 vergrößert Canvas 2D das Bild ohne Effekt.
- Welt: Stadt, Innenräume und Umland sind Karten im JSON-Format des Editors Tiled. Kollision über eine Kachel-Ebene und Rechtecke. Die Figur bewegt sich frei in Festkomma und gleitet an Wänden entlang.

### 8.3 Eingabe

- Pointer Events mit `touch-action: none`. Mehrere Finger gleichzeitig: Stick, Waffe und Kristall-Knopf.
- Die Eingabe erzeugt nur Befehle. Zielhilfe rechnet die Simulation, damit sie später im Koop gleich wirkt.
- Gamepad-API für Gamepads, Tastatur und Maus für Desktop.

### 8.4 Inhalte als Daten

- Alle Bausteine, Klassen, Pfade, Talente, Ausrüstung, Bosse und Texte der Story liegen als JSON in `src/content/`.
- Ein JSON-Schema prüft jede Datei beim Bauen.
- Ein neues Biom ist ein neuer Ordner mit Hüllen, Kacheln, Kartenregeln, Verhalten und Story.

### 8.5 Speichern

- IndexedDB mit Versionsnummer. Jede neue Version bringt eine Migration mit.
- Welt und Charakter stehen in einer Transaktion (`saveAll`). Eine geladene Sicherung ersetzt den Stand in einer Transaktion (`ersetzen`). Bricht sie ab, bleibt der alte Stand.
- Zwei Fenster: Jedes Schreiben setzt vorher eine neue Marke (`localStorage`, Schlüssel `seelenriss.marke`). Steht dort eine fremde Marke, schreibt das Fenster nicht und lädt neu. Es prüft die Marke auch beim Zurückkehren. In IndexedDB darf die Marke nicht stehen: Beim Schließen der Seite käme die Antwort zu spät. Test: `test-browser/fenster.test.js`.
- `commit()` schließt jedes Schreiben sofort ab. Sonst geht der letzte Stand verloren, wenn die Seite gleich danach schließt.
- Wenn das Schreiben fehlschlägt, zeigt das Spiel einen Hinweis. Das nächste Speichern versucht es erneut.
- Sicherungsdatei: JSON mit Version und Prüfsumme (SHA-256 über den Inhalt). Die Prüfsumme erkennt beschädigte Dateien, nicht absichtliche Änderungen.
- `navigator.storage.persist()` bittet den Browser, die Daten nicht zu löschen.

Zurück-Taste: `createNavigation()` aus `truegames-core` (Kern, Kapitel 8.12). „Zurück“ schließt zuerst das offene Fenster. In einem Riss öffnet es die Pause und sichert den Lauf. Das nächste „Zurück“ verlässt das Spiel. Offene Einstellungen halten das Spiel immer an. Test: `test-browser/zurueck.test.js`.

### 8.6 Sprachen

Wie in `truegames-core`, Kapitel 8.2: Kataloge `de.json` und `en.json`, `Intl.PluralRules`, Sprache aus der Einstellung, sonst die erste passende aus `navigator.languages`, sonst Englisch, ohne Angabe Deutsch. Ein Wechsel speichert den Stand und lädt neu, auch im Riss. Wesen-Namen entstehen pro Sprache aus eigenen Silbenlisten.

### 8.7 Ab 13 und Datenschutz

- Kein Netzverkehr nach dem Laden, außer Updates des Service Workers und der Diagnose, wenn die Person sie selbst einschaltet.
- Charakternamen bleiben auf dem Gerät. Regeln für Namen wie in `truegames-core`, Kapitel 8.6.
- Gewalt ohne Blut. Wesen lösen sich in Licht auf. Der Tod eines Charakters zeigt ein abstraktes Bild.
- Hinweis zur Altersfreigabe im Spiel, siehe [spiel.md](spiel.md), Kapitel 10.

### 8.8 Barrierefreiheit

- Elemente haben Farbe, Zeichen und Muster.
- Bildschirmwackeln und Vibration sind abschaltbar. `prefers-reduced-motion` schaltet das Wackeln am Anfang aus. Noch nicht abschaltbar: Blitze und Schadenszahlen.
- Die Anzeige im Bild hält Abstand zu Notch und runden Ecken (`safe-area`).
- Zielhilfe in 3 Stufen. Knopfgröße und Lage sind änderbar.
- Pause jederzeit.

## 9. Architekturentscheidungen

| Nr. | Datum | Entscheidung | Begründung | Verworfen |
| --- | --- | --- | --- | --- |
| S1 | 22.12.2026 | Version 1 ohne Server, alles auf dem Gerät | Einzelspieler, offline, kein Betrieb nötig | Cloud-Speicher ab Version 1 |
| S2 | 22.12.2026 | Feste Ticks mit 30 Hz, Darstellung interpoliert | Determinismus, gleiche Logik auf jedem Gerät, spätere Koop-Fähigkeit | Variable Zeitschritte |
| S3 | 22.12.2026 | Festkomma und eigene Tabellen in der Simulation | Gleitkomma-Funktionen der Browser sind nicht überall gleich | Gleitkomma mit Toleranz |
| S4 | 22.12.2026, neu | Zeichnen mit Canvas 2D in niedriger Auflösung, Ausgabe mit WebGL2-Shader | Pixelgrafik ist klein und schnell; der Röhren-Effekt braucht einen Shader | Spiel-Engine von Dritten, isometrisches Canvas (erster Anlauf) |
| S5 | 22.12.2026, neu | Wesen aus Pixel-Teilen statt Einzelbildern | Passt zur Erzeugung aus Bausteinen, wenig Grafik-Aufwand | Handgezeichnete Einzelbilder je Wesen, Vektorteile (erster Anlauf) |
| S6 | 22.12.2026 | Inhalte als JSON mit Schema | Neue Risse ohne neuen Code | Inhalte im Code |
| S7 | 22.12.2026 | Spielstand in IndexedDB | Größere Datenmengen als `localStorage`, Transaktionen | Nur `localStorage` |
| S8 | 22.12.2026 | Hosting auf Cloudflare Workers mit Assets | Gleicher Host bleibt für späteren Koop, Assets im Free-Plan unbegrenzt | GitHub Pages |
| S9 | 22.12.2026 | Bauen mit esbuild, Zufall mit `sfc32` | Schnell, keine Laufzeit-Abhängigkeit; `sfc32` ist klein, schnell und rechnet nur mit 32-Bit-Ganzzahlen | Vite (mehr als nötig), `xoshiro128**` (gleichwertig) |
| S10 | 22.12.2026, neu | Pixelgrafik als Text-Raster von Claude, Musik als Notendaten | Eigen, klein, keine Lizenzfragen; der Inhaber kann Grafik ersetzen | Gekaufte oder fremde Grafik |
| S11 | 22.12.2026 | Neustart: Code neu, Ideen und Regeln bleiben | Begehbare Welt und Pixelgrafik ändern Darstellung, Eingabe und Bildschirme von Grund auf | Umbau des ersten Anlaufs |
| S12 | 22.12.2026 | Feste Karten für Stadt und Umland im Format von Tiled, Risse prozedural | Handgebaute Orte für Story und Wiedererkennen, Zufall nur im Riss | Prozedurale Oberwelt |
| S13 | 22.12.2026 | Gespräche und Story als Daten mit Bedingungen, gezeigt als Textfenster in der Welt | Kein Story-Code in der Simulation, Texte in `de.json` und `en.json` | Gespräche im Code |
| S14 | 23.12.2026 | Eine Leiste (Seele), Seelenkraft als Vorrat und Einsatz (spiel.md, Kapitel 8) | Entscheidung des Inhabers: eigener Reiz statt klassischem Rollenspiel | 2 Leisten Leben und Seele |
| S15 | 23.12.2026 | Gefahrenzonen entstehen in `src/gen/zonen.js` mit eigenem Zufallsstrom | Karten und Wesen alter Startwerte bleiben gleich | Zonen im Strom der Karte |
| S16 | 23.12.2026 | Trefferpause, Wackeln und Vibration liegen außerhalb der Simulation (`src/ui/wucht.js`), der Rückstoß liegt darin | Rückstoß ändert Orte und gehört zum Zustand; der Rest ist nur Darstellung | Alles in der Simulation |
| S18 | 28.12.2026 | Bilder der Wesen entstehen erst, wenn der Kampf sie braucht. Das Laufbild folgt dem gelaufenen Weg und liegt nur in der Darstellung | Kurze Ladezeit trotz 10 Bildern je Wesen. Die Simulation bleibt unverändert | Alle Bilder beim Betreten des Risses |
| S17 | 23.12.2026 | Zwischenbilder setzen die Orte nur beim Zeichnen (`src/render/zwischen.js`) | Die Simulation bleibt bei 30 Schritten und deterministisch | Simulation mit 60 Schritten |

Der Inhaber hat das Festlegen der übrigen Punkte am 22.12.2026 an Claude übertragen und das Design am selben Tag abgenommen (M0).

## 10. Qualitätsanforderungen

| Szenario | Erwartung | Test |
| --- | --- | --- |
| Gleicher Abstieg auf zwei Browsern | Gleiche Prüfsumme nach 10.000 Ticks | Playwright mit Chromium, Firefox, WebKit |
| Volle Ebene auf dem Referenzgerät | Mindestens 55 Bilder pro Sekunde im Mittel mit 40 Wesen und 200 Geschossen | Messung auf Gerät |
| Seite schließt bei einer Niederlage | Ergebnis ist gespeichert | Playwright |
| Neues Biom | Nur Daten und Grafik, kein Code in `sim` | Durchsicht |
| Ohne Netz | Start und Spiel nach dem ersten Besuch | Playwright |
| Fremd-Host | Keiner | Playwright-Netzwerkprüfung |

Weitere Tests: [spiel.md](spiel.md), Kapitel 13.

## 11. Risiken und technische Schulden

| Risiko | Folge | Gegenmaßnahme |
| --- | --- | --- |
| Canvas 2D zu langsam auf alten Handys | Ruckeln | M1 misst früh. Vorrendern, Chunks, Auflösung senken. WebGL2 als Reserve. |
| Umfang zu groß | Version 1 kommt nie | Feste Meilensteine, Prototyp prüft den Spaß zuerst, Inhalte als Daten |
| Prozedurale Wesen wirken gleich | Wenig Motivation | Teile mit starken Unterschieden, Verhalten aus Eigenschaften, alte Wesen mit Namen |
| Balancing mit vielen Kombinationen | Zu starke Kristall-Sätze | Balancing-Simulator in `tools/`, Obergrenzen pro Abwandlung |
| Browser löscht Speicher | Charaktere verloren | `persist()`, Sicherungsdatei, Hinweis unter Info |
| Grafik und Musik brauchen viel Zeit | Verzug | Teile-System, kleine Atlanten, CC0 mit Quellenliste |
| Name ist belegt | Umbenennen spät | Markenprüfung vor M1 (offener Punkt) |
| Koop über den Kern wird teuer | Free-Limits: eingehende WebSocket-Nachrichten zählen im Verhältnis 20:1 | Eingaben bündeln (10 pro Sekunde), Rechnung vor M6. Grobe Rechnung: 2 Personen × 10 Nachrichten pro Sekunde ergibt 3.600 DO-Anfragen pro Stunde, also rund 27 Spielstunden pro Tag im Free-Plan. |
| Hardcore lässt sich durch Sicherungsdateien umgehen | Geringer, nur für die Person selbst | Hinnehmen, offline nicht zu verhindern |

## 12. Glossar

Allgemeine Begriffe stehen im Glossar von `truegames-core`. Begriffe des Spiels:

| Begriff | Bedeutung |
| --- | --- |
| Riss | Öffnung in eine andere Dimension, mit Ebenen und Seelenwesen |
| Andere Dimension | Welt hinter den Rissen, Herkunft der Seelenwesen |
| Riftmancer | Mensch, der die Risse herausfordert. Die Person am Gerät spielt einen Riftmancer. |
| Charakter | Die Spielfigur mit Klasse, Level, Modus, Kristallen und Ausrüstung |
| Klasse | Bestimmt Waffengattung, Grundwerte und mögliche Talentpfade |
| Talentbaum | Passive Talente einer Klasse, in Pfade gegliedert |
| Pfad | Eine Reihe von Talenten im Talentbaum. Ein Charakter hat 3 zufällige Pfade. |
| Talent | Passiver Bonus im Talentbaum, kostet 1 Talentpunkt |
| Ausrüstung | Waffe, Rüstungsteile, Amulett und Ringe |
| Level | Stufe des Charakters. Folgt der gesamten Seelenkraft und sinkt nie. Jedes Level gibt 1 Talentpunkt. |
| Seelenkraft | Vorrat des Charakters. Wächst mit jedem besiegten Seelenwesen. Fähigkeiten, Heilen, Bannen und Binden setzen sie ein, eine Niederlage kostet sie. 0 allein tötet nicht. Ersetzt den Begriff XP. |
| Gesamte Seelenkraft | Alle jemals neu gewonnene Seelenkraft. Bestimmt das Level. Kraftkristalle, Essen und zurückgeholter Raub zählen nicht. Im Code heißt das Feld noch `xp`. |
| Binden | Seelenkraft in Seelensplitter umwandeln (Kristallschleiferei) |
| Seelensplitter | Währung der Gilde aus gebundener Seelenkraft oder aus 5 Rohkristallen. Lässt sich in Heller tauschen, nicht zurück. |
| Heller | Alte Münze für Alltagsgüter. 100 Heller sind 1 Münzschnur. |
| Münzschnur | Schnur mit 100 Hellern |
| Seele | Die einzige Leiste des Charakters. Bei 0 folgt die Niederlage. Im Code heißen die Felder noch `hp` und `hpMax`. |
| Leben | Lebenspunkte eines Wesens. Der Charakter hat eine Seele. |
| Niederlage | Seele auf 0: Der Riss wirft den Charakter hinaus und nimmt Seelenkraft. Reicht sie nicht, folgt der endgültige Tod. |
| Einsetzen | Seelenkraft ausgeben, zum Beispiel für eine Fähigkeit |
| Heilen | Seelenkraft in Seele umwandeln |
| Bilanz | Übersicht nach jeder Ebene: Seelenkraft gesammelt, eingesetzt, verloren, übrig |
| Raub | Ein Treffer nimmt Seele oder Seelenkraft und gibt sie dem Angreifer. Wer den Dieb besiegt, bekommt sie zurück. |
| Dieb | Wesen, das geraubte Seele oder Seelenkraft trägt |
| Gefahrenzone | Fläche im Riss, die Seele abzieht, solange man darin steht: schädlicher Boden, Giftnebel oder Atemnot |
| Seelenkristall | Verbrauchbarer Kristall. Füllt im Riss die Seele. |
| Kraftkristall | Verbrauchbarer Kristall. Gibt im Riss Seelenkraft. |
| Sparsamkeit | Bonus, der die Kosten von Fähigkeiten und Heilen senkt. Im Code der Bonus `seele`. |
| Seelenschutz | Bonus gegen Seelenangriffe, Raub und Gefahrenzonen |
| Seelenanker | Seltener Gegenstand, bezahlt im normalen Modus eine Niederlage |
| Seelenspiegel | Gegenstand von Ysolde. Setzt einmal alle Talente zurück, erst nach dem ersten besiegten Riss-Boss. |
| Seelennebel | Sichtbarer Nebel aus Seelenkraft im Hollerwald ab Kapitel 2. Er macht den Wald zum Waldriss. |
| Hollerkraut | Kraut am Wegrand der Hollerfelder. Wächst nach 5 Minuten nach. |
| Hollertee | Schwacher Tee aus 3 Hollerkraut. Gibt im Riss 15 % der Seele zurück. Früher „Heiltrank“. Im Code weiter `traenke`. |
| Lauern | Verhalten im Waldriss: Das Wesen sieht aus wie ein Busch, bis man nah herankommt. |
| Normaler Modus | Modus, in dem eine Niederlage erst den Seelenanker, dann Seelenkraft kostet |
| Hardcore-Modus | Modus, in dem jede Niederlage den endgültigen Tod bedeutet |
| Endgültiger Tod | Der Charakter ist für immer verloren |
| Gedenktafel | Liste der endgültig gestorbenen Charaktere |
| Seelenwesen, Wesen | Gegner im Riss, aus Bausteinen erzeugt |
| Baustein | Körperform, Element, Eigenschaft oder Hülle eines Wesens |
| Körperform | Baustein für Gestalt und Art der Fähigkeit |
| Element | Glut, Frost, Funke oder Moder. Baustein für Schadensart. |
| Eigenschaft | Baustein für besonderes Verhalten und Abwandlung der Fähigkeit |
| Hülle | Biom-Baustein für Aussehen und passiven Bonus |
| Biom | Art eines Risses mit eigenen Hüllen, Karten und Verhalten |
| Stufe | Stärke eines Wesens, vergleichbar mit dem Level |
| Seltenheit | Gewöhnlich, selten oder alt (Wesen); gewöhnlich, verstärkt oder rissgezeichnet (Ausrüstung) |
| Riss-Resistenz | Wesen nehmen von Waffen nur den Waffenanteil an Schaden |
| Waffenanteil | 20 % bis 100 % Waffenschaden, abhängig vom Level-Vorsprung |
| Erschöpft | Wesen mit höchstens 25 % Leben, kann gebannt werden |
| Bannfenster | Zeit, in der ein erschöpftes Wesen bannbar ist, 4 s |
| Bannen | Essenz eines erschöpften Wesens in einen Bannkristall ziehen |
| Zerschlagen | Wesen besiegen, ohne es zu bannen. Gibt Rohkristalle und Material. |
| Essenz | Was von einem gebannten Wesen bleibt. Gibt Fähigkeit und Boni. |
| Rohkristall | Rohstoff aus zerschlagenen Wesen |
| Bannkristall | Veredelter leerer Kristall zum Bannen, mit Güte I bis V |
| Essenzkristall | Bannkristall mit Essenz |
| Kernkristall | Essenzkristall eines Story-Wesens mit Erinnerungsfetzen |
| Erinnerungsfetzen | Story-Text aus einer Seele dieser Welt. Der erste steckt im Kernkristall des Grauhirschs (Kapitel 2). |
| Veredeln | Rohkristalle in der Stadt zu einem Bannkristall machen |
| Kristall-Platz | Einer von 5 Plätzen für Essenzkristalle: 3 aktive Plätze und 2 Fassungen |
| Aktiver Platz | Kristall-Platz mit Knopf: Fähigkeit und passive Boni |
| Fassung | Kristall-Platz ohne Knopf: nur passive Boni, ohne Verstärkung |
| Schwerpunkt | Verhältnis von Fähigkeit und passiven Boni eines Essenzkristalls |
| Kristall-Satz | Die eingesetzten Essenzkristalle eines Charakters |
| Kristall-Fähigkeit | Aktive Fähigkeit aus einem Essenzkristall |
| Resonanz | Zusatzbonus für bestimmte Kombinationen im Kristall-Satz |
| Verschmelzen | 2 passende Essenzkristalle zu 1 stärkeren machen |
| Schleifen | Einen Essenzkristall mit Rohkristallen verstärken |
| Lagerkristall | Ablage für nicht eingesetzte Essenzkristalle. Früher „Kristallkasten“ (umbenannt am 22.12.2026). Im Code weiter `kasten`. |
| Rissherz | Leuchtender Kern einer Riss-Ebene. Wer es berührt, wenn seine Kammer frei ist, schließt den Riss. |
| Übungsriss | Kleiner Riss auf dem Marktplatz nach dem Tutorial, jedes Mal neu erzeugt (nur bis M3) |
| Kammer | Raum einer Riss-Ebene. Gänge verbinden die Kammern. |
| Ausweichen | Kurzer Satz in eine Richtung. Während des Satzes trifft kein Angriff. |
| Zielhilfe | Waffe und Kristalle drehen die Figur zum nächsten Wesen |
| Ankündigung | Rote oder violette Fläche am Boden vor einem starken Angriff |
| Pixelschrift | Eigene Schrift des Spiels aus Pixeln, 7 Pixel hoch. Der Build macht daraus auch eine Webschrift für die Fenster (`tools/schrift.mjs`). |
| Erfolg | Meilenstein im Spiel, zum Beispiel „Kapitel 1 abgeschlossen“. Gilt für das ganze Spiel, nicht pro Charakter. Die TrueGames-App zeigt ihn. |
| Händlerware | Kleidung, die es nur am Marktstand gibt. Sie ändert nur das Aussehen. |
| Sicherung | Datei mit allen Charakteren und dem Fortschritt. Laden ersetzt den ganzen Stand auf dem Gerät. |
| Pausenfenster | Fenster über dem angehaltenen Riss mit „Weiter“ und „Einstellungen“ |
| Laufender Abstieg | Gesicherter Stand eines Abstiegs, der nach dem Neuladen weitergeht. Im Code `world.lauf`. |
| Pixel-Fenster | HTML-Fenster mit Rahmen, Knöpfen und Schrift als Pixelgrafik. Ein Schriftpixel ist immer eine ganze Zahl von Gerätepixeln. |
| Diagnose | Einstellung für Testspiele. Das Spiel protokolliert dann nach dem gemeinsamen Baustein aus truegames-core und sendet an den eigenen Worker. |
| Lauf-ID | 10 Zeichen, neu bei jedem Einschalten der Diagnose. Sie findet die Einträge eines Laufs. |
| Material | Rohstoff für Ausrüstung aus zerschlagenen Wesen |
| Gepäck | Ablage des Charakters für Ausrüstung, die er nicht trägt |
| Schliff | Stufe 0 bis 5 eines Essenzkristalls. Jede Stufe gibt +10 % Schaden der Fähigkeit. |
| Talentpunkt | Punkt für 1 Talent. Jedes Level ab 2 gibt 1 Talentpunkt. |
| Abstieg | Ein Gang in einen Riss, vom Betreten bis zur Rückkehr |
| Ebene | Eine Karte in einem Riss. Tiefere Ebenen sind gefährlicher. |
| Riss-Anker | Ausgang am Ende einer Ebene zurück in die Stadt |
| Rastpunkt | Ruhiger Ort alle 5 Ebenen, später direkt erreichbar |
| Ausgangsraum | Raum einer Ebene mit den Toren. Ist er leer, öffnen sich die Tore. Im Waldriss ist es eine Lichtung. |
| Lichtung | Offene runde Fläche im Waldriss. Pfade verbinden die Lichtungen. |
| Rudel | Gruppe von Wesen im Waldriss, die gemeinsam angreift, sobald eines die Person bemerkt |
| Streuner | Wesen im Waldriss, das allein umherwandert |
| Lauerer | Wesen im Waldriss, das wie eine Pflanze aussieht und erst aus der Nähe angreift |
| Szene | Story-Abschnitt mit Sprechern. Die Stadt zeigt ihn einmal, sobald seine Bedingung erfüllt ist. |
| Testfassung | Build mit Testcharakter für den Waldriss. Nur zum Testen, nie veröffentlicht. |
| Truhe | Ablage für Gegenstände, Kristalle und Seelenanker, je eine pro Modus |
| Riss-Boss | Fest vorgegebenes starkes Wesen vor einem Rastpunkt |
| Seelenangriff | Violetter Angriff, der zusätzlich Seelenkraft nimmt |
| Tutorial-Riss | Riss auf dem Marktplatz im Prolog |
| Gildenriss | Verwalteter Riss unter der Stadt, Standard-Dungeon |
| Waldriss | Wald vor der Stadt, der zum Riss geworden ist |
| Bestiarium | Verzeichnis der bekannten Bausteine und Wesen im Archiv |
| Startwert | Zahl, aus der der Zufallsgenerator alles Weitere erzeugt |
| Tick | Ein Schritt der Simulation, 1/30 s |
| Befehl | Eingabe als Datensatz an die Simulation, mit Tick-Nummer |
| Simulation | Reiner, deterministischer Spielkern ohne Darstellung |
| Prüfsumme | Hash über den Zustand der Simulation |
| Festkomma | Zahlen als Ganzzahl mit festem Teiler, hier 256 |
| Tagesriss | Abstieg mit festem Startwert für alle (ab M5) |
| Anderwelt | Die andere Dimension hinter den Rissen (Entwurf M5, `m5.md`) |
| Graufenn | Moor nördlich der Hollerfelder mit dem Weiler Fennhaus. Offen nach dem Ende von Kapitel 2 |
| Steg | Begehbarer Weg aus Brettern über Moorwasser |
| Moosbeere | Pflanze im Graufenn. Am Rissherz gegessen gibt sie etwas Seelenkraft. 5 Moosbeeren geben das Moor-Rezept für stärkeren Hollertee |
| Moorriss | Dritter Riss, im Graufenn. Inseln und Stege, Stufe 40 bis 65 |
| Abtauchen | Verhalten im Moorriss: Ein Wesen verschwindet im Wasser und taucht nahe beim Charakter wieder auf |
| Grund | Ort, an dem alle Risse enden. Finale der Story mit 5 festen Ebenen |
| Altfenn | Dorf im Moor, vor 200 Jahren in einem Riss verschwunden. Seine Seelen leben im Moorriss |
| Fährmann | Story-Wesen auf Ebene 15 des Moorrisses. Bringt Seelen in den Grund |
| Seelenstufe | Level aus der gesamten Seelenkraft, ohne Obergrenze. Regelt die Bannchance |
| Bannchance | Chance in Prozent, dass ein Bannversuch gelingt |
| Güte | Grad eines Bannkristalls. Eine höhere Güte erhöht die Bannchance |
| Einsatz | Seelenkraft, die jeder Bannversuch kostet. Halten erhöht Einsatz und Bannchance |
| Kraftbalken | Balken beim Halten von „Bannen“. Er bestimmt den Einsatz |
| Vertrauen | Wie eine Person zum Charakter steht, −3 bis +3 |
| Ruf | Summe des Vertrauens aller Personen. Ändert Preise im Laden |
| Nebelweber | Klasse mit Stab. Nebelkugeln auf kurze Distanz, Kristalle laden schneller |
| Klingenläufer | Klasse mit Doppelklingen. Sehr schnell, Serie aus 3 Treffern |
| Nebelkugel | Langsames Geschoss aus dem Stab des Nebelwebers |
| Serie | Treffer des Klingenläufers in Folge. Der 3. Treffer trifft doppelt |
| Sammlerin | Endgegnerin im Grund. Sie wird aufgelöst, nicht gebannt |
| Begleiterin | Figur, die im Riss mitgeht und hilft (Kaja im Grund) |
| Echo | Abbild eines früheren Story-Wesens, das die Sammlerin ruft |
| Tiefer Grund | Riss ohne Ende nach dem Finale. Die Stufe steigt mit jeder Ebene |
| Fund | Gegenstand auf einer Karte, den man durch Ansprechen aufnimmt, zum Beispiel Linns Weidenpfeife |
| Build-Code | Kurzer Text, der Klasse, Talente und Kristalle eines Charakters beschreibt, ohne Name und Aussehen (Entwurf M5) |
| Koop | Gemeinsamer Abstieg mehrerer Personen (ab M6) |

### Englische Begriffe

Die englische Fassung nutzt diese Begriffe. `en.json` muss sie einhalten.

| Deutsch | Englisch |
| --- | --- |
| Seelenriss | Seelenriss (Eigenname) |
| Riss | rift |
| Andere Dimension | the other dimension |
| Riftmancer | Riftmancer |
| Hollerfurt | Hollerfurt |
| Gilde | guild |
| Gildenriss | Guild Rift |
| Waldriss | Forest Rift |
| Tutorial-Riss | Market Rift |
| Seelenwesen, Wesen | soul creature, creature |
| Körperform | form |
| Element | element |
| Glut, Frost, Funke, Moder | Ember, Frost, Spark, Blight |
| Eigenschaft | trait |
| Hülle | husk |
| Stufe (Wesen) | rank |
| Erschöpft | exhausted |
| Bannfenster | binding window |
| Bannen | bind |
| Zerschlagen | shatter |
| Essenz | essence |
| Rohkristall | raw crystal |
| Bannkristall | binding crystal |
| Essenzkristall | essence crystal |
| Kernkristall | core crystal |
| Erinnerungsfetzen | memory shard |
| Kristall-Platz | crystal slot |
| Aktiver Platz | active slot |
| Fassung | setting |
| Schwerpunkt | weighting |
| Resonanz | resonance |
| Veredeln | refine |
| Verschmelzen | fuse |
| Schleifen | polish |
| Auflösen | dissolve |
| Kristallschleiferei | crystal cutter |
| Lagerkristall | storage crystal |
| Material | material |
| Gepäck | pack |
| Schliff | cut |
| Talentpunkt | talent point |
| Seele | soul |
| Leben (Wesen) | health |
| Niederlage | defeat |
| Heilen | mend |
| Raub, Dieb | theft, thief |
| Gefahrenzone | hazard |
| Schädlicher Boden, Giftnebel, Atemnot | burning ground, poison mist, choking gas |
| Seelenkristall | soul crystal |
| Kraftkristall | power crystal |
| Sparsamkeit | thrift |
| Seelenschutz | soul guard |
| Hollertee | elder tea |
| Seelenanker | soul anchor |
| Seelenkraft | soul power |
| Seelensplitter | soul shard |
| Heller | penny |
| Münzschnur | coin string |
| Binden | bind |
| Normaler Modus | normal mode |
| Hardcore-Modus | hardcore mode |
| Gedenktafel | memorial |
| Abstieg | descent |
| Ebene | layer |
| Riss-Anker | rift anchor |
| Rastpunkt | haven |
| Ausgangsraum | exit room |
| Lichtung | clearing |
| Rudel | pack |
| Seelenspiegel | soul mirror |
| Seelennebel | soul mist |
| Hollerkraut | elderherb |
| Lauern | lurk |
| Streuner | roamer |
| Lauerer | lurker |
| Szene | scene |
| Testfassung | test build |
| Truhe | chest |
| Riss-Boss | rift boss |
| Riss-Resistenz | rift resistance |
| Waffenanteil | weapon share |
| Talentbaum, Pfad, Talent | talent tree, path, talent |
| Klingenwacht | Bladeward |
| Splitterschütze | Shardshot |
| Nebelweber | Mistweaver |
| Klingenläufer | Bladerunner |
| Bestiarium | bestiary |
| Seelenangriff | soul strike |
| Erfolg | achievement |
| Trefferpause | hit stop |
| Rückstoß | knockback |
| Titelbild | title screen |
| Tracht (Kennzeichen einer Klasse) | garb |
| Waldrand, Dickicht, Waldherz | forest edge, thicket, forest heart |
