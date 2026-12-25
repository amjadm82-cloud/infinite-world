// Test Papa 24.12.2026: Lernen im Zentrum – Buchstaben-Jagd (Auto, Laufen, Fliegen), Laute, Wort aussprechen, Belohnung, Stufen, Wiederholung, Mundbild.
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
  const fahrt = (sek, lenken) => G(({ sek, lenken }) => {
    const g = window.__iw, J = g.wortJagd, nodes = g.CFG.stadt.graph.nodes; if (!g.auto) g.autoSetzen(); if (!g.imAuto) g.einsteigen(); g.autopilot = false;
    let i = g.navi.naechsterKnoten(g.auto.x, g.auto.z), vor = -1, ziel = g.navi.adj[i][0][0]; g.auto.x = nodes[i][0]; g.auto.z = nodes[i][1]; g.auto.v = 0;
    const dt = 0.1, v = 11; let wort0 = J.belohnt || 0, fertigBei = null, start = J.runde?.start; const r0 = J.rundenZahl;
    for (let s = 0; s < sek / dt; s++) {
      const [zx, zz] = nodes[ziel]; let dx = zx - g.auto.x, dz = zz - g.auto.z, d = Math.hypot(dx, dz);
      if (d < v * dt) { vor = i; i = ziel; const nb = g.navi.adj[i].map(x => x[0]).filter(x => x !== vor); ziel = nb.length ? nb[(Math.random() * nb.length) | 0] : vor; continue; }
      const rot = Math.atan2(dx, dz); let px = g.auto.x + dx / d * v * dt, pz = g.auto.z + dz / d * v * dt;
      if (lenken && J.runde && !J.runde.fertig) { // Kind lenkt leicht zum nächsten richtigen Buchstaben (bis 3 m seitlich)
        const soll = J.naechstes(); const s2 = J.liste.filter(x => x.visible && x.userData.tok.toLowerCase() === soll.toLowerCase()).map(x => ({ x, q: (x.position.x - px) * Math.cos(rot) - (x.position.z - pz) * Math.sin(rot), f: (x.position.x - px) * Math.sin(rot) + (x.position.z - pz) * Math.cos(rot) })).filter(o => o.f > -1 && o.f < 12 && Math.abs(o.q) < 4).sort((a, b) => a.f - b.f)[0];
        if (s2) { px += Math.cos(rot) * Math.sign(s2.q) * Math.min(Math.abs(s2.q), 1.2); pz -= Math.sin(rot) * Math.sign(s2.q) * Math.min(Math.abs(s2.q), 1.2); } }
      g.auto.x = px; g.auto.z = pz; g.auto.rot = rot; g.auto.obj.position.set(px, 0, pz); g.kamera.position.set(px - Math.sin(rot) * 7, 4, pz - Math.cos(rot) * 7);
      J.update(dt);
      if (J.runde?.fertig && fertigBei == null) fertigBei = J.runde.sammelSek ?? (s * dt);
      if (document.getElementById('panel')?.hidden === false) break;
    }
    return { gesehen: J.gesehen.size, fertigBei, runde: J.runde && { wort: J.runde.ziel, teile: J.runde.teile, pos: J.runde.pos, fertig: J.runde.fertig }, gesammelt: J.gesammelt || 0 };
  }, { sek, lenken });
  // Simulierte Zeit statt Echtzeit: Buchstaben, die die Kamera in 60 s Fahrt sieht
  await G(() => { const J = window.__iw.wortJagd; J.gesehen.clear(); J.zeit0 = Date.now(); window.__iw.lernen.st.stufe.de = 1; });
  await G(() => { const J = window.__iw.wortJagd; J.runde.start = Date.now(); });
  const f1 = await fahrt(60, false);
  ok('1 Minute Autofahrt: mindestens 30 Buchstaben sichtbar', f1.gesehen >= 30, JSON.stringify(f1));
  // Wort sammeln: neues Wort, Kind lenkt etwas
  await bis(() => !!document.getElementById('wj-mic'), 8000); await G(() => document.getElementById('panel-zu')?.click());
  await bis(() => { const J = window.__iw.wortJagd; return J.runde && !J.runde.fertig; }, 15000); await warte(300);
  await G(() => { window.__gesagt = []; window.__audio = []; });
  const f2 = await fahrt(60, true);
  const simSek = f2.fertigBei;
  ok('Wort in unter 1 Minute (Fahrzeit) komplett gesammelt', f2.runde?.fertig && f2.gesammelt >= f2.runde.teile.length, JSON.stringify(f2));
  await warte(800);
  const laute = await G(() => [...window.__gesagt, ...(window.__audio || [])]);
  ok('Beim Einsammeln wird der LAUT gesprochen (z. B. «mmm», nicht «Emm»)', laute.some(x => /^myna-laut-/.test(x) || /^(mmm|nnn|lll|sss|fff|www|rrr|hhh|[aeiouäöü]|[bdgkptj]ö|tss|ks|kw|schhh|chhh|ei|au|eu|ii|ng|pf|scht|schp)$/.test(x)) && !laute.some(x => /^(Emm|Enn|Ell|Ess|Eff|Beh|Deh|Teh|Kah|Peh)$/.test(x)), JSON.stringify(laute.slice(0, 12)));
  // ---------- Aussprechen: falsch → Hilfe; richtig → Belohnung ----------
  ok('Wort fertig → Aussprech-Fenster mit Mikrofon', await bis(() => !!document.getElementById('wj-mic'), 8000));
  const wort = await G(() => window.__iw.wortJagd.runde.item.t), vorher = await G(() => ({ geld: window.__iw.stand.geld, sterne: window.__iw.wortJagd.zust().sterne, heute: window.__iw.wortJagd.heute().n }));
  // Bauauftrag 11: Mikrofon nur auf Knopfdruck
  ok('Wort sagen: grosser Knopf «Drück und sag das Wort», hört nicht von selbst', await bis(() => /Drück und sag/.test(document.getElementById('wj-mic')?.textContent || ''), 15000));
  await G(() => { window.__hoerQ.push('xyzqvw'); document.getElementById('wj-mic').click(); });
  ok('Falsch ausgesprochen → «Fast!» und Wort wird zerlegt vorgesprochen, keine Belohnung', await bis(() => /Fast/.test(document.getElementById('wj-status')?.textContent || ''), 15000) && await G(v => window.__iw.stand.geld === v.geld, vorher), await G(() => document.getElementById('wj-status')?.textContent));
  await warte(1500); await G(w => { window.__hoerQ.push(w); document.getElementById('wj-mic').click(); }, wort);
  ok('Richtig ausgesprochen (2. Versuch mit Knopf) → Belohnung Spielgeld + Stern', await bis(() => /Richtig/.test(document.getElementById('wj-status')?.textContent || ''), 20000));
  const nachher = await G(() => ({ geld: window.__iw.stand.geld, sterne: window.__iw.wortJagd.zust().sterne, heute: window.__iw.wortJagd.heute().n }));
  ok('Spielgeld und Stern gutgeschrieben, Zähler «heute gelernt» +1', nachher.geld > vorher.geld && nachher.sterne === vorher.sterne + 1 && nachher.heute === vorher.heute + 1, JSON.stringify({ vorher, nachher }));
  ok('Neues Wort kommt danach von selbst', await bis(() => { const J = window.__iw.wortJagd; return J.runde && !J.runde.fertig && J.runde.item.t !== undefined; }, 15000));
  // ---------- Ohne Mikrofon: Ersatz-Aufgabe ----------
  const ersatz = await G(async () => { const J = window.__iw.wortJagd; const alt = window.SpeechRecognition; window.SpeechRecognition = window.webkitSpeechRecognition = undefined;
    await J.neu(); J.runde.pos = J.runde.teile.length; J.runde.fertig = true; J.sagen(); const kn = [...document.querySelectorAll('.wj-wahl')].map(b => b.dataset.w); window.SpeechRecognition = window.webkitSpeechRecognition = alt; return { kn, soll: J.runde.item.t }; });
  ok('Ohne Mikrofon: Ersatz-Aufgabe (Wort hören, richtiges von 3 antippen)', ersatz.kn.length === 3 && ersatz.kn.includes(ersatz.soll), JSON.stringify(ersatz));
  await G(s => [...document.querySelectorAll('.wj-wahl')].find(b => b.dataset.w === s)?.click(), ersatz.soll);
  ok('Ersatz richtig → Belohnung', await bis(() => /Richtig/.test(document.getElementById('wj-status')?.textContent || ''), 5000));
  await warte(2500);
  // ---------- Laufen und Fliegen: Buchstaben auch dort ----------
  const modi = await G(async () => { const g = window.__iw, J = g.wortJagd; if (g.imAuto) g.aussteigen(); const r = {};
    J.weg(); await J.neu(); for (let k = 0; k < 15; k++) { J.fuellT = 1; J.update(0.1); } r.fuss = { m: J.modus(), n: J.liste.length, dach: J.liste.filter(s => s.position.y > 5).length, sprung: J.liste.filter(s => s.position.y > 2 && s.position.y < 4).length };
    g.stand.ba8Kraft = { fliegen: true }; g.p.y = 12; g.flugH = 12; J.weg(); for (let k = 0; k < 15; k++) { J.fuellT = 1; J.update(0.1); } r.flug = { m: J.modus(), n: J.liste.length, hoch: J.liste.filter(s => s.position.y > 8).length };
    g.stand.ba8Kraft = {}; g.flugH = 0; g.p.y = 0; return r; });
  ok('Zu Fuss: viele Buchstaben, auch zum Hochspringen und über den Dächern', modi.fuss.m === 'fuss' && modi.fuss.n >= 30 && modi.fuss.dach > 0 && modi.fuss.sprung > 0, JSON.stringify(modi.fuss));
  ok('Beim Fliegen: Buchstaben in der Luft auf Flughöhe', modi.flug.m === 'flug' && modi.flug.n >= 30 && modi.flug.hoch >= 20, JSON.stringify(modi.flug));
  const all = await G(async () => { const g = window.__iw; const L = new (g.rakete.wort.constructor)(g, g.CFG); const sz = new g.welt.constructor(); const ok = await L.start(sz, 'all', i => ({ x: i * 20, y: 0, z: -100 })); return { ok, n: L.liste.length, w: L.runde.letters.length }; });
  ok('Im All: Wort-Buchstaben plus Ablenker', all.ok && all.n > all.w, JSON.stringify(all));
  // ---------- Stufen: automatisch schwerer und sanft zurück ----------
  const stufen = await G(() => { const g = window.__iw, J = g.wortJagd, Z = J.zust('de'); Z.stufe = 1; Z.verlauf = []; Z.inStufe = 0; const out = [];
    const runde = (ok) => { J.runde = { item: { t: 'Test' + Math.random() }, lang: 'de', teile: ['T'], lvl: Z.stufe, sagFehler: ok ? 0 : 3, d: null }; J.ergebnis(ok, 'gesagt'); };
    for (let k = 0; k < 8; k++) runde(true); out.push(Z.stufe);
    for (let k = 0; k < 4; k++) runde(false); out.push(Z.stufe); J.runde = null; return out; });
  ok('8 von 10 richtig → automatisch nächste Stufe; viele Fehler → sanft eine zurück', stufen[0] === 2 && stufen[1] === 1, JSON.stringify(stufen));
  const lvl = await G(async () => { const J = window.__iw.wortJagd, Z = J.zust('de'), r = {}; for (const s of [0, 2, 4]) { Z.stufe = s; const w = await J.wortWaehlen(); r[s] = { t: w.item.t, teile: w.teile, satz: w.satz }; } Z.stufe = 1; return r; });
  ok('Stufe 3 = Laut-Gruppen (sch/ch/ei/au …), Stufe 5 = Sätze', lvl[2].teile.some(x => x.length > 1) && lvl[4].satz && lvl[0].teile.length <= 3, JSON.stringify(lvl));
  // ---------- Wiederholung ----------
  const wdh = await G(async () => { const J = window.__iw.wortJagd, Z = J.zust('de'); const t = 'Mama'; Z.wh[t] = { box: 0, f: Date.now() - 1000, lvl: 1, n: 1 }; Z.stufe = 1; J.erzwingWdh = true; const w = await J.wortWaehlen(); J.erzwingWdh = false;
    J.runde = { ...w, pos: 0, sagFehler: 0 }; J.ergebnis(true, 'gesagt'); const tage = Math.round((Z.wh[t].f - Date.now()) / 86400000); J.runde = null; return { wort: w.item.t, wdh: w.wdh, tage }; });
  ok('Fällige Wörter kommen wieder (verteilte Wiederholung 1→3 Tage)', wdh.wort === 'Mama' && wdh.wdh && wdh.tage === 3, JSON.stringify(wdh));
  // ---------- Papa-Übersicht ----------
  await G(() => document.getElementById('panel-zu')?.click()); await warte(300); await G(() => window.__iw.wortJagd.papaPanel()); await warte(300);
  const papa = await G(() => ({ stufe: document.getElementById('papa-stufe')?.textContent, heute: document.getElementById('papa-heute')?.textContent, gel: document.getElementById('papa-gelernt')?.textContent }));
  ok('Papa sieht Stufe, «heute gelernt» und Liste gelernter Wörter mit nächster Wiederholung', /Stufe/.test(papa.stufe) && papa.heute.length > 2 && /Mama/.test(papa.gel), JSON.stringify(papa));
  await p.screenshot({ path: out + '/lern24-papa.png', timeout: 90000 }).catch(e => console.log('Bild fehlt', e.message.split('\n')[0]));
  // ---------- Mundbild ----------
  await G(() => document.getElementById('panel-zu')?.click()); await warte(300); await G(() => { window.__gesagt = []; return window.__iw.wortJagd.mundbild('sch', 'de'); }); await warte(500);
  await bis(() => window.__gesagt.length > 0, 4000); const mund = await G(() => ({ cartoon: !!document.querySelector('#mund-anim, .mund-anim, svg .lippen'), video: !!document.querySelector('#panel video'), gross: document.getElementById('laut-gross')?.textContent, gesagt: window.__gesagt.slice() }));
  ok('Laut hören: KEIN Mund-Cartoon, kein Video (bis Papas echte Videos da sind), nur Ton + grosser Buchstabe', !mund.cartoon && !mund.video && !!mund.gross && mund.gesagt.includes('schhh'), JSON.stringify(mund));
  await G(() => window.__hoerQ.push('sch')); await G(() => document.getElementById('mund-mic')?.click());
  ok('Kind spricht nach → Lob', await bis(() => /Toll/.test(document.getElementById('mund-status')?.textContent || ''), 8000));
  await p.screenshot({ path: out + '/lern24-mund.png', timeout: 90000 }).catch(e => console.log('Bild fehlt', e.message.split('\n')[0]));
  ok('Mundbild kommt automatisch nach wiederholt falscher Aussprache', await G(() => { const J = window.__iw.wortJagd; J.runde = { item: { t: 'Hund' }, lang: 'de', teile: ['H', 'u', 'n', 'd'], lvl: 1, sagFehler: 2 }; J.ergebnis(true, 'gesagt'); return J.mundBald === true; }));
  await G(() => document.getElementById('panel-zu')?.click());
  // Screenshot im Auto mit Buchstaben
  await G(() => { const J = window.__iw.wortJagd; J.runde = null; J.weg(); }); await G(() => window.__iw.wortJagd.neu()); await fahrt(4, false); await warte(1500);
  await p.screenshot({ path: out + '/lern24-auto.png', timeout: 90000 }).catch(e => console.log('Bild fehlt', e.message.split('\n')[0]));
  ok('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n' + (fehler ? `❌ ${fehler} Fehler` : '✅ alles gut')); await b.close(); process.exit(fehler ? 1 : 0);
})();
