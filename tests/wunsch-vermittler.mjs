// Test Bauauftrag 8, Nachtrag 12: Wunsch-Endpunkte des Vermittlers (Cloudflare Worker) mit einem nachgebauten KV-Speicher.
// Aufruf: node tests/wunsch-vermittler.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const d = mkdtempSync(join(tmpdir(), 'wv-')), f = join(d, 'w.mjs'); writeFileSync(f, readFileSync(new URL('../tools/rayan-vermittler/worker.js', import.meta.url)));
const W = (await import(f)).default;
const m = new Map(); const KV = { get: async (k, t) => { const v = m.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); }, list: async ({ prefix }) => ({ keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) };
const env = { WUENSCHE: KV, PAPA_TOKEN: 'geheim-1234' }, O = 'https://amjadm82-cloud.github.io', B = 'https://rayan.test';
let fehler = 0; const ok = (n, b, i = '') => { console.log(`${b ? '✅' : '❌'} ${n}${i ? ' – ' + i : ''}`); if (!b) fehler++; };
const post = (pfad, body, origin = O) => W.fetch(new Request(B + pfad, { method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env);
let r = await post('/wunsch', { code: 'W-AB12', name: 'Ryan', text: 'Ein fliegendes Piratenschiff', sprache: 'de' });
ok('Wunsch wird gespeichert', r.status === 200 && JSON.parse(m.get('w:W-AB12')).status === 'geschickt');
ok('Nur Vorname, Text, Sprache, Zeit, Status gespeichert', Object.keys(JSON.parse(m.get('w:W-AB12'))).sort().join() === 'code,name,sprache,status,text,zeit');
r = await post('/wunsch', { code: 'W-AB13', name: 'Fremder', text: 'hallo du' }); ok('Fremder Name abgelehnt', r.status === 400);
r = await post('/wunsch', { code: 'W-AB14', name: 'Adam', text: 'eine Pistole' }); ok('Verbotenes abgelehnt', r.status === 422);
r = await post('/wunsch', { code: 'W-AB15', name: 'Adam', text: 'Drachen' }, 'https://boese.example'); ok('Fremde Webseite abgelehnt', r.status === 403);
r = await W.fetch(new Request(B + '/wunsch/status?codes=W-AB12,W-ZZZZ', { headers: { Origin: O } }), env); const st = await r.json();
ok('Status abfragen', st['W-AB12'] === 'geschickt' && st['W-ZZZZ'] === 'unbekannt', JSON.stringify(st));
r = await W.fetch(new Request(B + '/papa?token=falsch'), env); ok('Papa-Seite ohne Passwort gesperrt', r.status === 403);
r = await W.fetch(new Request(B + '/papa?token=geheim-1234'), env); const html = await r.text(); ok('Papa-Seite zeigt den Wunsch', r.status === 200 && html.includes('Piratenschiff') && html.includes('W-AB12'));
const fd = new FormData(); fd.set('code', 'W-AB12'); fd.set('status', 'freigegeben');
r = await W.fetch(new Request(B + '/papa/status?token=geheim-1234', { method: 'POST', body: fd }), env); ok('Papa gibt frei', r.status === 303 && JSON.parse(m.get('w:W-AB12')).status === 'freigegeben');
r = await W.fetch(new Request(B + '/wunsch/status?codes=W-AB12', { headers: { Origin: O } }), env); ok('Kind sieht «freigegeben»', (await r.json())['W-AB12'] === 'freigegeben');
r = await W.fetch(new Request(B + '/wunsch', { method: 'POST', headers: { Origin: O }, body: '{}' }), { PAPA_TOKEN: 'x' }); ok('Ohne KV: freundlicher Fehler 503', r.status === 503);
console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut'); process.exit(fehler ? 1 : 0);
