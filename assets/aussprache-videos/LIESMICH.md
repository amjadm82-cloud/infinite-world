# Aussprache-Videos (Papas echte Aufnahmen)

Bauauftrag 11: Die gezeichneten Mund-Cartoons sind komplett entfernt. Hier kommen Papas **echte, selbst aufgenommene**
Aussprache-Videos aus dem Axentless-Projekt hinein. Bis sie da sind, zeigt das Spiel **kein Video** – nur den grossen
Buchstaben und spielt die Laut-Aufnahme bzw. die Stimme ab.

So kommen die Videos ins Spiel:
1. Video als MP4 (kurz, H.264, am besten mit Ton) in den Sprach-Ordner legen: `de/m.mp4`, `de/sch.mp4`, `en/th.mp4`, `ar/ب.mp4`.
2. In `liste.json` eintragen: `{ "de": { "m": "de/m.mp4", "sch": "de/sch.mp4" }, "en": { "th": "en/th.mp4" }, "ar": {} }`
   Schlüssel = Laut in Kleinbuchstaben (wie beim Buchstaben-Sammeln).
3. `node tools/build-precache.mjs` laufen lassen (offline verfügbar), committen, pushen.

Nur eingetragene Videos werden gezeigt. Sobald Papa den Zugang zum Axentless-Projekt gibt, können sie übernommen werden.
