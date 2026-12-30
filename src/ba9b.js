// Bauauftrag 9 – Teil 2: 8) Möbel im ganzen Haus verteilt (Küche, Wohnzimmer mit Fernseher, Schlafecke, Arbeitszimmer, Essen),
// 10) Spiel-Handy-App «Super Ryan» (offline Helfer + kleine Geschichte), 11) Wunsch-Computer mit geschätzter Zeit (sichere Wünsche sofort).
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';
import { mat } from './models.js';
import { hoere, kannHoeren } from './ki.js';
import { Handy } from './handy.js';
import { faehigkeit, erkenneBreit, verboten } from './ba8b.js';
import { teppich, pflanze, stehlampe } from './moebel8.js';
import { t9, T9 } from './texte9.js';

const ZIMMER = { de: { kueche: '🍳 Küche', wohnen: '🛋️ Wohnzimmer', schlafen: '🛏️ Schlafecke', arbeit: '💻 Arbeitszimmer', essen: '🍽️ Essen', kochen: 'Kochen', lecker: 'Mmh, Pfannkuchen! 🥞', fernsehen: 'Fernsehen', tv: 'Im Fernsehen läuft eine lustige Tier-Sendung 🐧' },
  en: { kueche: '🍳 Kitchen', wohnen: '🛋️ Living room', schlafen: '🛏️ Bedroom corner', arbeit: '💻 Study', essen: '🍽️ Dining', kochen: 'Cook', lecker: 'Yum, pancakes! 🥞', fernsehen: 'Watch TV', tv: 'A funny animal show is on TV 🐧' },
  ar: { kueche: '🍳 المطبخ', wohnen: '🛋️ غرفة الجلوس', schlafen: '🛏️ ركن النوم', arbeit: '💻 غرفة العمل', essen: '🍽️ الطعام', kochen: 'اطبخ', lecker: 'ممم، فطائر! 🥞', fernsehen: 'شاهد التلفاز', tv: 'برنامج حيوانات مضحك على التلفاز 🐧' } };
const z = k => (ZIMMER[getLang()] || ZIMMER.de)[k];
function schild(text) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#3b2a1a'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#fff'; x.font = 'bold 30px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: t })); }
const box = (w, h, d, m, x, y, zz, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, zz); b.castShadow = b.receiveShadow = true; g.add(b); return b; };

function kueche() { const g = new THREE.Group(), holz = mat('#a47148'), weiss = mat('#f4f4f2'), metall = new THREE.MeshStandardMaterial({ color: '#c9ced3', metalness: 0.8, roughness: 0.25 }), schwarz = mat('#1c1c1c');
  box(3.6, 0.88, 0.6, holz, 0, 0.44, 0, g); box(3.7, 0.05, 0.65, weiss, 0, 0.9, 0, g);
  box(0.6, 0.04, 0.4, metall, -0.9, 0.93, 0, g); const hahn = box(0.04, 0.3, 0.04, metall, -0.9, 1.07, -0.2, g); hahn.rotation.x = 0.3;
  box(0.7, 0.03, 0.5, schwarz, 0.6, 0.94, 0, g); for (const [a, b] of [[-0.17, -0.12], [0.17, -0.12], [-0.17, 0.12], [0.17, 0.12]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), mat('#c0392b')); r.rotation.x = Math.PI / 2; r.position.set(0.6 + a, 0.965, b); g.add(r); }
  const pfanne = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.05, 16), schwarz); pfanne.position.set(0.43, 0.99, -0.12); g.add(pfanne);
  box(0.8, 1.9, 0.65, metall, 2.3, 0.95, 0, g); box(0.02, 0.5, 0.04, schwarz, 1.95, 1.25, 0.33, g);
  for (let i = 0; i < 3; i++) box(0.9, 0.6, 0.35, holz, -1.2 + i * 1.0, 1.85, -0.13, g); return g; }
function fernseher() { const g = new THREE.Group(); box(1.8, 0.45, 0.42, mat('#5a3b22'), 0, 0.225, 0, g); const tv = box(1.5, 0.85, 0.06, mat('#111'), 0, 0.95, 0, g);
  const c = document.createElement('canvas'); c.width = 128; c.height = 72; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 128, 72); gr.addColorStop(0, '#4fc3f7'); gr.addColorStop(1, '#81c784'); x.fillStyle = gr; x.fillRect(0, 0, 128, 72); x.font = '40px system-ui'; x.fillText('🐧', 44, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.76), new THREE.MeshBasicMaterial({ map: t })); s.position.set(0, 0.95, 0.035); g.add(s); g.userData.tv = tv; return g; }
function raumteiler(w) { const g = new THREE.Group(), holz = mat('#8d6e4f'); box(w, 1.1, 0.35, holz, 0, 0.55, 0, g); for (let i = 0; i < Math.floor(w / 0.5); i++) { const b = box(0.12, 0.3, 0.22, mat(['#c0392b', '#2980b9', '#27ae60', '#f39c12'][i % 4]), -w / 2 + 0.3 + i * 0.5, 1.25, 0, g); b.rotation.z = (i % 3 - 1) * 0.1; } return g; }

export function ba9bEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  CFG.ba9 = Object.assign({ wunschSek: 10 }, CFG.ba9 || {});

  // ================= 8) MÖBEL IM GANZEN HAUS =================
  const altBau = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    altBau?.call(this, innen, o);
    if (!o?.eigen || !innen.moebel8 || CFG.ba9.moebel === false) return;
    const sc = innen.scene, W = innen.W, D = innen.D, L = -W / 2, R = W / 2, H = -D / 2, V = D / 2; const zim = innen.zimmer9 = {};
    const setz = (obj, x, zz, rot = 0) => { obj.position.set(x, 0, zz); obj.rotation.y = rot; sc.add(obj); return obj; };
    const tafel = (k, x, zz, rot = 0) => { const s = schild(z(k)); s.position.set(x, 2.35, zz); s.rotation.y = rot; sc.add(s); zim[k] = { x, z: zz }; };
    // Küche vorne links an der Vorderwand (neben dem Esstisch)
    const kx = L + 2.6; setz(kueche(), kx, V - 0.4, Math.PI); innen.block(kx, V - 0.4, 3.7, 0.7); innen.block(kx - 2.3, V - 0.4, 0.85, 0.7);
    innen.punkte.push({ x: kx, z: V - 1.05, r: 0.6, w7: 'ba9-kochen' }); tafel('kueche', kx, V - 0.08, Math.PI); tafel('essen', L + 0.08, V - 2.4, Math.PI / 2);
    // Wohnzimmer: Fernseher vor dem Sofa
    const sx = R - 3.4; setz(fernseher(), sx, H + 3.9, Math.PI); innen.block(sx, H + 3.9, 1.8, 0.45); innen.punkte.push({ x: sx - 1.3, z: H + 3.2, r: 0.8, w7: 'ba9-tv' }); tafel('wohnen', sx, H + 0.08);
    // Schlafecke mit Raumteiler (niedrig, man sieht drüber) und eigenem Teppich + Lampe
    setz(raumteiler(2.4), L + 1.2, H + 5.8); innen.block(L + 1.2, H + 5.8, 2.4, 0.35); sc.add(teppich(1.8, 2.6)).position.set(L + 1.9, 0.026, H + 4.2); tafel('schlafen', L + 0.08, H + 4.6, Math.PI / 2);
    // Arbeitszimmer hinten links (Hacker-Tisch, Regal) – Schild und Pflanze
    tafel('arbeit', L + 1.9, H + 0.08); setz(pflanze(), L + 5.4, H + 0.5); innen.block(L + 5.4, H + 0.5, 0.5, 0.5);
    // Lampe im Essbereich, Pflanze an der Küche
    const lp = setz(stehlampe(true), L + 0.5, V - 3.6); innen.block(L + 0.5, V - 3.6, 0.4, 0.4); zim.lampe = lp;
    innen.moebel9 = true;
  };
  const altIA = P.w7InnenAktion; P.w7InnenAktion = function (pkt) {
    if (pkt.w7 === 'ba9-kochen') return { text: '🍳 ' + z('kochen'), f: () => { SFX.klick?.(); sprechblase(z('lecker'), 3000); sprich(null, z('lecker')); } };
    if (pkt.w7 === 'ba9-tv') return { text: '📺 ' + z('fernsehen'), f: () => { sprechblase(z('tv'), 3500); } };
    return altIA?.call(this, pkt);
  };

  // ================= 10) HANDY-APP «SUPER RYAN» =================
  const altOeffnen = Handy.prototype.oeffnen;
  Handy.prototype.oeffnen = function () { altOeffnen.call(this); const g = this.g; if (!g.ba9Darf?.()) return; const apps = document.querySelector('#panel .handy-apps');
    if (apps && !$('h-superryan')) apps.append(el('button', { class: 'handy-app', id: 'h-superryan', onclick: () => { SFX.klick?.(); g.superRyan(); } }, el('span', { class: 'ic sr-icon' }, 'R'), t9('sr_app'))); };
  const ANTWORT = [[/hallo|hi|hey|servus|hello|مرحبا|اهلا/i, 'sr_a_hallo'], [/wer bist|who are|من انت|مين/i, 'sr_a_wer'], [/boss|chef|زعيم/i, 'sr_a_boss'], [/witz|joke|نكتة/i, 'sr_a_witz'], [/flieg|fly|طير/i, 'sr_a_fliegen'], [/danke|thank|شكرا/i, 'sr_a_danke']];
  P.superRyanAntwort = function (x) { if (/geschicht|story|قصة/i.test(x)) return 'geschichte'; const k = ANTWORT.find(([re]) => re.test(x))?.[1] || 'sr_a_sonst'; return t9(k); };
  P.superRyan = function () {
    const chat = el('div', { class: 'sr-chat', id: 'sr-chat' }), buehne = el('div', { class: 'sr-buehne', id: 'sr-buehne' }, '😎');
    const msg = (wer, x) => { chat.append(el('div', { class: 'sr-msg sr-' + wer }, (wer === 'er' ? 'R: ' : '') + x)); chat.scrollTop = 1e6; };
    const er = x => { msg('er', x); sprich(null, x); };
    const frage = x => { x = String(x || '').trim(); if (!x) return; msg('du', x); const a = this.superRyanAntwort(x); if (a === 'geschichte') this.superRyanGeschichte(buehne, er); else setTimeout(() => er(a), 400); this.srFragen = (this.srFragen || 0) + 1; };
    const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'sr-feld', dir: 'auto', placeholder: t9('sr_schreib') }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { frage(feld.value); feld.value = ''; } });
    const mic = knopf('🎤 ' + t9('sr_sprich'), async () => { mic.classList.add('hoert'); const x = await hoere(() => {}); mic.classList.remove('hoert'); frage(x); }, 'gruen'); mic.id = 'sr-mic';
    const gesch = knopf('📖 ' + t9('sr_geschichte'), () => this.superRyanGeschichte(buehne, er), 'blau'); gesch.id = 'sr-geschichte';
    panel('R · ' + t9('sr_app'), el('div', { class: 'sr-handy' }, buehne, chat, el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), gesch), el('div', { class: 'spiel-sag' }, feld, knopf('➤', () => { frage(feld.value); feld.value = ''; }, 'blau'))));
    setTimeout(() => er(t9('sr_hallo')), 300);
  };
  P.superRyanGeschichte = async function (buehne, er) {
    if (this.srLaeuft) return; this.srLaeuft = true; const S = (T9[getLang()] || T9.de).sr_g, bilder = ['😎👑', '🛋️👀', '😎📢', '🙋‍♂️💥', '😎😰', '✨👑😂'];
    try { for (let i = 0; i < S.length; i++) { if (!buehne.isConnected) break; buehne.textContent = bilder[i]; buehne.style.transform = i === 5 ? 'rotate(360deg) scale(1.3)' : 'none'; er(S[i]); await new Promise(r => setTimeout(r, CFG.ba9.srSchrittMs ?? 2600)); }
      // Ende: goldener Glitzer-Blitz, Ryans Figur dreht sich und lacht
      this.ba9SuperLicht?.(true); (this.ba9Effekte ||= []).push({ t: 0, dauer: 1.6, f: dt => { this.fig.group.rotation.y += dt * 8; }, ende: () => {} }); sprechblase('😂👑', 2500); this.srGeschichteFertig = (this.srGeschichteFertig || 0) + 1;
    } finally { this.srLaeuft = false; }
  };

  // ================= 11) WUNSCH-COMPUTER: geschätzte Zeit, sichere Wünsche sofort =================
  P.wunschGross = function (text) { const teile = String(text).split(/,|;| und | and | و /).filter(x => x.trim().length > 1); return teile.length >= 3 || String(text).split(/\s+/).length > 18; };
  P.wunschSofortMoeglich = function (text) {
    if (!this.ba9Darf?.() || verboten(text) || this.wunschGross(text)) return null;
    // nur kurze, einfache Wünsche sofort – Wünsche mit Extras («… mit …») oder lange Sätze fragt der Helfer zuerst Papa
    if (String(text).trim().split(/\s+/).length > 6 || /(^|\s)(mit|with|مع)(\s|$)/i.test(text)) return null;
    if (/tanz\s*-?wettbewerb|tanzwettbewerb|tanz-?duell|dance (contest|battle|competition)|مسابقة رقص/i.test(text)) return 'tanz';
    if (faehigkeit(text) || this.w7Erkennen?.(text) || erkenneBreit(text)?.genau) return 'admin'; return null;
  };
  P.wunschGrossText = () => t9('wc_gross'); P.wunschPapaText = () => t9('wc_papa');
  P.wunschZeit = function (text) { const s = this.wunschSofortMoeglich(text); if (s) return t9('wc_sek', { n: CFG.ba9.wunschSek }); if (this.wunschGross(text)) return t9('wc_std', { n: 2 }); return t9('wc_std', { n: 1 }); };
  P.wunschSofort = function (text) {
    const art = this.wunschSofortMoeglich(text); if (!art) return false;
    const balken = el('b'), schirm = el('div', { class: 'wc-schirm', id: 'wc-schirm' }, el('div', {}, '🖥️ ' + t9('wc_bildschirm')), el('div', {}, '📝 «' + text + '»'), el('div', { id: 'wc-zeit' }, '⏱️ ' + t9('wc_zeit') + ': ' + t9('wc_sek', { n: CFG.ba9.wunschSek })), el('div', { id: 'wc-info' }, '✅ ' + t9('wc_sofort')), el('div', { class: 'wc-balken' }, balken));
    panel('🧞 ' + t9('wc_bildschirm'), schirm); sprich(null, t9('wc_sofort')); this.wunschSofortZahl = (this.wunschSofortZahl || 0) + 1;
    const ms = CFG.ba9.wunschSek * 1000, t0 = Date.now();
    const u = setInterval(() => { const f = Math.min(1, (Date.now() - t0) / ms); balken.style.width = (f * 100) + '%'; if (f >= 1) { clearInterval(u); const i = $('wc-info'); if (i) i.textContent = '🎉 ' + t9('wc_fertig'); sprich(null, t9('wc_fertig'));
      setTimeout(() => { if (schirm.isConnected) schliessePanel(); setTimeout(() => { if (art === 'tanz') this.duellPanel?.('tanz'); else this.adminWunsch(text, 'wunschcomputer', null, null); this.wunschSofortErfuellt = (this.wunschSofortErfuellt || 0) + 1; }, 600); }, 1200); } }, 250);
    return true;
  };
}
