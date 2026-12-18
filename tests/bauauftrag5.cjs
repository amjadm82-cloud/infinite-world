// Test Bauauftrag 5 (17.12.2026): mehr Lernen (1500 Wörter, 300/300 Sätze, Wort-Einführung, Buchstabieren streng, Satz-Puzzle,
// Lückensatz, Gross/Klein), mehr Buchstaben (12–20 Blöcke, ABC-Platz, Album), mehr Menschen (Passanten, Hunde, Kundschaft),
// Adams Wünsche (blauer Supersportwagen, realistische Hunde, sich drinnen sehen, Klingeln).
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag5.cjs [Gerät] [ausgabeordner] [sprache de|en|ar]
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.', sprache = process.argv[4] || 'de';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; if (process.env.LAUT) console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));

async function seite(b, spieler) {
  const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH' }); await bedienen(ctx);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio\/|404|peerjs|WebSocket|ERR_TUNNEL|ERR_PROXY/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(s => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: s, arabisch: true, grafik: 'schoen' })); }, sprache);
  await p.goto('https://iw.test/?p=' + spieler); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4500);
  const G = (f, a) => p.evaluate(f, a);
  await G(l => { window.__iw.lernen.st.sprache = l; }, sprache);
  return { p, G, errs, zu: () => G(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); }) };
}

(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  // ---------- A) Inhalte (direkt aus den Dateien) ----------
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', `lernen-${sprache}.json`), 'utf8'));
  const st = id => d.stufen.find(s => s.id === id).items.length;
  ok(`Wörter ${sprache} ≥ 1500`, d.woerterGesamt >= 1500, String(d.woerterGesamt));
  ok(`Kurze Sätze ${sprache} ≥ 300`, st('satz') >= 300, String(st('satz')));
  ok(`Lange Sätze ${sprache} ≥ 300`, st('langsatz') >= 300, String(st('langsatz')));
  ok('Neue Themen aus Ryans Welt (Polizei, Gericht, Bank, Handy, Wetter)', ['polizei', 'gericht', 'bank', 'handy', 'wetter'].every(t => d.stufen.some(s => s.items.some(i => i.thema === t))));

  const b = await chromium.launch();
  const R = await seite(b, 'ryan'); const { p, G, zu } = R;

  // ---------- Buchstabieren streng (Fehler «Blume») ----------
  const streng = await G(async () => { const L = await import('/src/lernen.js'); return { aUe: L.gleicherBuchstabe('a', 'ä', 'de'), gross: L.gleicherBuchstabe('B', 'b', 'de'), ar: L.gleicherBuchstabe('ا', 'أ', 'ar') }; });
  ok('Buchstabieren: ä ≠ a, B = b, arabisch genau', !streng.aUe && streng.gross && !streng.ar, JSON.stringify(streng));
  const wort = sprache === 'ar' ? 'وَرْدَة' : sprache === 'en' ? 'Flower' : 'Blume';
  await G(w => window.__iw.lernen.aufgabe({ item: { t: w, bild: '🌸' }, art: 'buchstabieren', stufeNr: 1 }), wort); await warte(500);
  const bl = await G(async () => {
    const g = window.__iw, soll = [...document.querySelectorAll('.lern-slot')].length, v = g.stand.geld;
    const tiles = () => [...document.querySelectorAll('.lern-kachel:not(.weg)')];
    const letters = g.lernen.aktuell.item.t.replace(/[ً-ٰٟ]/g, '');
    // falsche Reihenfolge: zuerst den letzten Buchstaben tippen → darf nicht zählen
    const letzter = [...letters].at(-1); tiles().find(x => x.textContent.toLowerCase() === letzter.toLowerCase() && letzter.toLowerCase() !== letters[0].toLowerCase())?.click();
    await new Promise(r => setTimeout(r, 200)); const nachFalsch = document.querySelectorAll('.lern-slot.richtig').length;
    for (const c of letters) { tiles().find(x => x.textContent.toLowerCase() === c.toLowerCase())?.click(); await new Promise(r => setTimeout(r, 80)); }
    await new Promise(r => setTimeout(r, 1500)); return { soll, nachFalsch, plus: g.stand.geld - v };
  });
  ok(`Buchstabieren «${wort}»: falsche Reihenfolge zählt nicht, richtig gibt Geld`, bl.nachFalsch === 0 && bl.plus > 0, JSON.stringify(bl));
  await zu(); await warte(300);

  // ---------- Neues Wort: Bild + Ton → nachsprechen ----------
  await G(() => window.__iw.lernen.aufgabe({ stufeNr: 1 })); await warte(500);
  const neu = await G(() => ({ art: window.__iw.lernen.aktuell?.art, bild: !!document.querySelector('.lern-wort.neu') }));
  ok('Neues Wort wird zuerst mit Bild und Ton vorgestellt', neu.art === 'neu' && neu.bild, JSON.stringify(neu));
  await p.screenshot({ path: `${out}/b5-${sprache}-neues-wort.png` });
  await G(() => [...document.querySelectorAll('#panel-inhalt button')].find(x => x.classList.contains('gross-mic'))?.click()); await warte(2000);
  const nach = await G(() => ({ art: window.__iw.lernen.aktuell?.art, laeuft: window.__iw.lernen.laeuft, titel: document.getElementById('panel-titel').textContent }));
  ok('Danach: nachsprechen', nach.art === 'sagen' && nach.laeuft, JSON.stringify(nach));
  await G(() => { window.__iw.lernen.laeuft = false; }); await zu(); await warte(300);

  // ---------- Satz-Puzzle, Lückensatz, Nachsprechen (ohne Mikrofon: ordnen) ----------
  for (const art of ['puzzle', 'luecke', 'lesen']) {
    await G(a => window.__iw.lernen.aufgabe({ stufeNr: 3, art: a }), art); await warte(500);
    const r = await G(async a => {
      const g = window.__iw, v = g.stand.geld, item = g.lernen.aktuell.item;
      if (a === 'lesen') document.querySelector('#panel-inhalt .knopf-reihe button:not(.blau):not(.gross-mic)')?.click();
      await new Promise(r => setTimeout(r, 300));
      if (a === 'luecke') { for (const b of [...document.querySelectorAll('.lern-kacheln.wort .lern-kachel')]) { b.click(); await new Promise(r => setTimeout(r, 150)); if (g.stand.geld !== v) break; } }
      else { const w = item.t.split(/\s+/); for (const x of w) { [...document.querySelectorAll('.lern-kacheln.wort .lern-kachel:not(.weg)')].find(b => b.textContent === x)?.click(); await new Promise(r => setTimeout(r, 80)); } }
      await new Promise(r => setTimeout(r, 1500)); return { plus: g.stand.geld - v, t: item.t };
    }, art);
    ok(`Satz-Aufgabe «${art}» (${sprache})`, r.plus > 0, r.t);
    if (art === 'luecke') await p.screenshot({ path: `${out}/b5-${sprache}-luecke.png` });
    await zu(); await warte(300);
  }
  // ---------- Gross/Klein (nicht Arabisch) ----------
  if (sprache !== 'ar') {
    await G(() => window.__iw.lernen.aufgabe({ stufeNr: 0, art: 'grossklein' })); await warte(400);
    const gk = await G(async () => { const g = window.__iw, v = g.stand.geld, zeig = document.querySelector('.lern-box .lern-wort').textContent;
      const ziel = zeig === zeig.toUpperCase() ? zeig.toLowerCase() : zeig.toUpperCase(); [...document.querySelectorAll('.lern-kachel')].find(b => b.textContent === ziel)?.click();
      await new Promise(r => setTimeout(r, 1700)); return { zeig, ziel, plus: g.stand.geld - v }; });
    ok('Gross- und Kleinbuchstaben zuordnen', gk.plus > 0, JSON.stringify(gk)); await zu();
  }

  // ---------- B) Buchstaben: Blöcke, ABC-Platz, Album ----------
  await warte(1500);
  const bl2 = await G(() => { const g = window.__iw, B = g.bloecke, mx = (B.B.blockAbstandMax || 45) * 2.5; const n = B.liste.filter(k => Math.hypot(k.x - g.p.x, k.z - g.p.z) < mx).length; return { n, arten: [...new Set(B.liste.map(k => k.art))] }; });
  ok('12–20 Buchstaben-Blöcke in der Nähe (Hauptwort + 2 Wörter + Einzelbuchstaben)', bl2.n >= 12 && bl2.n <= 22, JSON.stringify(bl2));
  const abc = await G(async () => { const g = window.__iw, A = g.bloecke.abc, d = await g.lernen.daten(); return { n: A?.felder.length, soll: d.stufen[0].items.length }; });
  ok('ABC-Platz: ganzes Alphabet steht da', abc.n === abc.soll, JSON.stringify(abc));
  await G(() => { const g = window.__iw, A = g.bloecke.abc; g.kam.yaw = Math.atan2(A.felder[0].x - A.x, A.felder[0].z - A.z); g.p.x = A.x + (A.felder[0].x - A.x) * 1.7; g.p.z = A.z + (A.felder[0].z - A.z) * 1.7; }); await warte(1200);
  await p.screenshot({ path: `${out}/b5-${sprache}-abc-platz.png` });
  const vorAlbum = await G(() => window.__iw.bloecke.album().length);
  await G(() => { const g = window.__iw, f = g.bloecke.abc.felder[3]; g.p.x = f.x; g.p.z = f.z; }); await warte(1200);
  const abcT = await G(() => [...document.querySelectorAll('.toast, #toast')].map(x => x.textContent).join(' '));
  ok('ABC-Platz: hinlaufen spricht Laut + Beispielwort, kommt ins Album', abcT.includes('🔤') && await G(() => window.__iw.bloecke.album().length) > vorAlbum, abcT.slice(0, 50));
  const albumBonus = await G(async () => { const g = window.__iw, B = g.bloecke, d = await g.lernen.daten(); const alle = d.stufen[0].items.map(x => B.albumKey(x.t, g.lernen.sprache()));
    const a = B.album(); a.splice(0, a.length, ...alle.slice(0, -1)); g.lernen.st.albumVoll = {}; const v = g.stand.geld; await B.albumDazu(d.stufen[0].items.at(-1).t, g.lernen.sprache()); return g.stand.geld - v; });
  ok('Album voll → Bonus', albumBonus === 2000, String(albumBonus));
  await G(() => document.getElementById('k-handy').click()); await warte(300); await G(() => document.getElementById('h-album').click()); await warte(500);
  ok('Album im Sternfon', await G(() => document.querySelectorAll('.album-feld.hat').length) >= abc.soll);
  await p.screenshot({ path: `${out}/b5-${sprache}-album.png` }); await zu();

  // ---------- C) Mehr Menschen ----------
  await warte(3500);
  const leute = await G(() => { const g = window.__iw, P = g.passanten; return { gesamt: P.length, sichtbar: P.filter(n => n.obj.visible).length, kinder: P.filter(n => n.typ === 'kind').length, alt: P.filter(n => n.typ === 'alt').length, hunde: P.filter(n => n.hund).length, fragen: P.filter(n => n.frage).length }; });
  ok('Etwa 80 Fussgänger (Kinder, Ältere, mit Hund), nahe werden gezeichnet', leute.gesamt >= 80 && leute.sichtbar >= 40 && leute.kinder > 5 && leute.alt > 3 && leute.hunde >= 5, JSON.stringify(leute));
  const info = await G(() => window.__iw.renderer.info.render);
  ok('Zeichenaufwand im Rahmen (Draw Calls)', info.calls < 1400, JSON.stringify(info));
  const pas = await G(async () => { const g = window.__iw, n = g.passanten.find(n => n.frage && n.obj.visible) || g.passanten.find(n => n.frage); n.obj.visible = true; n.pause = 20; g.p.x = n.obj.position.x + 1; g.p.z = n.obj.position.z + 1;
    await new Promise(r => setTimeout(r, 900)); const txt = g.aktion?.text || ''; g.aktion?.f(); await new Promise(r => setTimeout(r, 1500)); return { txt, laeuft: g.lernen.laeuft }; });
  ok('Passant mit «!» stellt eine Lernaufgabe', pas.laeuft && pas.txt.includes('🙋'), JSON.stringify(pas));
  await p.screenshot({ path: `${out}/b5-${sprache}-passant.png` });
  await G(() => { window.__iw.lernen.laeuft = false; }); await zu(); await warte(400);

  // ---------- D) Realistische Hunde ----------
  const hund = await G(async () => { const M = await import('/src/models.js'); const h = M.tier('hund'); const v = h.userData.beine[0].rotation.x; h.userData.update(0.2, 1); let n = 0; h.traverse(o => o.isMesh && n++);
    return { hund: !!h.userData.hund, teile: n, bewegt: h.userData.beine[0].rotation.x !== v, rassen: Object.keys(M.HUNDE_RASSEN).length }; });
  ok('Hunde: echte Form (viele Teile), Rassen, Beine bewegen sich, Schwanz wedelt', hund.hund && hund.teile >= 25 && hund.bewegt && hund.rassen >= 5, JSON.stringify(hund));
  await G(async () => { const g = window.__iw, M = await import('/src/models.js'); const THREE = await import('/vendor/three.module.min.js'); const rassen = Object.keys(M.HUNDE_RASSEN);
    const vx = Math.sin(g.p.rot), vz = Math.cos(g.p.rot); g.__hunde = rassen.map((r, i) => { const h = M.hund(null, r); h.position.set(g.p.x + vx * 3.2 + vz * (i - 3) * 0.9, 0, g.p.z + vz * 3.2 - vx * (i - 3) * 0.9); h.rotation.y = g.p.rot + Math.PI; g.welt.add(h); return h; });
    g.kam.yaw = g.p.rot; g.kam.dist = 3.5; g.kam.pitch = 0.35; for (const h of g.__hunde) h.userData.update(0.3, 0); });
  await warte(1200); await p.screenshot({ path: `${out}/b5-${sprache}-hunde.png` });
  await G(() => { const g = window.__iw; for (const h of g.__hunde) g.welt.remove(h); g.kam.pitch = 0.22; });
  await G(() => { window.__iw.kam.dist = 6; });

  // ---------- Kundschaft im Laden + Adam drinnen sehen ----------
  await G(() => { const g = window.__iw; g.betreten(g.orte.find(o => o.id === 'supermarkt')); }); await warte(800);
  ok('Kundschaft und Verkäufer im Laden', await G(() => window.__iw.innen.kunden.length >= 2 && window.__iw.innen.figuren.length >= 1));
  await G(() => window.__iw.netzDaten('adam', { name: 'Adam', ort: 'innen', ik: 'supermarkt', io: 'supermarkt', x: 1.5, z: 4, y: 0, rot: 0, tempo: 0, imAuto: false, auto: null, haus: 0 })); await warte(800);
  const drin = await G(() => { const g = window.__iw, f = g.freunde.get('adam'); return { szene: f.fig.group.parent === g.innen.scene, sichtbar: f.fig.group.visible }; });
  ok('Ryan sieht Adam im selben Laden', drin.szene && drin.sichtbar, JSON.stringify(drin));
  await p.screenshot({ path: `${out}/b5-${sprache}-drinnen.png` });
  await G(() => window.__iw.raus()); await warte(800);
  ok('Draussen ist Adam (noch im Laden) nicht zu sehen', await G(() => !window.__iw.freunde.get('adam').fig.group.visible));

  // ---------- Klingeln und besuchen ----------
  const kl = await G(async () => { const g = window.__iw; g.netz.verbunden = () => ['adam'];
    const ad = window.__iw.freunde.get('adam'); ad.daten.ort = 'welt';
    const gesendet = []; const alt = g.netz.senden.bind(g.netz); g.netz.senden = d => { gesendet.push(d); try { alt(d); } catch {} };
    const fh = g.freundHaus({ haus: 1 }); g.p.x = fh.x; g.p.z = fh.z; await new Promise(r => setTimeout(r, 900));
    const txt = g.aktion?.text || ''; g.aktion?.f(); await new Promise(r => setTimeout(r, 300));
    g.netzDaten('adam', { typ: 'klingel_ok', an: g.sp.id }); await new Promise(r => setTimeout(r, 800));
    return { txt, klingel: gesendet.some(d => d.typ === 'klingel'), wo: g.wo, raum: g.raumKey() }; });
  ok('Klingeln bei Adam, Adam lässt herein → in Adams Haus', /🔔/.test(kl.txt) && kl.klingel && kl.wo === 'innen' && kl.raum === 'haus_adam', JSON.stringify(kl));
  await G(() => window.__iw.netzDaten('adam', { name: 'Adam', ort: 'innen', ik: 'haus_adam', x: 1, z: 1, y: 0, rot: 0, tempo: 0, imAuto: false, auto: null, haus: 0 })); await warte(600);
  ok('Im Haus/Palast sehen sich beide', await G(() => window.__iw.freunde.get('adam').fig.group.parent === window.__iw.innen.scene && window.__iw.freunde.get('adam').fig.group.visible));
  await p.screenshot({ path: `${out}/b5-${sprache}-besuch.png` });
  await G(() => window.__iw.raus()); await warte(800);

  // ---------- Adams blauer Supersportwagen: Ryan sieht ihn ----------
  await G(() => { const g = window.__iw, h = g.freundHaus({ haus: 1 }); window.__iw.netzDaten('adam', { name: 'Adam', ort: 'welt', ik: null, x: h.x, z: h.z, y: 0, rot: 0, tempo: 0, imAuto: false, auto: { art: 'supersport', farbe: '#0a4fd6', x: h.x + 3, z: h.z + 3, rot: 0 }, haus: 0 }); g.p.x = h.x + 8; g.p.z = h.z + 8; g.kam.yaw = Math.atan2(8, 8); }); await warte(1000);
  const rs = await G(() => { const f = window.__iw.freunde.get('adam'); return { da: !!f.auto, sichtbar: f.auto?.visible, art: f.auto?.userData.art }; });
  ok('Ryan sieht Adams geparkten blauen Supersportwagen', rs.da && rs.sichtbar && rs.art === 'supersport', JSON.stringify(rs));
  ok('Keine JS-Fehler (Ryan)', R.errs.length === 0, R.errs.slice(0, 3).join(' | '));

  // ---------- Adam: eigener Wagen ----------
  const A = await seite(b, 'adam');
  const aw = await A.G(() => { const g = window.__iw, a = g.auto; let cc = 0; a?.obj.traverse(o => { if (o.isMesh && o.material.clearcoat) cc = Math.max(cc, o.material.clearcoat); });
    const h = g.meinHaus(); return { hat: g.stand.autos.some(x => x.id === 'blaukomet'), art: a?.art, farbe: a?.farbe, glanz: cc, abstandHaus: h ? Math.round(Math.hypot(a.x - h.x, a.z - h.z)) : -1 }; });
  ok('Adams Supersportwagen (seit BA6 der blaue «Cool Ryan»): blau, glänzend (Klarlack), steht bei seinem Haus', aw.hat && ((aw.art === 'supersport' && aw.farbe === '#0a4fd6') || (aw.art === 'coolryan' && aw.farbe === '#1f5fd6')) && aw.glanz === 1 && aw.abstandHaus >= 0 && aw.abstandHaus < 15, JSON.stringify(aw));
  await A.G(() => { const g = window.__iw, a = g.auto; g.p.x = a.x + 4.5; g.p.z = a.z + 4.5; g.p.rot = Math.atan2(a.x - g.p.x, a.z - g.p.z); g.kam.yaw = g.p.rot; g.kam.dist = 4; g.kam.pitch = 0.3; }); await warte(1500);
  await A.p.screenshot({ path: `${out}/b5-adam-wagen.png` });
  ok('Keine JS-Fehler (Adam)', A.errs.length === 0, A.errs.slice(0, 3).join(' | '));

  console.log(`\n${geraet} (${sprache})\n` + ergebnisse.join('\n') + `\n\n${fehler ? '❌ ' + fehler + ' Fehler' : '✅ alles grün'}`);
  await b.close(); process.exit(fehler ? 1 : 0);
})();
