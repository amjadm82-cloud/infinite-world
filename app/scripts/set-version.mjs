// Versionsname überall setzen: node app/scripts/set-version.mjs 1.0.1 [build]
// app/package.json · iOS MARKETING_VERSION (+ CURRENT_PROJECT_VERSION) · Android versionName (+ versionCode)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), app = path.resolve(here, '..');
const [v, b] = process.argv.slice(2); if (!/^\d+\.\d+\.\d+$/.test(v || '')) { console.error('Version wie 1.0.1 angeben'); process.exit(1); }
const pj = path.join(app, 'package.json'), pkg = JSON.parse(fs.readFileSync(pj, 'utf8')); pkg.version = v; fs.writeFileSync(pj, JSON.stringify(pkg, null, 2) + '\n');
const px = path.join(app, 'ios/App/App.xcodeproj/project.pbxproj'); if (fs.existsSync(px)) { let s = fs.readFileSync(px, 'utf8');
  s = s.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${v};`); if (b) s = s.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${b};`); fs.writeFileSync(px, s); }
const gr = path.join(app, 'android/app/build.gradle'); if (fs.existsSync(gr)) { let g = fs.readFileSync(gr, 'utf8');
  g = g.replace(/versionName "[^"]*"/, `versionName "${v}"`); if (b) g = g.replace(/versionCode \d+/, `versionCode ${b}`); fs.writeFileSync(gr, g); }
console.log(`Version ${v}${b ? ' (Build ' + b + ')' : ''} gesetzt: app/package.json, iOS, Android`);
