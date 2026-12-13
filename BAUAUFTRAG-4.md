# Infinite World – Bauauftrag 4: Wünsche Ryan + Lernen wie bei MynaLingua (13.12.2026)

Auf dem bestehenden Branch weiterbauen. Bestehendes nicht neu bauen. Die Bauaufträge 2 und 3 sind gebaut. Das Lernen ist schon da: über 1000 Wörter pro Sprache, 6 Stufen, Zungenbrecher. Dieser Auftrag baut darauf auf und baut es nicht neu.

## A) Wünsche von Ryan
1. **Startgeld:** Nur die Spieler Ryan und Adam (Links /ryan/ und /adam/) starten mit 1 Billion (1'000'000'000'000) Spielgeld. Alle anderen Spieler starten mit 0 und verdienen ihr Geld über das Lernen (siehe B). Der Wert steht in `config/spieler.json`.
2. **Fehler bei der Figur:** Wer ein Mädchen wählt, spielt als Mädchen. Wer einen Jungen wählt, spielt als Jungen. Im Mehrspieler sieht auch das andere Kind die richtige Figur.
3. **Grössere Stadt:** Deutlich mehr Fläche zum Entdecken. Das Spiel bleibt flüssig auf dem Tablet und läuft weiter offline.
4. **Laufen und Springen:** Man kann im Rennen springen. Die Figur rennt noch schneller und springt noch höher.

## B) Lernen wie bei MynaLingua: Buchstaben, Wörter, Sätze (Ziel 1000 Wörter)
Das vorhandene Lernen wird so angepasst, dass es genau wie in der App MynaLingua funktioniert (Repo `amjadm82-cloud/luno`). Die Wortlisten und der Lernplan liegen in `lernen-quelle/` dieses Repos. `LERNPLAN` in `words-de.json`/`words-en.json` hat Laute, Silben, «wie»-Wort, Bild und Audio pro Eintrag. Die Kinder lernen dabei, während sie in der Stadt laufen, rennen und fahren.

5. **Buchstaben-Blöcke wie bei Minecraft:**
   - In der Stadt liegen Buchstaben-Blöcke. Man läuft hin und hebt sie auf.
   - Dabei wird der Laut vorgelesen: «M wie Maus».
   - Aus eingesammelten Blöcken baut man ein Wort, zum Beispiel M-A-U-S, und sagt es ins Mikrofon.
   - Für jeden Buchstaben gibt es etwas Geld. Für ein ganzes Wort gibt es mehr.
6. **Stufen, aufbauend wie bei MynaLingua.** Man kommt erst weiter, wenn die Stufe sitzt:
   - Stufe 0: Laute und Buchstaben («M wie Maus»)
   - Stufe 1: kurze Wörter (2–4 Buchstaben, z. B. Ei, Hund, Maus)
   - Stufe 2: längere Wörter (Themen: Familie, Tiere, Essen, Körper, Farben, Spielzeug, Haus, Fahrzeuge, Natur, «Was ich tue»; dazu Stadt-Themen wie Verkehr, Läden, Polizei)
   - Stufe 3: kurze Sätze (3–5 Wörter)
   - Stufe 4: lange Sätze
   - Stufe 5: Zungenbrecher
   - «Fertig» ist man mit **mindestens 1000 Wörtern pro Sprache**. Danach kommen weitere Wörter dazu.
7. **Wörter-Liste ausbauen:**
   - Die vorhandenen MynaLingua-Wörter übernehmen (DE ca. 545, EN ca. 514 plus Stufen-Vorschläge).
   - Fehlende Wörter selbst ergänzen, kindgerecht und nach Themen, bis mindestens 1000 pro Sprache.
   - Arabisch neu: Hocharabisch mit Vokalzeichen, ebenfalls 1000 Wörter, Buchstaben in Anfangs-, Mittel- und Endform.
   - Ablage: `config/lernen-de.json`, `config/lernen-en.json`, `config/lernen-ar.json`
8. **Aussprechen lernen:**
   - Jedes Wort wird zuerst vorgelesen, mit vorher erzeugten Google-TTS-Audios, offline.
   - Das Kind spricht es nach, die Spracherkennung prüft es.
   - Die Prüfung ist grosszügig, Kinderaussprache ist erlaubt.
   - Bei Fehlern hilft Rayan («Hör nochmal: M-a-u-s»), es gibt nie eine Strafe.
   - Silben werden angezeigt, so wie im Lernplan.
9. **Fortschritt pro Kind:**
   - Ein Wort gilt als gelernt, wenn es 3× richtig war.
   - Schwierige Wörter kommen öfter wieder.
   - Oben steht eine Anzeige wie «Stufe 2 – 237 / 1000 Wörter».
   - Der Fortschritt wird lokal gespeichert, für Ryan und Adam getrennt.
10. **Geld nur durch Lernen für alle anderen Spieler:** Wer mit 0 startet, verdient Geld über die Buchstaben-Blöcke, Wörter, Sätze, Zungenbrecher und den Pizza-Job. Die Belohnungen stehen in `config/lernen-belohnung.json`.

## C) Tests
- Startgeld: Ryan und Adam haben 1 Billion, andere Spieler 0.
- Mädchen oder Junge wählen: Es erscheint die richtige Figur, auch beim anderen Kind.
- Ein Buchstaben-Block wird aufgehoben, Laut und Geld kommen.
- Ein Wort aus Blöcken bauen und sagen: Es gibt Bonus.
- Stufe 0 → 1 → 2 aufsteigen, Zähler «x / 1000» stimmt.
- Deutsch, Englisch und Arabisch je einmal durchspielen.
- Im Rennen springen.
- Die grössere Stadt bleibt flüssig, auch offline.

Am Ende melden:
- gebaut / getestet / offen
- Test-Links /ryan/ und /adam/

ENDE DES AUFTRAGS
