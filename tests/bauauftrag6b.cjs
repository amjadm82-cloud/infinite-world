// Test Bauauftrag 6 Teil B: Hunde (mehr Rassen, Ohren, Schwanz, Leine), mehr Figuren/Dinge/Farben, grössere Läden,
// «Cool Ryan» rot/gold/blau (Ryan gold, Adam blau geschenkt), Ryan +100. Aufruf wie bauauftrag6.cjs
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
async function seite(b, spieler) {
  const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen' })));
  await p.goto('https://iw.test/?p=' + spieler); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
  const G = (f, a) => p.evaluate(f, a); await G(() => clearTimeout(window.__iw.ballone.T)); return { p, G, errs };
}
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const R = await seite(b, 'ryan'); const { p, G } = R;
  const r0 = await G(() => { const g = window.__iw, L = g.CFG.laeden.laeden; const ah = L.find(l => l.id === 'autohaus'), sp = L.find(l => l.id === 'spielzeugladen'), th = L.find(l => l.id === 'tierhandlung');
    return { gold: g.stand.autos.some(a => a.art === 'coolryan' && a.farbe === '#f5c542'), geld: g.stand.geld, cool: ah.artikel.filter(a => a.art === 'coolryan').map(a => a.farbe), rakete: ah.artikel.some(a => a.typ === 'rakete'), ahRaum: ah.raum, spiel: sp.artikel.length, spRaum: sp.raum, hunde: th.artikel.filter(a => a.art === 'hund').length, moebel: g.stadt.moebelZahl, nacht: g.CFG.bewegung.nachtHelligkeit }; });
  ok('Ryan hat den goldenen «Cool Ryan» geschenkt', r0.gold);
  ok('Ryan: Billion bleibt, +100 Spielgeld', r0.geld === 1000000000100, String(r0.geld));
  ok('Autohaus gross mit «Cool Ryan» rot/gold/blau und Rakete', r0.cool.length === 3 && r0.rakete && r0.ahRaum[0] >= 50, JSON.stringify({ cool: r0.cool, raum: r0.ahRaum }));
  ok('Grosser Spielzeugladen', r0.spiel >= 15 && r0.spRaum[0] >= 40, `${r0.spiel} Artikel, Raum ${r0.spRaum}`);
  ok('Tierhandlung mit vielen Hunderassen', r0.hunde >= 11, r0.hunde + ' Hunde');
  ok('Strassen voller Dinge: Bänke, Blumen, Velos, Briefkästen, Café-Tische, Werbesäulen', Object.values(r0.moebel).every(n => n > 50), JSON.stringify(r0.moebel));
  ok('Nacht nie zu dunkel', r0.nacht >= 0.6, String(r0.nacht));
  const leben = await G(() => ({ voegel: window.__iw.leben.schwaerme.length, katzen: window.__iw.leben.katzen.filter(k => k.gesetzt).length }));
  ok('Vögel am Himmel und Katzen auf der Strasse', leben.voegel >= 2 && leben.katzen >= 3, JSON.stringify(leben));
  // Hund nah: Ohren und Schwanz bewegen sich
  const hund = await G(async () => { const g = window.__iw; g.stand.tiere.push({ art: 'hund', farbe: '#e0a24e' }); g.stand.begleiter = g.stand.tiere.length - 1; g.begleiterSetzen();
    const o = g.begleiter.obj; const ohren = () => { const r = []; o.traverse(x => { if (x.userData?.ohr) r.push(+x.rotation.z.toFixed(3)); }); return r.join(','); };
    const a = ohren(); await new Promise(r => setTimeout(r, 900)); const b2 = ohren(); g.p.x += 0; g.kam.dist = 4; g.kam.pitch = 0.15; return { a, b: b2 }; });
  ok('Hund: Ohren bewegen sich', hund.a !== hund.b && hund.a.length > 0, JSON.stringify(hund));
  const nah = (wer, dx, dy, dz, hy) => G(([wer, dx, dy, dz, hy]) => { const g = window.__iw; g.__kam ||= g.kameraUpdate; const o = wer === 'hund' ? g.begleiter.obj : g.auto.obj;
    g.kameraUpdate = () => { const k = g.kamera; k.position.set(o.position.x + dx, dy, o.position.z + dz); k.lookAt(o.position.x, hy, o.position.z); }; }, [wer, dx, dy, dz, hy]);
  // Hund vor einen freien Platz setzen, Spieler zur Seite
  await G(() => { const g = window.__iw, h = g.begleiter.obj; const f = g.freierPlatz(g.p.x + 8, g.p.z + 8); h.position.set(f.x, 0, f.z); h.rotation.y = 0.9; g.begleiterUpdate = () => { h.userData.update?.(0.016, 0); }; g.fig.group.visible = false; });
  await nah('hund', 1.3, 0.75, 1.6, 0.35); await warte(1500); await p.screenshot({ path: `${out}/b6-hund-nachher.png` });
  await G(() => { const g = window.__iw; if (!g.auto) g.autoSetzen(null); const a = g.auto, h = g.begleiter.obj; a.x = h.position.x + 6; a.z = h.position.z; a.rot = 2.3; a.obj.position.set(a.x, 0, a.z); a.obj.rotation.y = a.rot; h.visible = false; });
  await nah('auto', 4.2, 1.8, 4.6, 0.6); await warte(1500); await p.screenshot({ path: `${out}/b6-cool-ryan-gold.png` });
  await G(() => { const g = window.__iw; g.kameraUpdate = g.__kam; g.fig.group.visible = true; });
  await G(() => { const g = window.__iw, o = g.orte.find(o => o.id === 'autohaus'); g.betreten(o); }); await warte(2500); await p.screenshot({ path: `${out}/b6-autohaus.png` });
  await G(() => window.__iw.raus()); await warte(1200);
  await G(() => { const g = window.__iw, o = g.orte.find(o => o.id === 'spielzeugladen'); g.betreten(o); }); await warte(2500); await p.screenshot({ path: `${out}/b6-spielzeugladen.png` });
  ok('Keine Fehler (Ryan)', !R.errs.length, R.errs.slice(0, 3).join(' | '));
  const A = await seite(b, 'adam');
  const a0 = await A.G(() => ({ blau: window.__iw.stand.autos.some(a => a.art === 'coolryan' && a.farbe === '#1f5fd6'), blaukomet: window.__iw.stand.autos.some(a => a.id === 'blaukomet') }));
  ok('Adam hat den blauen «Cool Ryan» (und seinen Blaukomet)', a0.blau && a0.blaukomet, JSON.stringify(a0));
  ok('Keine Fehler (Adam)', !A.errs.length, A.errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\nBauauftrag 6 Teil B – ${geraet}\n` + ergebnisse.join('\n')); console.log(fehler ? `\n${fehler} Fehler` : '\nAlles grün'); process.exit(fehler ? 1 : 0);
})();
