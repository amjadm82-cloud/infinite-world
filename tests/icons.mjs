// Erzeugt die App-Icons (assets/icon-192.png, icon-512.png) aus einer SVG-Zeichnung.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82d6"/><stop offset="1" stop-color="#bfe3ff"/></linearGradient></defs>
<rect width="512" height="512" rx="96" fill="url(#h)"/>
<circle cx="390" cy="120" r="50" fill="#ffe27a"/>
<g fill="#e9d8b4" stroke="#9c4a32" stroke-width="6">
<rect x="60" y="230" width="90" height="170"/><rect x="170" y="190" width="110" height="210"/><rect x="300" y="250" width="100" height="150"/></g>
<g fill="#b5442f"><path d="M50 235 L105 180 L160 235Z"/><path d="M160 195 L225 130 L290 195Z"/><path d="M290 255 L350 200 L410 255Z"/></g>
<g fill="#5b8fc7"><rect x="80" y="260" width="20" height="30"/><rect x="115" y="260" width="20" height="30"/><rect x="190" y="220" width="22" height="34"/><rect x="238" y="220" width="22" height="34"/><rect x="320" y="280" width="20" height="30"/><rect x="360" y="280" width="20" height="30"/></g>
<rect x="0" y="400" width="512" height="112" fill="#4a4d52"/>
<rect x="40" y="452" width="60" height="10" fill="#fff"/><rect x="160" y="452" width="60" height="10" fill="#fff"/><rect x="280" y="452" width="60" height="10" fill="#fff"/><rect x="400" y="452" width="60" height="10" fill="#fff"/>
<g transform="translate(150 360)"><rect x="0" y="20" width="200" height="50" rx="16" fill="#e74c3c"/><path d="M40 22 L70 -10 L140 -10 L165 22Z" fill="#e74c3c"/><path d="M60 18 L78 -2 L132 -2 L148 18Z" fill="#9cc3e0"/><circle cx="45" cy="72" r="20" fill="#222"/><circle cx="155" cy="72" r="20" fill="#222"/></g>
</svg>`;
const b = await chromium.launch(); const p = await b.newPage();
for (const s of [192, 512]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${s}" height="${s}" `)}</body>`); await p.screenshot({ path: `assets/icon-${s}.png`, omitBackground: true }); }
await b.close(); console.log('Icons ok');
