# Infinite World – Store-App (iPhone/iPad und Android) mit 1 Knopf

Die App ist die gleiche Code-Basis wie die Web-Version (`index.html`, `src/` …). `app/` ist eine Capacitor-App wie bei MynaLingua:
- Bundle ID / Package: **com.medisonia.infiniteworld** · Name «Infinite World»
- Offline: alle Dateien liegen in der App (kein Service Worker nötig), nur Rayan-KI und Zusammen-Spielen brauchen Internet
- Querformat auf iPad, iPhone und Android-Tablets; Icon und Startbild in `app/assets` (neu erzeugen: `cd app && npm run icons`)
- Mikrofon und Sprachausgabe über das Betriebssystem (`app/web-extra/native.js`)

**Store-Modus** (automatisch in der App, nicht auf den Web-Links):
- Nur die Kinder-Profile (Gast 1 / Gast 2, Name in den Einstellungen änderbar) – Ryan und Adam mit Admin und Billion gibt es nur auf ihren Web-Links
- Sprache = Gerätesprache (kein Arabisch-Zwang), «Rayan rufen» (Mikrofon hört dauernd zu) ab Werk aus
- Zusammen-Spielen ab Werk aus; jedes Gerät hat einen eigenen Familien-Raum (keine fremden Kinder)
- Rayan-KI und Internet-Bilder nur mit dem Eltern-Schalter; KI-Stufe **bezahlt** (`config/ki.json → storeStufe`)

## Lokal bauen (Mac)
```bash
cd app && npm install && npm run sync
```
```bash
npx cap open ios
```
```bash
npx cap open android
```

## Release mit 1 Knopf
1. «Was ist neu» anpassen: `store/whats-new-de.txt` und `store/whats-new-en.txt` (max. 500 Zeichen).
2. GitHub → Repository **infinite-world** → **Actions** → **Release** → **Run workflow** (Branch **main**).
3. Version eingeben (z. B. `1.0.0`) oder leer lassen. Google Play Status: `draft`, bis die App einmal von Hand freigegeben ist.
4. Der Workflow baut iPhone → **TestFlight** und Android → **Google Play «Interner Test»**, legt die Datenschutz-Seite auf mynalingua.com/infinite-world/ und setzt den Tag `vX.Y.Z`.

Fehlt ein Secret, läuft trotzdem ein Prüf-Build durch (gelbe Warnung). Test-Builds ohne Upload laufen bei jeder Änderung (Workflows «Android» und «iOS»).

## Secrets (GitHub → infinite-world → Settings → Secrets and variables → Actions)
Die gleichen Werte wie bei MynaLingua können wiederverwendet werden (gleiches Apple-Team, gleiches Play-Konto):
| Secret | Wofür |
|---|---|
| `ASC_API_KEY_P8`, `ASC_KEY_ID`, `ASC_ISSUER_ID` | Upload zu TestFlight (App Store Connect → Integrationen → API-Schlüssel, Rolle App-Manager) |
| `APPLE_TEAM_ID` | optional, Standard XBTG48D5VW |
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Android signieren (neuer Upload-Keystore nur für Infinite World empfohlen – gut aufbewahren!) |
| `PLAY_SERVICE_ACCOUNT_JSON` | Upload zu Google Play (Dienstkonto in der Play Console für die neue App freigeben) |
| `MYNA_SITE_TOKEN` | Datenschutz-Seite auf mynalingua.com (Fine-grained token, Repository **mynalingua**, Contents: Read and write) |

Keystore erzeugen (einmal, auf dem Mac):
```bash
keytool -genkeypair -v -keystore infiniteworld-upload.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
```
```bash
base64 -i infiniteworld-upload.keystore | pbcopy
```

## Einmal von Hand (Apple)
1. App Store Connect → **Meine Apps → +** → Neue App: Name «Infinite World – Stadt-Abenteuer», Bundle ID `com.medisonia.infiniteworld` (vorher unter developer.apple.com → Identifiers anlegen), SKU `infiniteworld`.
2. **Kids-Kategorie** wählen, Altersgruppe **6–8**. Altersfreigabe 4+.
3. App-Datenschutz ausfüllen wie in `store/store-texte.md`; Datenschutz-URL: https://mynalingua.com/infinite-world/datenschutz.html
4. Texte aus `store/store-texte.md`, Screenshots iPad 13" und iPhone 6,9" (Querformat).
5. Nach dem ersten Release: TestFlight testen → Version → Build wählen → **Zur Prüfung einreichen**.

## Einmal von Hand (Google)
1. Play Console → **App erstellen**: «Infinite World», Spiel, kostenlos.
2. **App-Inhalte**: Zielgruppe 6–8 und 9–12 (Familien-Programm), Werbung: nein, Datensicherheit wie in `store/store-texte.md`, KI-generierte Inhalte: ja (mit Filter), Datenschutz-URL wie oben.
3. Den **ersten** AAB einmal von Hand unter «Interner Test» hochladen (Artefakt aus dem Release-Lauf); danach lädt der Workflow automatisch hoch.

## Vor dem ersten Store-Release prüfen
- Vermittler (Cloudflare-Worker) neu veröffentlichen und `GEMINI_KEY_BEZAHLT` setzen (siehe `tools/rayan-vermittler/LIESMICH.md`).
- Datenschutz-Seite online: https://mynalingua.com/infinite-world/datenschutz.html (Ersatz bis dahin: https://amjadm82-cloud.github.io/infinite-world/datenschutz.html)
