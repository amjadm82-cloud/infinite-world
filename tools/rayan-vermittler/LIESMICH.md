# Rayan-Vermittler (Cloudflare Worker)

Damit Rayan frei antworten kann, ohne dass der KI-Schlüssel in der öffentlichen Webseite steht.
Der Schlüssel liegt nur bei Cloudflare als geheime Variable `GEMINI_KEY`.

1. Kostenloses Konto auf https://dash.cloudflare.com anlegen.
2. **Workers & Pages → Erstellen → Worker → «Hello World»** – Name `rayan` → **Bereitstellen**.
3. **Code bearbeiten** → alles löschen → Inhalt von `worker.js` einfügen → **Bereitstellen**.
4. **Einstellungen → Variablen und Geheimnisse → Hinzufügen**: Typ **Geheimnis**, Name `GEMINI_KEY`, Wert = KI-Schlüssel → Speichern.
5. Adresse des Workers (z. B. `https://rayan.<name>.workers.dev`) in `config/rayan.json` bei `ki.vermittler` eintragen.

## Bauauftrag 7: Live-Gespräch, Filter, Gratis/Bezahlt (neu einspielen!)

Der Vermittler kann jetzt auch das **natürliche Live-Gespräch** (Gemini Live) weiterleiten. Dafür einmal neu einspielen:

1. Cloudflare → Worker `rayan` → **Code bearbeiten** → alles löschen → neuen Inhalt von `worker.js` einfügen → **Bereitstellen**.
2. Nichts sonst ändern: `GEMINI_KEY` bleibt. Die Gratis-Stufe läuft damit sofort (zum Testen zuhause).
3. **Bezahlte Stufe für den Store** (Google nutzt dort die Daten der Kinder nicht zum Trainieren):
   - In Google AI Studio für ein Projekt **Abrechnung (Billing) einschalten** und dort einen neuen Schlüssel erstellen.
   - Cloudflare → Worker → Einstellungen → Variablen und Geheimnisse → **Geheimnis** `GEMINI_KEY_BEZAHLT` = dieser Schlüssel.
   - Im Spiel `config/ki.json` → `"stufe": "bezahlt"` (oder im Worker die normale Variable `STUFE` = `bezahlt`).
4. Optional: Variable `LIVE_STIMME` (Standard `Puck`) und `LIVE_MODELL`.

Was der Vermittler selbst erzwingt (das Spiel kann es nicht ändern):
- Fester Kinder-Text: «Du bist Rayan, du sprichst mit Kindern von 4–10 Jahren, kurz, freundlich, nichts Gruseliges, nichts für Erwachsene.» plus Regeln (keine Gewalt, keine persönlichen Daten …), auf Deutsch/Englisch/Arabisch.
- Text-Fragen: Googles Sicherheitsfilter auf der strengsten Stufe (`BLOCK_LOW_AND_ABOVE`) für alle vier Bereiche.
- Live-Gespräch: Googles eingebaute Filter + fester Kinder-Text. Die Live-Schnittstelle hat keine eigenen Filter-Regler. Deshalb prüft der Vermittler jede Mitschrift mit dem **eigenen Wortfilter** und schickt bei einem Treffer keinen Ton mehr.
- Das Spiel prüft zusätzlich noch einmal (`src/kifilter.js`, gleiche Wortliste) und spielt jede Antwort mit einem kurzen Puffer ab, damit der Filter vorher eingreifen kann.
- Ein Gespräch dauert höchstens 5 Minuten. Erlaubt ist nur das Spiel (github.io) und die App (capacitor://localhost).
- Im Spiel ist die KI aus, bis ein Elternteil sie in den Einstellungen erlaubt (Rechenfrage).

Hinweis: Die Namen der Live-Modelle ändern sich bei Google öfter. Antwortet das Live-Gespräch nicht, in `config/ki.json` bei `liveModelle` den aktuellen Namen aus der Google-Dokumentation («Live API») vorne eintragen.
