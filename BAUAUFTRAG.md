# «Infinite World» – Bauauftrag 1 (Idee von Ryan, 06.12.2026)

## Ziel
Ein eigenes Spiel (nicht Teil von MynaLingua): eine grosse, möglichst realistische 3D-Stadt zum Herumfahren und Einkaufen, für Kinder.
OHNE Waffen, ohne Blut, ohne Kämpfen/Boxen, OHNE Werbung, OHNE Internet (alleine komplett offline spielbar).
Sprachen: Deutsch, Englisch, Arabisch (inkl. Rechts-nach-links).

## Technik
- Dieses Repo `amjadm82-cloud/infinite-world` (öffentlich). Im Repo `luno` nichts ändern.
- Web-Spiel mit three.js (oder Babylon.js) als PWA mit Service Worker: Nach dem ersten Laden ist es komplett offline spielbar.
- Veröffentlichung über GitHub Pages (Workflow in diesem Repo).
- Flüssig auf iPad, iPhone und Samsung-Tablet (Touch: Joystick links, Knöpfe rechts), auch am Mac mit Tastatur.
- Später als App (Capacitor) möglich, jetzt nur Web.

## 0) Zwei Spieler: Ryan und Adam – ganz einfache Links (wichtig)
- Es gibt immer zwei feste Spieler: **Ryan** und **Adam**. Kein Login, keine Auswahl nötig.
- Kurzlinks, die man leicht von Hand tippen kann:
  - **mynalingua.com/ryan** → startet als Ryan
  - **mynalingua.com/adam** → startet als Adam
  - Umsetzung: In diesem Repo den Ordner `kurzlinks/` mit `ryan/index.html` und `adam/index.html` anlegen: kleine Weiterleitungsseiten mit `noindex`, die auf die GitHub-Pages-Adresse dieses Spiels mit `?p=ryan` bzw. `?p=adam` weiterleiten. Amjad lädt sie danach auf mynalingua.com hoch.
  - Bis dahin sollen auch die GitHub-Pages-Adressen funktionieren: `…/infinite-world/ryan/` und `…/infinite-world/adam/`.
  - Später kommt ein drittes Kind dazu: dafür nur einen weiteren Namen in `config/spieler.json` und einen weiteren Kurzlink ergänzen.
- Jeder Spieler hat seinen eigenen Spielstand (Geld, Autos, Haus/Schloss) auf seinem Gerät.
- Sind beide Geräte im selben WLAN online, sehen sich Ryan und Adam in derselben Stadt (Mehrspieler wie bei MynaLingua, z. B. PeerJS). Ohne Internet spielt jeder allein weiter. Kein Fehler, keine Wartemeldung.

## 1) Stadt (3D, so realistisch wie möglich)
- Eigene grosse Stadt: Strassen, Kreuzungen, Bäume, Parks, Tag/Nacht. Realistische Texturen und Licht, aber flüssig.
- Grundlage sind **OpenStreetMap-Daten** (Entscheid Amjad: gratis, keine laufenden Kosten, offline). Strassen, Häuser und Parks werden beim Bauen einmalig aus OSM erzeugt (z. B. über einen Overpass-Export) und als Dateien ins Spiel gelegt. Im Spiel selbst gibt es keinen Kartenabruf.
- Erste Stadt: ein Ausschnitt der Basler Innenstadt am Rhein. Das eigene Haus/Schloss steht an einem erfundenen Platz. Keine echte Wohnadresse der Familie verwenden, denn das Repo ist öffentlich. Die Gebäude werden aus den OSM-Umrissen in 3D gebaut und bekommen eigene, schöne Fassaden. Eine Erweiterung auf weitere Quartiere vorbereiten.
- Im Spiel die Quelle «© OpenStreetMap-Mitwirkende» nennen (ODbL).
- KEINE Google-Earth-/Google-3D-Daten und keine kostenpflichtigen Karten-Dienste: Die brauchen Internet und haben strenge Lizenzregeln.
- Viele begehbare Läden (nicht nur Menüs): Supermarkt, Autohaus, Kleiderladen, Spielzeugladen, Bäckerei, Möbelhaus, Tierhandlung u. a.
- Dazu eine Bank und mehrere Häuser. Das eigene Haus kann ein Schloss werden.

## 2) Figur und Auto
- Die Figur läuft, springt und steigt ins Auto.
- Auto fahren: realistisch, aber kinderleicht. Kein Unfallschaden, keine Gewalt.
- Autos im Autohaus kaufen. Nur eigene Fantasie-Marken, KEINE echten Marken oder Logos.

## 3) GPS-Karte
- Knopf «GPS»: Eine grosse Karte der Stadt öffnet sich.
- Auf einen Laden tippen (z. B. Autohaus) → Die Route wird angezeigt, mit Pfeil auf der Strasse und Ansage von Rayan.
- Optional «Autopilot»: Das Auto fährt selbst hin.

## 4) Helfer «Rayan» (ريان)
- Freundlicher Helfer mit Stimme. Er spricht Deutsch, Englisch und Arabisch (Sprachwahl in den Einstellungen).
- Alle Sätze werden VORHER als Audiodateien mit Google Text-to-Speech erzeugt (Secret `GOOGLE_TTS_KEY`, gleicher Schlüssel wie im Repo `luno`; falls er fehlt, Amjad melden) und ins Spiel gelegt. Kein Internet im Spiel nötig.
- Rayan gibt feste Antworten und erklärt, wie man etwas macht, z. B. «Wie komme ich zur Bank?», «Wie kaufe ich ein Auto?», «Wo ist mein Haus?». Er zeigt auch den Weg.
- Der Name «Google» und Ähnliches darf nirgends als Name im Spiel vorkommen.

## 5) Geld und Bank (Ryans Regeln)
- Spielgeld als Spielwährung, kein echtes Geld.
- Bank mit grossen Knöpfen «Einzahlen» / «Abholen» und einem Zahlenfeld zum Eintippen. Der «Raus»-Knopf ist immer sichtbar.
- Stufen: 16 → 50, 50 → 100, 100 → 1000, 1000 → 1 Million, 1 Million → 2 Millionen. Andere Beträge: doppelt.
- Wartezeit: 1 Minute Spielzeit.
- Alle Werte in `config/bank.json`.
- Bei zu wenig Geld: «Du hast nicht genug Geld. Du hast X.» Es wird nichts abgezogen.

## 6) Wunsch-Mikrofon
- Mikrofon-Knopf: Das Kind sagt einen Wunsch, z. B. «Ich will ein rotes Auto». Ein Wunsch kostet 1000 Spielgeld.
- Spracherkennung auf dem Gerät (Web Speech API, wo verfügbar). Ohne Mikrofon: Wunsch aus einer Bildauswahl.
- Nur Dinge aus dem Spiel (Autos, Häuser, Kleider, Tiere …), nichts Unpassendes.

## 7) Speichern
- Den Spielstand pro Spieler (Ryan / Adam) lokal auf dem Gerät speichern. Kein Konto, kein Internet nötig.

## 8) Tests und Abgabe
- Offline-Test: Seite laden, Flugmodus an → Das Spiel läuft weiter.
- Touch-Test iPad und Tablet:
  - laufen, fahren
  - GPS-Route
  - Bank: 16 → 50 und zu wenig Geld
  - Wunsch 1000
  - aus jedem Gebäude wieder raus
- Zwei Spieler: `/ryan` und `/adam` auf zwei Geräten → beide sehen sich, wenn online. Offline spielt jeder allein.
- Keine Waffen, keine Gewalt, keine Werbung, keine externen Anfragen beim Spielen allein (Netzwerk-Log prüfen).
- Am Ende melden:
  - die beiden Kurzlinks
  - die GitHub-Pages-Adresse
  - eine kurze Liste «gebaut / getestet / offen»

ENDE DES AUFTRAGS
