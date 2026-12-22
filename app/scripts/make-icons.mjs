// Erzeugt die Quell-Bilder für Icon und Startbild (app/assets) – danach macht «npx capacitor-assets generate» alle Grössen
import sharp from 'sharp'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets'); fs.mkdirSync(out, { recursive: true });
const welt = (bg = true) => `
  ${bg ? '<defs><linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7fe0"/><stop offset="1" stop-color="#a9d6ff"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#h)"/>' : ''}
  <circle cx="790" cy="230" r="105" fill="#ffd84d"/>
  <g fill="#ffe680"><path d="M250 150 l22 46 50 7 -36 35 9 50 -45-24 -45 24 9-50 -36-35 50-7z"/></g>
  <rect x="110" y="430" width="200" height="370" fill="#f1dcb0" stroke="#a5482f" stroke-width="12"/><path d="M90 440 L210 320 L330 440z" fill="#c8452e"/>
  <rect x="340" y="330" width="250" height="470" fill="#ffe9c2" stroke="#a5482f" stroke-width="12"/><path d="M318 345 L465 200 L612 345z" fill="#c8452e"/>
  <rect x="620" y="470" width="220" height="330" fill="#f1dcb0" stroke="#a5482f" stroke-width="12"/><path d="M598 480 L730 360 L862 480z" fill="#c8452e"/>
  <g fill="#4f8fd6"><rect x="150" y="500" width="45" height="55"/><rect x="230" y="500" width="45" height="55"/><rect x="390" y="410" width="55" height="65"/><rect x="490" y="410" width="55" height="65"/><rect x="670" y="540" width="45" height="55"/><rect x="750" y="540" width="45" height="55"/></g>
  <rect x="0" y="800" width="1024" height="224" fill="#474d57"/><g fill="#fff"><rect x="60" y="905" width="130" height="22" rx="8"/><rect x="330" y="905" width="130" height="22" rx="8"/><rect x="600" y="905" width="130" height="22" rx="8"/><rect x="870" y="905" width="130" height="22" rx="8"/></g>
  <path d="M300 760 h420 q40 0 40 40 v40 q0 30 -30 30 h-440 q-30 0 -30-30 v-40 q0-40 40-40z" fill="#e8483a"/><path d="M390 760 l50-70 h150 l60 70z" fill="#e8483a"/><path d="M420 755 l35-50 h120 l45 50z" fill="#bfe1ff"/>
  <circle cx="390" cy="870" r="48" fill="#222"/><circle cx="630" cy="870" r="48" fill="#222"/><circle cx="390" cy="870" r="18" fill="#aaa"/><circle cx="630" cy="870" r="18" fill="#aaa"/>`;
const svg = (w, h, inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`);
await sharp(svg(1024, 1024, welt(true))).flatten({ background: '#2f7fe0' }).png().toFile(path.join(out, 'icon-only.png'));
await sharp(svg(1024, 1024, `<g transform="translate(205 205) scale(0.6)">${welt(false)}</g>`)).png().toFile(path.join(out, 'icon-foreground.png'));
await sharp(svg(1024, 1024, '<defs><linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7fe0"/><stop offset="1" stop-color="#a9d6ff"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#h)"/>')).png().toFile(path.join(out, 'icon-background.png'));
const splash = svg(2732, 2732, `<rect width="2732" height="2732" fill="#1b2a41"/><g transform="translate(1066 966) scale(0.586)"><rect width="1024" height="1024" rx="190" fill="#2f7fe0"/><svg width="1024" height="1024"><clipPath id="r"><rect width="1024" height="1024" rx="190"/></clipPath><g clip-path="url(#r)">${welt(true)}</g></svg></g>
  <text x="1366" y="1720" font-family="DejaVu Sans, Arial, sans-serif" font-weight="bold" font-size="130" fill="#ffffff" text-anchor="middle">Infinite World</text>`);
await sharp(splash).png().toFile(path.join(out, 'splash.png')); await sharp(splash).png().toFile(path.join(out, 'splash-dark.png'));
console.log('Icon und Startbild erstellt in app/assets');
