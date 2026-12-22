// Schnelltest: Spiel laden, starten, Screenshot, Konsolenfehler und externe Anfragen ausgeben.
// Aufruf: NODE_PATH=$(npm root -g) node tests/smoke.cjs [url] [ausgabeordner]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
// Ohne eigenen Server: Anfragen an https://iw.test/ werden direkt aus dem Repo beantwortet.
async function bedienen(ctx, wurzel = ROOT) {
  await ctx.route(/^https?:\/\/iw\.test\//, async route => {
    let f = decodeURIComponent(new URL(route.request().url()).pathname); if (f.endsWith('/')) f += 'index.html';
    const fp = path.join(wurzel, f);
    if (!fp.startsWith(wurzel) || !fs.existsSync(fp)) return route.fulfill({ status: 404, body: 'nicht da' });
    route.fulfill({ status: 200, body: fs.readFileSync(fp), headers: { 'content-type': TYP[path.extname(fp)] || 'application/octet-stream' } });
  });
}
module.exports = { bedienen };
const url = process.argv[2] || 'https://iw.test/?p=ryan';
const out = process.argv[3] || '.';
(async () => {
  if (require.main !== module) return;
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } }); await bedienen(ctx);
  const p = await ctx.newPage();
  const errs = [], ext = [];
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message + '\n' + e.stack));
  p.on('request', r => { const u = new URL(r.url()); if (u.host !== new URL(url).host && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) ext.push(r.url()); });
  await p.goto(url);
  await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }).catch(e => errs.push('kein Start: ' + e.message));
  await p.screenshot({ path: out + '/s0.png' });
  await p.click('#start-knopf').catch(() => {});
  await p.waitForTimeout(3000);
  await p.screenshot({ path: out + '/s1.png' });
  console.log(errs.join('\n')); console.log('EXTERN:', ext);
  await b.close();
})();
