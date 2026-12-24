// Test Bauauftrag 8, Nachtrag 11: Spiele-Macher-Computer – Spiel mit 3 Bausteinen bauen, spielen, speichern, verbotenes Wort abgelehnt,
// an den Bruder schicken (Ryan → Adam, zwei Geräte), Gast hat keinen Spiele-Computer.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag8h.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
const RAUM = 'iwtest-' + Math.random().toString(36).slice(2, 10);
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const seite = async wer => { const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(raum => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false })); localStorage.setItem('iw-telraum', raum);
      window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; window.__hoerQ = [];
      class FakeSR { start() { setTimeout(() => { const x = window.__hoerQ.shift() || ''; if (x) this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: x }], { isFinal: true })] }); this.onend?.(); }, 300); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
      window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; }, RAUM);
    await p.goto('https://iw.test/?p=' + wer); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
    const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
    await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(1500); return { p, G, errs }; };
  const bis = async (G, f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f, a)) return true; await warte(300); } return false; };
  const R = await seite('ryan'), { p, G } = R;
  ok('Zwei Computer im Haus: Hacker + Spiele', await G(() => { const i = window.__iw.innen; return i.punkte.some(p => p.sitz === 'hacker') && i.punkte.some(p => p.w7 === 'spiele8') && !!window.__iw.spielePC; }));
  await G(() => { const g = window.__iw, pk = g.innen.punkte.find(p => p.w7 === 'spiele8'); g.p.x = pk.x; g.p.z = pk.z; g.p.rot = Math.PI; g.kam.yaw = 0; }); await warte(1500);
  await p.screenshot({ path: `${out}/b8h-computer.png` });
  ok('Knopf «Spiele-Computer»', /Spiele-Computer/.test(await G(() => document.getElementById('k-aktion').textContent)));
  await G(() => document.getElementById('k-aktion').click()); await warte(400);
  ok('Baukasten: Welt, Held, Bausteine, Sprache, Regel, Musik', await G(() => ['spiel-welt', 'spiel-held', 'spiel-bau', 'spiel-wort', 'spiel-mikro', 'spiel-regel', 'spiel-musik', 'spiel-spielen', 'spiel-speichern'].every(id => document.getElementById(id))));
  // Baustein 1 per Tippen (Schreiben), 2 per Sprache, 3 per Knopf
  await G(() => { document.getElementById('spiel-name').value = 'Sternenjagd'; document.getElementById('spiel-name').dispatchEvent(new Event('input')); document.getElementById('spiel-welt-weltall').click(); });
  await G(() => { document.getElementById('spiel-wort').value = 'Sammle 10 Sterne'; document.getElementById('spiel-hinzu').click(); });
  await G(() => { window.__hoerQ.push('drei Mauern und ein Einhorn'); document.getElementById('spiel-mikro').click(); }); await warte(1500);
  await G(() => document.getElementById('bau-muenze').click());
  const s = await G(() => window.__iw.spielEntwurf);
  ok('3 Bausteine eingebaut (Sterne, Hindernisse, Münzen) + Einhorn, Regel «Sammle 10 Sterne»', s.teile.stern === 10 && s.teile.hindernis === 3 && s.teile.muenze === 5 && s.figuren.includes('🦄') && s.regel === 'sterne' && s.ziel === 10 && s.welt === 'weltall', JSON.stringify(s));
  await G(() => { document.getElementById('spiel-wort').value = 'eine Pistole'; document.getElementById('spiel-hinzu').click(); });
  ok('Verbotenes Wort → «Das ist nicht erlaubt»', await G(() => /nicht erlaubt/.test(document.getElementById('toast').textContent) && window.__iw.spielVerboten === 1 && !JSON.stringify(window.__iw.spielEntwurf).includes('Pistole')));
  await G(() => { document.getElementById('spiel-wort').value = 'Blubberwurm'; document.getElementById('spiel-hinzu').click(); });
  ok('Unbekanntes → Glitzer-Stern statt «nein»', await G(() => window.__iw.spielEntwurf.figuren.includes('✨')));
  await G(() => document.getElementById('spiel-speichern').click());
  ok('Spiel gespeichert', await G(() => window.__iw.meineSpiele().length === 1 && window.__iw.meineSpiele()[0].name === 'Sternenjagd' && !!document.getElementById('spielkarte-0')));
  await p.screenshot({ path: `${out}/b8h-baukasten.png` });
  await G(() => document.getElementById('spiel-spielen').click()); await warte(1200);
  ok('Spielen: Spielfeld mit Held, Sternen, Mauern, Musik', await G(() => { const L = window.__iw.spielLaeuft; return !!L && !!document.getElementById('spiel-feld') && L.dinge.filter(d => d.k === 'stern').length === 10 && L.dinge.filter(d => d.k === 'hindernis').length === 3; }));
  await p.screenshot({ path: `${out}/b8h-spiel.png` });
  // Steuern: Pfeiltaste bewegt den Helden
  const x0 = await G(() => window.__iw.spielLaeuft.x); await p.keyboard.down('ArrowRight'); await warte(900); await p.keyboard.up('ArrowRight');
  ok('Held läuft mit Pfeiltasten', await G(x => window.__iw.spielLaeuft.x > x + 10, x0));
  // Sterne einsammeln (Held hinführen)
  for (let i = 0; i < 10; i++) { await G(() => { const L = window.__iw.spielLaeuft; const st = L?.dinge.find(d => d.k === 'stern' && !d.weg); if (st) { L.x = st.x; L.y = st.y; } }); await warte(250); }
  ok('10 Sterne gesammelt → gewonnen', await bis(G, () => window.__iw.spielGewonnen === 1 && !!document.getElementById('spiel-ende'), 15000));
  await G(() => document.getElementById('spiel-fertig').click()); await warte(300);
  // An den Bruder schicken (zweites Gerät)
  const A = await seite('adam');
  await bis(G, () => window.__iw.telBereit, 30000); await bis(A.G, () => window.__iw.telBereit, 30000);
  await G(() => document.querySelector('#spielkarte-0 .spiel-teilen').click());
  ok('Ryan schickt das Spiel an Adam', await bis(G, () => window.__iw.spielGeteilt === 1, 45000), await G(() => document.getElementById('toast').textContent));
  ok('Adam bekommt das Spiel «von Ryan»', await bis(A.G, () => window.__iw.spielBekommen === 1 && window.__iw.meineSpiele()[0]?.name === 'Sternenjagd' && window.__iw.meineSpiele()[0]?.von === 'ryan', 45000));
  await A.G(() => { const g = window.__iw, pk = g.innen.punkte.find(p => p.w7 === 'spiele8'); g.p.x = pk.x; g.p.z = pk.z; }); await warte(800); await A.G(() => document.getElementById('k-aktion').click()); await warte(300);
  await A.G(() => document.querySelector('#spielkarte-0 .spiel-play').click()); await warte(800);
  ok('Adam kann Ryans Spiel spielen', await A.G(() => window.__iw.spielLaeuft?.s.name === 'Sternenjagd'));
  ok('Fremdes Gerät (nicht Bruder) wird ignoriert', await A.G(() => window.__iw.spielEmpfangen({ typ: 'spiel', von: 'gast1', spiel: { name: 'x', teile: { stern: 1 } } }) === false));
  const Gast = await seite('gast1');
  ok('Gast hat keinen Spiele-Computer', await Gast.G(() => !window.__iw.innen.punkte.some(p => p.w7 === 'spiele8')));
  ok('Keine JS-Fehler', R.errs.length === 0 && A.errs.length === 0 && Gast.errs.length === 0, [...R.errs, ...A.errs, ...Gast.errs].slice(0, 3).join(' | '));
  console.log('\n' + ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut'); await b.close(); process.exit(fehler ? 1 : 0);
})();
