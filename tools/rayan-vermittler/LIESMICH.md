# Rayan-Vermittler (Cloudflare Worker)

Damit Rayan frei antworten kann, ohne dass der KI-Schlüssel in der öffentlichen Webseite steht.
Der Schlüssel liegt nur bei Cloudflare als geheime Variable `GEMINI_KEY`.

1. Kostenloses Konto auf https://dash.cloudflare.com anlegen.
2. **Workers & Pages → Erstellen → Worker → «Hello World»** – Name `rayan` → **Bereitstellen**.
3. **Code bearbeiten** → alles löschen → Inhalt von `worker.js` einfügen → **Bereitstellen**.
4. **Einstellungen → Variablen und Geheimnisse → Hinzufügen**: Typ **Geheimnis**, Name `GEMINI_KEY`, Wert = KI-Schlüssel → Speichern.
5. Adresse des Workers (z. B. `https://rayan.<name>.workers.dev`) in `config/rayan.json` bei `ki.vermittler` eintragen.
