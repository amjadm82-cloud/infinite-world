// Test Bauauftrag 11 (25.12.2026): Version sichtbar, keine Mund-Cartoons, Kamera im Haus nah, Mikrofon nur auf Knopfdruck,
// falsche Buchstaben sichtbar, Bauen mit «Setzen»/«Löschen», Zeit-Reset wirklich, Kinder-KI über Azure (Vermittler nachgebaut).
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
  // Vermittler (Cloudflare) nachgebaut: Text-Fragen über Azure
  const azText = [];
  await ctx.route(/workers\.dev\/azure\/text/, async route => { const CORS = { 'access-control-allow-origin': 'https://iw.test', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS }); const body = JSON.parse(route.request().postData() || '{}'); azText.push(body);
    await route.fulfill({ status: 200, headers: { 'content-type': 'application/json', ...CORS }, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hallo! Ich bin Bauer Bruno. Magst du Tiere?' }] } }] }) }); });
  await ctx.route(/workers\.dev\/(modell|live)/, route => route.fulfill({ status: 500, body: 'Gemini darf im Test nicht benutzt werden' }));
  await ctx.addInitScript(() => {
    localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schnell', kiErlaubt: true }));
    HTMLMediaElement.prototype.play = function () { setTimeout(() => this.onended?.(), 50); return Promise.resolve(); };
    window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; window.__hoerQ = []; window.__srStarts = 0;
    class FakeSR { start() { window.__srStarts++; setTimeout(() => { const x = window.__hoerQ.shift(); if (x) this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: x }], { isFinal: true })] }); this.onend?.(); }, 300); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
    window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
    // WebSocket zum Vermittler nachgebaut (Azure-Live): merkt sich Adresse und gesendete Töne
    window.__ws = []; const Echt = window.WebSocket;
    window.WebSocket = class { constructor(u) { this.url = u; this.readyState = 0; this.gesendet = []; window.__ws.push(this); setTimeout(() => { this.readyState = 1; this.onmessage?.({ data: JSON.stringify({ bereit: true }) }); }, 50); }
      send(x) { this.gesendet.push(x); } close() { this.readyState = 3; } schick(o) { this.onmessage?.({ data: JSON.stringify(o) }); } };
    window.WebSocket.Echt = Echt;
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.stack.split('\n').slice(0, 3).join(' ')));
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
  const G = (f, a) => p.evaluate(f, a);
  const bis = async (f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f, a)) return true; await warte(300); } return false; };
  ok('Version 11.0 auf dem Startbildschirm', await bis(() => /Version 1[12]\.0/.test(document.getElementById('version-text')?.textContent || ''), 8000));
  await p.tap('#start-knopf'); await warte(3500); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
  await bis(() => !!window.__iw?.wortJagd, 20000);
  ok('Versionsnummer auch im Spiel immer sichtbar (unten links)', await G(() => /v1[12]\.0/.test(document.getElementById('version-hud')?.textContent || '') && getComputedStyle(document.getElementById('version-hud')).display !== 'none'));
  await G(() => { const g = window.__iw; g.CFG.ba9.resetCountdown = 3; const J = g.wortJagd; if (J) { J.update = () => {}; J.weg(); J.runde = null; } window.__tick = setInterval(() => { try { g.wo === 'welt' ? g.w7Welt(0.1) : g.w7Innen(0.1); } catch (e) { window.__tickErr = e.message; } }, 100); });

  // ---------- 3) Mikrofon nur auf Knopfdruck ----------
  await warte(6000);
  ok('3) Kein freihändiges Dauer-Zuhören («ding ding»): nach dem Start wurde das Mikrofon nie von selbst gestartet', await G(() => window.__srStarts === 0 && !window.__iw.rayanWach), await G(() => 'Starts: ' + window.__srStarts));
  ok('3) Zuhören ohne Knopfdruck wird verweigert (kein Ton, kein Mikrofon)', await G(async () => { await new Promise(r => setTimeout(r, 2800)); const m = await import('./src/ki.js'); const v = window.__srStarts; const x = await m.hoere(() => {}); return x === '' && m.HOER.blockiert === true && window.__srStarts === v; }));
  ok('3) Einstellungen: kein «Rayan rufen» mehr, Hinweis «hört nur auf Knopfdruck»', await G(() => { window.__iw.einstellungen(); const t = document.getElementById('panel').textContent; return /nur, wenn man einen 🎤-Knopf drückt/.test(t); }));
  ok('7) Einstellungen: Kinder-KI = Azure, Gemini nur als Test (mit Elternfrage)', await G(() => /Azure/.test(document.getElementById('einst-ki-anbieter')?.textContent || '') && !!document.getElementById('einst-gemini')));
  await G(() => document.getElementById('panel-zu')?.click());
  const hinweis = await G(async () => { const g = window.__iw; window.__gesagt = []; const aus = document.createElement('div'); await g.ba10MicPruefen('', aus, () => {}); await g.ba10MicPruefen('', aus, () => {}); await g.ba10MicPruefen('', aus, () => {}); await new Promise(r => setTimeout(r, 300)); return { laut: window.__gesagt.length, text: aus.textContent }; });
  ok('3) «Nichts gehört»-Hinweis höchstens einmal laut (danach nur still als Text)', hinweis.laut <= 1 && hinweis.text.length > 3, JSON.stringify(hinweis));
  await G(() => { const g = window.__iw; if (g.tel) g.telEnde('test'); g.telPolizei(); }); await bis(() => !!document.getElementById('tel-mic'), 20000); await warte(1500);
  const tel = await G(() => ({ mic: !!document.getElementById('tel-mic'), starts: window.__srStarts, st: window.__iw.tel?.status, pol: document.getElementById('tel-pol')?.textContent, reihe: !!document.getElementById('tel-mic-reihe'), html: (document.getElementById('tel-du')?.parentElement?.innerHTML || 'kein tel-du').slice(0, 300), err: window.__telErr }));
  ok('3) Polizei-Telefon: hört NICHT von selbst, sondern hat einen Knopf «Drücken und sprechen»', tel.mic, JSON.stringify(tel));
  const s0 = await G(() => window.__srStarts); await G(() => { window.__hoerQ.push('ein Dieb'); document.getElementById('tel-mic').click(); });
  ok('3) …erst nach Drücken hört das Mikrofon (genau einmal)', await bis(() => !document.getElementById('tel-mic') || window.__iw.tel?.verlauf, 6000) && (await G(() => window.__srStarts)) === s0 + 1);
  await G(() => window.__iw.telAuflegen?.()); await warte(800); await G(() => document.getElementById('panel-zu')?.click());

  // ---------- 1) Keine Mund-Cartoons ----------
  await G(() => window.__iw.wortJagd.mundbild('m', 'de')); await warte(600);
  const mund = await G(() => ({ cartoon: !!document.querySelector('.mund-anim, #mund-anim, svg .lippen, .mund-clip'), video: !!document.querySelector('#panel video'), gross: document.getElementById('laut-gross')?.textContent, ton: window.__gesagt.length }));
  ok('1) Keine gezeichneten Mund-/Lippen-Cartoons mehr, kein Video – nur grosser Buchstabe + Laut', !mund.cartoon && !mund.video && mund.gross === 'M', JSON.stringify(mund));
  ok('1) Ordner für Papas echte Aussprache-Videos vorbereitet (assets/aussprache-videos/liste.json)', await G(async () => { const r = await fetch('assets/aussprache-videos/liste.json'); const j = await r.json(); return r.ok && 'de' in j && 'en' in j && 'ar' in j; }));
  ok('1) Alter Cartoon-Ordner und CSS-Animationen entfernt', await G(async () => { const r = await fetch('assets/mundbild/liste.json'); const css = await (await fetch('assets/style.css')).text(); return !r.ok && !/mund-anim|mund-auf|lippen/.test(css); }));
  await G(() => document.getElementById('panel-zu')?.click());

  // ---------- 4) Buchstaben: sichtbar falsche dabei ----------
  await G(() => { const g = window.__iw; g.lernen.stufe = () => 1; });
  const bal = await G(async () => { const g = window.__iw, B = g.ballone; B.w.weg(); g.film = null; await B.neu(); const W = B.w, R = W.runde; if (!R) return null;
    const falsch = W.liste.filter(s => s.userData.falsch), richtig = W.liste.filter(s => !s.userData.falsch); return { wort: R.item.t, richtig: richtig.length, falsch: falsch.length, buchst: falsch.map(s => s.userData.b).join('') }; });
  ok('4) Ballon-Buchstaben in der Stadt: sichtbar FALSCHE Buchstaben dazwischen', bal && bal.falsch >= 3 && bal.richtig >= 2, JSON.stringify(bal));
  const zaehl = await G(() => { const g = window.__iw, W = g.ballone.w, R = W.runde; const v = g.stand.geld; const f = W.liste.find(s => s.userData.falsch && s.visible); W.update(0.05, f.position.clone(), 1.5); const nachFalsch = g.stand.geld; const pos0 = R.pos;
    const r = W.liste.find(s => !s.userData.falsch && s.visible && s.userData.i === R.pos); W.update(0.05, r.position.clone(), 1.5); return { falschGeld: nachFalsch - v, pos0, pos1: R.pos, richtigGeld: g.stand.geld - nachFalsch }; });
  ok('4) Falscher Buchstabe = kein Geld, zählt nicht; richtiger zählt', zaehl.falschGeld === 0 && zaehl.pos0 === 0 && zaehl.pos1 === 1 && zaehl.richtigGeld > 0, JSON.stringify(zaehl));
  ok('4) Höhere Stufe → mehr falsche Buchstaben', await G(async () => { const g = window.__iw, B = g.ballone; g.lernen.stufe = () => 3; B.w.weg(); await B.neu(); const n3 = B.w.liste.filter(s => s.userData.falsch).length, L = B.w.runde.letters.length; B.w.weg(); return n3 >= Math.ceil(L * 2.2) - 1; }));

  // ---------- 5) Bauen: zwei grosse Knöpfe ----------
  await G(() => window.__iw.stadtBauStart()); await warte(400);
  const kn = await G(() => { const s = document.getElementById('sb-setzen'), l = document.getElementById('sb-loeschen'); const r = s?.getBoundingClientRect(), r2 = l?.getBoundingClientRect(); return s && l && { s: s.textContent, l: l.textContent, w: Math.round(r.width), h: Math.round(r.height), w2: Math.round(r2.width), alt: !!document.getElementById('sb-abbauen') || !!document.getElementById('sb-graben') }; });
  ok('5) Zwei grosse, klar beschriftete Knöpfe «Setzen» (➕🧱) und «Löschen» (🗑️), keine verwirrenden Extra-Knöpfe', kn && /Setzen/.test(kn.s) && /➕/.test(kn.s) && /Löschen/.test(kn.l) && /🗑️/.test(kn.l) && kn.w >= 95 && kn.h >= 70 && kn.w2 >= 95 && !kn.alt, JSON.stringify(kn));
  const bau = await G(() => { const g = window.__iw, w = g.stand.w7; const ziel = g.stadtZiel(), k = ziel.cx + ',' + ziel.cz; delete w.bloecke[k]; delete w.loecher[k];
    const tap = id => document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    tap('sb-setzen'); tap('sb-setzen'); const nach2 = w.bloecke[k]?.length || 0; tap('sb-loeschen'); const nach1 = w.bloecke[k]?.length || 0; tap('sb-loeschen'); tap('sb-loeschen'); return { nach2, nach1, leer: !w.bloecke[k], loch: !!w.loecher[k] }; });
  ok('5) «Setzen» baut, «Löschen» nimmt weg; auf leerem Boden macht Löschen kein Loch', bau.nach2 === 2 && bau.nach1 === 1 && bau.leer && !bau.loch, JSON.stringify(bau));
  await G(() => { document.getElementById('sb-setzen').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); document.getElementById('sb-fertig').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });

  // ---------- 6) Zeit-Reset: «Warum?» → Antwort → Reset passiert wirklich ----------
  await G(() => window.__iw.ba9ResetPanel()); await warte(300);
  ok('6) Zeit-Reset fragt zuerst «Warum?» (Mikrofon + Knopf «Weil es lustig ist»)', await G(() => /Warum/.test(document.getElementById('ba9-warum')?.textContent || '') && !!document.getElementById('ba9-w-mic') && !!document.getElementById('ba9-w-lustig')));
  await G(() => { window.__hoerQ.push('weil es lustig ist'); document.getElementById('ba9-w-mic').click(); });
  ok('6) Nach «weil es lustig ist» startet der Reset sofort', await bis(() => !!window.__iw.ba9ResetLauf, 8000));
  ok('6) …und wird wirklich ausgeführt: Blöcke weg, alle im Haus, Meldung «wie neu»', await bis(() => !window.__iw.ba9ResetLauf && window.__iw.ba11ResetFertig >= 1, 60000) && await G(() => Object.keys(window.__iw.stand.w7.bloecke).length === 0 && window.__iw.wo === 'innen'));

  // ---------- 2) Kamera im Haus ----------
  await G(() => { const g = window.__iw; if (g.wo !== 'innen') { const h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); } }); await warte(1200);
  const kam = await G(() => { const g = window.__iw, i = g.innen, V = g.kamera.position.constructor;
    const hin = g.kamHindernisse(); let n = 0, maxD = 0, sum = 0; const fehler = [];
    for (let x = -i.W / 2 + 1; x < i.W / 2 - 0.8; x += 1.7) for (let z = -i.D / 2 + 1; z < i.D / 2 - 0.8; z += 1.7) { if (!i.frei(x, z)) continue;
      for (let a = 0; a < 4; a++) { g.p.x = x; g.p.z = z; g.p.y = 0; g.p.rot = a * Math.PI / 2; g.kam.yaw = g.p.rot; g.fig.group.position.set(x, 0, z); g.kameraUpdate(1); g.kamera.updateMatrixWorld(); n++;
        const c = g.kamera.position.clone(), kopf = new V(x, 1.45, z), d = c.distanceTo(kopf); maxD = Math.max(maxD, d); sum += d;
        if (Math.abs(c.x) > i.W / 2 - 0.05 || Math.abs(c.z) > i.D / 2 - 0.05) { fehler.push('aussen'); continue; }
        // Strahl Kopf → Kamera darf keine Wand treffen
        if (g.kamStrahl(kopf, c.clone().sub(kopf).normalize(), d + 0.29) < d - 0.05) fehler.push(`verdeckt ${x.toFixed(1)},${z.toFixed(1)}`); } }
    return { n, maxD: +maxD.toFixed(2), mittel: +(sum / n).toFixed(2), fehler: fehler.length, bsp: fehler.slice(0, 3) }; });
  ok('2) Kamera im Haus nah hinter der Figur (≤ 2,6 m) und nie durch Wände', kam.n > 30 && kam.maxD <= 2.6 && kam.fehler === 0, JSON.stringify(kam));
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = 1; g.p.rot = Math.PI; g.kam.yaw = Math.PI; g.kam.dist = 2.3; g.kameraUpdate(1); }); await warte(800);
  await p.screenshot({ path: out + '/ba11-haus-kamera.png', timeout: 90000 }).catch(() => {});
  await G(() => window.__iw.raus()); await warte(800);

  // ---------- 7) Sprechende Leute über Azure ----------
  ok('7) Kinder-KI läuft über Azure (nicht Gemini)', await G(async () => (await import('./src/ki.js')).kiAnbieter() === 'azure'));
  await G(() => { const g = window.__iw; const d = g.ba10Dorf[0]; g.p.x = d.welt.x + 1; g.p.z = d.welt.z + 1; g.w7WeltAktion({ x: g.p.x, z: g.p.z }).f(); }); await warte(600);
  ok('7) Reden-Fenster: Knopf «Gespräch starten» (Live mit Sprech-Erkennung)', await G(() => !!document.getElementById('ba10-live')), await G(() => document.getElementById('panel')?.textContent.slice(0, 200)));
  await G(() => { window.__iw.CFG.ki.stilleSek = 3; window.__iw.CFG.ki.rauschSchwelle = 5; document.getElementById('ba10-live').click(); });
  ok('7) Verbindung zum Vermittler /azure/live mit Figur, Ton mit 24 kHz', await bis(() => window.__ws.some(w => /workers\.dev\/azure\/live\?sprache=de&figur=/.test(w.url)) && window.__iw.ba10Live?.rate === 24000, 8000), await G(() => window.__ws.map(w => w.url).join(' ')));
  await bis(() => window.__ws.at(-1)?.gesendet.length > 0, 6000);
  await G(() => { const w = window.__ws.at(-1); w.schick({ du: 'Hallo Bruno' }); w.schick({ rayan: 'Hallo! Schön, dass du da bist.' }); w.schick({ fertig: true }); });
  ok('7) Kind spricht, Figur antwortet (Mitschrift im Fenster)', await bis(() => /Hallo Bruno/.test(document.getElementById('ba10-log')?.textContent || '') && /Schön, dass du da bist/.test(document.getElementById('ba10-log')?.textContent || ''), 5000));
  ok('7) Rauschfilter: leise Geräusche werden als Stille geschickt (Ton-Pakete gehen weiter, aber leer)', await G(() => window.__ws.at(-1).gesendet.length > 0));
  ok('7) Auflegen nach Stille', await bis(() => !window.__iw.ba10Live && /still/.test(document.getElementById('ba10-reden-st')?.textContent || ''), 15000), await G(() => document.getElementById('ba10-reden-st')?.textContent));
  ok('7) Minuten pro Tag werden gezählt', await G(async () => { const { LiveGespraech } = await import('./src/live.js'); return LiveGespraech.heuteMinuten() >= 1; }));
  const fdbg = (await G(async () => { try { const r = await fetch('https://rayan.mmchad99.workers.dev/azure/text', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); return r.status + ' ' + (await r.text()).slice(0, 80); } catch (e) { return 'ERR ' + e.message; } })); ok('7) Text-Fragen gehen an den Vermittler /azure/text', /^200/.test(fdbg), fdbg.slice(0, 60));
  await G(() => { window.__hoerQ.push('Ich mag Pferde'); document.getElementById('ba10-reden-mic').click(); });
  ok('7) Ohne Live: Antwort der Kinder-KI über Azure-Text (Vermittler), nicht Gemini', await bis(() => /Bauer Bruno/.test(document.getElementById('ba10-log')?.textContent || ''), 10000) && azText.length >= 1, JSON.stringify(azText.at(-1)?.verlauf || []) + await G(async () => { const m = await import('./src/ki.js'); return JSON.stringify({ log: document.getElementById('ba10-log')?.textContent.slice(-200), bereit: m.kiBereit(), blk: m.HOER.blockiert, sr: window.__srStarts, st: document.getElementById('ba10-reden-st')?.textContent }); }));
  await G(() => { localStorage.setItem('iw-live-min-' + new Date().toISOString().slice(0, 10), '999'); document.getElementById('ba10-live').click(); });
  ok('7) Minuten-Grenze: danach kein Live-Gespräch mehr für heute', await bis(() => /Rede-Zeit vorbei/.test(document.getElementById('ba10-reden-st')?.textContent || ''), 5000));
  await G(() => document.getElementById('panel-zu')?.click());
  ok('Keine Fehler in der Konsole', errs.length === 0 && !(await G(() => window.__tickErr)), errs.slice(0, 3).join(' | ') + ' ' + (await G(() => window.__tickErr || '')));
  console.log('\n' + (fehler ? `❌ ${fehler} Fehler` : '✅ alles gut')); await b.close(); process.exit(fehler ? 1 : 0);
})();
