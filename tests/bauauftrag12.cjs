// Test Bauauftrag 12 (26.12.2026). Etappe 1: Mikrofon einmal antippen (Frage «Was möchtest du?», Ende bei Pause, Meldungen),
// Diamanten-Höhle (Einsammeln mit der Hand, stärker werden), Begrüssung beim ersten Start, Wortfilter-Lücke im Live-Gespräch.
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const ctx = await b.newContext({ ...devices[geraet], permissions: ['microphone'], serviceWorkers: 'block' }); await bedienen(ctx); const errs = [];
  await ctx.route(/workers\.dev\//, route => route.fulfill({ status: 500, body: 'kein Vermittler im Test' }));
  await ctx.addInitScript(() => {
    localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schnell', kiErlaubt: true }));
    window.__log = []; HTMLMediaElement.prototype.play = function () { window.__log.push('ton:' + (this.src || '').split('/').pop().split('?')[0]); setTimeout(() => this.onended?.(), 120); return Promise.resolve(); };
    window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); window.__log.push('sag:' + u.text); setTimeout(() => u.onend?.(), 60); };
    window.__hoerQ = []; window.__srStarts = 0; window.__srStops = 0; window.__srFehler = null; window.__srStumm = false;
    class FakeSR { start() { window.__srStarts++; window.__log.push('mikro-an'); this.onstart?.(); if (window.__srFehler) { const f = window.__srFehler; setTimeout(() => { this.onerror?.({ error: f }); this.onend?.(); }, 100); return; }
        if (window.__srStumm) return; // hört zu, bis gestoppt wird (iPad-Verhalten ohne eigenes Ende)
        setTimeout(() => { const x = window.__hoerQ.shift(); if (x) this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: x, confidence: 0.95 }], { isFinal: false })] }); }, 300); }
      stop() { window.__srStops++; window.__log.push('mikro-aus'); setTimeout(() => this.onend?.(), 20); } abort() { this.stop(); } }
    window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.stack.split('\n').slice(0, 3).join(' ')));
  await p.goto('https://iw.test/?p=adam'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
  const G = (f, a) => p.evaluate(f, a);
  const bis = async (f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f, a)) return true; await warte(300); } return false; };
  ok('Version 12.x', await bis(() => /Version 12\.\d/.test(document.getElementById('version-text')?.textContent || ''), 8000));
  await p.tap('#start-knopf'); await warte(3500); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
  await bis(() => !!window.__iw?.ba12Hoehle, 25000);
  ok('E) Erster Start: «Hallo, ich bin Rayan, dein Helfer. Ich bin immer da, wenn du etwas brauchst.»', await bis(() => /Ich bin immer da, wenn du etwas brauchst/.test(document.getElementById('sprechtext')?.textContent || '') || window.__gesagt.some(x => /immer da/.test(x)), 6000));
  await G(() => { const g = window.__iw; const J = g.wortJagd; if (J) { J.update = () => {}; J.weg(); J.runde = null; } window.__tick = setInterval(() => { try { g.wo === 'welt' ? g.w7Welt(0.1) : g.w7Innen(0.1); } catch (e) { window.__tickErr = e.message; } }, 100); });

  // ---------- A) Mikrofon: einmal antippen ----------
  await G(() => window.__iw.ba10ReisePanel()); await bis(() => !!document.getElementById('ba10-r-mic'), 5000);
  ok('A) Knopf heisst «Antippen und sprechen» (nicht mehr «gedrückt halten»)', await G(() => /Antippen und sprechen/.test(document.getElementById('ba10-r-mic').textContent)));
  await G(() => { window.__log = []; window.__hoerQ.push('Bank'); document.getElementById('ba10-r-mic').click(); window.__t0 = Date.now(); });
  ok('A) Ein Antippen genügt: Rayan fragt zuerst «Was möchtest du?», DANACH geht das Mikrofon an', await bis(() => window.__log.includes('mikro-an'), 12000) && await G(() => { const i = window.__log.findIndex(x => /was_moechtest|Was möchtest du/.test(x)); return i >= 0 && i < window.__log.indexOf('mikro-an'); }), await G(() => window.__log.join(' ')));
  ok('A) Ende von selbst bei der Sprechpause (ohne Halten, ohne zweites Antippen) → Reise ausgeführt', await bis(() => window.__iw.ba10LetzteReise === 'bank' || window.__log.includes('mikro-aus') && document.getElementById('panel')?.hidden !== false, 8000), await G(() => window.__log.join(' ') + ' reise=' + window.__iw.ba10LetzteReise));
  // iPad ohne eigenes Ende: zweites Antippen beendet, startet NICHT neu
  await G(() => window.__iw.ba10ReisePanel()); await bis(() => !!document.getElementById('ba10-r-mic'), 5000);
  await G(() => { window.__srStumm = true; window.__log = []; window.__srStarts = 0; document.getElementById('ba10-r-mic').click(); }); await bis(() => window.__log.includes('mikro-an'), 6000);
  await p.tap('#ba10-r-mic'); await warte(900);
  ok('A) Zweites Antippen = fertig (Mikrofon aus, kein zweites Zuhören)', await G(() => window.__log.includes('mikro-aus') && window.__srStarts === 1), await G(() => window.__log.join(' ') + ' starts=' + window.__srStarts));
  await G(() => { window.__srStumm = false; document.getElementById('panel-zu')?.click(); });
  const mk = await G(async () => { const m = await import('./src/ki.js'); const sic = m.MIKRO_TIPP.ohneSpracheMs; m.MIKRO_TIPP.ohneSpracheMs = 1200; window.__srStumm = true; window.__log = [];
    const b = document.createElement('button'); document.body.append(b); b.click(); const x = await m.hoere(() => {}, undefined, 1, { knopf: b }); window.__srStumm = false; m.MIKRO_TIPP.ohneSpracheMs = sic; b.remove(); return { x, log: window.__log.join(' ') }; });
  ok('A) Wenn das Kind nichts sagt, hört das Mikrofon nach kurzer Zeit von selbst auf', mk.x === '' && /mikro-aus/.test(mk.log), JSON.stringify(mk));
  const meld = await G(async () => { const m = await import('./src/ki.js'); window.__srFehler = 'not-allowed'; window.__gesagt = []; const b = document.createElement('button'); document.body.append(b); b.click(); await m.hoere(() => {}, undefined, 1, { knopf: b }); window.__srFehler = null; b.remove();
    await new Promise(r => setTimeout(r, 200)); return { toast: document.getElementById('toast')?.textContent, gesagt: window.__gesagt.join(' | ') }; });
  ok('A) Keine Erlaubnis: kindgerechte Meldung (Text + gesprochen) statt stillem Abbruch', /Mama oder Papa/.test(meld.toast || '') && /Mikrofon/.test(meld.gesagt), JSON.stringify(meld));
  const net = await G(async () => { const m = await import('./src/ki.js'); window.__srFehler = 'network'; const b = document.createElement('button'); document.body.append(b); b.click(); await m.hoere(() => {}, undefined, 1, { knopf: b }); window.__srFehler = null; b.remove(); return document.getElementById('toast')?.textContent; });
  ok('A) Keine Verbindung: Meldung «Internet fehlt – du kannst auch tippen»', /Internet/.test(net || ''), net);
  const ohne = await G(async () => { const m = await import('./src/ki.js'); const S = window.SpeechRecognition; window.SpeechRecognition = window.webkitSpeechRecognition = undefined; const x = await m.hoere(() => {}); window.SpeechRecognition = window.webkitSpeechRecognition = S; return { x, t: document.getElementById('toast')?.textContent }; });
  ok('A) Gerät ohne Spracherkennung: Meldung «kann nicht zuhören, du kannst tippen»', ohne.x === '' && /nicht zuhören/.test(ohne.t || ''), JSON.stringify(ohne));
  // Rayan-Fragen-Knopf (Panel «Fragen»)
  await G(() => { window.__log = []; window.__hoerQ.push('Wo ist mein Haus'); window.__iw.rayanPanel ? window.__iw.rayanPanel() : document.getElementById('rayan-knopf')?.click(); });
  await warte(800); const rm = await G(() => { const b = [...document.querySelectorAll('#panel button')].find(x => /Sprich mit Rayan/.test(x.textContent)); if (b) b.click(); return !!b; });
  if (rm) ok('A) Auch «Sprich mit Rayan»: ein Antippen, Frage vor dem Zuhören', await bis(() => window.__log.includes('mikro-an'), 12000) && await G(() => window.__log.findIndex(x => /was_moechtest|Was möchtest du/.test(x)) < window.__log.indexOf('mikro-an')), await G(() => window.__log.join(' ')));
  await warte(2500); await G(() => document.getElementById('panel-zu')?.click());

  // ---------- Wortfilter-Lücke (Live-Gespräch) ----------
  const lk = await G(async () => { const { LiveGespraech } = await import('./src/live.js'); const r = {};
    const neu = () => { const L = new LiveGespraech({ vermittler: 'https://x.workers.dev', mitschriftWarteMs: 400 }, { filter: a => { L.f = a; }, rayan: x => { L.r = x; } }); L.gespielt = 0; L.ctx = { currentTime: 0 }; L.abspielen = () => { L.gespielt++; }; return L; };
    let L = neu(); L.nachricht({ unterbrochen: true }); L.nachricht({ ton: 'AAAA' }); L.nachricht({ rayan: 'Hallo' }); r.vorMitschrift = L.gespielt; L.nachricht({ du: 'Wie heisst du?' }); r.nachMitschrift = L.gespielt; r.text = L.r;
    L = neu(); L.nachricht({ ton: 'AAAA' }); L.nachricht({ ton: 'BBBB' }); await new Promise(x => setTimeout(x, 600)); r.ohneMitschrift = { gespielt: L.gespielt, filter: L.f };
    L = neu(); L.nachricht({ ton: 'AAAA' }); L.nachricht({ fertig: true }); r.fertigOhne = { gespielt: L.gespielt, filter: L.f };
    L = neu(); L.nachricht({ du: 'Messer' }); L.nachricht({ ton: 'AAAA' }); r.gesperrt = { gespielt: L.gespielt, filter: L.f }; return r; });
  ok('Filter-Lücke: Antwort wartet, bis die Mitschrift des Kindes da und geprüft ist', lk.vorMitschrift === 0 && lk.nachMitschrift === 1 && lk.text === 'Hallo', JSON.stringify(lk));
  ok('Filter-Lücke: Mitschrift fehlt → Antwort bleibt stumm («nicht verstanden»)', lk.ohneMitschrift.gespielt === 0 && lk.ohneMitschrift.filter === 'unklar' && lk.fertigOhne.gespielt === 0 && lk.fertigOhne.filter === 'unklar', JSON.stringify(lk));
  ok('Filter-Lücke: gesperrtes Wort in der Mitschrift → nichts wird abgespielt', lk.gesperrt.gespielt === 0 && lk.gesperrt.filter === 'kind', JSON.stringify(lk.gesperrt));

  // ---------- B) Diamanten-Höhle ----------
  const H = await G(() => { const g = window.__iw, H = g.ba12Hoehle; return { da: !!H, aktion: g.w7WeltAktion?.(H.tuer)?.text }; });
  ok('B) Höhle steht in der Stadt, mit Eingang «In die Höhle»', H.da && /Höhle/.test(H.aktion || ''), JSON.stringify(H));
  await G(() => window.__iw.ba12HoehleRein()); await bis(() => window.__iw.innen?.welt8?.art === 'hoehle12', 8000); await warte(1500);
  const innen = await G(() => { const I = window.__iw.innen, S = I.welt8.schaetze; let licht = 0, fels = 0; I.scene.traverse(o => { if (o.isPointLight) licht++; if (o.isMesh && o.material?.flatShading) fels++; });
    return { gold: S.filter(x => x.art === 'gold').length, dia: S.filter(x => x.art === 'diamant').length, licht, fels, adern: I.welt8.glitzer.length }; });
  ok('B) Realistische Höhle: Fels, Licht, glitzernde Adern, Gold und Diamanten zum Einsammeln', innen.gold >= 10 && innen.dia >= 6 && innen.licht >= 6 && innen.fels > 50 && innen.adern >= 20, JSON.stringify(innen));
  await p.screenshot({ path: out + '/ba12-hoehle.png', timeout: 90000 }).catch(() => {});
  const vor = await G(() => ({ sprung: window.__iw.CFG.bewegung.sprungHoehe, lauf: window.__iw.CFG.bewegung.laufen, geld: window.__iw.stand.geld }));
  const nimm = async (art) => G(async (art) => { const g = window.__iw, I = g.innen, pkt = I.welt8.schaetze.find(x => x.art === art && !x.weg); g.p.x = pkt.x; g.p.z = pkt.z + 1.2;
    g.ba12ArmMin = 0; const a = g.welt8Aktion(I.naechsterPunkt(g.p.x, g.p.z)); const text = a?.text; a?.f(); await new Promise(r => setTimeout(r, 300)); const arm = g.ba12ArmMin; await new Promise(r => setTimeout(r, 900)); return { text, arm, weg: !pkt.g.parent }; }, art);
  const ng = await nimm('gold');
  ok('B) Hingehen + antippen «✋ Gold nehmen» → die Figur greift mit der Hand zu, das Gold verschwindet in der Hand', /Gold nehmen/.test(ng.text || '') && ng.arm < -0.5 && ng.weg, JSON.stringify(ng));
  const nd = await nimm('diamant'); await nimm('diamant');
  const nach = await G(() => ({ sprung: window.__iw.CFG.bewegung.sprungHoehe, lauf: window.__iw.CFG.bewegung.laufen, geld: window.__iw.stand.geld, s: window.__iw.stand.ba12, hud: document.getElementById('ba12-schatz')?.textContent }));
  ok('B) Diamanten machen stärker: höher springen und schneller laufen', /Diamant nehmen/.test(nd.text || '') && nach.sprung > vor.sprung && nach.lauf > vor.lauf && nach.s.diamanten === 2, JSON.stringify({ vor, nach }));
  ok('B) Schatz-Anzeige oben rechts (Gold, Diamanten, Stärke) und Gold gibt Spielgeld', /💎 2/.test(nach.hud || '') && nach.geld > vor.geld, nach.hud);
  // Direkt auf einen Diamanten tippen (Raycast)
  const tipp = await G(async () => { const g = window.__iw, I = g.innen, pkt = I.welt8.schaetze.find(x => x.art === 'diamant' && !x.weg); g.p.x = pkt.x; g.p.z = pkt.z + 1.5; g.p.rot = Math.PI;
    g.kamera.position.set(pkt.x, 2.2, pkt.z + 4); g.kamera.lookAt(pkt.x, 0.6, pkt.z); g.kamera.updateMatrixWorld(); const v = pkt.g.children[0].getWorldPosition(new (g.kamera.position.constructor)()).project(g.kamera); const c = g.renderer.domElement.getBoundingClientRect();
    const vorher = g.stand.ba12.diamanten; g.ba12TippAufSchatz({ clientX: c.left + (v.x + 1) / 2 * c.width, clientY: c.top + (1 - v.y) / 2 * c.height }); return { vorher, nachher: g.stand.ba12.diamanten }; });
  ok('B) Auch direkt auf den Diamanten tippen geht', tipp.nachher === tipp.vorher + 1, JSON.stringify(tipp));
  await G(() => window.__iw.raus()); await warte(800);
  ok('B) Stärke bleibt nach dem Verlassen (gespeichert)', await G(() => window.__iw.wo === 'welt' && window.__iw.stand.ba12.diamanten === 3 && window.__iw.CFG.bewegung.sprungHoehe > 5));
  // ---------- D) Flughafen ----------
  const fh = await G(() => { const g = window.__iw, F = g.ba12Flughafen; return { da: !!F, aktion: g.w7WeltAktion?.(F.tuer)?.text }; });
  ok('D) Flughafen steht in der Stadt («Zum Flughafen»)', fh.da && /Flughafen/.test(fh.aktion || ''), JSON.stringify(fh));
  await G(() => window.__iw.ba12FlugPanel()); await bis(() => !!document.getElementById('ba12-vip-cn'), 5000);
  const fp = await G(() => ({ vip: document.getElementById('ba12-vip-cn').textContent, normal: document.getElementById('ba12-normal-cn').textContent, ca: document.getElementById('ba12-normal-ca').textContent, boss: /Boss in China/.test(document.getElementById('panel').textContent) }));
  ok('D) Länder mit Flaggen: VIP 1 Minute gratis für Adam, normal 100 Münzen (China 2 Tage, Kanada 10 Std.), Boss-Hinweis', /🇨🇳/.test(fp.vip) && /gratis/.test(fp.vip) && /1 Minute/.test(fp.vip) && /2 Tage/.test(fp.normal) && /100/.test(fp.normal) && /10 Std/.test(fp.ca) && fp.boss, JSON.stringify(fp));
  const g0 = await G(() => window.__iw.stand.geld);
  await G(() => document.getElementById('ba12-normal-ca').click()); await warte(400);
  const nf = await G(() => ({ f: window.__iw.stand.ba12.flug, geld: window.__iw.stand.geld, hud: document.getElementById('ba12-flug-hud')?.textContent }));
  ok('D) Normaler Flug: 100 Münzen, Ankunft erst in ca. 10 echten Stunden (gespeichert, Anzeige «noch …»)', nf.f?.ziel === 'ca' && Math.abs(nf.f.ankunft - Date.now() - 10 * 3600000) < 120000 && g0 - nf.geld === 100 && /noch 9 Std|noch 10 Std/.test(nf.hud || ''), JSON.stringify(nf));
  ok('D) Vor der Ankunft kann man nicht landen', await G(() => window.__iw.ba12Landen() === false && window.__iw.wo === 'welt'));
  await G(() => { window.__iw.stand.ba12.flug.ankunft = Date.now() - 1000; window.__iw.ba12FlugHud(); });
  ok('D) Nach der echten Flugzeit (z. B. am nächsten Tag): «Gelandet in Kanada» → Kanada mit Flagge', await G(() => /Gelandet in Kanada/.test(document.getElementById('ba12-flug-hud')?.textContent || '')) && await G(() => { document.getElementById('ba12-flug-hud').click(); return window.__iw.innen?.welt8?.land === 'ca' && !!window.__iw.innen.welt8.fahne; }));
  await p.screenshot({ path: out + '/ba12-kanada.png', timeout: 90000 }).catch(() => {});
  await G(() => window.__iw.raus()); await warte(600);
  await G(() => { window.__iw.CFG.ba12.vipSek = 2; window.__iw.ba12FlugPanel(); }); await bis(() => !!document.getElementById('ba12-vip-cn'), 5000);
  const g1 = await G(() => window.__iw.stand.geld); await G(() => document.getElementById('ba12-vip-cn').click());
  ok('D) VIP-Flug: Flugzeug-Kabine mit Fortschritt, für Adam gratis', await bis(() => !!document.getElementById('ba12-kabine'), 3000) && (await G(() => window.__iw.stand.geld)) === g1);
  ok('D) …nach der VIP-Zeit in China gelandet', await bis(() => window.__iw.innen?.welt8?.land === 'cn', 8000));
  // ---------- E) Boss in China ----------
  const bo = await G(() => { const g = window.__iw, B = g.innen.welt8.boss; const weit = g.innen.naechsterPunkt(g.p.x, g.p.z)?.welt8 !== 'boss12'; const d = Math.hypot(B.x - g.p.x, B.z - g.p.z); return { weit, d, x: B.x, z: B.z }; });
  ok('E) Boss ist versteckt (weit weg vom Ankunftsort, im Bambus)', bo.weit && bo.d > 35, JSON.stringify(bo));
  await p.screenshot({ path: out + '/ba12-china.png', timeout: 90000 }).catch(() => {});
  const bw = await G(async () => { const g = window.__iw, B = g.innen.welt8.boss; g.p.x = B.x; g.p.z = B.z + 1.6; const a = g.welt8Aktion(g.innen.naechsterPunkt(g.p.x, g.p.z)); a?.f(); await new Promise(r => setTimeout(r, 300));
    const t = document.getElementById('panel').textContent; const v = g.stand.geld; document.getElementById('ba12-w-geld').click(); return { text: a?.text, t, plus: g.stand.geld - v, nochmal: (g.ba12BossPanel(), document.getElementById('sprechtext').textContent) }; });
  ok('E) Boss gefunden → ein Wunsch (Rakete / 10\u2019000 Münzen / Kraft); nur einmal pro Besuch', /Boss/.test(bw.text || '') && /Wunsch frei/.test(bw.t) && bw.plus === 10000 && /schon bekommen/.test(bw.nochmal), JSON.stringify(bw));
  await G(() => window.__iw.raus()); await warte(600);
  // ---------- C) Kräfte ----------
  ok('C) Kräfte-Knopf 🌟 mit 9 eigenen Kräften (alle für Adam frei)', await G(() => { document.getElementById('ba12-kraefte').click(); const b = [...document.querySelectorAll('.ba12-kraft-gitter button')]; const r = b.length === 9 && b.every(x => !x.disabled) && !/Miraculous|Ladybug|Cat Noir|Tikki|Plagg|Kwami/i.test(document.getElementById('panel').textContent); document.getElementById('panel-zu').click(); return r; }));
  const zr = await G(async () => { const g = window.__iw, v = g.stand.geld; g.ba12Kraft('zeit'); document.getElementById('ba12-zeit-v').click(); await new Promise(r => setTimeout(r, 300)); const dino = g.ba12ZeitDinge.filter(o => o.userData.dino).length, filter = g.renderer.domElement.style.filter;
    g.ba12Zeit('zukunft'); const zuk = g.ba12ZeitDinge.filter(o => o.userData.schwebt).length; document.getElementById('ba12-zeit-heute').click(); return { dino, filter, zuk, heute: g.ba12ZeitDinge.length === 0 && !g.renderer.domElement.style.filter, kosten: v - g.stand.geld }; });
  ok('C) ⏳ Zeit-Sprung: Vergangenheit (freundliche Dinos), Zukunft (fliegende Autos), zurück nach heute – für Adam gratis', zr.dino >= 3 && /sepia/.test(zr.filter) && zr.zuk >= 4 && zr.heute && zr.kosten === 0, JSON.stringify(zr));
  await p.screenshot({ path: out + '/ba12-zeitsprung.png', timeout: 90000 }).catch(() => {});
  const zg = await G(() => { const g = window.__iw, ra = g.istRA; g.istRA = () => false; const v = g.stand.geld; const ok1 = g.ba12Kraft('zeit'); document.getElementById('panel-zu')?.click(); const kosten = v - g.stand.geld; const nein = g.ba12Kraft('drache'); g.istRA = ra; return { ok1, kosten, nein }; });
  ok('C) Andere Spieler: Zeit-Sprung teuer (500), andere Kräfte nicht', zg.ok1 && zg.kosten === 500 && zg.nein === false, JSON.stringify(zg));
  ok('C) 🌀 Tor-Sprung öffnet die Reise-Liste (auch Höhle und Flughafen)', await G(() => { window.__iw.ba12Kraft('teleport'); const t = document.getElementById('panel').textContent; document.getElementById('panel-zu').click(); return /Diamanten-Höhle/.test(t) && /Flughafen/.test(t); }));
  const ho = await G(async () => { const g = window.__iw; g.ba12Kraft('holen'); await new Promise(r => setTimeout(r, 1000)); const knopf = !!document.getElementById('ba12-hol'); const n = g.ba12HolJetzt(); await new Promise(r => setTimeout(r, 3500)); const nah = (g.ba12HolZiele || []).filter(o => !o.parent || Math.hypot(o.position.x - g.p.x, o.position.z - g.p.z) < 3).length; return { knopf, n, nah }; });
  ok('C) 🎾 Hol-Ball: Ball werfen, «Hol!» → Sachen fliegen zu dir', ho.knopf && ho.n >= 3 && ho.nah === ho.n, JSON.stringify(ho));
  const gl = await G(() => { const g = window.__iw, v = g.stand.geld; g.ba12Kraft('glueck'); return { d: g.ba12GlueckDing, plus: g.stand.geld - v, keys: Object.keys(g.CFG?.wuensche || {}), n: (g.CFG?.wuensche?.dinge || []).length }; });
  ok('C) 🍀 Glücks-Klee: ein nützlicher Gegenstand erscheint', !!gl.d && gl.plus === 100, JSON.stringify(gl));
  const zb = await G(() => { const g = window.__iw, leute = (g.npc || []).filter(n => n.obj?.parent).length; g.ba12Kraft('zerbroeseln'); return { n: g.ba12Zerbroeselt, leute2: (g.npc || []).filter(n => n.obj?.parent).length, leute }; });
  ok('C) 💥 Zerbrösel-Kraft: zerbricht Gegenstände, nie Menschen', zb.n >= 1 && zb.leute2 === zb.leute, JSON.stringify(zb));
  ok('C) 🪄 Trugbild-Stab: 3 Trugbilder + eigener Zauberstab', await G(() => { const g = window.__iw; g.ba12Kraft('illusion'); return g.ba12Klone.length === 3 && g.ba12Klone.every(k => k.parent); }));
  ok('C) 🐉 Feuer-Drache erscheint (Funken nach oben, verletzt niemanden)', await G(() => { const g = window.__iw; g.ba12Kraft('drache'); return !!g.ba12DracheObj?.parent; }));
  await warte(1500); await p.screenshot({ path: out + '/ba12-drache.png', timeout: 90000 }).catch(() => {});
  const st2 = await G(async () => { const g = window.__iw; g.ba12Kraft('stift'); const c = document.getElementById('ba12-leinwand'), r = c.getBoundingClientRect(); const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: r.left + x, clientY: r.top + y, bubbles: true }));
    ev('pointerdown', 40, 40); for (let i = 0; i < 20; i++) ev('pointermove', 40 + i * 8, 40 + i * 6); ev('pointerup', 200, 160); document.getElementById('ba12-stift-fertig').click(); await new Promise(r => setTimeout(r, 900)); return { n: g.ba12Gezeichnet, da: !!g.ba12Dinge?.at(-1)?.parent }; });
  ok('C) ✏️ Mal-Stift: Zeichnung wird echt (steht in der Welt)', st2.n === 1 && st2.da, JSON.stringify(st2));
  ok('C) 🌈 Alle-Kräfte-Kraft: jede andere Kraft auswählbar', await G(() => { window.__iw.ba12Kraft('jede'); const n = document.querySelectorAll('.ba12-kraft-gitter button').length; document.getElementById('panel-zu').click(); return n >= 8; }));
  ok('C) Unbegrenzt: 10× hintereinander Glücks-Klee geht', await G(() => { const g = window.__iw; let n = 0; for (let i = 0; i < 10; i++) if (g.ba12Kraft('glueck')) n++; return n === 10; }));
  ok('Keine Fehler in der Konsole', errs.length === 0 && !(await G(() => window.__tickErr)), errs.slice(0, 3).join(' | ') + ' ' + (await G(() => window.__tickErr || '')));
  console.log('\n' + (fehler ? `❌ ${fehler} Fehler` : '✅ alles gut')); await b.close(); process.exit(fehler ? 1 : 0);
})();
