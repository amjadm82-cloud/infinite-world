# «Infinite World» – Bauauftrag 3: Wünsche von Ryan und Adam (09.12.2026)

Weitergebaut auf dem Branch `claude/wonderful-goldberg-m3za7d`. Bestehendes nicht neu gebaut. Alles läuft weiter offline.
Test: `tests/bauauftrag3.cjs` (iPad DE, iPhone EN, iPad hoch AR). Einstellungen: `config/bewegung.json`, `config/regeln.json`, `config/streit.json`, `config/bank.json`.

## A) Aussehen und Tempo
- Backstein-Häuser (3 Varianten), Läden mit Schrift (Café, Bäckerei, Mode …), Schaufenster mit Ware, Tür und Markise. Schrift nicht mehr spiegelverkehrt.
- Mehr Fussgänger auf dem Trottoir. Figur mit Lederjacke. Glänzender Autolack.
- Mini-Karte oben rechts, dreht mit der Kamera. Antippen öffnet das GPS.
- Keine Waffen, kein Schlag-Knopf, keine echten Marken.
- Autos bis 260 km/h, stärker beschleunigt. Laufen 10 m/s, Sprung 5 m (drinnen 1,6 m).
- Tag/Nacht wechselt alle 2 Minuten. Die Nacht ist heller, es bleibt immer etwas Licht.

## B) Polizei und Regeln (ersetzen die Regeln aus Bauauftrag 2)
1. Kein Tempolimit. Schnell fahren holt nie die Polizei. Rote Ampel bleibt wie bisher.
2. Gefängnis 3 Minuten. Flucht jederzeit über den Zellen-Knopf.
3. Polizeistation: Knopf «Leise». Leise schleichen und einen Gefangenen befreien ist erlaubt. Rennen oder Springen neben dem wachen Polizisten erschreckt ihn und bringt Gefängnis.
4. Supermarkt: Ware kommt in den Korb. Bezahlt wird an der Kasse. Wer ohne Bezahlen hinausgeht, kommt ins Gefängnis.
5. Kein Schlagen, kein Schlag-Knopf.
6. «Ihr habt den Falschen!» befreit sicher, als Knopf, mit dem Mikrofon oder als Text. Auch der Partner kann es sagen (Netz-Nachricht `befreit`), auch am Schalter.

## C) Mit der Polizei streiten (Ryans Geschichte)
- Roter Knopf ✕ «Mit der Polizei streiten» im Gefängnis oder wenn die Polizei kommt.
- Raum beim Chef. Das Kind spricht mit dem Mikrofon oder schreibt, und der Chef antwortet laut (KI, ohne Internet feste Sätze).
- Plan 1 «Sicherheitskamera»: Ich war's nicht → Kamera → Gericht (Hammer, «Ruhe!», grün = frei, rot = verloren) → Chef Harry.
- Plan 2 «Nachrichten-Video» in Klick-TV (eigene App, kein YouTube): Diebstahl, Mülleimer, Dusche, Supermarkt-Geld nachts → Harry fragt Managerin Anger → der Polizist muss ins Gefängnis.
- Das Spiel spricht alle Rollen, auch Ryans. Das Kind schaut nur zu. Der Ausgang ist zufällig (`config/streit.json`). Mit «⏩ Weiter» läuft der Film schneller.
- Bei Sieg: frei, Schutzzeit, +200 Münzen.
- Spiel-Handy «Sternfon»: Kamera, Video, Galerie, Klick-TV, GPS, Streiten.

## D) Geld
- Start mit 1 Million Spielgeld (alte Spielstände bekommen die Million einmal dazu).
- Bank: Die Auszahlung kommt sicher in den Geldbeutel. Sie zählt nach Spielzeit oder echter Zeit, je nachdem, was zuerst kommt.
- Geld verdienen mit Lernen bleibt.

## E) Offen – Entscheid Amjad
- Bankraub (nur schleichen, ohne Waffen) oder weglassen?
- Gefälschte KI-Beweise in Ryans Geschichte als Spass erlaubt?
