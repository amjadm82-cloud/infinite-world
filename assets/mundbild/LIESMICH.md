# Mundbild-Clips (Aussprache-Videos)

Hier kommen später die MynaLingua-Mundbild-Clips hinein. Bis dahin zeigt das Spiel einen animierten Mund und spricht den Laut.

So werden Clips eingebaut:
1. Clip als MP4 (kurz, ohne Ton oder mit Ton) in einen Unterordner legen, z. B. `de/m.mp4`, `de/sch.mp4`, `en/th.mp4`, `ar/ب.mp4`.
2. In `liste.json` eintragen: `{ "de": { "m": "de/m.mp4", "sch": "de/sch.mp4" }, "en": { "th": "en/th.mp4" }, "ar": {} }`
   Schlüssel = Laut in Kleinbuchstaben (wie er beim Buchstaben-Sammeln vorkommt).
3. `node tools/build-precache.mjs` laufen lassen, damit die Clips offline verfügbar sind.

Wann ein Clip kommt: etwa alle 12 Minuten Spielzeit nach einem Wort, und sofort als Knopf «👄», wenn ein Wort zweimal nicht richtig ausgesprochen wurde.
