# «Infinite World» – Bauauftrag 2 (Gesamt): Ryans Wünsche + Lernen in der Stadt (07.12.2026)

Weiterbauen auf dem Branch `claude/wonderful-goldberg-m3za7d`. **Nichts Bestehendes neu bauen:**
- Stadt aus OSM (Im Langen Loh / Innenstadt)
- Autos bis 180 km/h, Polizei ab 120 km/h, Ampeln
- Bank, GPS, Rayan-KI über den Vermittler
- realistische Figur
- Kurzlinks, Updates über sw.js
Alles muss weiter offline laufen. Nach jedem Teil veröffentlichen.

## 0) Zuerst prüfen
- **Rayan antwortet nicht:** Amjad hatte ein Bild davon. Prüfen, ob es mit gemini-3.5-flash-lite jetzt auf iPad und Samsung geht. Wenn die KI nicht erreichbar ist, antwortet Rayan mit seinen festen Sätzen und sagt das freundlich.

## A) Ryans Wünsche (aus dem Gespräch mit Ryan)
1. **Super realistisch:**
   - so echt wie ein richtiges Stadt-Spiel
   - echte Menschen statt Comic
   - mehr Details an Häusern, Strassen und Licht
   - flüssig auf dem Tablet bleiben
2. **Springen:** Frei laufen und springen, und zwar höher als jetzt. Springen ist keine Regel und wird nie bestraft.
3. **Möbel:** Im eigenen Haus und im Gefängnis stehen schon Möbel. Man muss sie nicht kaufen.
4. **Job Pizza-Fahrer:**
   - Man steigt ins Auto, und das GPS zeigt die Lieferadresse.
   - Man liefert die Pizza ab und bekommt 1000.
   - Danach kommt der nächste Auftrag.
5. **Sicheres Zuhause:** Wer im eigenen Haus ist, kann von der Polizei nie gefangen werden.
6. **Adams Haus:** Ryan kann Adams Haus besuchen und hineingehen, und umgekehrt.
7. **Mehrspieler:** Viele Spieler gleichzeitig, mindestens Ryan und Adam. Über jedem Kopf steht der Name.
8. **Ryans Regeln:** Wer eine Regel bricht, kommt ins Gefängnis. Die Regeln:
   1. Keine Autos stehlen, vor allem keine Polizeiautos.
   2. Niemanden schlagen. Dafür gibt es keine Schlag-Taste, die Regel steht nur in der Regel-Liste.
   3. Nicht in die Polizeistation schleichen.
   4. Keine anderen Gefangenen befreien.
   5. Keine falsche Anzeige bei der Polizei machen, siehe Punkt 10.
   6. Nicht schneller als 120 km/h fahren. Dafür gibt es keinen Geldabzug, sondern Gefängnis.
   - Die Regel-Liste ist im Spiel bei Rayan zu sehen.
9. **Gefängnis:**
   - Man kommt nachts ins Gefängnis, für «ein Jahr». Das sind 5 echte Minuten, mit Countdown.
   - In dieser Zeit ist keine Flucht möglich.
   - Nach 5 Minuten geht die Sonne auf, und man darf frei hinausgehen. Die Polizei fängt einen dann nicht.
   - **Wunsch von Ryan:** Man soll auch an einem schlafenden Polizisten vorbei hinausschleichen können.
     - Wer flieht, wird gesucht: In der Stadt hängen «Gesucht»-Plakate mit dem Gesicht der Figur.
     - Wenn eine Person in der Stadt einen sieht, ruft sie die Polizei.
     - Zuhause ist man sicher.
10. **Geschichte «Falsche Anzeige»** (Ryans Idee, als Abenteuer):
    1. Ryan macht eine falsche Anzeige wegen eines Räubers.
    2. Die Polizei klopft an seine Haustür. Die Türkamera zeigt «Die Polizei ist da».
    3. Wer nicht öffnet, wird von vielen Polizeiautos umstellt.
    4. Ausweg: Adam geht zur Polizei und sagt «Ihr habt die falsche Adresse». Ryan muss Adam dafür 20 Münzen geben.
    5. Die Lüge fliegt auf, und beide kommen ins Gefängnis.
    6. Ausweg aus dem Gefängnis: Dem Polizisten sagen «Ihr habt den Falschen, jemand hat sich als ich verkleidet».
    7. Das GPS zeigt dann die Adresse der zwei Doppelgänger (einer sieht aus wie Ryan, einer wie Adam). Sie wohnen zusammen.
    8. Ryan führt, Adam folgt. Wenn beide die Doppelgänger finden, sind sie **für immer frei**. Wer unterwegs anhält, wird erwischt.
    - Alles kindgerecht: keine Gewalt, keine Waffen, Polizei nur mit Blaulicht und Einsperren.

## B) Lernen in der Stadt

## Ziel
Ryan und Adam sollen in der realistischen Stadt spielen und dabei nebenbei lernen.
- Buchstabieren
- Wörter (Ziel: 1000 Wörter)
- Sätze, später auch schwierige Sätze und Zungenbrecher

Wer richtig buchstabiert oder spricht, verdient Spielgeld. Damit kann man Autos, Häuser, Wünsche usw. kaufen.

Das Lernen gibt es in den Sprachen **Deutsch, Englisch und Arabisch**. Die Sprache stellt man in den Einstellungen ein und kann sie pro Spieler wählen.


### B1) Lerninhalte
- Ausgangsmaterial sind die Wortlisten aus MynaLingua im Ordner `lernen-quelle/` dieses Repos:
  - `words-de.json`, `words-en.json`: kurze/lange Wörter, Buchstaben, Sätze, RG_WORDS mit rund 500 Wörtern
  - `vorschlag-stufen-2-4-*.json`: Stufen 2–4 nach Themen
- Daraus wird `config/lernen-de.json`, `config/lernen-en.json` und neu `config/lernen-ar.json` mit **Stufen**:
  1. Buchstaben (Laut + Name)
  2. kurze Wörter (3–4 Buchstaben)
  3. längere Wörter
  4. einfache Sätze (3–5 Wörter)
  5. lange Sätze
  6. Zungenbrecher
- Ziel sind **1000 Wörter pro Sprache**, nach Themen, die zur Stadt passen:
  - Auto, Verkehr
  - Essen, Supermarkt
  - Tiere, Familie, Haus
  - Kleider, Zahlen, Farben, Berufe
- Fehlende Wörter selbst ergänzen, kindgerecht.
- **Arabisch**:
  - Hocharabisch mit Vokalzeichen (Taschkil), damit man es lesen lernen kann
  - Rechts-nach-links
  - Arabische Buchstaben mit Anfangs-, Mittel- und Endform
  - Zungenbrecher auf Arabisch
- Zungenbrecher pro Sprache: mindestens 20, von leicht bis schwer, mit eigenen Texten, z. B. «Fischers Fritz…»-Art. Keine geschützten Liedtexte.

### B2) Wie man in der Stadt lernt (Geld verdienen)
Lernen ist kein eigenes Menü, sondern **in die Stadt eingebaut**:
- **Läden:** Wer etwas kauft, zum Beispiel ein Auto im Autohaus, buchstabiert oder sagt zuerst ein Wort zum Laden, etwa «Auto», «Rad», «Motor». Richtig gibt es Rabatt oder Bonus-Geld. Falsch ist kein Problem: Rayan hilft und man versucht es nochmal. Man wird nie bestraft.
- **Schilder und Strassen:** Auf Schildern stehen Wörter. Wer stehen bleibt und das Wort vorliest, bekommt Münzen.
- **«Wort-Münzen»:** In der Stadt liegen goldene Münzen. Wer eine einsammelt, bekommt eine kurze Aufgabe: ein Wort hören und buchstabieren (Buchstaben antippen) oder ein Bild sehen und das Wort sagen.
- **Rayan-Aufträge:** Rayan gibt Aufträge wie «Fahr zum Supermarkt und lies dort 5 Wörter». Belohnung gibt es nach der Stufe.
- **Zungenbrecher-Bühne:** Ein Platz in der Stadt mit Bühne. Dort sagt man Zungenbrecher. Je schwerer der Zungenbrecher, desto mehr Geld.
- **Pizza-Job mit Lernen:** Bei der Lieferung liest man den Strassennamen bzw. das Wort an der Tür vor. Dann gibt es den Bonus.
- **Belohnung pro Stufe:**
  - Buchstabe 5
  - kurzes Wort 10
  - langes Wort 20
  - Satz 50
  - langer Satz 100
  - Zungenbrecher 200
  - Alle Werte in `config/lernen-belohnung.json`, damit Amjad sie ändern kann.
- **Fortschritt:** Pro Spieler wird gespeichert, welche Wörter er kann. Ein Wort gilt als gelernt, wenn es 3× richtig war. Schwierige Wörter kommen öfter wieder (Wiederholung).
- **Anzeige:** Oben eine kleine Leiste «Wörter: 237 / 1000» und die Stufe.

### B3) Sprechen und Buchstabieren
- **Vorlesen:** Die Wörter werden mit den gleichen vorher erzeugten Google-TTS-Audios vorgelesen wie bei Rayan (Secret `GOOGLE_TTS_KEY`). Im Spiel braucht es kein Internet.
- **Sprechen:**
  - Spracherkennung auf dem Gerät (Web Speech API) mit der Sprache de-CH/de-DE, en-GB oder ar.
  - Ein Wort gilt als richtig, wenn es genau stimmt oder sehr ähnlich ist (unscharf vergleichen, Kinderaussprache erlauben).
  - Wenn das Mikrofon nicht geht: Ersatz-Aufgabe mit Antippen.
- **Buchstabieren:**
  - Grosse Buchstaben-Kacheln zum Antippen, in der richtigen Tastatur pro Sprache.
  - Arabisch mit arabischer Buchstabenreihe.
- **Nur auf Englisch spielen:** Sätze und Wörter werden in UK-Englisch vorgelesen und geschrieben (en-GB).

### B4) Kindgerecht
- Keine Werbung und kein echtes Geld.
- Keine Strafe bei Fehlern, sondern Lob und Hilfe.
- Die Aufgaben sind kurz, höchstens 30 Sekunden.
- Es kommt nicht ständig eine Aufgabe: Man kann auch einfach frei fahren.

## C) Test und Abgabe
- Auf iPad und Samsung-Tablet testen:
  - Münze einsammeln, Wort buchstabieren, Geld kommt dazu
  - Zungenbrecher auf Deutsch, Englisch und Arabisch
  - Pizza-Job
  - Gefängnis 5 Minuten
  - Flucht mit Plakaten
  - Geschichte «Falsche Anzeige» bis «für immer frei»
  - Zwei Spieler mit Namen über dem Kopf
- Offline-Test im Flugmodus.
- Reihenfolge: 0 → A4/A5/A8/A9 → B (Lernen) → A10 → A1 (Realismus laufend). Am Ende melden:
  - was gebaut ist
  - die Test-Links /ryan/ und /adam/
  - eine kurze Liste «gebaut / getestet / offen»

ENDE DES AUFTRAGS
