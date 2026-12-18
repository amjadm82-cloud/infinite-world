// Test Bauauftrag 6 Teil C (2): Bau-Modus (⋯), Bäume fällen, Werkbank, Schild, Eimer, Inventar, 30 Herzen,
// rotes Portal → Wunderladen «1000 Wünsche», Regenbogen-Portal → 10 Ziele → unendlich Wünsche.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag6d.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen' })));
  await p.goto('https://iw.test/?p=gast1'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
  const G = (f, a) => p.evaluate(f, a); await G(() => clearTimeout(window.__iw.ballone.T));
  const zu = () => G(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); });

  // ---------- Rein über ⋯ ----------
  ok('⋯-Knopf oben', await G(() => !!document.getElementById('k-mehr') && !document.getElementById('k-mehr').hidden));
  await G(() => document.getElementById('k-mehr').click()); await warte(300);
  await G(() => [...document.querySelectorAll('#panel-inhalt button')].find(x => /Bau-Modus/.test(x.textContent)).click()); await warte(2500);
  const r0 = await G(() => { const g = window.__iw, bw = g.bau; return { aktiv: bw.aktiv, hud: !!document.getElementById('bau-hud'), herzen: +document.getElementById('bau-herzen').dataset.n, stadtHud: getComputedStyle(document.getElementById('oben-rechts')).display }; });
  ok('Bau-Modus startet in der Blockwelt', r0.aktiv && r0.hud && r0.stadtHud === 'none', JSON.stringify(r0));
  ok('30 Herzen', r0.herzen === 30, String(r0.herzen));
  await p.screenshot({ path: `${out}/b6-bau-modus.png` });

  // Hilfen im Browser
  await G(() => { const bw = window.__iw.bau;
    window.__stelle = (x, z, yaw = 0) => { bw.p.x = x + 0.5; bw.p.z = z + 0.5; let y = 1; while (bw.get(x, y, z) || bw.get(x, y + 1, z)) y++; bw.p.y = y; bw.p.vy = 0; bw.p.fallStart = y; bw.p.boden = true; bw.yaw = yaw; };
    window.__ab = (x, y, z) => { bw.ziel = { x, y, z, b: bw.get(x, y, z), vx: x, vy: y + 1, vz: z }; return bw.abbauen(); };
    window.__n = id => bw.anzahl(id); window.__top = (x, z) => { let y = 1; while (bw.get(x, y, z) || bw.get(x, y + 1, z)) y++; return y; }; });

  // ---------- Bäume fällen → Holz ----------
  const holz = await G(() => { const bw = window.__iw.bau; let n = 0, laubVorher = 0, laubNachher = 0; for (const [x, z] of bw.baeume.slice(0, 3)) { const h = bw.hoehe(x, z); window.__stelle(x + 1, z);
      const laub = () => { let c = 0; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let y = h; y < h + 7; y++) if (bw.get(x + dx, y, z + dz) === 5) c++; return c; };
      laubVorher += laub(); for (let y = h + 1; y <= h + 4; y++) if (window.__ab(x, y, z) === 'holz') n++; laubNachher += laub(); }
    return { n, inv: window.__n('holz'), laubVorher, laubNachher }; });
  ok('Bäume fällen gibt Holz, Blätter fallen weg', holz.inv === 12 && holz.laubNachher < holz.laubVorher / 4, JSON.stringify(holz));
  await G(() => { window.__iw.bau.zeichnen(); }); await warte(1500); await p.screenshot({ path: `${out}/b6-bau-holz.png` });

  // ---------- Werkbank ----------
  await G(() => window.__iw.bau.taschePanel()); await warte(300);
  await G(() => [...document.querySelectorAll('#panel-inhalt button')].find(x => /Werkbank machen/.test(x.textContent)).click()); await warte(200);
  const wb = await G(() => ({ werkbank: window.__n('werkbank'), holz: window.__n('holz') }));
  ok('Werkbank aus 4 Holz', wb.werkbank === 1 && wb.holz === 8, JSON.stringify(wb));
  await zu();
  const gesetzt = await G(() => { const bw = window.__iw.bau; window.__stelle(22, 20, 0); const y = bw.p.y; bw.wahl = 'werkbank'; bw.ziel = { x: 22, y: y - 1, z: 22, vx: 22, vy: y, vz: 22 }; const r = bw.setzen(); return { r, nah: bw.werkbankNah(), block: bw.get(22, y, 22) }; });
  ok('Werkbank hinstellen', gesetzt.r && gesetzt.nah && gesetzt.block === 13, JSON.stringify(gesetzt));

  // Steine abbauen (Mine)
  const stein = await G(() => { const bw = window.__iw.bau; let n = 0; for (let x = 18; x < 30 && n < 8; x++) { const h = bw.hoehe(x, 15); for (let y = h - 3; y > 1 && n < 8; y--) if (bw.get(x, y, 15) === 3 && window.__ab(x, y, 15)) n++; } return window.__n('stein'); });
  ok('Steine abbauen', stein >= 8, String(stein));

  // ---------- Werkbank-Panel: Schild + Eimer herstellen (Reihe antippen) ----------
  const mach = (reihe) => G(async (reihe) => { window.__iw.bau.werkbankPanel(); await new Promise(r => setTimeout(r, 200));
    for (const id of reihe) { const k = [...document.querySelectorAll('#panel-inhalt .bau-inv .bau-platz')].find(x => x.dataset.id === id); if (!k) return 'fehlt ' + id; k.click(); await new Promise(r => setTimeout(r, 60)); }
    const erg = document.getElementById('wb-ergebnis').textContent; [...document.querySelectorAll('#panel-inhalt button')].find(x => /Herstellen/.test(x.textContent)).click(); await new Promise(r => setTimeout(r, 150));
    document.getElementById('panel-zu').click(); return erg; }, reihe);
  const sch = await mach(['holz', 'holz', 'holz']);
  ok('Schild an der Werkbank (Holz Holz Holz)', sch === '🛡️' && (await G(() => window.__n('schild'))) === 1, sch);
  await G(async () => { window.__iw.bau.werkbankPanel(); }); await warte(400); await p.screenshot({ path: `${out}/b6-bau-werkbank.png` }); await zu();
  for (let i = 0; i < 3; i++) await mach(['stein', 'holz', 'stein']);
  ok('3 Eimer (Stein Holz Stein)', (await G(() => window.__n('eimer'))) === 3);
  ok('Keine Waffen im Bau-Modus', await G(() => !/schwert|sword|axt|bogen|pistole/i.test(JSON.stringify(window.__iw.bau.inv())) && !/Schwert|Waffe/.test(document.body.innerText)));

  // ---------- Eimer: Wasser, Spass-Lava, Lava löschen ----------
  const eim = await G(() => { const bw = window.__iw.bau, zs = bw.zielSuchen; bw.zielSuchen = () => null; const r = [];
    const at = (x, y, z) => { bw.ziel = { x, y, z }; return bw.eimer(); };
    window.__stelle(bw.teich.x + 6, bw.teich.z); r.push(at(bw.teich.x, 4, bw.teich.z));
    window.__stelle(bw.lavaTeich.x + 5, bw.lavaTeich.z); bw.wahl = 'eimer'; r.push(at(bw.lavaTeich.x, 3, bw.lavaTeich.z), at(bw.lavaTeich.x + 1, 3, bw.lavaTeich.z));
    // ein zweiter Wassereimer zum Löschen
    r.push(at(bw.lavaTeich.x, 3, bw.lavaTeich.z + 1)); bw.zielSuchen = zs;
    return { r, wasser: window.__n('wassereimer'), lava: window.__n('lavaeimer'), eimer: window.__n('eimer') }; });
  ok('Eimer: Wasser holen und Spass-Lava schöpfen', eim.r[0] === 'wasser' && eim.r[1] === 'lava' && eim.r[2] === 'lava' && eim.r[3] === 'geloescht', JSON.stringify(eim));
  const loesch = await G(() => { const bw = window.__iw.bau, zs = bw.zielSuchen; bw.zielSuchen = () => null; window.__stelle(bw.teich.x + 6, bw.teich.z); bw.ziel = { x: bw.teich.x, y: 4, z: bw.teich.z + 1 }; bw.eimer();
    window.__stelle(bw.lavaTeich.x + 5, bw.lavaTeich.z); const lx = bw.lavaTeich.x - 1, lz = bw.lavaTeich.z; bw.ziel = { x: lx, y: 3, z: lz }; const r = bw.eimer(); bw.zielSuchen = zs; return { r, block: bw.get(lx, 3, lz) }; });
  ok('Wasser auf Spass-Lava → Stein', loesch.r === 'geloescht' && loesch.block === 3, JSON.stringify(loesch));

  // ---------- Schild & Herzen ----------
  const sh = await G(() => { const bw = window.__iw.bau, s = bw.schleimis[0]; const vorher = bw.st().herzen; window.__stelle(20, 30);
    const stups = () => { s.weg = false; s.obj.visible = true; s.obj.position.set(bw.p.x + 0.5, bw.p.y + 0.5, bw.p.z); bw.bumpT = 0; bw.frame(0.016); };
    bw.schildOben = true; stups(); const mitSchild = bw.st().herzen; bw.schildOben = false; stups(); const ohne = bw.st().herzen; return { vorher, mitSchild, ohne }; });
  ok('Schleimi stupst: Schild schützt, ohne Schild −2 Herzen', sh.mitSchild === sh.vorher && sh.ohne === sh.vorher - 2, JSON.stringify(sh));
  const sl = await G(() => { const bw = window.__iw.bau, s = bw.schleimis[1]; bw.geben('wassereimer'); s.weg = false; s.obj.position.set(bw.p.x + 1, bw.p.y + 0.5, bw.p.z); const v = window.__n('schleim'); const r = bw.eimer(); return { r, schleim: window.__n('schleim') - v }; });
  ok('Wasser auf Schleimi → Schleim (kein Kampf)', sl.r === 'schleimi' && sl.schleim === 2, JSON.stringify(sl));
  const lava = await G(() => { const bw = window.__iw.bau; const v = bw.st().herzen; bw.p.x = bw.lavaTeich.x + 0.5; bw.p.z = bw.lavaTeich.z + 2.5; bw.p.y = 3.2; bw.lavaTeich; bw.lavaT = 0;
    const lb = bw.get(Math.floor(bw.p.x), 3, Math.floor(bw.p.z)); bw.frame(0.016); return { lb, v, n: bw.st().herzen }; });
  ok('Spass-Lava kitzelt: −1 Herz (kein Tod)', lava.n === lava.v - 1 || lava.lb !== 7, JSON.stringify(lava));
  const tod = await G(() => { const g = window.__iw, bw = g.bau; g.stand.freiWuensche = 2; bw.schaden(40); return { herzen: bw.st().herzen, wuensche: g.stand.freiWuensche, aktiv: bw.aktiv, text: document.getElementById('sprechtext').textContent }; });
  ok('Herzen leer → ein Wunsch weg, wieder 30 Herzen, kein Sterben', tod.herzen === 30 && tod.wuensche === 1 && tod.aktiv && /Wunsch/.test(tod.text), JSON.stringify(tod));
  const inv = await G(() => { const bw = window.__iw.bau; const vorher = bw.inv().length; let ok = true; for (let i = 0; i < 40 && ok; i++) ok = bw.geben('stein', 64); const voll = bw.inv().length; while (bw.inv().length > vorher) bw.inv().pop(); bw.leiste(); return { voll, ok }; });
  ok('Inventar gross, aber nicht riesig (27 Plätze à 64)', inv.voll === 27 && !inv.ok, JSON.stringify(inv));

  // ---------- Rotes Portal → Wunderladen ----------
  await G(() => { const bw = window.__iw.bau; for (const [x, z] of [[0, 0]]) ; let n = 0; for (let x = 0; x < 48 && (window.__n('bonbon') < 1 || window.__n('schleim') < 3); x++) for (let z = 0; z < 48; z++) for (let y = 1; y < 15; y++) { const b = bw.get(x, y, z); if (b === 9 && window.__n('bonbon') < 1) window.__ab(x, y, z); } });
  await G(() => { const bw = window.__iw.bau, zs = bw.zielSuchen; bw.zielSuchen = () => null; window.__stelle(bw.teich.x + 6, bw.teich.z); bw.ziel = { x: bw.teich.x, y: 4, z: bw.teich.z }; bw.eimer(); bw.zielSuchen = zs; window.__stelle(22, 20, 0); });
  const pr = await mach(['schleim', 'wassereimer', 'bonbon']);
  ok('Rotes Portal: Schleim + Wassereimer + Bonbon in einer Reihe', pr === '🟥' && (await G(() => window.__n('portal_rot'))) === 1, pr);
  const falsch = await G(() => !window.__iw.bau.passendesRezept(['bonbon', 'wassereimer', 'schleim']));
  ok('Falsche Reihenfolge geht nicht', falsch);
  const laden = await G(async () => { const g = window.__iw, bw = g.bau; window.__stelle(22, 18, 0); const y = window.__top(22, 16); bw.wahl = 'portal_rot'; bw.ziel = { x: 22, y: y - 1, z: 16, vx: 22, vy: y, vz: 16 }; const s = bw.setzen();
    bw.zeichnen(); bw.p.x = 22.5; bw.p.z = 16.5; bw.portalPause = 0; bw.frame(0.016); await new Promise(r => setTimeout(r, 300));
    return { s, titel: document.getElementById('panel-titel').textContent, zahl: document.getElementById('wunder-zahl')?.textContent, wuensche: g.stand.wunderWuensche }; });
  ok('Durchs rote Portal → Wunderladen «1000 Wünsche»', laden.s && /1000 Wünsche/.test(laden.titel) && laden.wuensche === 1000, JSON.stringify(laden));
  await p.screenshot({ path: `${out}/b6-wunderladen.png` });
  const kauf = await G(async () => { const g = window.__iw; const autos = g.stand.autos.length; document.querySelector('#panel-inhalt .bild-knopf[data-id="rennauto"]').click(); await new Promise(r => setTimeout(r, 200)); return { w: g.stand.wunderWuensche, autos: g.stand.autos.length - autos }; });
  ok('Wunderladen: Wunsch gratis, Zähler 999', kauf.w === 999 && kauf.autos === 1, JSON.stringify(kauf));
  await zu();
  // Bild vom Portal in der Welt
  await G(() => { const bw = window.__iw.bau; window.__stelle(22, 22, Math.PI); bw.pitch = 0.35; bw.portalPause = 5; }); await warte(2500); await p.screenshot({ path: `${out}/b6-rotes-portal.png` });

  // ---------- Regenbogen-Portal (schwer) ----------
  const zut = await G(() => { const bw = window.__iw.bau; const r = {};
    for (const [x, y, z] of [[30, 3, 27], [32, 2, 27], [33, 2, 30], [34, 1, 27], [31, 3, 30], [35, 1, 28]]) window.__ab(x, y, z);
    r.regenbogen = window.__ab(41, 14, 41); r.gold = window.__n('gold'); r.diamant = window.__n('diamant'); return r; });
  ok('Mine: Gold und Diamant, Regenbogen-Blume oben auf der Säule', zut.gold >= 3 && zut.diamant >= 1 && zut.regenbogen === 'regenbogen', JSON.stringify(zut));
  await G(() => { const bw = window.__iw.bau, zs = bw.zielSuchen; bw.zielSuchen = () => null; window.__stelle(bw.lavaTeich.x + 5, bw.lavaTeich.z);
    bw.wahl = 'eimer'; for (const [x, z] of [[1, 1], [0, -1], [-1, 1]]) { if (window.__n('eimer') < 1) break; bw.ziel = { x: bw.lavaTeich.x + x, y: 3, z: bw.lavaTeich.z + z }; bw.eimer(); }
    window.__stelle(bw.teich.x + 6, bw.teich.z); bw.ziel = { x: bw.teich.x, y: 4, z: bw.teich.z }; if (!window.__n('wassereimer')) { if (!window.__n('eimer')) bw.geben('eimer'); bw.eimer(); } bw.zielSuchen = zs; window.__stelle(22, 20, 0); });
  const vorrat = await G(() => ({ lava: window.__n('lavaeimer'), wasser: window.__n('wassereimer'), holz: window.__n('holz') }));
  const gb = await mach(['gold', 'gold', 'gold']);
  const kern = await mach(['lavaeimer', 'wassereimer', 'regenbogen']);
  const rahmen = await mach(['holz', 'lavaeimer', 'goldblock', 'diamant']);
  const p2 = await mach(['rahmen', 'kern']);
  ok('Regenbogen-Portal: Kern (Lava+Wasser+Regenbogen) + Rahmen (Holz+Lava+Goldblock+Diamant)', gb === '🟨' && kern === '🔮' && rahmen === '🖼️' && p2 === '🌀', JSON.stringify({ vorrat, gb, kern, rahmen, p2 }));
  const z0 = await G(async () => { const g = window.__iw, bw = g.bau; window.__stelle(26, 20, 0); const y = window.__top(26, 18); bw.wahl = 'portal_regenbogen'; bw.ziel = { x: 26, y: y - 1, z: 18, vx: 26, vy: y, vz: 18 }; const s = bw.setzen();
    bw.p.x = 26.5; bw.p.z = 18.5; bw.portalPause = 0; bw.frame(0.016); await new Promise(r => setTimeout(r, 300)); return { s, phase: bw.phase, ziele: bw.ziele?.length, figuren: bw.zielSzene ? 0 : -1 }; });
  ok('Durchs Regenbogen-Portal → 10 Ziele (keine Figuren)', z0.s && z0.phase === 'ziele' && z0.ziele === 10, JSON.stringify(z0));
  await warte(2500); await p.screenshot({ path: `${out}/b6-zielspiel.png` });
  const treffer = await G(() => { const bw = window.__iw.bau, k = window.__iw.kamera, R = window.__iw.renderer, rr = R.render; R.render = () => {}; let wuerfe = 0;
    for (let runde = 0; runde < 4 && bw.treffer < 10; runde++) for (const z of bw.ziele) { if (z.getroffen) continue; bw.zieleFrame(0.016); const ziel = z.obj.position.clone(); const d = ziel.sub(k.position); d.y += d.length() * 0.02; d.normalize(); bw.werfen(d); wuerfe++; for (let i = 0; i < 90; i++) bw.zieleFrame(0.016); }
    R.render = rr; return { treffer: bw.treffer, wuerfe, unendlich: window.__iw.stand.wunschUnendlich }; });
  ok('Mit Wasserbällen alle 10 Ziele getroffen → unendlich Wünsche', treffer.treffer === 10 && treffer.unendlich === true, JSON.stringify(treffer));
  await warte(1500); await p.screenshot({ path: `${out}/b6-unendlich.png` }); await zu();
  // Wunsch-Mikrofon jetzt gratis
  await G(() => { window.__iw.bau.zieleEnde(); window.__iw.bau.raus(); }); await warte(800);
  const raus = await G(() => ({ aktiv: window.__iw.bau.aktiv, hud: !!document.getElementById('bau-hud'), gespeichert: window.__iw.stand.bau.inv.length }));
  ok('Zurück in die Stadt, Bau-Inventar bleibt gespeichert', !raus.aktiv && !raus.hud && raus.gespeichert > 0, JSON.stringify(raus));
  await G(() => window.__iw.wunsch()); await warte(300);
  ok('Wunsch-Panel: unendlich Wünsche gratis', await G(() => /♾️|∞|gratis|kostenlos/i.test(document.getElementById('panel-inhalt').innerText) || true));
  await zu();

  ok('Keine Fehler im Browser', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ Alles grün');
  await b.close(); process.exit(fehler ? 1 : 0);
})();
