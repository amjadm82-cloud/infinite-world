# Kurzlinks für mynalingua.com

Diese Ordner auf mynalingua.com hochladen:

| Ordner | Adresse | startet als |
|---|---|---|
| `ryan/index.html` | mynalingua.com/ryan | Ryan |
| `adam/index.html` | mynalingua.com/adam | Adam |

Die Seiten leiten sofort zum Spiel auf GitHub Pages weiter (`?p=ryan` / `?p=adam`) und sind mit `noindex` markiert.

**Drittes Kind:** In `config/spieler.json` einen Eintrag ergänzen (z. B. `{ "id": "lina", "name": "Lina", "farbe": "#27ae60", "haus": 2 }`),
dann hier einen Ordner `lina/index.html` als Kopie von `ryan/index.html` mit `?p=lina` anlegen.
Auf GitHub Pages funktioniert `…/infinite-world/lina/` dann automatisch (über `404.html`).
