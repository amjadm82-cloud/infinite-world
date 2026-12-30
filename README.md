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

## Bauauftrag 6 (18.12.2026) – `BAUAUFTRAG-6.md`
- **Rakete und All** (`src/rakete.js`): echte Rakete neben dem Haus (Autohaus oder Wunsch, 1'000'000; Ryan und Adam gratis), Countdown 3-2-1, Feuer und Rauch, Start senkrecht, endloses All mit Sternen, Planeten und Mond. Jeder Stern = ein Gratis-Wunsch. «Landen» bringt einen zum Haus.
- **Buchstaben in der Luft** (`src/luftwort.js`): leuchtende Buchstaben im All und Buchstaben-Ballone über der Stadt (hochspringen). In der richtigen Reihenfolge sammeln, dann das Wort sagen → Geld und Funken. Wörter passend zur Lernstufe.
- **Mehr Realismus**: mehr Hunderassen mit Ohren und Schwanz, verschieden grosse Menschen, Bänke, Blumen, Velos, Briefkästen, Café-Tische, Werbesäulen mit erfundenen Marken, Vögel und Katzen, wärmere Fassaden, hellere Nacht, grössere Läden. «Cool Ryan»-Supersportwagen rot, gold (Ryan) und blau (Adam).
- **Rayan rufen** (`src/rayan6.js`): Wer «Rayan» sagt, bei dem kommt Rayan (kann man in den Einstellungen ausschalten). Bilder nur mit WLAN (sonst: «Sorry, kein WLAN. Für Bilder brauchst du WLAN.»), von Openverse mit `mature=false` und eigener strenger Sperrliste. Eltern schalten Bilder mit einer Rechenfrage aus. «Monster» zeigt ein lustiges grünes Schleim-Monster.
- **Polizei**: Geschichte frei ins Mikrofon erzählen (keine Plan-Knöpfe mehr), der Chef glaubt sie manchmal (`chance.geschichteGlaubt` in `config/streit.json`). «Gesucht»-Plakate klebt ein Polizist sichtbar an; Leute erkennen Ryan erst, wenn sie ein Plakat gesehen haben; in der Polizeistation immer.
- **Schlafen**: nur nachts (1 Sekunde, dann Tag); tagsüber «Es ist noch nicht Nacht».
- **Bau-Modus** (`src/bauwelt.js`, ⋯-Knopf): Blockwelt, Bäume fällen, Werkbank, Schild, Eimer (Wasser, Spass-Lava), Inventar 27 Plätze, 30 Herzen (leer = ein Wunsch weg, kein Sterben). Rotes Portal (Schleim + Wassereimer + Bonbon) → Wunderladen «1000 Wünsche». Regenbogen-Portal (Kern: Spass-Lava + Wasser + Regenbogen; Rahmen: Holz + Spass-Lava + Goldblock + Diamant) → 10 Ziele mit Wasserbällen treffen → unendlich Wünsche.
- Tests: `tests/bauauftrag6.cjs`, `6b`, `6c`, `6d`.

## Bauauftrag 7 (22.12.2026) – `BAUAUFTRAG-7.md`
- **Polizei spricht wieder** (`src/sound.js` `SPRECHEN`): Während das Spiel spricht, macht «Rayan rufen» das Mikrofon kurz zu (auf iPad/iPhone war die Stimme sonst stumm). Die Polizei sagt «Du hast Regel Nummer 3 gebrochen …». Auf «Ihr habt den Falschen» antwortet sie laut: manchmal «Lauf nach Hause, bevor die Polizei dich fängt!», manchmal nicht (`falscherGlaubt` in `config/regeln.json`, Standard 0.6).
- **Sterne im All**: jeder Stern = +1 Wunsch und +100 Münzen, grosse leuchtende Anzeige, mehr Funken. Sterne in der Nähe fliegen zur Rakete.
- **Aussteigen im All**: grüner Knopf «Aussteigen»: Weltraum-Plattform mit Geländer (man kann nicht wegfliegen), Mondsprünge, Fernrohr, Fahne, Satellit und Erde erklären sich; «Einsteigen» und «Landen» gehen immer.
- **Polizei an der Haustür** (`src/tuer.js`): Nach «Tür öffnen» kommt ein echtes Gespräch (Mikrofon, Schreiben oder Knöpfe): ehrlich = Verwarnung; «war ich nicht» = manchmal glaubt sie es, sonst mit auf die Wache.
- **Live-Gespräch mit Rayan** (`src/live.js`, `config/ki.json`, `tools/rayan-vermittler/`): Knopf «Mit Rayan reden» – natürliches Gespräch über Gemini Live, nur über den Vermittler (Schlüssel nie im Spiel). Fester Kinder-Text, strengste Filter, eigener Wortfilter (`src/kifilter.js`) im Vermittler und im Spiel. **Eltern-Schalter** in den Einstellungen (Rechenfrage; Standard aus). `stufe`: `gratis` zum Testen, `bezahlt` für den Store. Ohne Internet: freundlicher Hinweis + feste Sätze.
- Tests: `tests/bauauftrag7a.cjs` (A), `tests/bauauftrag7b.cjs` (B), `node tests/vermittler.mjs` (Vermittler).

## Bauauftrag 8 (23.12.2026) – Ryans Liste mit Nachträgen 1–12 (ohne Bank-Coup)
- Admin: jeder Wunsch wird wahr (breite Erkennung DE/EN/AR, sonst das Nächstpassende), Hacker-Rakete trifft die leere Wache und sie baut sich wieder auf, danach Gesprächszimmer statt Gefängnis.
- Echte Möbel mit Sitzen und Liegen, realistische Polizeiwache mit sprechenden Polizisten, Handy mit Kontakten Adam/Ryan/Polizei (555-POLIZEI), freihändig.
- Tanz per Name, Tanz-Duell (1000 Startgeld, 1 Mio Preis), Liegestütz-Duell mit Gewichten, Mal-Wettbewerb mit Galerie.
- Im All frei schweben mit Jetpack, Boden nur auf dem Mond. Magische Portale (Gold Ryan, Blau Adam, Weiss, Regenbogen), Wolken-Wunsch-Haus.
- Kaufhaus mit Lift und Rolltreppen, Riesenhaus mit Stockwerken und Garage, Streiche mit Blöcken und freundlicher Polizeibesuch.
- Nur Ryan/Adam: Kleider-Atelier (`src/atelier8.js`), Spiele-Macher-Computer (`src/spiele8.js`), Wunsch-Helfer mit Wunschliste für Papa (`src/wunsch8.js`, Einrichtung in `tools/rayan-vermittler/LIESMICH.md`).
- Tests: `tests/bauauftrag8*.cjs`, `tests/wunsch-vermittler.mjs`.

## 24.12.2026 – Fehler (Ryan) und «Lernen im Zentrum» (Papa)
- **Wunsch-Portal / Admin:** Fähigkeiten sind erlaubt (fliegen, fly, super schnell, hoch springen, unsichtbar, riesig/klein, Superkraft). Hörfehler wie «flee gun»/«away» werden als «fliegen» verstanden (3 Erkennungs-Varianten). Nur echte Gefahren werden abgelehnt (Waffen, Gewalt, Gruseliges, Feuer/Explosion gegen Figuren); jede Ablehnung wird geloggt (`ablehnungen8`, Konsole «[Wunsch abgelehnt]»). `src/ba8b.js`, `src/texte8b.js`.
- **Kamera im Haus** (`src/kamera8.js`): nah hinter der Figur, rückt vor Wänden vor, steigt oder dreht seitlich weg statt durch Wände zu gehen. Hacker-Computer: «Hacken»-Knopf erscheint, wenn man vor dem Schreibtisch steht.
- **Buchstaben-Jagd** (`src/lernwelt8.js`): oben immer das aktuelle Wort (MynaLingua-Wortliste, Stufen je Kind). Viele leuchtende, bewegte Buchstaben beim Fahren (auf der Strasse), Laufen, Springen, über den Dächern, beim Fliegen, in Portal-Welten und im All (dort mit Ablenkern). Etwa 40 % sind der nächste richtige Buchstabe. Beim Einsammeln spricht die MynaLingua-Lautaufnahme den Laut («m», nicht «em»); Laut-Gruppen (sch, ei, au …) mit der Gerätestimme. Wort fertig → Kind sagt es laut (freihändig, mehrere Versuche, Hilfe mit Silben); ohne Mikrofon: Wort hören und unter drei antippen. Belohnung: Spielgeld + Stern.
- **Automatisch schwerer:** 5 Stufen (ganz kurz → kurz → Laut-Gruppen → lang → Sätze). 8 von 10 richtig → nächste Stufe, 3 Fehler in den letzten 5 → sanft eine zurück. **Wiederholung** nach 1, 3, 7, 14, 30 Tagen. **Papa-Übersicht** (📊 im Wort-Banner): Stufe, heute gelernte Wörter, Liste aller gelernten Wörter mit nächster Wiederholung.
- **Mundbild:** etwa alle 12 Minuten und nach wiederholt falscher Aussprache. Clips kommen später nach `assets/mundbild/` (siehe dortiges LIESMICH.md); bis dahin animierter Mund + Stimme, das Kind spricht nach.
- Tests: `tests/fehler24.cjs`, `tests/lern24.cjs`.

## Bauauftrag 9 (24.12.2026) – Ryans Wünsche, von Papa freigegeben
Nur auf Ryans und Adams iPad (`istRA`). `src/ba9.js`, `src/ba9b.js`, `src/texte9.js`, Test `tests/bauauftrag9.cjs`.
1. **Aura**: Ryan gold + weiss, Adam blau + weiss (glänzender Schein + Glitzer), Power-Kleidung (glänzende Jacke mit Streifen, weisse Hose), Zauberbrille. Fliegen wie bisher (Portale/Wunsch).
2. **Superkräfte** (Knopf ⚡ rechts): ✨ Super-Licht (goldener Glitzer-Blitz, Leute staunen/lachen), 🧊 Einfrieren (Figur kurz im Eis, taut lachend auf), 🪄 Zauberhände (nur Gegenstände: gebaute Blöcke, Wunsch-Dinge – nie Menschen), ⏪ Welt-Reset.
3. **Zwei Bodyguards** (Ryan gelb + weiss, Adam blau + weiss, glänzend) laufen überall mit; Befehle per Knopf oder Stimme: folgen, tanzen, jubeln, tragen, warten.
4. **Boss der Welt**: Leute in der Nähe tanzen/jubeln auf Befehl, Rakete steuern. Nach dem Hacken: Auswahl mit 3 Knöpfen 🎤 / Nein / Ja – Rakete trifft die LEERE Wache (Polizei beim Eis-Essen).
5. **Polizei klopft**: fragt nach dem Hacker; sagt Ryan «ich weiss nichts», findet die Polizei selbst ein Kamera-Bild und die Wahrheit. Niemand anderes wird beschuldigt.
6. **Rathaus** (gross, dunkel, Goldkante): «Ich bin der Boss» → Wette 100 → Superkraft-Show (Fliegen, Sprung, Super-Licht), Publikum jubelt; nach dem Super-Licht «Okay, okay, du bist der Boss» und 1000 Spielgeld. Kein Gefängnis.
7. **Boden abbauen** direkt in der Welt (⛏️). Bug behoben: «Abbauen» auf leerem Boden tat nichts, jetzt gräbt es. Polizei: «Warum?» – «Nur zum Spass» – Verwarnung; beim zweiten Mal freundliches Necken → schwarzes Haus (Gespräch, kein Seil), Ryan friert den Polizisten ein und geht raus. 🔄 Boden zurücksetzen.
8. **Möbel** im Erdgeschoss verteilt: Küche (Herd, Spüle, Kühlschrank), Wohnzimmer mit Fernseher, Schlafecke mit Raumteiler, Arbeitszimmer, Essbereich – mit Schildern.
9. **Welt-Reset**: Nachricht an alle Mitspieler, 10 s Countdown, Welt zerfällt in Blöcke (Kamera aus der Rakete), Zeit-Reset, Welt baut sich neu auf; alle landen in Ryans Haus. Niemand verliert Geld oder Sachen. Danach überall «Warum hast du das gemacht, Ryan?», Ryans Antwort (Mikrofon) geht an alle. Nur Nachrichten von Ryan/Adam werden angenommen.
10. **Handy-App «Super Ryan»** (schwarzes Icon, weisses R): offline Helfer zum Reden + Geschichte (Boss für einen Tag … «ich feuere alle» … Ryan ist wieder Boss, Glitzer-Blitz, dreht sich und lacht).
11. **Wunsch-Computer**: sichere Wünsche, die das Spiel kann (fliegen, lustiges Monster, Tanzwettbewerb) sofort mit Bildschirm «ca. 10 Sekunden»; grosse Listen «ca. 2 Stunden» und seltsame Wünsche → grüner Knopf «An Papa schicken» (Papa-Seite des Vermittlers, Ja/Nein kommt zurück). Filter neu: Schwert, Pfeil, Fesseln verboten; «lustiges Monster» erlaubt.

## Bauauftrag 10 (24.12.2026, 22:00) – Version 10.0
`src/ba10.js`, `src/ba10b.js`, `src/texte10.js`, `src/version.js`, Test `tests/bauauftrag10.cjs`.
- **Cache/Version**: Versionsnummer sichtbar (Startbildschirm unten rechts, Einstellungen «ℹ️ Version»). Die Seite fragt den Service Worker, welche Version läuft, und vergleicht mit `precache.json` auf dem Server. Läuft eine alte Version: Hinweis «Neue Version wird geladen …», automatisches Neuladen; klappt das nicht in 25 s, wird der Spiel-Cache gelöscht und frisch geladen (Spielstand bleibt). Knopf «🔄 Neueste Version laden» in den Einstellungen.
- **B1 Mikrofon**: Drücken-zum-Sprechen (gedrückt halten = zuhören), Sicherheit der Erkennung, Lautstärke-Schwelle mit Rauschfilter (Android/PC; auf iPad/iPhone nicht, weil Safari Mikrofon-Messung und Spracherkennung nicht gleichzeitig erlaubt), lange/unsichere Sätze → Nachfrage «Hast du … gesagt?» statt Ablehnen; «liegen» → «Hast du fliegen gesagt?». «Dein Wunsch ist mein Befehl!» erst NACH dem erkannten Wunsch. Wolken-Haus hört nicht mehr freihändig alles mit (grosser Knopf).
- **B2** Zauberbrille gold (Ryan), Adam blau. **B3** Stern = 1 Gratis-Wunsch (kein Geld mehr statt Wunsch), auch der Stern beim Lernen. **B4** nur der richtige Buchstabe zählt; Anteil richtiger Buchstaben sinkt pro Stufe (50 % → 26 %), falsche werden gezählt.
- **1** Superkraft-Knopf gross, leuchtend, beschriftet «SUPERKRAFT». **2** 🧭 Reise: Ort ins Mikrofon sagen (Rathaus, Zuhause, Lava-Parkour, Kino, Dorf-Markt, alle GPS-Orte) oder antippen. **3** 🌟 Super-Glanz: Leute drehen sich um und rufen «Wer ist denn das?». **4** 👻 Unsichtbar an/aus (auch für Mitspieler, Aura und Bodyguards verschwinden mit).
- **5 Sprechende Leute**: Passanten (mit Namen/Beruf) und 6 Dorfbewohner (eigene Designs mit Schürzen, Markt-Stand). Knopf «🗣️ Reden», Kind spricht ins Mikrofon (kein Schreiben), Figur antwortet laut, merkt sich Name und Lieblingsdinge. Strenger Filter, persönliche Daten → «Das ist privat», kurze Antworten, 15 Minuten pro Tag (`CFG.ba10.redeMinuten`). Mit Eltern-Freigabe der KI und Internet antwortet die Kinder-KI über den bestehenden Vermittler; sonst offline mit festen, lieben Antworten. «Ich bin der Boss des Universums» → Bürgermeister kommt, Tanz-Duell (3 Runden), Publikum jubelt, Gewinner ist «Boss des Universums».
- **6 Lava-Parkour**: Spiel-Lava (Erdbeer-Pudding), 12 Steine bis oben. Wer reinfällt: 13 s Warte-Box, dann Start. Oben (ohne Fliegen): 1 sicherer Wunsch – 15 min fliegen / schnell / hoch springen, 1000 Spielgeld oder goldene Krone.
- **7 Start**: Eltern geben einmal Name + Alter ein, kurze Eltern-Info (ab ca. 6, keine Waffen, Abbauen, Ryan & Adam Bosse, Chat-Einstellung). Änderbar in den Einstellungen.
- **8 Chat**: Handy-App «💬 Chat». Nur bekannte Kinder: Name + Alter eingeben, Ryans Eltern bestätigen (Elternfrage + grüner Knopf), auf dem anderen Gerät erscheint «Ryan möchte mit dir chatten», dortige Eltern bestätigen. Filter blockiert gemeine/gefährliche Nachrichten und persönliche Daten, Nachrichten von Nicht-Freunden werden ignoriert. Ryan und Adam sind von Anfang an verbunden.
- **9** Polizei klopft freundlich (😊, «Hallo! Kurze Frage …», warme Stimme). **10 Berufe** (Handy-App «💼 Berufe»): YouTuber (8 s Video im Spiel aufnehmen, im Spiel-Kino zeigen, Zuschauer = Spielgeld; keine echte Plattform), Koch, Tierpfleger, Taxifahrer, Architekt. **11 Haus**: war schon da (Bauauftrag 8: gross, Lift, Zimmer mit Türen und Licht; BA9: Möbel verteilt) – Hinweis beim ersten Betreten.

## Version 12.6 (31.12.2026) – Zeitreise, Pinguin, Raupe, echter Flug, `src/ba12j.js`
- Zeitreise: Wahl Dino-Zeit / Ritter-Zeit / Zukunft / Morgen / Mittag / Abend / Nacht / Heute; die 3D-Welt selbst ändert sich sofort (Farben, Himmel, Dinos, Palmen, Vulkan; Burg, Türme, Pferde; fliegende Autos, Neon-Türme). Vorher nur ein Bildfilter, der in der App nicht sichtbar war.
- Neue Kräfte: 🐧 Pinguin (Rutschen mit Schwung, Eis-Spur, Schnee, im Wasser schwimmen), 🐛 Raupe (kriecht, frisst Blöcke/Dinge weg, pflanzt Blumen, wird Schmetterling mit Geschenk, unbegrenzt). Einfrieren jetzt mit 🐻‍❄️.
- Gefängnis: kein automatisches Befreien/Wegteleportieren mehr – nur der Knopf «Befreien».
- «kein WLAN» war falsch: Der Online-Vermittler ist eine alte Version ohne «/azure/text» (404). Jetzt automatisch zweiter Weg (Gemini über den Vermittler) und ehrliche Meldung.
- Glück: viele verschiedene Sachen je nach Lage (Skateboard, Ballon, Schirm, Schatzkiste, Boot, Pony, Seil, Laterne …), nie zweimal gleich nacheinander.
- Flughafen: echter 3D-Flug (Einsteigen, Start, Wolken mit Sternen zum Fangen, Fenster-Blick, Snack, Landung), VIP ca. 12 s; Landung im gewählten Land. Jedes Land hat jetzt eine eigene Welt (vorher Absturz → zurück in Basel). «Amerika» und «Palästina» (auch arabisch) werden erkannt.
- Test: `node tests/v126.cjs "<Gerät>" <Ordner>`.

## Version 12.5 (30.12.2026) – Adam in der Polizeistation, Befreien-Knopf, Höhle hell, Bau-Blöcke, `src/ba12i.js`
- Ursache «Adam steckt fest»: Im hinteren Bereich der Polizeistation galt normales Laufen als «Rennen» (Regel 3) → sofort verhaftet → 3 Minuten in einer kleinen, dunklen Zelle; der 🛟-Knopf schickte im Gefängnis nur zurück in die Zelle.
- Jetzt: beim ersten Mal pro Besuch nur Warnung, Schleichen wird automatisch eingeschaltet, Figur zurück vor den Bereich. Beim 2. Mal wie bisher verhaftet (Gefängnis unverändert).
- Oranger Knopf «Befreien» (Nicht mehr stecken): setzt Sitzen, Film-Sperre, Fenster, Karte, Flug, Doppel-Ich, Einfrieren zurück und an einen freien Platz (drinnen, draussen, Höhle). Im regulären Gefängnis keine Flucht: bleibt in der Zelle, Restzeit wird gesagt. Hängt eine Film-Szene >10 s, erscheint der Knopf auch darüber.
- Beim Laden und beim Betreten: eingeklemmt → automatisch frei (Polizei: vor die Polizei).
- Höhle: heller (Grundlicht, Lichtkristalle, Licht um die Figur), Edelsteine leuchten stärker, 8 Smaragde 💚 zum Einsammeln.
- Bau-Blöcke 🦫 im Kräfte-Rahmen (Bau-Leiste mit Materialien, Setzen/Löschen, gespeichert); Ryan und Adam sehen die Bauten des anderen im Mehrspieler (fest, begehbar).
- Test: `node tests/v125.cjs "<Gerät>" <Ordner>`.

## Version 12.4 (29.12.2026) – Fehler-Meldung Ryan/Adam (Punkte 1–16), `src/ba12h.js`
- (1) Festsitzen: Wer sass und dann in einen anderen Raum kam (z. B. Polizei → Gefängnis), wurde jedes Bild an den alten Sitzplatz zurückgesetzt. Jetzt: Raumwechsel = aufstehen, Stick drücken = aufstehen, rundum eingeklemmt → nach 1,5 s automatisch an den nächsten freien Platz (drinnen und draussen).
- (2)+(14) Kräfte-Rahmen: 23 Tier-Knöpfe am Bildschirmrand, immer sichtbar, Mitte frei, Steuerknöpfe nie verdeckt; auf kleinen Bildschirmen ausklappbare Leiste (🐾). Antippen reagiert beim Loslassen, kein Geister-Klick. 1. Tipp = Ansage, 2. Tipp = aktiv.
- (3) Glück: Leiter an der Hauswand (man klettert drüber), Brücke über Wasser, Schlüssel an der Tür, sonst Trampolin oder Ball. Keine reinen Münzen mehr.
- (4) Zerbröseln: wirkt auf das Ding direkt vorne (grosszügig) oder auf Angetipptes, nie auf Menschen; sonst kleines quadratisches Loch, das zuwächst. Möbel wachsen nach 25 s nach.
- (5)+(16) Doppel-Ich: je mehr Kopien, desto kleiner (Ryan und Kopien); «Zurück zu einem» = normal gross.
- (6) Mikrofon: Anzeige «Ich höre zu …» mit Zwischentext, danach «Verstanden: …»; Sprechpause 2,3 s; tiefere Lautstärke-Schwelle; auf Android/App kein zweiter Mikrofon-Zugriff mehr (Pegelmessung nur am Computer).
- (7) Filter: nur Verletzendes wird abgelehnt – mit ähnlichem harmlosem Vorschlag (Schwert → Zauberstab, Pistole → Seifenblasen-Maschine, Bombe → Feuerwerk). Pfeil, freundliches Gespenst/Monster, Feuerwerk gehen.
- (8) Physik: gemalter Ball lässt sich kicken, gemalte Fahrzeuge fahren los, gemalte Tiere laufen mit.
- (9) Einfrieren (🐧): Fahrzeuge, Tiere, Dinge 8 s einfrieren – nie Menschen oder Mitspieler.
- (10) Helfer-Wesen (🦚): per Mikrofon sagen, welches Wesen (z. B. «roter Drache») – genau das erscheint.
- (11) Was-ich-will (🐷) und Wunsch-Wort (🐒): gesprochener Wunsch erscheint als Ding/Effekt.
- (12) Sprung-Stab (🦘, ausziehbar, eigenes Design) und Schwing-Seil (🐿️, Stern-Jo-Jo mit Regenbogen-Seil) – landet immer auf freiem Boden.
- (13) Sprung-Knopf = normaler Sprung; Fliegen nur mit der Flug-Kraft.
- (15) Höhle: Schätze beim Hinlaufen einsammeln, kein Schatz mehr direkt an Felsen.
- Test: `node tests/v124.cjs "<Gerät>" <Ordner>` (iPad, iPhone, Android).

## Version 12.3 (28.12.2026) – Kamera weiter weg, Mikrofon
- Kamera drinnen ca. 3,5–3,9 m hinter der Figur (wie draussen), Blick schräg von hinten-oben ca. 25–35°; bei Platzmangel zuerst etwas näher (min. 2,2 m), erst dann leicht steiler. Regeln aus 12.1 bleiben (nie in/hinter Wänden, Verdecktes durchsichtig). Abnahme `tests/v121.cjs` grün auf iPad, iPhone, Android (18 Räume).
- Mikrofon: In der App liefert die Spracherkennung das Gesagte erst am Schluss – die Zeitgrenze (7 s) schnitt Ryan ab; jetzt 15 s ohne Sprache / 20 s gesamt, gezählt ab dem echten Start. Nie mehr still: «Ich habe nichts gehört …» bzw. Anzeige, was verstanden wurde.

## Version 12.2 (28.12.2026) – Kräfte-Raster, Hol-Ball, Mal-Stift, neue Kräfte
- **Kräfte-Raster** (`src/ba12g.js`): 20 grosse Vierecke mit Tier-Bild und Kraft-Name (nur Tiernamen DE/EN/AR); 1. Tipp = Stimme sagt die Kraft, Viereck leuchtet; 2. Tipp = Kraft aktiv.
- **Hol-Ball**: Knopf «Werfen» (oder nach oben wischen) → Ball fliegt, springt, rollt → trifft einen Gegenstand (leuchtet) → «Zurückholen» (Knopf oder «Hol!» ins Mikrofon) → Gegenstand fliegt zu dir.
- **Mal-Stift**: Zeichnung wird offline erkannt (DoodleNet/TensorFlow.js in `vendor/`) → echtes 3D-Objekt (Auto, Haus, Hund, Mensch, Zauberstab …); Unbekanntes (z. B. Zahlen) → 3D-Statue; Auswahl «Nein, es ist …». Gefängnis wegzeichnen nur mit Eltern-Schalter (Standard aus).
- **Neue Kräfte** (`src/ba12e.js`): Schutz-Blase, Zweite Chance (Zurückspulen), Natur-Zauber (Wasser/Wind/Blitz, harmlos), Doppel-Ich, Riesen-Kraft, Gold-Mut, Erfinder-Werkstatt (Trampolin, Propeller-Rucksack, Laterne), Kräfte-Pause, Herzens-Blick, Kraft-Geschenk, Wunsch-Wort; Trugbild-Stab mit Wahl «verschwindet» / «festes Trugbild (Windstoss)».
- **Weiter** (`src/ba12d.js`): GPS/Karte im Haus, Flughafen mit jedem Land (Mikrofon/Tippen, «Möchtest du dieses Land?» mit Flagge).
- Test `tests/v122.cjs`.

## Version 12.1 (28.12.2026) – Kamera drinnen + «braune Box»
- **Ursache Kamera:** Hausräume liegen in der 3D-Szene verschoben; die Kamera wurde in Raum-Koordinaten gerechnet, aber ohne diese Verschiebung gesetzt → in Häusern stand sie meterweit daneben (hinter/in Wänden). Zusätzlich rückte sie bei Platzmangel bis in die Figur hinein.
- **Neu (`src/ba12k.js`):** Kamera 1,7–2,8 m hinter/über der Figur (Hochformat 2,85 m), bei Platzmangel seitlich über die Schulter oder höher, nie in/hinter einer Wand; alles zwischen Kamera und Figur (Wände, Möbel, Leute, Fels) wird durchsichtig.
- **Braune Box:** Höhle und Flughafen brauchen jetzt einen ganz freien Platz (weit weg von Figur, Türen, Läden); steckt die Figur trotzdem fest, wird sie automatisch befreit.
- **Abnahme-Test `tests/v121.cjs`:** jedes Gebäude (alle Hausstufen inkl. Palast, Adams Haus, alle Läden, Bank, Polizei, Gefängnis) + Höhle; Raster über den ganzen Raum, Ecken, Eingang, Laufen/Drehen, 8 Richtungen; prüft Abstand, Sichtlinie, ganze Figur im Bild (unter der Knopfleiste), Kamera nie in der Wand, Figurgrösse ≥ draussen; Screenshots Raummitte/Wand/Ecke. Grün auf iPad, iPhone, Android.

## Bauauftrag 12 (26.12.2026) – Version 12.0 (Wünsche Ryan & Adam)
`src/ki.js` (Mikrofon), `src/live.js` + `tools/rayan-vermittler/worker.js` (Filter), `src/ba12.js` (Höhle, Begrüssung), `src/ba12b.js` (Flughafen, Länder, Boss), `src/ba12c.js` (Kräfte), Test `tests/bauauftrag12.cjs`.
- **A Mikrofon**: einmal antippen (kein Halten) → Rayan fragt «Was möchtest du?» → zuhören bis zur Sprechpause (oder nochmals antippen). Kindgerechte Meldung bei fehlender Erlaubnis, ohne Internet, ohne Mikrofon, auf Geräten ohne Spracherkennung.
- **B Diamanten-Höhle** (Stadt, Schild 💎): Fels, Tropfsteine, Laternen, glitzernde Adern, See. Gold und Diamanten hingehen + antippen (oder direkt auf den Schatz tippen) → die Figur greift zu. Diamanten: +6 % schneller/höher/Kräfte länger (max. +80 %), gespeichert.
- **C Kräfte** (Knopf 🌟, eigene Namen, unbegrenzt): Zeit-Sprung (Vergangenheit mit freundlichen Dinos / Zukunft mit fliegenden Autos), Tor-Sprung, Hol-Ball, Glücks-Klee, Zerbrösel-Kraft (nur Blöcke/Gegenstände), Trugbild-Stab, Feuer-Drache (nur Funken), Mal-Stift, Alle-Kräfte-Kraft. Ryan/Adam alles gratis; andere Spieler nur Zeit-Sprung für 500 Münzen. Keine Stopp-Kraft (wartet auf Papas OK).
- **D Flughafen**: normal 100 Münzen mit echter Flugdauer (Kanada 10 Std., China 2 Tage, Ägypten 6 Std.), VIP 1000 Münzen / 1 Minute, für Ryan und Adam gratis. Länder mit Flaggen.
- **E** Erster Start: «Hallo, ich bin Rayan, dein Helfer. Ich bin immer da, wenn du etwas brauchst.» Boss in China gut versteckt (jedes Mal anderswo im Bambus) → ein Wunsch: Rakete, 10'000 Münzen oder Superkraft.
- **Filter-Lücke**: Antworten im Live-Gespräch spielen erst, wenn die Mitschrift des Kindes da ist und den Filter bestanden hat; fehlt sie → «nicht verstanden», nie ungefiltert. Im Vermittler antwortet Rayan nur noch auf geprüfte Mitschriften (Worker neu einspielen).

## Bauauftrag 11 (25.12.2026) – Version 11.0
`src/ba10.js` (Reset), `src/kamera8.js`, `src/ki.js`, `src/live.js`, `src/lernwelt8.js`, `src/wuensche7.js`, `tools/rayan-vermittler/worker.js`, Test `tests/bauauftrag11.cjs`.
- **Version**: «v11.0 · Build» immer klein unten links im Spiel. Installierte App (Xcode/TestFlight): die Dateien stecken in der App und werden nie von selbst neu – ist im Internet eine neuere Version, erscheint ein Hinweis mit Link.
- **1** Mund-Cartoons komplett entfernt (SVG-Mund, Lippen-Animation, Ordner `assets/mundbild`). «Laut hören» zeigt nur den grossen Buchstaben und spielt die Laut-Aufnahme. Ordner `assets/aussprache-videos/` für Papas echte Videos (nur eingetragene werden gezeigt).
- **2** Kamera im Haus: 2,3 m hinter der Figur, Strahlprüfung gegen echte Wände (auch zusammengesetzte), nicht mehr von oben, Kamera-Nahgrenze 5 cm.
- **3** Mikrofon nur auf Knopfdruck: «Rayan rufen» (freihändig, Ursache der «ding ding»-Schleife) entfernt; jedes Zuhören braucht ein Antippen kurz davor; Polizei-Telefon und Polizei-Besuch mit 🎤-Knopf; «nichts gehört» höchstens einmal laut.
- **4** Ballon-Buchstaben in der Stadt mit sichtbar falschen Buchstaben (mehr je Stufe); falsch = kein Geld, zählt nicht.
- **5** Bauen in der Stadt: zwei grosse Knöpfe «➕🧱 Setzen» (grün) und «🗑️ Löschen» (rot) + «✅ Fertig».
- **6** Zeit-Reset: zuerst «Warum?» (Mikrofon oder «Weil es lustig ist»), danach läuft der Reset wirklich (Blöcke, Löcher, Zauber-Sachen weg, alle im Haus).
- **7** Kinder-KI über Azure OpenAI gpt-realtime-mini via Vermittler (`/azure/live`, `/azure/text`), Gemini nur als Test-Option. Einrichtung durch Papa: `tools/rayan-vermittler/LIESMICH.md` (Worker `rayan`, Geheimnis `AZURE_OPENAI_KEY`).

## Tests
```bash
NODE_PATH=$(npm root -g) node tests/e2e.cjs "iPad Pro 11 landscape" /tmp/iw
```
Lizenzen: three.js (MIT), PeerJS (MIT), siehe `vendor/`.

### Bauauftrag 7 – Teil C (Wünsche von Ryan und Adam)
- 🛡️ Roter **Admin**-Knopf (nur /ryan/ und /adam/): sprechen oder tippen → das Ding erscheint sofort.
- 💻 **Computer** im Haus (nur Ryan/Adam): Wunsch sagen → Knopf «🪙 1'000 bezahlen». Bei Adam gibt es die **Bauklotz-Rakete** (5'000).
- 🚀 Bauklotz-Rakete auf die Polizeiwache – nur wenn niemand drin ist. Die Wache fällt wie Bauklötze zusammen und wird nach ein paar Minuten wieder aufgebaut. Solange ist der «echte Admin» schwer zu finden.
- 💼 **Berufe** beim Start: Polizei, Helfer, Hacker, Autoverkäufer, Pizza-Fahrer (⋯ → «Beruf wechseln»). Ryan und Adam haben alle Berufe. Lohn: kleine Aufgaben 10–15, grosse 100.
- 💻 Hacker: stört die Polizei-Computer lustig (Katzen-Musik), die Polizei findet ihn nicht.
- 🚘 Autoverkäufer: 8 edle Fantasie-Autos, anschauen, Probefahrt, Ja/Nein, Preis bis 1000 → Kunden kaufen, das Geld bekommt der Verkäufer.
- 💎 Berühmte, grössere Villen für Ryan und Adam mit Diamanten, Teppich und Regenbogen-Gold-Stuhl. Perfekte Dorf-Möbel in allen Häusern.
- 🧱 Bauen und Graben in der Stadt (⋯ → «Bauen in der Stadt»): unendlich Blöcke, keine Herzen, keine Monster. Fällt jemand in ein Loch → Polizei wird gerufen → nach Hause → Klopfen an der Tür → Gespräch.
- 🔒 Einbruchschutz in der Nacht: Fallen, Laser (Diebe hüpfen weg), Sicherheitsglas, grüner «Fertig»-Knopf. Wächter nur bei Ryan und Adam. Gestohlenes kann man zurückholen.
- 💃 Tanz-Wettbewerb: 100 Eintritt, der Sieger bekommt 1000. Teure beste Tänze, für Ryan und Adam alles gratis.
- 🏢 Shop-Hochhaus mit 100 Stockwerken und Aufzug.
- 🔤 Jeder Buchstabe zeigt sichtbar **+5**, es liegen 24 Buchstaben gleichzeitig herum, die Lernstufen sind kleiner.
- 🧽 Ryan reibt ein «Gesucht»-Plakat ab → alle Plakate sind für immer weg.
- 📺 Klick-TV: 6 neue Kinder-Sendungen (Tiere, Weltall, Basteln, Lach-Clips, Lieder, Natur), kein YouTube.
- Test: `tests/bauauftrag7c.cjs` (iPad + Galaxy grün).

### Bauauftrag 7 – Teil D (App Store und Google Play)
- `app/` = Capacitor-App wie MynaLingua: **com.medisonia.infiniteworld**, Icon und Startbild, offline, Querformat auf Tablets, Mikrofon und Sprachausgabe über das Gerät.
- Store-Modus (nur in der App): Kinder-Profile ohne Ryan/Adam, Gerätesprache, kein Dauer-Mikrofon, Zusammen-Spielen aus (eigener Familien-Raum), KI und Internet-Bilder nur mit Eltern-Schalter, KI-Stufe «bezahlt».
- Workflows: `Android` und `iOS` (Test-Builds), `Release` (1 Knopf → TestFlight + Google Play «Interner Test» + Datenschutz-Seite).
- Store-Texte DE/EN mit Datenschutz-Angaben: `store/store-texte.md`; Anleitung: `store/RELEASE.md`.
- Datenschutz: `site-upload/infinite-world/` (für mynalingua.com/infinite-world/), schon jetzt online unter https://amjadm82-cloud.github.io/infinite-world/datenschutz.html
- Test: `cd app && npm run www`, dann `tests/store-app.cjs` (iPad + Galaxy grün).
