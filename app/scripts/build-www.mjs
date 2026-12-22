// Baut app/www aus der Web-Version (eine Code-Basis): Store-Modus an, alle Dateien lokal (offline, ohne Service Worker)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), www = path.resolve(here, '../www');
fs.rmSync(www, { recursive: true, force: true }); fs.mkdirSync(www, { recursive: true });
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
// store.js vor allen anderen Skripten laden (CSP erlaubt nur Dateien, keine Inline-Skripte)
html = html.replace(/<script /, '<script src="store.js"></script>\n<script ');
if (!html.includes('store.js')) throw new Error('store.js konnte nicht eingesetzt werden');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'app', 'package.json'), 'utf8'));
fs.writeFileSync(path.join(www, 'index.html'), html);
for (const d of ['src', 'vendor', 'config', 'data', 'audio', 'assets']) if (fs.existsSync(path.join(root, d))) fs.cpSync(path.join(root, d), path.join(www, d), { recursive: true, filter: f => !/\.md$|\.map$/.test(f) });
// Store-App: KI-Stufe «bezahlt» (Schlüssel aus einem Google-Projekt mit Abrechnung – dort wird nicht mit den Daten trainiert)
{ const kp = path.join(www, 'config/ki.json'); if (fs.existsSync(kp)) { const k = JSON.parse(fs.readFileSync(kp, 'utf8')); k.stufe = process.env.IW_KI_STUFE || k.storeStufe || 'bezahlt'; fs.writeFileSync(kp, JSON.stringify(k, null, 2)); console.log('KI-Stufe in der App: ' + k.stufe); } }
fs.copyFileSync(path.join(root, 'manifest.webmanifest'), path.join(www, 'manifest.webmanifest'));
fs.writeFileSync(path.join(www, 'store.js'), `window.IW_STORE = true; window.IW_VERSION = ${JSON.stringify(pkg.version)};\n` + fs.readFileSync(path.join(here, '../web-extra/native.js'), 'utf8'));
const n = fs.readdirSync(www, { recursive: true }).length; console.log('app/www bereit (' + n + ' Einträge, Version ' + pkg.version + ')');
