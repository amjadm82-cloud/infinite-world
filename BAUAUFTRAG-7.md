# Infinite World – Bauauftrag 7: Wünsche Ryan & Adam + natürliches Sprechen + bereit für den Store (22.12.2026)

Auf dem Branch `claude/wonderful-goldberg-m3za7d` weiterbauen. Die Bauaufträge 2–6 sind gebaut. Bestehendes nicht neu bauen, nur erweitern.

Grundregeln:
- läuft offline auf iPad, iPhone und Samsung
- Sprachen DE, EN und AR
- keine Waffen, kein Schlagen, niemand wird verletzt
- keine echten Marken, nichts Gruseliges

## A) Fehler zuerst
1. **Polizei spricht nicht mehr:** Sie zeigt nur Zeichen.
   - Die Polizei soll wieder laut sprechen und die gebrochene Regel nennen («Du hast Regel Nummer 3 gebrochen»).
   - Auf «Ihr habt den Falschen» antwortet sie gesprochen. Manchmal glaubt sie es («Lauf nach Hause, bevor die Polizei dich fängt!»), manchmal nicht.
2. **Sterne im All:** Sie geben kein sichtbares Geld und keinen Wunsch. Beheben, mit deutlicher Belohnung und Effekt beim Einsammeln.
3. **Rakete:** Grüner Knopf «Aussteigen». Im All aussteigen, herumlaufen, Dinge ansehen, nicht festsitzen.
4. **Polizei an der Haustür:** Sie steht nach «Tür öffnen» nur da wie Wachleute. Stattdessen soll ein echtes Gespräch mit Ablauf folgen.

## B) Natürliches Sprechen (Rayan und Polizei)
5. **Echtes Live-Gespräch mit Google Gemini Live (Live API), über den bestehenden Cloudflare-Vermittler:**
   - Das Kind spricht, die Antwort kommt sofort und klingt natürlich.
   - Sprachen: Deutsch zuerst, dann Arabisch und Englisch.
6. **Kinderschutz:**
   - Fester Systemtext: «Du bist Rayan, du sprichst mit Kindern von 4–10 Jahren, kurz, freundlich, nichts Gruseliges, nichts für Erwachsene.»
   - Google-Sicherheitsfilter auf die strengste Stufe.
   - Zusätzlich ein eigener Wort- und Themenfilter, bevor etwas beim Kind ankommt.
   - Ein Eltern-Schalter in den Einstellungen.
7. **Kostenstufe:**
   - Zum Testen zuhause die Gratis-Stufe.
   - Für die Veröffentlichung im Store die bezahlte Stufe, weil Google dort keine Kinderdaten zum Training verwendet.
   - Umschaltbar in `config/ki.json`. Der Schlüssel bleibt nur im Worker.
8. **Ohne Internet:** Es gelten wie bisher die festen Sätze, freundlich angesagt.

## C) Wünsche Ryan & Adam
9. **Admin-Knopf:**
   - Roter Knopf «Admin» (Beschriftung DE/EN/AR), **nur** auf den Geräten von Ryan und Adam (/ryan/, /adam/).
   - Knopf drücken, ins Mikrofon sprechen, das Gewünschte erscheint.
10. **Computer im Haus** (nur bei Ryan und Adam):
    - antippen, Mikrofon, Wunsch sagen (z. B. «Ich will eine Rakete»)
    - Jeder Gegenstand kostet 1000. Mit dem Knopf «1000 bezahlen» kauft man, wenn genug Geld da ist.
11. **Rakete auf die Polizeistation:**
    - Nur wenn die Station leer ist. Sie fällt wie Bauklötze zusammen, niemand ist drin, niemand wird verletzt, und sie baut sich später wieder auf.
    - Danach ist der «echte Admin» schwer zu finden.
    - Die Rakete kann man bei Adam kaufen.
12. **Berufe:**
    - Beim Start wählt man aus einer Liste: Polizei, Helfer, Hacker, Autoverkäufer, Pizza-Fahrer.
    - Der Knopf «Beruf wechseln» geht jederzeit.
    - Andere Spieler haben je einen Beruf, Ryan und Adam haben alle gleichzeitig.
13. **Ryan als Hacker:**
    - Er stört die Polizei-Computer (lustig, harmlos), die Polizei sucht den «echten Hacker».
    - In der Polizeistation wird er nicht erkannt.
    - Lohn: grosse Aufgabe 100, kleine 10–15.
14. **Adam als Autoverkäufer:**
    - viele sehr schnelle, edle Autos mit eigenen Fantasie-Namen, keine echten Marken
    - Probefahrt, Auto realistisch ansehen, dann Ja oder Nein
    - Bei Ja kommt das Auto in den Verkauf, und Adam bestimmt den Preis (gute Autos bis 1000).
    - Kauft jemand das Auto, bekommt Adam das Geld.
15. **Häuser von Ryan und Adam:**
    - berühmt, grösser, super edel: Diamanten, edle Teppiche
    - «perfekte» Möbel, zum Beispiel ein Stuhl in Regenbogen-Gold (super selten)
16. **Bauen und Abbauen wie Minecraft direkt in der Stadt, per Knopf:**
    - Boden abbauen
    - Alle Blockarten frei wählbar, unendlich viele Blöcke, Tag und Nacht.
    - Die Blöcke sind grösser und realistischer als bei Minecraft.
    - Ohne Herzen und ohne Monster.
17. **Loch graben:**
    - Fällt jemand hinein, wird die Polizei gerufen und Ryan rennt heim.
    - Die Polizei klopft an seine Tür, dann folgt das Gespräch aus Punkt 4.
18. **Einbruchschutz in der Nacht** (sanft, niemand wird verletzt):
    - Vor dem Schlafen stellt man Fallen auf und drückt den grünen Knopf «Fertig».
    - Nachts versuchen Diebe einzubrechen. Laser schicken sie weg (harmloses Zappen, sie prallen ab), dazu Sicherheitsglas.
    - Wachleute gibt es nur bei Ryan und Adam.
    - Gestohlenes kann man zurückholen.
19. **Tanz-Wettbewerb:**
    - viele coole Tänze, z. B. Sitzen und Drehen oder der Salto-Tanz
    - Teilnahme kostet 100, der Sieger bekommt 1000.
    - Die besten Tänze sind teuer. Bei Ryan und Adam sind alle frei.
    - Es gibt keinen Lese-Wettbewerb.
20. **Shop-Hochhaus** mit 100 Stockwerken, sehr realistisch. Die Lern-Stufen werden kleiner.
21. **Buchstaben:** Jeder eingesammelte Buchstabe gibt +5. Es liegen viel mehr Buchstaben gleichzeitig in der Welt.
22. **«Gesucht»-Plakate:** Ryan kann ein Plakat abreiben. Dann sind alle Plakate für immer weg.
23. **Handy:** Es gibt kein echtes YouTube und kein YouTube Kids. Es bleibt bei «Klick-TV», dort gibt es mehr kindgerechte Videos.

## D) Bereit für App Store und Google Play
24. **Capacitor-App** (wie MynaLingua im Repo `luno`):
    - Bundle-ID `com.medisonia.infiniteworld`
    - Icon und Startbild
    - offline, Querformat für Tablets
25. Den Release-Workflow von `luno` übernehmen (TestFlight und Play «Interner Test»).
26. **Store-Texte DE/EN** mit Datenschutz-Angaben:
    - Mikrofon
    - KI über Google
    - keine Werbung
    - keine Käufe mit echtem Geld
    - Kategorie Kinder 6–8 / 9–11
27. **Datenschutz:**
    - eine Datenschutzseite auf mynalingua.com
    - kein Tracking
    - KI nur mit Eltern-Schalter

## E) Tests
- alle Fehler aus Teil A
- Live-Gespräch: DE und AR, mit und ohne Internet, Filter-Test
- Admin und Computer nur bei /ryan/ und /adam/
- Berufe
- Bauen und Abbauen
- Einbruch nachts
- Tanz-Wettbewerb
- Store-Build lokal

Am Ende melden:
- gebaut / getestet / offen
- was Amjad für den Store tun muss

ENDE DES AUFTRAGS
