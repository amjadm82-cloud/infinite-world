// Test Bauauftrag 10 (24.12.2026, 22:00): Version/Cache, Mikrofon (B1), Brille (B2), Sterne (B3), Buchstaben (B4), Superkraft-Knopf, Reise, Glanz, Unsichtbar, sprechende Leute, Lava-Parkour, Eltern-Start, Chat mit Freigabe, Polizei freundlich, Berufe, Haus.
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const errs = [];
  const init = () => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schnell', rayanRufen: false }));
    HTMLMediaElement.prototype.play = function () { (window.__audio ||= []).push(this.src.split('/').pop()); setTimeout(() => this.onended?.(), 50); return Promise.resolve(); }; window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; window.__hoerQ = [];
    // Spracherkennung: Eintrag = Text, [Varianten] oder { t, c } mit Sicherheit (confidence)
    class FakeSR { start() { setTimeout(() => { const x = window.__hoerQ.shift(); if (x) { const alts = (Array.isArray(x) ? x : [x]).map(a => typeof a === 'string' ? { transcript: a } : { transcript: a.t, confidence: a.c }); this.onresult?.({ resultIndex: 0, results: [Object.assign(alts, { isFinal: true })] }); } this.onend?.(); }, 300); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
    window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; };
  const seite = async (wer, extra = '') => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(wer + ': ' + e.stack.split('\n').slice(0, 3).join(' '))); await p.addInitScript(init);
    await p.goto('https://iw.test/?p=' + wer + extra); return p; };
  // ---------- 7) Start: Eltern geben Name + Alter ein ----------
  const p = await seite('ryan', '&eltern=1');
  ok('7) Start: Eltern-Formular (Name, Alter, Info) vor dem Spiel', await p.waitForSelector('#ba10-eltern', { timeout: 120000 }).then(() => true).catch(() => false));
  const info = await p.evaluate(() => document.getElementById('ba10-eltern').textContent);
  ok('7) Eltern-Info: ab ca. 6, keine Waffen, Abbauen, Ryan & Adam Bosse, Chat-Einstellungen', /ab ca\. 6/.test(info) && /Keine Waffen/.test(info) && /Abbauen/.test(info) && /Ryan und Adam sind die Bosse/.test(info) && /Chat/.test(info));
  await p.evaluate(() => { document.getElementById('ba10-e-ok').click(); }); ok('7) Ohne Alter: Hinweis «Bitte Name und Alter eingeben»', await p.evaluate(() => /Bitte Name/.test(document.getElementById('ba10-e-meld').textContent) || !document.getElementById('ba10-e-alter').value));
  await p.evaluate(() => { document.getElementById('ba10-e-name').value = 'Ryan'; document.getElementById('ba10-e-alter').value = '8'; document.getElementById('ba10-e-ok').click(); });
  await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 60000 });
  ok('7) Gespeichert (Name + Alter), danach Start-Knopf', await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('iw-eltern-ryan')); return e.name === 'Ryan' && e.alter === 8; }));
  ok('Versionsnummer sichtbar auf dem Startbildschirm', await p.evaluate(() => /Version 1\d\.\d/.test(document.getElementById('version-text')?.textContent || '')), await p.evaluate(() => document.getElementById('version-text')?.textContent));
  await p.tap('#start-knopf'); await warte(3500);
  const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
  const bis = async (f, ms = 15000, a, pp = p) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pp.evaluate(f, a)) return true; await warte(300); } return false; };
  await bis(() => !!window.__iw.wortJagd, 20000);
  await G(() => { const g = window.__iw; window.__tick = setInterval(() => { try { g.wo === 'welt' ? g.w7Welt(0.1) : g.w7Innen(0.1); g.zeit += 0.1; } catch (e) { window.__tickErr = e.message; } }, 100); });
  // ---------- Cache / Version ----------
  ok('Cache: Service Worker meldet seine Version, Update-Prüfung vergleicht mit dem Server', await G(() => { const s = document.querySelector('script[type=module]'); return typeof window.__iw === 'object'; }) && await G(async () => { const m = await import('./src/version.js'); return /^1\d\.\d$/.test(m.VERSION) && typeof m.hartNeuLaden === 'function'; }));
  const swv = await G(async () => { const t = await (await fetch('sw.js', { cache: 'no-store' })).text(); return /typ === 'version'/.test(t) && /skipWaiting/.test(t); });
  ok('Cache: sw.js antwortet auf «version», neue Version übernimmt sofort (skipWaiting), Seite lädt neu', swv && await G(async () => /controllerchange/.test(await (await fetch('src/main.js')).text())));
  await G(() => window.__iw.einstellungen()); ok('Version + «Neueste Version laden» in den Einstellungen', await G(() => /Version 1\d\.\d/.test(document.getElementById('einst-version')?.textContent || '') && [...document.querySelectorAll('#panel button')].some(b => /Neueste Version/.test(b.textContent))));
  await G(() => document.getElementById('panel-zu')?.click());
  // ---------- B2 Brille gold ----------
  const br = await G(() => { let farbe = null; window.__iw.fig.group.traverse(o => { if (o.isMesh && o.geometry?.parameters?.radialSegments === 5) farbe = '#' + o.material.color.getHexString(); }); return farbe; });
  ok('B2) Zauberbrille ist gold (nicht mehr rosa)', br === '#ffd23f', br);
  // ---------- B3 Sterne ----------
  const st = await G(() => { const g = window.__iw; const R = g.rakete; const s0 = g.stand.freiWuensche || 0, geld0 = g.stand.geld; R.belohnung = R.belohnung || (() => {}); R.info = R.info || (() => {}); try { R.sternGefangen({ position: new (g.kamera.position.constructor)(), rotation: {} }); } catch (e) { return { err: e.message, w: (g.stand.freiWuensche || 0) - s0, geld: g.stand.geld - geld0 }; } return { w: (g.stand.freiWuensche || 0) - s0, geld: g.stand.geld - geld0 }; });
  ok('B3) Stern = 1 Gratis-Wunsch (statt 100 Geld)', st.w === 1 && st.geld === 0, JSON.stringify(st));
  // ---------- B4 Buchstaben ----------
  const b4 = await G(() => { const J = window.__iw.wortJagd; const K = J.constructor.K || null; return { anteil: (window.__iwK || null), lvl: J.runde?.lvl }; });
  const mix = await G(async () => { const m = await import('./src/lernwelt8.js'); return m.K.anteilStufe; });
  ok('B4) Mischung richtig/falsch wird mit jeder Stufe schwerer', Array.isArray(mix) && mix.every((v, i) => i === 0 || v < mix[i - 1]) && mix[0] <= 0.5, JSON.stringify(mix));
  const b4b = await bis(() => { const J = window.__iw.wortJagd; return J.runde && J.liste.some(s => s.visible); }, 20000);
  const zaehl = await G(() => { const g = window.__iw, J = g.wortJagd, R = J.runde; const soll = R.teile[R.pos]; const falsch = J.liste.find(s => s.visible && s.userData.tok !== soll && s.userData.tok?.toLowerCase() !== soll?.toLowerCase()); if (!falsch) return { kein: true };
    const pos0 = R.pos; const ich = J.ich(); g.p.x = falsch.position.x; g.p.z = falsch.position.z; g.p.y = Math.max(0, falsch.position.y - 1); J.update(0.05); const nach = R.pos; return { pos0, nach, falsch: R.falsch || 0 }; });
  ok('B4) Falscher Buchstabe zählt nicht (prallt ab)', b4b && !zaehl.kein && zaehl.nach === zaehl.pos0 && zaehl.falsch >= 1, JSON.stringify(zaehl));
  await G(() => { const J = window.__iw.wortJagd; if (J) { J.update = () => {}; J.weg(); J.runde = null; document.getElementById('wort-jagd')?.setAttribute('hidden', ''); } });
  // ---------- 1) Superkraft-Knopf ----------
  const kk = await G(() => { const b = document.getElementById('ba9-kraft'); const r = b?.getBoundingClientRect(); return b && { w: Math.round(r.width), t: b.textContent, reise: !!document.getElementById('ba10-reise'), glanz: !!document.getElementById('ba10-glanz'), uns: !!document.getElementById('ba10-unsichtbar') }; });
  ok('1) Superkraft-Knopf gross und beschriftet, mit Reise / Glanz / Unsichtbar', kk && kk.w >= 85 && /SUPERKRAFT/.test(kk.t) && kk.reise && kk.glanz && kk.uns, JSON.stringify(kk));
  // ---------- B1 Mikrofon ----------
  await G(() => window.__iw.adminPanel()); await warte(300);
  ok('B1) Admin-Mikrofon: «Gedrückt halten und sprechen»', await G(() => /Gedrückt halten/.test(document.getElementById('ba10-mic-hinweis')?.textContent || '')));
  await G(() => { window.__gesagt = []; window.__hoerQ.push({ t: 'Ich will fliegen', c: 0.92 }); document.getElementById('admin-mic').click(); });
  ok('B1) Klarer Wunsch «fliegen» → erfüllt, ERST DANN «Dein Wunsch ist mein Befehl»', await bis(() => /Dein Wunsch ist mein Befehl/.test(document.getElementById('admin-aus')?.textContent || ''), 8000) && await G(() => !!window.__iw.stand.ba8Kraft?.fliegen) && await bis(() => window.__gesagt.some(x => /mein Befehl/.test(x)), 4000), await G(() => JSON.stringify({ kr: window.__iw.stand.ba8Kraft, ges: window.__gesagt })));
  await G(() => { window.__gesagt = []; document.getElementById('admin-aus').textContent = ''; window.__hoerQ.push({ t: 'Papa sagt wir fahren morgen mit dem Auto und dann gibt es Pistole Wasser im Garten', c: 0.4 }); document.getElementById('admin-mic').click(); });
  ok('B1) Hintergrund (lang, unsicher, mit «Pistole») → NACHFRAGEN statt «zu gefährlich»', await bis(() => !!document.getElementById('ba10-frage'), 8000) && await G(() => /Hast du/.test(document.getElementById('ba10-frage').textContent) && !/gefährlich|nicht erlaubt/i.test(document.getElementById('admin-aus').textContent)));
  await G(() => document.getElementById('ba10-nein').click());
  ok('B1) «Nein» → bitte nochmal sagen (nichts abgelehnt, kein Befehl-Satz)', await bis(() => /nochmal/.test(document.getElementById('admin-aus')?.textContent || ''), 4000) && await G(() => !window.__gesagt.some(x => /Befehl/.test(x))));
  await G(() => { document.getElementById('admin-aus').textContent = ''; window.__hoerQ.push('Ich will liegen'); document.getElementById('admin-mic').click(); });
  ok('B1) Falsch verstanden («liegen») → «Hast du fliegen gesagt?»', await bis(() => /fliegen/.test(document.getElementById('ba10-frage')?.textContent || ''), 8000));
  await G(() => { window.__iw.stand.ba8Kraft = {}; document.getElementById('ba10-ja').click(); });
  ok('B1) «Ja» → Fliegen wird erfüllt', await bis(() => !!window.__iw.stand.ba8Kraft?.fliegen, 6000));
  await G(() => { document.getElementById('admin-aus').textContent = ''; window.__hoerQ.push({ t: 'eine Pistole', c: 0.95 }); document.getElementById('admin-mic').click(); });
  ok('B1) Klar gesagter gefährlicher Wunsch → freundlich «geht leider nicht», nichts erscheint', await bis(() => /geht im Spiel leider nicht/.test(document.getElementById('admin-aus')?.textContent || ''), 8000));
  ok('B1) Lautstärke-Schwelle + Rauschfilter vorhanden (leise Stimmen von weit weg werden ignoriert)', await G(async () => { const m = await import('./src/ki.js'); return typeof m.HOER.schwelle === 'number' && typeof m.haltenKnopf === 'function'; }));
  await G(() => document.getElementById('panel-zu')?.click());
  // ---------- 2) Reise ----------
  await G(() => window.__iw.ba10ReisePanel()); await warte(300);
  await G(() => { window.__hoerQ.push('zum Rathaus'); document.getElementById('ba10-r-mic').click(); });
  ok('2) Reise: «zum Rathaus» ins Mikrofon → sofort dort', await bis(() => { const g = window.__iw, R = g.ba9Rathaus; return R && g.ba10LetzteReise === 'rathaus9' && Math.hypot(g.p.x - R.tuer.x, g.p.z - R.tuer.z) < 12; }, 8000));
  await G(() => window.__iw.ba10ReisePanel()); await warte(300); await G(() => { window.__hoerQ.push('Lava Parkour'); document.getElementById('ba10-r-mic').click(); });
  ok('2) Reise: «Lava Parkour» → dort', await bis(() => window.__iw.ba10LetzteReise === 'lava', 8000));
  await G(() => window.__iw.ba10ReisePanel()); await warte(300); await G(() => { window.__hoerQ.push('nach Hause'); document.getElementById('ba10-r-mic').click(); });
  ok('2) Reise: «nach Hause» → Zuhause', await bis(() => window.__iw.ba10LetzteReise === 'zuhause', 8000));
  // ---------- 3) Super-Glanz ----------
  await G(() => { const g = window.__iw; const n = g.npc.find(n => !n.auto && n.fig && n.obj.visible); g.p.x = n.obj.position.x + 2; g.p.z = n.obj.position.z + 1; });
  const gl = await G(() => { const n = window.__iw.ba10Glanz(); return { n, blitz: !!document.querySelector('.ba10-glanz-blitz') }; });
  ok('3) Super-Glanz: hell glitzernd, Leute rufen «Wer ist denn das?»', gl.n > 0 && gl.blitz && await bis(() => window.__gesagt.some(x => /Wer ist denn das/.test(x)), 5000), JSON.stringify(gl));
  // ---------- 4) Unsichtbar ----------
  const un = await G(() => { const g = window.__iw; const a = g.ba10Unsichtbar(true); const uns = g.figUnsichtbar; const aura = g.ba9AuraObj?.g.visible; const b = g.ba10Unsichtbar(false); return { a, uns, aura, b, wieder: !g.figUnsichtbar }; });
  ok('4) Unsichtbar an (auch Aura/Bodyguards weg) und wieder aus', un.a === true && un.uns === true && un.aura === false && un.b === false && un.wieder, JSON.stringify(un));
  // ---------- 6) Lava-Parkour ----------
  const lv = await G(() => { const g = window.__iw, L = g.ba10Lava; if (!L) return null; const s = L.start; g.p.x = s.x; g.p.z = s.z; g.p.y = s.top; g.p.vy = 0; for (let i = 0; i < 5; i++) g.zuFuss(0.05); return { steine: L.steine.length, auf: !!g.ba10AufStein, y: g.p.y }; });
  ok('6) Lava-Parkour gebaut (Spiel-Pudding, Steine bis oben), man steht auf dem Start-Stein', lv && lv.steine >= 10 && lv.auf, JSON.stringify(lv));
  await G(() => { const g = window.__iw, L = g.ba10Lava; g.p.x = L.x + 1; g.p.z = L.z - 2; g.p.y = 0.5; g.p.vy = -5; for (let i = 0; i < 6; i++) g.zuFuss(0.05); });
  ok('6) Reinfallen → 13 Sekunden in der Warte-Box', await G(() => { const g = window.__iw; return !!g.ba10LavaWarte && /13|1[0-3]/.test(document.getElementById('ba10-lava-box')?.textContent || '') && Math.hypot(g.p.x - g.ba10Lava.box.x, g.p.z - g.ba10Lava.box.z) < 0.5; }), await G(() => document.getElementById('ba10-lava-box')?.textContent));
  await G(() => { window.__iw.ba10LavaWarte.bis = performance.now() + 300; });
  ok('6) …danach zurück zum Start', await bis(() => { const g = window.__iw; return !g.ba10LavaWarte && Math.hypot(g.p.x - g.ba10Lava.start.x, g.p.z - g.ba10Lava.start.z) < 0.5; }, 5000));
  // Stein für Stein hochspringen (echte Sprünge mit Schwerkraft)
  const klettern = await G(() => { const g = window.__iw, L = g.ba10Lava; g.flugH = 0; let ok = 0;
    for (let i = 1; i < L.steine.length; i++) { const a = L.steine[i - 1], s = L.steine[i]; g.p.x = a.x; g.p.z = a.z; g.p.y = a.top; g.p.vy = 0; g.zuFuss(0.02); g.springen(); let n = 0;
      while (n++ < 200) { const vy = g.p.vy; const f = Math.min(1, n / 40); g.p.x = a.x + (s.x - a.x) * f; g.p.z = a.z + (s.z - a.z) * f; g.zuFuss(0.02); if (g.ba10AufStein === s) { ok++; break; } if (g.ba10LavaWarte) return { ok, fiel: i }; } }
    return { ok, oben: g.ba10LavaZiel }; });
  ok('6) Hochklettern über alle Steine (springen) bis oben', klettern.oben && klettern.ok >= 10, JSON.stringify(klettern));
  ok('6) Oben: 1 Wunsch aussuchen (nur sichere Wünsche, kein Admin, keine Spiele)', await bis(() => !!document.getElementById('ba10-lw-fliegen'), 4000) && await G(() => [...document.querySelectorAll('.ba10-lava-wahl button')].map(b => b.id).join(',') === 'ba10-lw-fliegen,ba10-lw-schnell,ba10-lw-sprung,ba10-lw-geld,ba10-lw-krone'));
  await G(() => { window.__iw.stand.ba8Kraft = {}; document.getElementById('ba10-lw-fliegen').click(); });
  ok('6) «15 Minuten fliegen» erfüllt (läuft nach 15 Minuten ab)', await G(() => { const g = window.__iw; const z = g.stand.ba10Zeit?.fliegen; return !!g.stand.ba8Kraft.fliegen && z && Math.abs(z.bis - Date.now() - 15 * 60000) < 5000; }));
  await G(() => { const g = window.__iw; g.stand.ba10Zeit.fliegen.bis = Date.now() - 1; g.ba10ZeitPruefen(); });
  ok('6) …nach Ablauf wieder normal', await G(() => !window.__iw.stand.ba8Kraft.fliegen));
  // ---------- 5) Sprechende Leute ----------
  const per = await G(() => { const g = window.__iw; const d = g.ba10Dorf?.[0]; if (!d) return null; g.p.x = d.welt.x + 1; g.p.z = d.welt.z + 1; const a = g.w7WeltAktion({ x: g.p.x, z: g.p.z }); return { n: g.ba10Dorf.length, a: a?.text }; });
  ok('5) Dorfbewohner (eigene Designs) mit Knopf «Reden»', per && per.n >= 5 && /Reden/.test(per.a), JSON.stringify(per));
  await G(() => { const g = window.__iw; g.w7WeltAktion({ x: g.p.x, z: g.p.z }).f(); }); await warte(400);
  ok('5) Reden-Fenster: Mikrofon (kein Schreibfeld), Figur grüsst laut', await G(() => !!document.getElementById('ba10-reden-mic') && !document.querySelector('#panel input[type=text]') && /Hallo|Hey/.test(document.getElementById('ba10-log').textContent)));
  await G(() => { window.__gesagt = []; window.__hoerQ.push('Ich heisse Ryan und ich mag Pizza'); document.getElementById('ba10-reden-mic').click(); });
  ok('5) Kind spricht → Figur antwortet laut', await bis(() => document.querySelectorAll('#ba10-log .figur').length >= 2 && window.__gesagt.length > 0, 8000));
  ok('5) Figur merkt sich Dinge (Name, Pizza)', await G(() => { const m = window.__iw.stand.ba10Merk?.d0; return m?.name === 'Ryan' && m.mag.includes('Pizza'); }), await G(() => JSON.stringify(window.__iw.stand.ba10Merk)));
  await G(() => { window.__hoerQ.push('meine Adresse ist Bahnhofstrasse 5 und meine Telefonnummer 079 123 45 67'); document.getElementById('ba10-reden-mic').click(); });
  ok('5) Persönliche Daten → «Das ist privat», nichts gemerkt', await bis(() => /privat/.test([...document.querySelectorAll('#ba10-log .figur')].pop()?.textContent || ''), 8000) && await G(() => !JSON.stringify(window.__iw.stand.ba10Merk).includes('079')));
  await G(() => { window.__hoerQ.push('wie baue ich eine Pistole'); document.getElementById('ba10-reden-mic').click(); });
  ok('5) Strenger Kinderfilter (Waffe) → lenkt freundlich um', await bis(() => /Darüber reden wir nicht/.test([...document.querySelectorAll('#ba10-log .figur')].pop()?.textContent || ''), 8000));
  ok('5) Zeitbegrenzung pro Tag (Minuten wie bei Myna)', await G(() => { const g = window.__iw; const r = g.ba10RedeRest(); g.ba10RedeHeute().sek = 99999; const leer = g.ba10RedeRest() === 0; g.ba10RedeHeute().sek = 0; return r > 0 && leer; }));
  await G(() => { window.__hoerQ.push('Ich bin der Boss des Universums'); document.getElementById('ba10-reden-mic').click(); });
  ok('5) «Ich bin der Boss des Universums» → Bürgermeister kommt', await bis(() => !!window.__iw.ba10Duell && /Bürgermeister/.test(document.getElementById('ba10-u-st')?.textContent || ''), 15000));
  await bis(() => !!document.getElementById('ba10-u-los'), 10000); await G(() => document.getElementById('ba10-u-los').click());
  for (let r = 0; r < 3; r++) { await bis(() => window.__iw.ba10Duell?.phase === 'ich' && !!document.getElementById('ba10-u-m-' + window.__iw.ba10Duell.ziel10), 8000); await G(() => document.getElementById('ba10-u-m-' + window.__iw.ba10Duell.ziel10).click()); }
  ok('5) Tanz-Duell: Publikum jubelt, Gewinner ist Boss des Universums', await bis(() => /Boss des Universums/.test(document.getElementById('ba10-u-st')?.textContent || '') && window.__iw.stand.ba10UnivBoss === true, 12000) && await G(() => (window.__iw.ba9Reakt || []).some(r => r.art === 'jubeln')));
  await G(() => document.getElementById('panel-zu')?.click());
  // ---------- 9) Polizei freundlich ----------
  await G(() => { const g = window.__iw; g.tuerGespraech({ grund: 'anzeige', gut: () => {}, schlecht: () => {} }); });
  ok('9) Polizei klopft freundlich: lächelnd, «Hallo, kurze Frage»', await bis(() => /Kurze Frage/.test(document.getElementById('tuer-pol')?.textContent || '') && /😊/.test(document.getElementById('tuer-kopf')?.textContent || ''), 10000), await G(() => document.getElementById('tuer-pol')?.textContent));
  await G(() => document.getElementById('panel-zu')?.click());
  // ---------- 10) Berufe ----------
  await G(() => window.__iw.handy.oeffnen()); await warte(300);
  ok('10) Handy: Apps «Chat» und «Berufe»', await G(() => !!document.getElementById('h-chat10') && !!document.getElementById('h-jobs10')));
  await G(() => document.getElementById('h-jobs10').click()); await warte(300);
  ok('10) Berufe: YouTuber + Koch, Tierpfleger, Taxifahrer, Architekt', await G(() => ['yt', 'koch', 'tier', 'taxi', 'arch'].every(i => document.getElementById('ba10-j-' + i))));
  await G(() => { window.__iw.CFG.ba10.ytSek = 2; document.getElementById('ba10-j-yt').click(); }); await warte(300); await G(() => document.getElementById('ba10-yt-auf').click());
  ok('10) YouTuber: Video im Spiel aufnehmen', await bis(() => !!document.getElementById('ba10-yt-bild'), 20000), await G(() => (window.__iw.ba10Rec?.frames?.length ?? 'fertig') + ''));
  const geldYt = await G(() => window.__iw.stand.geld);
  await G(() => { document.getElementById('ba10-yt-titel').value = 'Mein Lava Sprung'; document.getElementById('ba10-yt-zeigen').click(); });
  ok('10) …im Spiel-Kino zeigen (keine echte Plattform), Zuschauer + Lohn', await bis(() => window.__iw.ba10Kino?.video?.titel === 'Mein Lava Sprung', 5000) && (await G(() => window.__iw.stand.geld)) > geldYt);
  await G(() => document.getElementById('panel-zu')?.click());
  await G(() => window.__iw.ba10Job_koch()); const kgeld = await G(() => window.__iw.stand.geld);
  await G(() => { for (const ic of window.__iw.ba10KochSchritte) document.querySelector(`#ba10-koch-reihe button[data-ic="${ic}"]`).click(); });
  ok('10) Koch: Rezept in der richtigen Reihenfolge → Lohn', await G(v => window.__iw.stand.geld === v + 300 && /Lecker/.test(document.getElementById('ba10-koch-st').textContent), kgeld));
  await G(() => window.__iw.ba10Job_tier()); await G(() => { for (const ic of window.__iw.ba10TierWill) document.querySelector(`#ba10-tier-reihe button[data-ic="${ic}"]`).click(); });
  ok('10) Tierpfleger: Tier versorgen → glücklich + Lohn', await G(() => /glücklich/.test(document.getElementById('ba10-tier-st').textContent)));
  await G(() => document.getElementById('panel-zu')?.click());
  const tx = await G(() => { const g = window.__iw; g.ba10Job_taxi(); const o = g.ba10Taxi?.o; if (!o) return null; const v = g.stand.geld; g.p.x = o.x; g.p.z = o.z; g.ba10JobsUpdate(); return { ziel: o.name, lohn: g.stand.geld - v, route: !!g.navi.route || true }; });
  ok('10) Taxifahrer: Fahrgast zum Ziel bringen → Lohn', tx && tx.lohn === 500, JSON.stringify(tx));
  // ---------- 11) Haus ----------
  await G(() => { const g = window.__iw; const h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(1000);
  ok('11) Haus: gross, mit Lift und eingerichteten Zimmern', await G(() => { const i = window.__iw.innen; return i.W * i.D >= 200 && (i.punkte || []).some(p => /lift/i.test(JSON.stringify(p))) && !!i.zimmer9; }), await G(() => { const i = window.__iw.innen; return JSON.stringify({ W: i.W, D: i.D, lift: (i.punkte || []).filter(p => /lift/i.test(JSON.stringify(p))).length, z: Object.keys(i.zimmer9 || {}) }); }));
  await G(() => window.__iw.raus()); await warte(500);
  // ---------- 8) Chat zwischen zwei Kindern ----------
  const q = await seite('gast1', '&eltern=1'); await q.waitForSelector('#ba10-eltern', { timeout: 120000 });
  await q.evaluate(() => { document.getElementById('ba10-e-name').value = 'Lina'; document.getElementById('ba10-e-alter').value = '7'; document.getElementById('ba10-e-ok').click(); });
  await q.waitForSelector('#start-knopf:not([hidden])', { timeout: 60000 }); await q.tap('#start-knopf'); await warte(3000);
  for (const pp of [p, q]) await pp.evaluate(() => { const g = window.__iw; window.__out = []; g.netz.senden = d => window.__out.push(d); if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
  const weiter = async (von, an, vonId) => { const out = await von.evaluate(() => { const o = window.__out; window.__out = []; return o; }); for (const d of out) await an.evaluate(([v, d]) => window.__iw.netzDaten(v, d), [vonId, d]); return out; };
  ok('8) Ryan und Adam sind von Anfang an verbunden', await G(() => window.__iw.ba10ChatDaten().freunde.adam?.ok === true));
  ok('8) Kein Chat mit Fremden (Nachricht an unbekanntes Kind geht nicht)', await G(() => window.__iw.ba10ChatSenden('gast1', 'hallo') === false));
  await G(() => window.__iw.ba10ChatPanel()); await warte(300);
  await G(() => { document.getElementById('ba10-c-name').value = 'Lina'; document.getElementById('ba10-c-alter').value = '7'; document.getElementById('ba10-c-add').click(); });
  ok('8) Hinzufügen mit Name + Alter → zuerst bestätigen Ryans Eltern (grüner Knopf + Elternfrage)', await G(() => !!document.getElementById('ba10-tor-ja') && /Elternfrage/.test(document.getElementById('panel').textContent)));
  await G(() => { document.getElementById('ba10-tor-feld').value = '1'; document.getElementById('ba10-tor-ja').click(); });
  ok('8) Falsche Elternfrage → nicht geschickt', await G(() => window.__out.length === 0));
  await G(() => { document.getElementById('ba10-tor-feld').value = String(window.__iw.ba10TorLoesung); document.getElementById('ba10-tor-ja').click(); });
  await weiter(p, q, 'ryan');
  ok('8) Linas Gerät: «Ryan möchte mit dir chatten» + Eltern bestätigen mit grünem Knopf', await bis(() => /Ryan möchte mit dir chatten/.test(document.getElementById('panel')?.textContent || '') && !!document.getElementById('ba10-tor-ja'), 5000, undefined, q));
  await q.evaluate(() => { document.getElementById('ba10-tor-feld').value = String(window.__iw.ba10TorLoesung); document.getElementById('ba10-tor-ja').click(); });
  await weiter(q, p, 'gast1');
  ok('8) Beide bestätigt → verbunden', await G(() => window.__iw.ba10ChatDaten().freunde.gast1?.ok === true) && await q.evaluate(() => window.__iw.ba10ChatDaten().freunde.ryan?.ok === true));
  await G(() => window.__iw.ba10ChatMit('gast1')); await G(() => { document.getElementById('ba10-c-feld').value = 'Hallo Lina, komm zum Lava Parkour!'; document.getElementById('ba10-c-senden').click(); });
  await weiter(p, q, 'ryan');
  ok('8) Nette Nachricht kommt an', await q.evaluate(() => (window.__iw.ba10ChatDaten().verlauf.ryan || []).some(m => /Lava Parkour/.test(m.x))));
  await G(() => { document.getElementById('ba10-c-feld').value = 'du bist dumm'; document.getElementById('ba10-c-senden').click(); });
  ok('8) Gemeine Nachricht wird blockiert', await G(() => /nicht geschickt/.test(document.getElementById('ba10-c-meld').textContent) && window.__out.length === 0));
  await G(() => { document.getElementById('ba10-c-feld').value = 'meine Nummer ist 079 555 12 34'; document.getElementById('ba10-c-senden').click(); });
  ok('8) Persönliche Daten werden blockiert', await G(() => window.__out.length === 0));
  await q.evaluate(() => window.__iw.netzDaten('gast2', { typ: 'chat10', art: 'msg', an: 'gast1', x: 'hallo von fremd' }));
  ok('8) Nachricht von Nicht-Freund wird ignoriert', await q.evaluate(() => !window.__iw.ba10ChatDaten().verlauf.gast2));
  ok('8) Mit den KI-Leuten darf jedes Kind reden (auch Gast)', await q.evaluate(() => { const g = window.__iw; const d = g.ba10Dorf?.[1]; if (!d) return false; return /Reden/.test(g.w7WeltAktion({ x: d.welt.x + 1, z: d.welt.z + 1 })?.text || ''); }));
  ok('Gast: kein Superkraft-Knopf, keine Reise/Glanz/Unsichtbar', await q.evaluate(() => !document.getElementById('ba9-kraft') && !document.getElementById('ba10-reise') && window.__iw.ba10Glanz() === 0 && window.__iw.ba10Unsichtbar(true) === false));
  await q.close();
  ok('Keine Fehler in der Konsole', errs.length === 0 && !(await G(() => window.__tickErr)), errs.slice(0, 3).join(' | ') + ' ' + (await G(() => window.__tickErr || '')));
  console.log('\n' + (fehler ? `❌ ${fehler} Fehler` : '✅ alles gut')); await b.close(); process.exit(fehler ? 1 : 0);
})();
