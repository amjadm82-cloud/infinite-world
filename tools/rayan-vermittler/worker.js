// Rayan-Vermittler (Cloudflare Worker, kostenlos).
// Leitet Rayans Fragen aus dem Spiel an die KI weiter. Der Schlüssel liegt NUR hier als geheime Variable GEMINI_KEY
// und erscheint nie in der Webseite. Einrichtung: siehe LIESMICH.md in diesem Ordner.
const ERLAUBT = ['https://amjadm82-cloud.github.io'];   // nur das Spiel darf fragen
const MODELL = /^gemini-[a-z0-9.\-]+$/;                  // nur KI-Modelle, nichts anderes

export default {
  async fetch(req, env) {
    const herkunft = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': ERLAUBT.includes(herkunft) ? herkunft : ERLAUBT[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST' || !ERLAUBT.includes(herkunft)) return new Response('nicht erlaubt', { status: 403, headers: cors });
    const m = new URL(req.url).pathname.match(/^\/modell\/([^/]+)$/);
    if (!m || !MODELL.test(m[1])) return new Response('unbekannt', { status: 404, headers: cors });
    if (!env.GEMINI_KEY) return new Response('Schlüssel fehlt', { status: 500, headers: cors });
    const body = await req.text(); if (body.length > 20000) return new Response('zu gross', { status: 413, headers: cors });
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m[1]}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY }, body });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'content-type': 'application/json' } });
  }
};
