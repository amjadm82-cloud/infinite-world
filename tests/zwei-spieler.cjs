// Zwei Spieler: Ryan und Adam in zwei Fenstern. Die PeerJS-Verbindung wird hier lokal nachgebildet
// (BroadcastChannel statt Internet-Server), damit der Spielteil des Mehrspielers getestet werden kann.
// Aufruf: NODE_PATH=$(npm root -g) node tests/zwei-spieler.cjs [ausgabeordner]
const { chromium } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const out = process.argv[2] || '.';
const warte = ms => new Promise(r => setTimeout(r, ms));
const FAKE_PEER = () => {
  class Conn {
    constructor(bc, von, an, meta) { this.bc = bc; this.von = von; this.peer = an; this.metadata = meta; this.open = false; this.h = {}; }
    on(e, f) { (this.h[e] ||= []).push(f); }
    emit(e, d) { (this.h[e] || []).forEach(f => f(d)); }
    send(d) { this.bc.postMessage({ typ: 'daten', von: this.von, an: this.peer, d }); }
    close() { this.open = false; this.emit('close'); }
  }
  class FakePeer {
    constructor(id) {
      this.id = id; this.open = false; this.destroyed = false; this.h = {}; this.conns = {};
      this.bc = new BroadcastChannel('fake-peer');
      this.bc.onmessage = ({ data: m }) => {
        if (m.an !== this.id) return;
        if (m.typ === 'verbinden') { const c = new Conn(this.bc, this.id, m.von, m.meta); this.conns[m.von] = c; this.emit('connection', c); setTimeout(() => { c.open = true; c.emit('open'); this.bc.postMessage({ typ: 'ok', von: this.id, an: m.von }); }, 10); }
        if (m.typ === 'ok') { const c = this.conns[m.von]; if (c) { c.open = true; c.emit('open'); } }
        if (m.typ === 'daten') { const c = this.conns[m.von]; if (c) c.emit('data', m.d); }
      };
      setTimeout(() => { this.open = true; this.emit('open', id); }, 20);
    }
    on(e, f) { (this.h[e] ||= []).push(f); }
    emit(e, d) { (this.h[e] || []).forEach(f => f(d)); }
    connect(an, opt = {}) { const c = new Conn(this.bc, this.id, an, opt.metadata); this.conns[an] = c; this.bc.postMessage({ typ: 'verbinden', von: this.id, an, meta: opt.metadata }); return c; }
    destroy() { this.destroyed = true; this.bc.close(); }
    reconnect() {}
  }
  Object.defineProperty(window, 'Peer', { get: () => FakePeer, set: () => {} });
  localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: true, sprache: 'de', arabisch: true }));
};
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1024, height: 700 } });
  await bedienen(ctx); await ctx.addInitScript(FAKE_PEER);
  const seiten = {};
  for (const sp of ['ryan', 'adam']) {
    const p = await ctx.newPage(); await p.goto(`https://iw.test/?p=${sp}`);
    await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 300000 }); await p.click('#start-knopf'); seiten[sp] = p;
  }
  // beide nebeneinander auf den Sternenplatz stellen
  for (const [sp, dx] of [['ryan', 0], ['adam', 4]]) await seiten[sp].evaluate(dx => { const g = window.__iw; const P = g.stadt.d.platz; g.p.x = P.x + 8 + dx; g.p.z = P.z + 14; g.p.rot = Math.PI; g.kam.yaw = Math.PI; }, dx);
  await warte(25000);
  const r = await seiten.ryan.evaluate(() => ({ freunde: [...window.__iw.freunde.keys()], chip: document.getElementById('freund-chip').textContent }));
  const a = await seiten.adam.evaluate(() => ({ freunde: [...window.__iw.freunde.keys()], chip: document.getElementById('freund-chip').textContent }));
  await seiten.ryan.evaluate(() => { const g = window.__iw; g.kam.yaw = Math.PI / 2; g.kam.dist = 7; });
  await warte(1500);
  await seiten.ryan.screenshot({ path: `${out}/20-ryan-sieht-adam.png` });
  console.log(`${r.freunde.includes('adam') ? '✅' : '❌'} Ryan sieht Adam – ${r.chip}`);
  console.log(`${a.freunde.includes('ryan') ? '✅' : '❌'} Adam sieht Ryan – ${a.chip}`);
  // Mädchen/Junge: Adam wählt «Mädchen» → Ryan sieht ein Mädchen; zurück auf Junge → Ryan sieht wieder einen Jungen
  await seiten.adam.evaluate(() => window.__iw.figurWaehlen('maedchen')); await warte(2500);
  const m1 = await seiten.ryan.evaluate(() => window.__iw.freunde.get('adam')?.fig.maedchen);
  await seiten.ryan.screenshot({ path: `${out}/21-ryan-sieht-maedchen.png` });
  await seiten.adam.evaluate(() => window.__iw.figurWaehlen('junge')); await warte(2500);
  const m2 = await seiten.ryan.evaluate(() => window.__iw.freunde.get('adam')?.fig.maedchen);
  console.log(`${m1 === true ? '✅' : '❌'} Anderes Kind wählt Mädchen → Ryan sieht ein Mädchen`);
  console.log(`${m2 === false ? '✅' : '❌'} Zurück auf Junge → Ryan sieht einen Jungen`);
  await b.close();
})();
