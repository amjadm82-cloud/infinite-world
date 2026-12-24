// Test Bauauftrag 9 (24.12.2026): Aura, Superkräfte, Bodyguards, Boss, Hacker/Polizei, Rathaus, Abbauen, Möbel, Welt-Reset, Super-Ryan-App, Wunsch-Computer.
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.stack.split('\n').slice(0, 3).join(' '))); p.on('console', m => { if (/Lautprobe/.test(m.text())) console.log(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false }));
    HTMLMediaElement.prototype.play = function () { (window.__audio ||= []).push(this.src.split('/').pop()); setTimeout(() => this.onended?.(), 50); return Promise.resolve(); }; window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; window.__hoerQ = [];
    // Spracherkennung mit mehreren Varianten (wie auf dem Gerät)
    class FakeSR { start() { setTimeout(() => { const x = window.__hoerQ.shift(); if (x) { const alts = Array.isArray(x) ? x : [x]; this.onresult?.({ resultIndex: 0, results: [Object.assign(alts.map(t => ({ transcript: t })), { isFinal: true })] }); } this.onend?.(); }, 300); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
    window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
  const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
  const bis = async (f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f, a)) return true; await warte(300); } return false; };

  await G(() => { localStorage.removeItem('x'); }); await bis(() => !!window.__iw.wortJagd, 20000);
  ok('Buchstaben-Jagd ist eingebaut, Wort-Ziel oben sichtbar', await bis(() => { const b = document.getElementById('wort-jagd'); return b && !b.hidden && b.dataset.wort; }, 30000), await G(() => document.getElementById('wort-jagd')?.textContent));
  // ---------- 1 Minute Autofahrt (simuliert entlang der Strassen) ----------
  await G(() => { const J = window.__iw.wortJagd; if (J) { J.update = () => {}; J.weg(); J.runde = null; document.getElementById('wort-jagd')?.setAttribute('hidden', ''); } });
  await G(() => { const g = window.__iw; g.CFG.ba9.frierSek = 2; g.CFG.ba9.resetCountdown = 6; g.CFG.ba9.grabPolizeiMs = 400; g.CFG.ba9.srSchrittMs = 250; g.CFG.ba9.wunschSek = 2;
    window.__tick = setInterval(() => { try { g.wo === 'welt' ? g.w7Welt(0.1) : g.w7Innen(0.1); g.zeit += 0.1; } catch (e) { window.__tickErr = e.message; } }, 100); });
  const zuNpc = () => G(() => { const g = window.__iw; const n = g.npc.find(n => !n.auto && n.fig && n.obj.visible); g.p.x = n.obj.position.x + 2; g.p.z = n.obj.position.z + 1; g.fig.group.position.set(g.p.x, 0, g.p.z); for (const m of g.npc) if (!m.auto && m.fig) m.obj.visible = true; return true; });
  // ---------- 1) Aura ----------
  const aura = await G(() => { const g = window.__iw; const a = g.fig.group.getObjectByName('ba9-aura'); return { a: !!a, farbe: a && '#' + a.children[0].material.color.getHexString(), power: !!g.ba9PowerAn, brille: !!g.fig.atelierExtras, leiste: !!document.getElementById('ba9-kraft') }; });
  ok('1) Ryan: Aura gold + weiss glänzend, Power-Kleidung + Zauberbrille, Kraft-Knopf ⚡', aura.a && aura.farbe === '#ffd23f' && aura.power && aura.brille && aura.leiste, JSON.stringify(aura));
  // ---------- 2) Superkräfte ----------
  await zuNpc();
  const licht = await G(() => { const g = window.__iw; const n = g.ba9SuperLicht(); return { n, blitz: !!document.querySelector('.ba9-blitz'), reakt: (g.ba9Reakt || []).length }; });
  ok('2) Super-Licht: goldener Glitzer-Blitz, Leute staunen/lachen', licht.blitz && licht.n > 0 && licht.reakt > 0, JSON.stringify(licht));
  const npc0 = await G(() => window.__iw.npc.length);
  const fr = await G(() => { const g = window.__iw; const x = g.ba9Einfrieren(); return { ok: !!x, eis: !!x?.obj.userData.ba9eis }; });
  ok('2) Einfrieren: nächste Figur im Eis-Würfel', fr.ok && fr.eis, JSON.stringify(fr));
  ok('2) …taut nach kurzer Zeit lachend wieder auf', await bis(() => !(window.__iw.ba9Eis || []).length && (window.__iw.ba9Reakt || []).some(r => r.art === 'haha'), 12000));
  const zb = await G(() => { const g = window.__iw; g.stand.w7.bloecke = g.stand.w7.bloecke || {}; const { cx, cz } = g.stadtZiel(); g.stand.w7.bloecke[cx + ',' + cz] = ['stein', 'stein']; g.w7BloeckeZeichnen(); const vor = Object.keys(g.stand.w7.bloecke).length; const r = g.ba9Zauberhaende(); return { r, vor, nach: Object.keys(g.stand.w7.bloecke).length, npc: g.npc.length }; });
  ok('2) Zauberhände: Gegenstand (Blöcke) verschwindet – Menschen nie', zb.r === 'block' && zb.nach === zb.vor - 1 && zb.npc === npc0, JSON.stringify(zb));
  // ---------- 3) Bodyguards ----------
  const gd = await G(() => { const g = window.__iw; return (g.ba9Guards || []).map(x => '#' + x.f.group.children.find(c => c.isMesh)?.material?.color?.getHexString()); });
  const gfarb = await G(() => (window.__iw.ba9Guards || []).length);
  ok('3) Zwei Bodyguards (gelb-glänzend + weiss-glänzend)', gfarb === 2, JSON.stringify(gd));
  const folg = await G(() => { const g = window.__iw; g.ba9GuardBefehl('folgen'); g.p.x += 12; g.fig.group.position.x = g.p.x; for (let i = 0; i < 60; i++) g.ba9GuardUpdate(0.1); return g.ba9Guards.map(x => Math.hypot(x.f.group.position.x - g.p.x, x.f.group.position.z - g.p.z).toFixed(1)); });
  ok('3) Bodyguards laufen mit (folgen)', folg.every(d => +d < 3.5), JSON.stringify(folg));
  await G(() => { window.__hoerQ.push('tanzt mal'); window.__iw.ba9GuardPanel(); }); await G(() => document.getElementById('ba9-g-mic')?.click());
  ok('3) Sprachbefehl «tanzt mal» → Bodyguards tanzen', await bis(() => window.__iw.ba9Guards.every(x => x.modus === 'tanzen'), 15000), await G(() => document.getElementById('ba9-g-status')?.textContent + ' q=' + window.__hoerQ.length));
  const trag = await G(() => { const g = window.__iw; document.getElementById('ba9-g-tragen').click(); g.ba9GuardUpdate(0.1); const y = g.fig.group.position.y; document.getElementById('ba9-g-warten').click(); return { y, m: g.ba9Guards[0].modus }; });
  ok('3) Knöpfe tragen / warten', trag.y > 1.3 && trag.m === 'warten', JSON.stringify(trag));
  await G(() => { window.__iw.ba9GuardBefehl('folgen'); document.getElementById('panel-zu')?.click(); });
  // ---------- 4) Boss ----------
  await zuNpc(); const boss = await G(() => window.__iw.ba9Befehl('tanzen'));
  ok('4) Boss der Welt: Leute tanzen auf Befehl', boss > 0, 'n=' + boss);
  await G(() => window.__iw.ba9BossPanel()); ok('4) Boss-Panel mit Mikrofon, Tanzen, Jubeln, Rakete steuern', await G(() => ['ba9-b-mic', 'ba9-b-tanzen', 'ba9-b-jubeln', 'ba9-b-rakete'].every(i => document.getElementById(i))));
  await G(() => document.getElementById('panel-zu')?.click());
  // ---------- 5) Polizei klopft (Hacker) → Kamera-Bild → Wahrheit → 3 Knöpfe ----------
  await G(() => { const g = window.__iw; g.stand.gefaengnis = null; g.hackerTuerBald = true; const h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); });
  ok('5) Polizei klopft und fragt nach dem Hacker', await bis(() => /gehackt/.test(document.getElementById('tuer-pol')?.textContent || ''), 20000), await G(() => document.getElementById('tuer-pol')?.textContent));
  await bis(() => !!document.getElementById('ba9-p-nichts'), 15000); await G(() => document.getElementById('ba9-p-nichts').click());
  ok('5) «Ich weiss nichts» → Polizei findet selbst ein Kamera-Bild', await bis(() => !!document.querySelector('#ba9-kamerabild img'), 20000));
  await bis(() => !!document.getElementById('ba9-p-ja'), 20000);
  const verl = await G(() => window.__iw.ba9Verlauf.map(x => x.x).join(' | '));
  ok('5) Wahrheit gefunden, niemand anderes beschuldigt', /Niemand anderes|Sonst war niemand/.test(verl) && !/Adam|Gast/.test(verl), verl.slice(0, 300));
  await G(() => document.getElementById('ba9-p-ja').click());
  ok('4) Danach Auswahl mit 3 Knöpfen: Mikrofon / Nein / Ja', await bis(() => ['ba9-h-mic', 'ba9-h-nein', 'ba9-h-ja'].every(i => document.getElementById(i)), 25000));
  await G(() => document.getElementById('ba9-h-nein').click());
  ok('4) «Nein» → keine Rakete', await bis(() => /keine Rakete/.test(document.getElementById('ba9-h-status')?.textContent || ''), 4000) && await G(() => !window.__iw.wacheFlug));
  await warte(1800); await G(() => { window.__hoerQ.push('ja'); window.__iw.ba9RaketeWahl(); }); await G(() => document.getElementById('ba9-h-mic')?.click());
  ok('4) Ins Mikrofon «ja» → Rakete fliegt auf die LEERE Wache', await bis(() => !!window.__iw.wacheFlug || !!window.__iw.wacheFilm, 45000), await G(() => JSON.stringify({ wahl: window.__iw.ba9Wahl, l: window.__iw.hackerRaketeLaeuft })));
  ok('4) Niemand im Gefängnis', await G(() => !window.__iw.stand.gefaengnis));
  await bis(() => !window.__iw.hackerRaketeLaeuft && !window.__iw.wacheFilm, 150000); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); const g = window.__iw; if (g.wo === 'innen') g.raus(); });
  // ---------- 6) Rathaus ----------
  const rh = await G(() => { const g = window.__iw; const R = g.ba9Rathaus; if (!R) return null; g.p.x = R.tuer.x; g.p.z = R.tuer.z; const a = g.w7WeltAktion({ x: R.tuer.x, z: R.tuer.z }); return { a: a?.text }; });
  ok('6) Rathaus (gross, dunkel) mit Eingang', rh && /Rathaus/.test(rh.a), JSON.stringify(rh));
  await G(() => window.__iw.ba9RathausRein()); await warte(800);
  const geld0 = await G(() => window.__iw.stand.geld);
  await G(() => window.__iw.ba9RathausPanel()); await G(() => document.getElementById('ba9-r-boss').click());
  ok('6) «Ich bin der Boss» → Bürgermeister will eine Wette um 100', await bis(() => !!document.getElementById('ba9-r-wette'), 40000), await G(() => JSON.stringify({ st: document.getElementById('ba9-r-status')?.textContent, titel: document.getElementById('panel-titel')?.textContent, hid: document.getElementById('panel').hidden, wo: window.__iw.wo, innen: window.__iw.innen?.def?.id, ges: (window.__gesagt || []).slice(-4) })));
  await G(() => document.getElementById('ba9-r-wette').click());
  ok('6) Wette: 100 abgezogen, Show-Knöpfe Fliegen / Sprung / Super-Licht', await bis(() => !!document.getElementById('ba9-r-licht'), 8000) && (await G(() => window.__iw.stand.geld)) === geld0 - 100);
  await G(() => { document.getElementById('ba9-r-fliegen').click(); }); await warte(400); await G(() => document.getElementById('ba9-r-sprung').click());
  ok('6) Publikum jubelt', await G(() => (window.__iw.ba9Reakt || []).filter(r => r.art === 'jubeln').length >= 8));
  await warte(600); await G(() => document.getElementById('ba9-r-licht').click());
  ok('6) Nach dem Super-Licht: «Okay, okay, du bist der Boss» + 1000 Spielgeld, kein Gefängnis', await bis(() => /du bist der Boss/.test(document.getElementById('ba9-r-status')?.textContent || ''), 40000) && (await G(() => window.__iw.stand.geld)) === geld0 - 100 + 1000 && await G(() => !window.__iw.stand.gefaengnis), await G(v => JSON.stringify({ st: document.getElementById('ba9-r-status')?.textContent, geld: window.__iw.stand.geld - v, bez: window.__iw.ba9RathausBezahlt }), geld0));
  await p.screenshot({ path: out + '/ba9-rathaus.png', timeout: 90000 }).catch(() => {});
  await G(() => { document.getElementById('panel-zu')?.click(); window.__iw.raus(); }); await warte(500);
  // ---------- 7) Boden abbauen ----------
  const abb = await G(() => { const g = window.__iw; const { cx, cz } = g.stadtZiel(); const k = cx + ',' + cz; delete g.stand.w7.bloecke[k]; delete g.stand.w7.loecher[k]; g.stadtAbbauen(); return g.stand.w7.loecher[k] || 0; });
  ok('7) Bug behoben: «Abbauen» auf leerem Boden gräbt jetzt', abb >= 1, 'tiefe=' + abb);
  await G(() => { const g = window.__iw; g.stand.ba9 = {}; g.p.rot += 1; g.ba9Graben(); });
  ok('7) Polizei kommt: «Warum?»', await bis(() => /Warum/.test(document.getElementById('ba9-a-pol')?.textContent || ''), 30000), await G(() => JSON.stringify({ wo: window.__iw.wo, panel: document.getElementById('panel')?.hidden, h: window.__iw.hackerRaketeLaeuft, titel: document.getElementById('panel-titel')?.textContent })));
  await bis(() => !!document.getElementById('ba9-a-spass'), 10000); await G(() => document.getElementById('ba9-a-spass').click());
  ok('7) «Nur zum Spass» → Verwarnung', await bis(() => /Verwarnung/.test(document.getElementById('ba9-a-pol')?.textContent || ''), 15000));
  await bis(() => !!document.getElementById('ba9-a-reset'), 8000); await G(() => document.getElementById('ba9-a-reset').click());
  ok('7) Boden zurücksetzen', await G(() => Object.keys(window.__iw.stand.w7.loecher).length === 0));
  await G(() => { window.__iw.p.rot += 1; window.__iw.ba9Graben(); });
  ok('7) Zweites Mal: freundliches Necken → schwarzes Haus (Gespräch, kein Seil)', await bis(() => window.__iw.innen?.def?.id === 'schwarz9', 20000) && await G(() => !window.__iw.stand.gefaengnis));
  await p.screenshot({ path: out + '/ba9-schwarz.png', timeout: 90000 }).catch(() => {});
  const sa = await G(() => { const g = window.__iw; const pk = g.innen.punkte.find(x => x.w7 === 'ba9-schwarz-pol'); const a = g.w7InnenAktion(pk); a.f(); return a.text; });
  ok('7) Einfrieren den Polizisten → Ryan geht raus', /Einfrieren/.test(sa) && await bis(() => window.__iw.wo === 'welt', 10000), sa);
  // ---------- 8) Möbel ----------
  await G(() => { const g = window.__iw; const h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(800);
  const mb = await G(() => { const i = window.__iw.innen, z = i.zimmer9 || {}; const ks = ['kueche', 'wohnen', 'schlafen', 'arbeit', 'essen'].filter(k => z[k]); let max = 0; for (const a of ks) for (const b of ks) max = Math.max(max, Math.hypot(z[a].x - z[b].x, z[a].z - z[b].z)); return { ks, max: +max.toFixed(1), W: i.W, D: i.D, sitz: i.punkte.filter(p => p.sitz).length }; });
  ok('8) Möbel im ganzen Haus verteilt: Küche, Wohnzimmer (TV), Schlafecke, Arbeitszimmer, Essen', mb.ks.length === 5 && mb.max > mb.W * 0.5 && mb.sitz >= 5, JSON.stringify(mb));
  await G(() => { const g = window.__iw, i = g.innen, z = i.zimmer9.kueche; g.p.x = z.x; g.p.z = z.z - 1.2; g.p.rot = Math.PI; g.kam.yaw = 0; g.kameraUpdate(1); });
  await p.screenshot({ path: out + '/ba9-moebel.png', timeout: 90000 }).catch(() => {});
  await G(() => window.__iw.raus()); await warte(500);
  // ---------- 10) Super-Ryan-App ----------
  await G(() => window.__iw.handy.oeffnen()); await warte(300);
  const ic = await G(() => { const b = document.getElementById('h-superryan'); const s = b?.querySelector('.ic'); return b && { t: s.textContent, bg: getComputedStyle(s).backgroundColor, c: getComputedStyle(s).color }; });
  ok('10) Handy-App «Super Ryan»: schwarzes Icon mit weissem R', ic && ic.t === 'R' && ic.bg === 'rgb(0, 0, 0)' && ic.c === 'rgb(255, 255, 255)', JSON.stringify(ic));
  await G(() => document.getElementById('h-superryan').click()); await warte(600);
  await G(() => { const f = document.getElementById('sr-feld'); f.value = 'Wer bist du?'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); });
  ok('10) Mit Super Ryan sprechen (offline)', await bis(() => /Helfer in deinem Handy/.test(document.getElementById('sr-chat')?.textContent || ''), 5000));
  await G(() => document.getElementById('sr-geschichte').click());
  ok('10) Geschichte: Boss für einen Tag … «ich feuere alle» … Ryan ist wieder Boss (Glitzer-Blitz, dreht sich, lacht)', await bis(() => window.__iw.srGeschichteFertig >= 1, 15000) && /feuere alle/.test(await G(() => document.getElementById('sr-chat').textContent)));
  await G(() => document.getElementById('panel-zu')?.click());
  // ---------- 11) Wunsch-Computer ----------
  const wunsch = async (txt) => { await G(() => window.__iw.wunschHelferPanel()); await warte(300); await G(t => { document.getElementById('wunsch-text').value = t; document.getElementById('wunsch-auf').click(); }, txt); await warte(400); };
  await G(() => { const g = window.__iw; g.stand.ba8Kraft = {}; g.kraftAnwenden?.(); });
  await wunsch('Ich will fliegen');
  const wc = await G(() => ({ s: !!document.getElementById('wc-schirm'), zeit: document.getElementById('wc-zeit')?.textContent }));
  ok('11) Sicherer Wunsch «fliegen»: Bildschirm mit geschätzter Zeit (~10 s)', wc.s && /Sekunden/.test(wc.zeit), JSON.stringify(wc));
  ok('11) …und wird sofort erfüllt', await bis(() => !!window.__iw.stand.ba8Kraft?.fliegen, 15000));
  await wunsch('ein lustiges Monster'); ok('11) «lustiges Monster» erlaubt und sofort', await G(() => !!document.getElementById('wc-schirm')));
  await warte(3500); await G(() => document.getElementById('panel-zu')?.click());
  await wunsch('ein Schloss mit Rutsche, Pool, Kino, Garten, Zoo und Achterbahn');
  const gross = await G(() => ({ zeit: document.getElementById('wunsch-zeit')?.textContent, papa: !!document.getElementById('wunsch-schicken') }));
  ok('11) Grosse Liste: ~2 Stunden + grüner Knopf «An Papa schicken»', /2 Stunden/.test(gross.zeit || '') && gross.papa, JSON.stringify(gross));
  await G(() => document.getElementById('panel-zu')?.click());
  ok('Filter: Pistole und Schwert bleiben verboten', await G(() => { const g = window.__iw; return g.adminWunsch('ein Schwert', 't', null, null) === false && g.adminWunsch('eine Pistole', 't', null, null) === false; }));
  // ---------- 9) Welt-Reset ----------
  const geldVor = await G(() => { const g = window.__iw; window.__gesendet = []; const s = g.netz.senden.bind(g.netz); g.netz.senden = d => { window.__gesendet.push(d); s(d); }; g.ba9ResetStart(); return g.stand.geld; });
  ok('9) Nachricht an alle Mitspieler + Countdown', await bis(() => /Welt-Reset in \d/.test(document.getElementById('ba9-reset-box')?.textContent || ''), 8000) && await G(() => window.__gesendet.some(d => d.typ === 'ba9reset' && d.phase === 'start')), await G(() => JSON.stringify({ box: document.getElementById('ba9-reset-box')?.textContent, ges: window.__gesendet })));
  ok('9) Welt zerfällt in Blöcke', await bis(() => !!window.__iw.welt.getObjectByName('ba9-wuerfel'), 15000));
  await p.screenshot({ path: out + '/ba9-reset.png', timeout: 90000 }).catch(() => {});
  ok('9) Zeit-Reset: Welt baut sich neu auf, alle sicher in Ryans Haus, niemand verliert Geld', await bis(() => !window.__iw.ba9ResetLauf && window.__iw.wo === 'innen', 40000) && await G(v => window.__iw.stand.geld === v && !window.__iw.welt.getObjectByName('ba9-wuerfel') && (window.__iw.ba9Versteckt || []).length === 0, geldVor));
  ok('9) Auf dem Bildschirm: «Warum hast du das gemacht, Ryan?» + Mikrofon', await bis(() => /Warum hast du das gemacht, Ryan/.test(document.getElementById('ba9-warum')?.textContent || '') && !!document.getElementById('ba9-w-mic'), 8000));
  await G(() => { if (!document.getElementById('ba9-w-mic')) window.__iw.ba9WarumPanel('Ryan', true); window.__hoerQ.push('Weil ich der Boss bin'); document.getElementById('ba9-w-mic').click(); });
  ok('9) Ryans Antwort geht an alle Mitspieler', await bis(() => window.__gesendet.some(d => d.phase === 'antwort' && /Boss/.test(d.x)), 8000));
  ok('9) Fremde Nachrichten werden ignoriert', await G(() => { const g = window.__iw; const vor = g.ba9ResetZahl; g.netzDaten('fremd', { typ: 'ba9reset', phase: 'start', name: 'X', s: 1 }); return !g.ba9ResetLauf && g.ba9ResetZahl === vor; }));
  // ---------- Adam: blau; Gast: keine Superkräfte ----------
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push('adam: ' + e.message)); await p2.goto('https://iw.test/?p=adam'); await p2.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p2.tap('#start-knopf'); await warte(4000);
  const ad = await p2.evaluate(() => { const g = window.__iw; const a = g.fig.group.getObjectByName('ba9-aura'); return { farbe: a && '#' + a.children[0].material.color.getHexString(), guards: (g.ba9Guards || []).length, g1: g.ba9Guards && '#' + g.ba9Guards[0].f.group.children.find(c => c.isMesh)?.material?.color?.getHexString() }; });
  ok('1+3) Adam: Aura blau + weiss, zwei Bodyguards', ad.farbe === '#2f80ed' && ad.guards === 2, JSON.stringify(ad)); await p2.close();
  const p3 = await ctx.newPage(); await p3.goto('https://iw.test/?p=gast1'); await p3.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p3.tap('#start-knopf'); await warte(4000);
  ok('Gast: keine Superkräfte, keine Bodyguards, kein Welt-Reset', await p3.evaluate(() => !document.getElementById('ba9-kraft') && !window.__iw.ba9Guards && !window.__iw.fig.group.getObjectByName('ba9-aura') && window.__iw.ba9SuperLicht() === 0)); await p3.close();
  ok('Keine Fehler in der Konsole', errs.length === 0 && !(await G(() => window.__tickErr)), errs.slice(0, 3).join(' | ') + ' ' + (await G(() => window.__tickErr || '')));
  console.log('\n' + (fehler ? `❌ ${fehler} Fehler` : '✅ alles gut')); await b.close(); process.exit(fehler ? 1 : 0);
})();
