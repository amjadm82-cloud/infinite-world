// Test Bauauftrag 8, Nachtrag 8 B–D: Kaufhaus (Lift fährt, Türen auf/zu, Rolltreppe, Kassen), Riesenhaus begehbar (Stockwerke, Türen, Licht,
// sitzen/liegen, Garage), Blöcke in der Welt (Mauer → «Hey!», Loch → rutscht und klettert lachend raus), Polizeibesuch-Gespräch, alles wegmachen.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag8f.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false })); window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); };
    class FakeSR { start() { setTimeout(() => this.onend?.(), 300); } stop() { this.onend?.(); } abort() { this.onend?.(); } } window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
  const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
  const bis = async (f, ms = 20000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f, a)) return true; await warte(300); } return false; };
  // Aktion an einem Punkt: hinstellen, Aktions-Knopf lesen und drücken
  const aktion = async (finde, re) => { await G(f => { const g = window.__iw, pk = g.innen.punkte.find(new Function('p', 'return ' + f)); g.p.x = pk.x; g.p.z = pk.z; }, finde); await warte(900); const t = await G(() => document.getElementById('k-aktion').textContent); const passt = re.test(t); if (passt) await G(() => document.getElementById('k-aktion').click()); return { passt, t }; };

  // ---------- Kaufhaus ----------
  ok('Kaufhaus steht in der Stadt', await G(() => !!window.__iw.kaufhaus));
  await G(() => { const g = window.__iw, K = g.kaufhaus; g.p.x = K.tuer.x + K.nx * 2; g.p.z = K.tuer.z + K.nz * 2; g.p.rot = Math.atan2(-K.nx, -K.nz); g.kam.yaw = g.p.rot; }); await warte(2500);
  await p.screenshot({ path: `${out}/b8f-kaufhaus-aussen.png` });
  await G(() => { const g = window.__iw, K = g.kaufhaus; g.p.x = K.tuer.x; g.p.z = K.tuer.z; }); await warte(900);
  ok('Knopf «Ins Kaufhaus»', /Kaufhaus/.test(await G(() => document.getElementById('k-aktion').textContent)));
  await G(() => document.getElementById('k-aktion').click()); await warte(1500);
  const k0 = await G(() => { const i = window.__iw.innen; return { n: window.__iw.kaufhausAktuell, lift: !!i.lift8, roll: i.rolltreppen8.length, kassen: i.punkte.filter(p => p.kasse).length, waren: i.punkte.filter(p => p.artikel).length }; });
  ok('EG: Lift, Rolltreppe, 2 Kassen, Waren', k0.n === 0 && k0.lift && k0.roll === 1 && k0.kassen === 2 && k0.waren >= 6, JSON.stringify(k0));
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = 9.5; g.p.rot = Math.PI; g.kam.yaw = Math.PI; }); await warte(2500); await p.screenshot({ path: `${out}/b8f-kaufhaus-innen.png` });
  const l = await aktion("p.w7 === 'lift8'", /Lift/); ok('Knopf «Lift» am Lift', l.passt, l.t);
  ok('Lift-Knöpfe EG / 1 / 2', await G(() => ['lift-0', 'lift-1', 'lift-2'].every(id => document.getElementById(id))));
  await G(() => document.getElementById('lift-2').click());
  ok('Lift-Türen gehen zu', await bis(() => window.__iw.liftFahrt && window.__iw.innen.lift8.userData.auf < 0.5, 8000) || await G(() => window.__iw.kaufhausAktuell === 2));
  ok('Lift fährt in den 2. Stock', await bis(() => window.__iw.kaufhausAktuell === 2, 15000));
  ok('Lift-Türen gehen oben wieder auf', await bis(() => window.__iw.innen.lift8.userData.auf >= 1, 8000));
  ok('2. Stock: Spielzeug-Waren', await G(() => window.__iw.innen.punkte.filter(p => p.artikel).length >= 6 && /Spielzeug/.test(JSON.stringify(window.__iw.innenOrt.def.name))));
  const r = await aktion("p.w7 === 'rolltreppe8' && p.richtung < 0", /Rolltreppe runter/); ok('Knopf «Rolltreppe runter»', r.passt, r.t);
  ok('Rolltreppe fährt in den 1. Stock', await bis(() => window.__iw.kaufhausAktuell === 1, 15000));
  const r2 = await aktion("p.w7 === 'rolltreppe8' && p.richtung > 0", /Rolltreppe hoch/); ok('Knopf «Rolltreppe hoch»', r2.passt, r2.t);
  ok('Rolltreppe fährt hoch in den 2. Stock', await bis(() => window.__iw.kaufhausAktuell === 2, 15000));
  await G(() => window.__iw.raus()); await warte(800);

  // ---------- Riesenhaus ----------
  await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(1500);
  const hl = await aktion("p.w7 === 'hauslift8'", /Lift im Haus/); ok('Lift im eigenen Haus', hl.passt, hl.t);
  ok('Haus-Lift: Garage, EG, 1. und 2. Stock', await G(() => ['hlift--1', 'hlift-0', 'hlift-1', 'hlift-2'].every(id => document.getElementById(id))));
  await G(() => document.getElementById('hlift-1').click());
  ok('1. Stock: Schlafzimmer + Bad', await bis(() => window.__iw.hausStock === 1 && window.__iw.innen.zimmer8?.includes('bad'), 15000));
  await G(() => { const g = window.__iw; g.p.x = -2; g.p.z = 7; g.p.rot = Math.PI; g.kam.yaw = Math.PI; }); await warte(2500); await p.screenshot({ path: `${out}/b8f-haus-1stock.png` });
  const tu = await aktion("p.w7 === 'tuer8'", /Tür öffnen/); ok('Tür zum Bad: «Tür öffnen»', tu.passt, tu.t);
  ok('Tür ist offen (kein Hindernis mehr)', await G(() => { const t = window.__iw.innen.tueren8[0]; return !t.zu && !window.__iw.innen.hindernisse.includes(t.block); }));
  await warte(600); ok('Danach «Tür schliessen»', /Tür schliessen/.test(await G(() => document.getElementById('k-aktion').textContent)));
  const li = await aktion("p.w7 === 'licht8'", /Licht aus/); ok('Lichtschalter: «Licht aus»', li.passt, li.t);
  ok('Licht ist aus', await G(() => window.__iw.innen.punkte.find(p => p.w7 === 'licht8').licht.lampen.every(x => x.l.intensity === 0)));
  const be = await aktion("p.sitz === 'liegen'", /Hinlegen|hinlegen/); ok('Bett: «Hinlegen»', be.passt, be.t);
  ok('Figur liegt, «Aufstehen» da', await bis(() => !!window.__iw.sitz && !document.getElementById('k-aufstehen').hidden, 5000));
  await G(() => document.getElementById('k-aufstehen').click()); ok('Aufstehen', await G(() => !window.__iw.sitz));
  await G(() => { window.__iw.liftFahren(2, true); });
  ok('Lift → 2. Stock: Küche + Spielzimmer', await bis(() => window.__iw.hausStock === 2 && window.__iw.innen.zimmer8?.includes('kueche'), 15000));
  const st = await aktion("p.sitz === 'sitzen'", /Sitzen|sitzen/); ok('Stuhl in der Küche: «Sitzen»', st.passt, st.t);
  await warte(500); await G(() => document.getElementById('k-aufstehen')?.click());
  await G(() => { const g = window.__iw; g.p.x = 2; g.p.z = 7; g.p.rot = Math.PI + 0.5; g.kam.yaw = g.p.rot; }); await warte(2500); await p.screenshot({ path: `${out}/b8f-haus-2stock.png` });
  await G(() => { window.__iw.liftFahren(-1, true); });
  ok('Lift → Garage mit eigenem Auto', await bis(() => window.__iw.hausStock === -1 && window.__iw.innen.garageAutos >= 1, 15000));
  await G(() => { window.__iw.liftFahren(0, true); });
  ok('Lift → zurück ins Erdgeschoss', await bis(() => window.__iw.hausStock === 0 && window.__iw.innenOrt?.eigen && !!window.__iw.innen.moebel8, 15000));
  await G(() => window.__iw.raus()); await warte(800);

  // ---------- Blöcke in der Welt ----------
  await G(() => { const g = window.__iw; g.stadtBauStart(); });
  ok('Bauen in der Welt hat «Alles wegmachen»', await G(() => !!document.getElementById('sb-alles-weg')));
  await G(() => { const g = window.__iw; g.CFG.ba8.streicheBisPolizei = 3; g.streiche8 = 0; window.__gesagt = []; g.p.rot = 0; for (let i = 0; i < 3; i++) g.stadtSetzen(); });
  ok('Block setzen (Mauer)', await G(() => Object.values(window.__iw.stand.w7.bloecke).some(l => l.length >= 3)));
  // Figur läuft auf die Mauer zu → «Hey!»
  await G(() => { const g = window.__iw, k = Object.keys(g.stand.w7.bloecke)[0].split(',').map(Number); const n = g.npc.find(x => !x.auto); n.obj.visible = true; n.obj.position.set(k[0] * 1.5, 0, k[1] * 1.5 - 1.2); n.obj.rotation.y = 0; n.genervtBis = 0; g.mauerT = 1; g.mauerCheck(0.1); });
  ok('Mauer im Weg: Figur ist genervt «Hey!»', await bis(() => window.__iw.mauerGenervt >= 1 && /Hey!/.test(document.getElementById('sprechtext').textContent + (window.__iw.npcGesagt || []).join(' ')), 5000));
  await p.screenshot({ path: `${out}/b8f-mauer-hey.png` });
  await G(() => { const g = window.__iw; g.p.rot = Math.PI; g.stadtGraben(); });
  ok('Loch graben', await G(() => Object.keys(window.__iw.stand.w7.loecher).length >= 1));
  const y0 = await G(() => { const g = window.__iw, k = Object.keys(g.stand.w7.loecher)[0].split(',').map(Number); const n = g.npc.find(x => !x.auto); window.__lochNpc = n; n.obj.position.set(k[0] * 1.5, 0, k[1] * 1.5); g.lochT = 1; g.w7LochCheck(0.1); return 0; });
  ok('Figur rutscht lustig ins Loch («Hihi»)', await bis(() => window.__iw.lochFall && window.__lochNpc.obj.position.y < -0.5 && (window.__iw.npcGesagt || []).some(s => /Hihi/.test(s)), 6000));
  ok('Figur klettert lachend wieder raus', await bis(() => !window.__iw.lochFall && Math.abs(window.__lochNpc.obj.position.y) < 0.01 && (window.__iw.npcGesagt || []).some(s => /wieder draussen/.test(s)), 45000), JSON.stringify(await G(() => ({ f: !!window.__iw.lochFall, y: window.__lochNpc.obj.position.y, g: window.__iw.npcGesagt, wo: window.__iw.wo }))));
  ok('Polizei erst nach 3 Streichen (nicht schon nach 1 oder 2)', await G(() => window.__iw.streiche8 >= 2 && (window.__iw.streiche8 >= 3) === !!window.__iw.streichPolizei), String(await G(() => window.__iw.streiche8)));
  await G(() => window.__iw.streichZaehlen());
  ok('3. Streich → jemand ruft die Polizei', await bis(() => window.__iw.streichPolizei && /Polizei angerufen/.test(window.__gesagt.join(' ')), 8000));
  await G(() => document.getElementById('sb-alles-weg').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  ok('«Alles wegmachen»: Löcher und Mauern weg', await G(() => !Object.keys(window.__iw.stand.w7.bloecke).length && !Object.keys(window.__iw.stand.w7.loecher).length));
  await G(() => window.__iw.stadtBauEnde());
  await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); });
  ok('Polizei besucht Ryan zu Hause: «Warum hast du das gemacht?»', await bis(() => /Warum hast du/.test(document.getElementById('besuch-pol')?.textContent || ''), 15000));
  await bis(() => !!document.getElementById('besuch-helfen'), 8000); await p.screenshot({ path: `${out}/b8f-polizeibesuch.png` });
  await G(() => document.getElementById('besuch-helfen').click());
  ok('Grüner Knopf «Ich wollte nur helfen» → «Okay, aber mach das nie wieder.»', await bis(() => window.__iw.besuchFertig >= 1 && /nie wieder/.test(window.__gesagt.join(' ')), 15000));
  ok('Kein Gefängnis', await G(() => !window.__iw.stand.gefaengnis));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n' + ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut'); await b.close(); process.exit(fehler ? 1 : 0);
})();
