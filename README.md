# Infinite World

Eine 3D-Stadt zum Herumlaufen, Autofahren und Einkaufen – für Kinder.
Ohne Waffen, ohne Gewalt, ohne Werbung. Nach dem ersten Laden komplett offline spielbar (PWA).
Sprachen: Deutsch, Englisch, Arabisch (mit Rechts-nach-links).

**Spielen:** https://amjadm82-cloud.github.io/infinite-world/

| Spieler | GitHub Pages | Kurzlink (nach dem Hochladen von `kurzlinks/`) |
|---|---|---|
| Ryan | https://amjadm82-cloud.github.io/infinite-world/ryan/ | mynalingua.com/ryan |
| Adam | https://amjadm82-cloud.github.io/infinite-world/adam/ | mynalingua.com/adam |

## Steuerung
- **Touch (iPad, iPhone, Samsung-Tablet):** Joystick links = laufen / fahren, Knöpfe rechts = Springen/Hupen, Einsteigen/Aussteigen, Hinein/Kaufen. Wischen auf dem Bild dreht die Kamera, zwei Finger zoomen.
- **Mac-Tastatur:** WASD oder Pfeile, Leertaste = springen/hupen, E = Aktion (Hinein, Kaufen, Bank), F = Ein-/Aussteigen, G = GPS, H = Rayan, M = Wunsch, I = Tasche, Esc = Raus. Maus ziehen dreht die Kamera, Mausrad zoomt.

## Was es gibt
- Stadt aus **OpenStreetMap-Daten** (Basler Innenstadt am Rhein): Strassen, Brücken, Rhein, Parks, Bäume, Tram-Schienen, über 1500 Gebäude mit eigenen Fassaden, Tag und Nacht. Quelle: © OpenStreetMap-Mitwirkende (ODbL).
- Erfundener **Sternenplatz** mit Brunnen und den Häusern von Ryan und Adam (Haus → Villa → Schloss). Keine echte Wohnadresse.
- Begehbare Läden: Autohaus, Supermarkt, Kleiderladen, Spielzeugladen, Bäckerei, Möbelhaus, Tierhandlung, Eisdiele, Blumenladen, dazu die Bank und drei Häuser zum Kaufen.
- Autos nur mit Fantasie-Marken (Kometa, Sonnenroller, Zebrano, Rheinpfeil, Mondgleiter, Felsen-Jeep, Blitzflitzer, Sternrenner). Kein Unfallschaden.
- **GPS** mit grosser Karte, Route, grünem Pfeil, Ansagen von Rayan und **Autopilot**.
- **Rayan** (ريان) beantwortet Fragen und zeigt den Weg.
- **Bank** nach Ryans Regeln (`config/bank.json`), Start mit 1 Million, Auszahlung direkt in den Geldbeutel: 16 → 50, 50 → 100, 100 → 1000, 1000 → 1 Million, 1 Million → 2 Millionen, sonst doppelt, nach 1 Minute Spielzeit.
- **Wunsch-Mikrofon:** Ein Wunsch kostet 1000 Spielgeld. Spracherkennung, wo das Gerät sie hat, sonst Bildauswahl. Es gibt nur Dinge aus dem Spiel (`config/wuensche.json`).
- **Zusammen spielen:** Sind Ryan und Adam beide online, sehen sie sich in der Stadt (PeerJS/WebRTC). Ohne Internet spielt jeder allein weiter, ohne Fehlermeldung. In den Einstellungen abschaltbar.
- **Regeln und Polizei** (`config/regeln.json`): kein Tempolimit, Gefängnis 3 Minuten, Flucht jederzeit, leise befreien, Supermarkt mit Kasse. Details: `BAUAUFTRAG-3.md`.
- **Mit der Polizei streiten:** roter Knopf ✕, Film mit Plan 1 (Kamera, Gericht, Harry) oder Plan 2 (Klick-TV, Anger). Texte und Zufall in `config/streit.json`.
- **Spiel-Handy «Sternfon»:** Fotos, Videos, Galerie, Klick-TV.
- **Mini-Karte** oben rechts; Tempo, Sprung und Tag/Nacht in `config/bewegung.json`.
- Jeder Spieler hat seinen eigenen Spielstand auf dem Gerät (localStorage).

## Aufbau
```
index.html, sw.js, manifest.webmanifest   Spiel, Offline-Speicher, App-Daten
src/                                       Spielcode (ES-Module, three.js aus vendor/)
config/                                    spieler.json, bank.json, laeden.json, rayan.json, wuensche.json
data/staedte/basel-innenstadt.json         erzeugte Stadt (aus OSM)
audio/<sprache>/*.mp3                      Rayans Stimme (erzeugt beim Bauen, falls Schlüssel vorhanden)
ryan/, adam/                               Weiterleitungen auf GitHub Pages
kurzlinks/                                 Weiterleitungen für mynalingua.com (noindex)
tools/osm/                                 OSM-Export (Overpass / OSM-API) und Umwandlung
tools/tts/                                 Text-to-Speech für Rayan (Secret GOOGLE_TTS_KEY)
tests/                                     Playwright-Tests (smoke, e2e mit Touch, bauauftrag3)
```

## Neues Quartier / neue Stadt
In `tools/osm/staedte.json` einen Eintrag mit Ausschnitt (`bbox`) und erfundenem Platz ergänzen, dann
```bash
node tools/osm/fetch.mjs <id>
```
```bash
node tools/osm/build-city.mjs <id>
```
Der Workflow erledigt das auch automatisch, wenn die Datei in `data/staedte/` fehlt.

## Drittes Kind
`config/spieler.json` um einen Eintrag ergänzen (`haus`: 2) und `kurzlinks/<name>/index.html` anlegen (Kopie von `ryan`). `…/infinite-world/<name>/` funktioniert dann automatisch.

## Bauauftrag 4 (13.12.2026)
- **Startgeld** in `config/spieler.json`: Ryan und Adam 1 Billion, alle anderen 0 (`startgeldAndere`) – sie verdienen mit Lernen und dem Pizza-Job.
- **Mädchen/Junge** beim Start und in den Einstellungen wählbar; Freunde sehen die richtige Figur.
- **Rennen und Springen**: `config/bewegung.json` (`laufen`, `sprint` nach 1 s Vollgas, `sprungHoehe`); Springen geht auch mitten im Rennen.
- **Grössere Stadt**: Ausschnitt 2,2 km × 2,2 km um Im Langen Loh (`radiusMeter`, `laedenMaxMeter` in `tools/osm/staedte.json`). Die Stadt ist in Kacheln geteilt; was hinter dem Nebel liegt, wird nicht gezeichnet.
- **Lernen wie MynaLingua**: Stufen 0–5 (Laute → kurze Wörter → längere Wörter → kurze Sätze → lange Sätze → Zungenbrecher), erst weiter, wenn die Stufe sitzt (`aufstieg` in `config/lernen-belohnung.json`). Laut «M wie Maus», Silben, Stadt-Themen. Daten: `python3 tools/lernen/bauen.py` (braucht `pip install pyphen` für Silben).
- **Buchstaben-Blöcke** in der Stadt (`src/bloecke.js`): aufheben → Laut + Geld, Wort bauen und sagen → Bonus.
- **Echte Stimmen offline**: `python3 tools/lernen/myna-audio.py <pfad-zu-luno>` übernimmt die MynaLingua-Aufnahmen (Deutsch, Englisch). Der Rest (und Arabisch) kommt von `tools/tts/lernen.mjs`, sobald das Secret `GOOGLE_TTS_KEY` gesetzt ist.

## Bauauftrag 5 (17.12.2026) – `BAUAUFTRAG-5.md`
- **Lernen**: je über 1500 Wörter und je über 300 kurze und 300 lange Sätze (DE/EN/AR; neue Wörter in `tools/lernen/woerter5.txt` und `ar5.txt`, Sätze aus `tools/lernen/saetze5.py`). Neue Aufgaben: Wort-Einführung mit Bild und Ton, Satz-Puzzle, Lückensatz, Gross/Klein. Buchstabieren zählt nur die genau richtige Reihenfolge.
- **Mehr Buchstaben**: 12–20 Blöcke in der Nähe (Hauptwort, 2 Zusatzwörter, Einzelbuchstaben), ABC-Platz auf dem Sternenplatz, Buchstaben-Album im Sternfon (voll = Bonus). Werte in `config/lernen-belohnung.json`.
- **Mehr Menschen**: etwa 80 Fussgänger (Kinder, Ältere, mit Hund), ferne werden nicht gezeichnet; Kundschaft in Läden; Passanten mit «!» stellen Lernaufgaben.
- **Adams Wünsche**: blauer Supersportwagen «Blaukomet» (`geschenkAuto` in `config/spieler.json`), realistische Hunde (7 Rassen), Ryan und Adam sehen sich auch drinnen; Besuch mit Klingeln.

## Tests
```bash
NODE_PATH=$(npm root -g) node tests/e2e.cjs "iPad Pro 11 landscape" /tmp/iw
```
Lizenzen: three.js (MIT), PeerJS (MIT), siehe `vendor/`.
