// Test Bauauftrag 8, Nachtrag 8 A: Mal-Wettbewerb (malen mit Farben/Pinsel/Radierer, Gegner malt, Zeitlimit, Jury stimmt ab,
// Gewinner bekommt Spielgeld) und Galerie im Haus.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag8e.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false })); window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
  const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
  const bis = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f)) return true; await warte(300); } return false; };
  await G(() => { window.__iw.CFG.ba8.malSek = 40; localStorage.removeItem('iw-galerie-ryan'); window.__iw.duellWahl(); });
  ok('Duell-Menü hat «Mal-Wettbewerb»', await G(() => !!document.getElementById('wahl-mal')));
  await G(() => document.getElementById('wahl-mal').click()); await G(() => document.getElementById('mal-gegner-noah').click()); await G(() => document.getElementById('mal-los').click()); await warte(500);
  ok('Weisses Blatt, Farben, Pinselgrössen, Radierer, Uhr', await G(() => !!document.getElementById('mal-blatt') && document.querySelectorAll('.mal-farbe').length >= 8 && !!document.getElementById('mal-dicke-L') && !!document.getElementById('mal-radierer') && /\d/.test(document.getElementById('mal-uhr').textContent)));
  ok('Welt-Knöpfe sind beim Malen weg', await G(() => getComputedStyle(document.getElementById('k-aktion')).display === 'none' || document.body.classList.contains('ba8-vollbild')));
  const box = await p.locator('#mal-blatt').boundingBox();
  const geld0 = await G(() => window.__iw.stand.geld);
  for (let f = 0; f < 6; f++) {
    await G(i => document.getElementById('mal-farbe-' + i).click(), f + 1); if (f === 2) await G(() => document.getElementById('mal-dicke-L').click());
    for (let s = 0; s < 3; s++) { const y = box.y + box.height * (0.15 + (f * 3 + s) * 0.04); await p.mouse.move(box.x + box.width * 0.1, y); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(box.x + box.width * (0.1 + k * 0.1), y + Math.sin(k) * 20); await p.mouse.up(); }
  }
  await G(() => document.getElementById('mal-radierer').click()); { const y = box.y + box.height * 0.5; await p.mouse.move(box.x + 50, y); await p.mouse.down(); await p.mouse.move(box.x + 200, y); await p.mouse.up(); }
  const m = await G(() => { const m = window.__iw.mal; const d = m.x.getImageData(0, 0, 640, 480).data; let bunt = 0; for (let i = 0; i < d.length; i += 64) if (d[i] < 240 || d[i + 1] < 240 || d[i + 2] < 240) bunt++; return { striche: m.striche, farben: m.farben.size, weg: Math.round(m.weg), bunt }; });
  ok('Mit dem Finger malen: Striche in 6 Farben auf dem Blatt', m.striche >= 18 && m.farben >= 6 && m.bunt > 300, JSON.stringify(m));
  ok('Gegner malt gleichzeitig sein Bild', await bis(() => { const m = window.__iw.mal; const d = m.gx.getImageData(0, 0, 640, 480).data; let bunt = 0; for (let i = 0; i < d.length; i += 64) if (d[i] < 240 || d[i + 2] < 240) bunt++; return bunt > 500; }, 20000));
  await p.screenshot({ path: `${out}/b8e-malen.png` });
  await G(() => document.getElementById('mal-fertig').click());
  ok('Jury (Eule, Hase, Katze) stimmt ab', await bis(() => document.querySelectorAll('.mal-stimme').length === 3, 20000));
  ok('Gewinner bekommt Spielgeld (5000)', await bis(() => !!window.__iw.malErgebnis, 5000) && await G(g0 => window.__iw.malErgebnis.sieg && window.__iw.stand.geld - g0 === 5000, geld0), JSON.stringify(await G(() => window.__iw.malErgebnis)));
  ok('Freundlich: Gegner gratuliert', await G(() => /gratuliert/.test(document.getElementById('mal-ergebnis').textContent)));
  await warte(500); await p.screenshot({ path: `${out}/b8e-jury.png` });
  await G(() => document.getElementById('mal-speichern').click());
  ok('Bild in der Galerie gespeichert', await G(() => window.__iw.galerie8().length === 1));
  await G(() => document.getElementById('mal-ok').click());
  ok('Zurück im Spiel', await G(() => !document.getElementById('mal-ansicht') && !document.body.classList.contains('ba8-vollbild')));
  // Zeitlimit
  await G(() => { window.__iw.CFG.ba8.malSek = 4; window.__iw.malStart('lina', 'Lina'); });
  ok('Zeitlimit: nach Ablauf stimmt die Jury automatisch ab', await bis(() => document.querySelectorAll('.mal-stimme').length === 3, 30000));
  ok('Ohne Malen: freundlicher Trostpreis statt Strafe', await G(() => !window.__iw.malErgebnis.sieg && window.__iw.malErgebnis.betrag === 500 && /super gemalt/.test(document.getElementById('mal-ergebnis').textContent)));
  await G(() => document.getElementById('mal-ok').click());
  // Galerie im Haus
  await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(1500);
  ok('Galerie-Wand im Haus zeigt das Bild', await bis(() => !!window.__iw.innen.galerieRahmen?.[0]?.bild.material.map, 8000));
  await G(() => { const g = window.__iw, i = g.innen, pk = i.punkte.find(p => p.w7 === 'galerie8'); g.p.x = pk.x; g.p.z = pk.z; g.rot = Math.PI / 2; g.kamYaw = -Math.PI / 2; }); await warte(1500);
  ok('Knopf «Galerie» im Haus', await G(() => /Galerie/.test(document.getElementById('k-aktion').textContent)));
  await p.screenshot({ path: `${out}/b8e-galerie-haus.png` });
  await G(() => document.getElementById('k-aktion').click()); await warte(300);
  ok('Galerie öffnet sich mit dem Bild', await G(() => document.querySelectorAll('#galerie-liste img').length === 1));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n' + ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut'); await b.close(); process.exit(fehler ? 1 : 0);
})();
