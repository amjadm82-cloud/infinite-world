# «Infinite World» – Bauauftrag 2: Lernen in der Stadt (07.12.2026)

## Ziel
Ryan und Adam sollen in der realistischen Stadt spielen und dabei nebenbei lernen.
- Buchstabieren
- Wörter (Ziel: 1000 Wörter)
- Sätze, später auch schwierige Sätze und Zungenbrecher

Wer richtig buchstabiert oder spricht, verdient Spielgeld. Damit kann man Autos, Häuser, Wünsche usw. kaufen.

Das Lernen gibt es in den Sprachen **Deutsch, Englisch und Arabisch**. Die Sprache stellt man in den Einstellungen ein und kann sie pro Spieler wählen.

Alles bisher Gebaute bleibt so, wie es ist:
- Stadt, Autos (bis 180 km/h)
- Polizei, Bank, Rayan, GPS
- Kurzlinks /ryan/ und /adam/

## 1) Lerninhalte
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

## 2) Wie man in der Stadt lernt (Geld verdienen)
Lernen ist kein eigenes Menü, sondern **in die Stadt eingebaut**:
- **Läden:** Wer etwas kauft, zum Beispiel ein Auto im Autohaus, buchstabiert oder sagt zuerst ein Wort zum Laden, etwa «Auto», «Rad», «Motor». Richtig gibt es Rabatt oder Bonus-Geld. Falsch ist kein Problem: Rayan hilft und man versucht es nochmal. Man wird nie bestraft.
- **Schilder und Strassen:** Auf Schildern stehen Wörter. Wer stehen bleibt und das Wort vorliest, bekommt Münzen.
- **«Wort-Münzen»:** In der Stadt liegen goldene Münzen. Wer eine einsammelt, bekommt eine kurze Aufgabe: ein Wort hören und buchstabieren (Buchstaben antippen) oder ein Bild sehen und das Wort sagen.
- **Rayan-Aufträge:** Rayan gibt Aufträge wie «Fahr zum Supermarkt und lies dort 5 Wörter». Belohnung gibt es nach der Stufe.
- **Zungenbrecher-Bühne:** Ein Platz in der Stadt mit Bühne. Dort sagt man Zungenbrecher. Je schwerer der Zungenbrecher, desto mehr Geld.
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

## 3) Sprechen und Buchstabieren
- **Vorlesen:** Die Wörter werden mit den gleichen vorher erzeugten Google-TTS-Audios vorgelesen wie bei Rayan (Secret `GOOGLE_TTS_KEY`). Im Spiel braucht es kein Internet.
- **Sprechen:**
  - Spracherkennung auf dem Gerät (Web Speech API) mit der Sprache de-CH/de-DE, en-GB oder ar.
  - Ein Wort gilt als richtig, wenn es genau stimmt oder sehr ähnlich ist (unscharf vergleichen, Kinderaussprache erlauben).
  - Wenn das Mikrofon nicht geht: Ersatz-Aufgabe mit Antippen.
- **Buchstabieren:**
  - Grosse Buchstaben-Kacheln zum Antippen, in der richtigen Tastatur pro Sprache.
  - Arabisch mit arabischer Buchstabenreihe.
- **Nur auf Englisch spielen:** Sätze und Wörter werden in UK-Englisch vorgelesen und geschrieben (en-GB).

## 4) Kindgerecht
- Keine Werbung und kein echtes Geld.
- Keine Strafe bei Fehlern, sondern Lob und Hilfe.
- Die Aufgaben sind kurz, höchstens 30 Sekunden.
- Es kommt nicht ständig eine Aufgabe: Man kann auch einfach frei fahren.

## 5) Test und Abgabe
- Auf iPad und Samsung-Tablet testen:
  - Münze einsammeln, Wort buchstabieren, Geld kommt dazu
  - Zungenbrecher auf Deutsch, Englisch und Arabisch
- Offline-Test im Flugmodus.
- Am Ende melden:
  - was gebaut ist
  - die Test-Links /ryan/ und /adam/
  - eine kurze Liste «gebaut / getestet / offen»

ENDE DES AUFTRAGS
