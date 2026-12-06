// Liste aller Dateien, die der Service Worker für das Offline-Spiel speichert.
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const roots = ['index.html', 'manifest.webmanifest', 'src', 'vendor', 'config', 'data', 'audio', 'assets'];
const files = [];
const walk = p => { if (!existsSync(p)) return; const st = statSync(p); if (st.isDirectory()) readdirSync(p).sort().forEach(f => walk(p + '/' + f)); else if (!/LICENSE|\.map$|\.md$/.test(p)) files.push(p); };
roots.forEach(walk);
const h = createHash('sha1'); files.forEach(f => h.update(f).update(readFileSync(f)));
h.update(readFileSync('sw.js'));
const version = h.digest('hex').slice(0, 12);
writeFileSync('precache.json', JSON.stringify({ version, files: ['./', ...files] }, null, 0));
// Version in sw.js einsetzen, damit Geräte das Update erkennen
writeFileSync('sw.js', readFileSync('sw.js', 'utf8').replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`));
console.log('precache', version, files.length, 'Dateien');
