// Bauauftrag 12 – Etappe 3 (Ryan): Superkräfte – NUR die Kräfte selbst (keine Juwelen, keine Verwandlung, kein Kostüm,
// keine Helferfiguren) und mit EIGENEN Namen (nichts aus einer Fernsehserie). Unbegrenzt oft nutzbar.
// Ryan und Adam: alle Kräfte gratis. Andere Spieler: nur der Zeit-Sprung, und der ist teuer.
// Nichts verletzt Menschen: Zerbröseln trifft nur Blöcke und Gegenstände, der Feuer-Drache macht nur Funken-Feuerwerk.
// Stopp-Kraft: NICHT eingebaut (nur nach OK von Papa). Das schon erlaubte «Einfrieren» (24.12.) bleibt unverändert.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';
import { mat } from './models.js';
import { staerkeFaktor } from './ba12.js';

const T = {
  de: { kraefte: 'Kräfte', titel: '🌟 Deine Kräfte – so oft du willst', zeit: 'Zeit-Sprung', vergangenheit: 'Vergangenheit', zukunft: 'Zukunft', heute: 'Zurück nach heute', zeit_v: 'Du bist in der Vergangenheit! Schau, die freundlichen Dinos.', zeit_z: 'Willkommen in der Zukunft! Fliegende Autos und leuchtende Türme.', zeit_h: 'Du bist wieder im Heute.',
    teleport: 'Tor-Sprung', holen: 'Hol-Ball', hol: 'Hol!', hol_info: 'Ball geworfen! Tippe auf «Hol!» – dann fliegen Sachen zu dir.', geholt: '{n} Sachen sind zu dir geflogen!', glueck: 'Glücks-Klee', glueck_hast: 'Glück gehabt: {x}!',
    zerbroeseln: 'Zerbrösel-Kraft', zerbroeselt: '{n} Blöcke und Sachen zerbröselt (Menschen nie).', nix_da: 'Hier ist nichts zum Zerbröseln. Bau zuerst Blöcke oder wünsch dir etwas.', illusion: 'Trugbild-Stab', illusion_info: 'Trugbilder! Wer ist der echte?',
    drache: 'Feuer-Drache', drache_info: 'Ein riesiger roter Drache! Sein Feuer ist nur Funken-Feuerwerk – er tut niemandem weh.', stift: 'Mal-Stift', stift_info: 'Mal etwas – dann wird es echt!', stift_fertig: 'Echt machen', stift_neu: 'Neu', stift_da: 'Deine Zeichnung ist echt geworden!',
    jede: 'Alle-Kräfte-Kraft', jede_info: 'Such dir eine Kraft aus:', preis: 'Der Zeit-Sprung kostet {x} Münzen.', zu_wenig: 'Dafür reichen deine Münzen nicht.', nur_ra: 'Diese Kraft haben nur Ryan und Adam.' },
  en: { kraefte: 'Powers', titel: '🌟 Your powers – as often as you like', zeit: 'Time jump', vergangenheit: 'Past', zukunft: 'Future', heute: 'Back to today', zeit_v: 'You are in the past! Look, the friendly dinos.', zeit_z: 'Welcome to the future! Flying cars and glowing towers.', zeit_h: 'You are back in today.',
    teleport: 'Gate jump', holen: 'Fetch ball', hol: 'Fetch!', hol_info: 'Ball thrown! Tap «Fetch!» – then things fly to you.', geholt: '{n} things flew to you!', glueck: 'Lucky clover', glueck_hast: 'Lucky you: {x}!',
    zerbroeseln: 'Crumble power', zerbroeselt: '{n} blocks and things crumbled (never people).', nix_da: 'Nothing to crumble here. Build blocks or wish for something first.', illusion: 'Mirage wand', illusion_info: 'Mirages! Which one is the real you?',
    drache: 'Fire dragon', drache_info: 'A giant red dragon! Its fire is just sparkly fireworks – it hurts nobody.', stift: 'Magic pen', stift_info: 'Draw something – then it becomes real!', stift_fertig: 'Make it real', stift_neu: 'New', stift_da: 'Your drawing became real!',
    jede: 'Any-power power', jede_info: 'Pick a power:', preis: 'The time jump costs {x} coins.', zu_wenig: 'You do not have enough coins.', nur_ra: 'Only Ryan and Adam have this power.' },
  ar: { kraefte: 'القوى', titel: '🌟 قواك – كما تشاء', zeit: 'قفزة الزمن', vergangenheit: 'الماضي', zukunft: 'المستقبل', heute: 'العودة إلى اليوم', zeit_v: 'أنت في الماضي! انظر إلى الديناصورات اللطيفة.', zeit_z: 'أهلاً في المستقبل! سيارات طائرة وأبراج مضيئة.', zeit_h: 'عدت إلى اليوم.',
    teleport: 'قفزة البوابة', holen: 'كرة الإحضار', hol: 'أحضِر!', hol_info: 'رميت الكرة! اضغط «أحضِر!» فتطير الأشياء إليك.', geholt: 'طار {n} أشياء إليك!', glueck: 'نفل الحظ', glueck_hast: 'يا لحظك: {x}!',
    zerbroeseln: 'قوة التفتيت', zerbroeselt: 'تفتت {n} مكعبات وأشياء (الناس أبداً).', nix_da: 'لا يوجد شيء للتفتيت هنا.', illusion: 'عصا الأوهام', illusion_info: 'أوهام! من هو الحقيقي؟',
    drache: 'تنين النار', drache_info: 'تنين أحمر ضخم! ناره مجرد ألعاب نارية لامعة – لا يؤذي أحداً.', stift: 'القلم السحري', stift_info: 'ارسم شيئاً – فيصبح حقيقياً!', stift_fertig: 'اجعله حقيقياً', stift_neu: 'جديد', stift_da: 'أصبح رسمك حقيقياً!',
    jede: 'قوة كل القوى', jede_info: 'اختر قوة:', preis: 'قفزة الزمن تكلف {x} عملة.', zu_wenig: 'عملاتك لا تكفي.', nur_ra: 'هذه القوة لريان وآدم فقط.' }
};
const tx = (k, v = {}) => String((T[getLang()] || T.de)[k] ?? T.de[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

export const KRAEFTE12 = [
  { id: 'zeit', icon: '⏳' }, { id: 'teleport', icon: '🌀' }, { id: 'holen', icon: '🎾' }, { id: 'glueck', icon: '🍀' },
  { id: 'zerbroeseln', icon: '💥' }, { id: 'illusion', icon: '🪄' }, { id: 'drache', icon: '🐉' }, { id: 'stift', icon: '✏️' }, { id: 'jede', icon: '🌈' }
];

export function ba12cEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  CFG.ba12 = Object.assign({ zeitPreis: 500, vipSek: 60 }, CFG.ba12 || {});
  const darf = g => !!g.istRA?.();
  const sc = g => g.wo === 'welt' ? g.welt : g.innen?.scene;
  const ding = (g, id) => (CFG.wuensche?.dinge || []).find(x => x.id === id) || g.w7Erkennen?.(id)?.d || null;
  const vor = (g, d) => ({ x: g.p.x + Math.sin(g.p.rot || 0) * d, z: g.p.z + Math.cos(g.p.rot || 0) * d });
  const fx = (g, e) => (g.ba9Effekte ||= []).push({ t: 0, ...e });
  const dauerF = g => staerkeFaktor(g.stand.ba12?.diamanten);
  const merk = (g, id) => { const z = g.ba12KraftZahl ||= {}; z[id] = (z[id] || 0) + 1; };
  const sag = (m, icon = '🌟', ms = 4000) => { sprechblase(icon + ' ' + m, ms); sprich(null, m); };

  // ================= Kräfte-Knopf (für alle sichtbar; Ryan/Adam alles, andere nur Zeit-Sprung gegen Münzen) =================
  P.ba12KraftKnopf = function () {
    if ($('ba12-kraefte')) return;
    const b = el('button', { class: 'ba12-kraefte', id: 'ba12-kraefte', onclick: e => { e.stopPropagation(); SFX.klick?.(); this.ba12KraftPanel(); } }, '🌟', el('span', {}, tx('kraefte')));
    $('hud')?.append(b);
  };
  P.ba12KraftPanel = function () {
    const ra = darf(this); const reihe = el('div', { class: 'ba12-kraft-gitter' });
    for (const k of KRAEFTE12) { const frei = ra || k.id === 'zeit'; const b = knopf(`${k.icon} ${tx(k.id)}` + (!ra && k.id === 'zeit' ? ` · 🪙 ${CFG.ba12.zeitPreis}` : ''), () => { schliessePanel(); this.ba12Kraft(k.id); }, frei ? 'gruen' : '');
      b.id = 'ba12-k-' + k.id; if (!frei) b.disabled = true; reihe.append(b); }
    panel(tx('titel'), el('div', {}, reihe, ra ? '' : el('div', { class: 'info-zeile' }, '🔒 ' + tx('nur_ra'))));
  };
  P.ba12Kraft = function (id, opt) {
    if (id !== 'zeit' && !darf(this)) { toast('🔒 ' + tx('nur_ra'), 2500); return false; }
    if (id === 'zeit' && !darf(this)) { if ((this.stand.geld || 0) < CFG.ba12.zeitPreis) { sag(tx('zu_wenig'), '🪙'); return false; } this.stand.geld -= CFG.ba12.zeitPreis; this.hudAktualisieren?.(); toast('🪙 ' + tx('preis', { x: CFG.ba12.zeitPreis }), 2500); }
    merk(this, id); SFX.wunsch?.();
    const f = { zeit: () => this.ba12ZeitPanel(), teleport: () => this.ba12Teleport(), holen: () => this.ba12Holen(), glueck: () => this.ba12Glueck(), zerbroeseln: () => this.ba12Zerbroeseln(),
      illusion: () => this.ba12Illusion(), drache: () => this.ba12Drache(), stift: () => this.ba12Stift(), jede: () => this.ba12JedeKraft() }[id];
    return f ? (f(opt) ?? true) : false;
  };

  // ---------- ⏳ Zeit-Sprung (Ryans Lieblingskraft) ----------
  P.ba12ZeitPanel = function () {
    const inhalt = el('div', { class: 'knopf-reihe' },
      Object.assign(knopf('🦕 ' + tx('vergangenheit'), () => { schliessePanel(); this.ba12Zeit('vergangenheit'); }, 'gruen'), { id: 'ba12-zeit-v' }),
      Object.assign(knopf('🚀 ' + tx('zukunft'), () => { schliessePanel(); this.ba12Zeit('zukunft'); }, 'blau'), { id: 'ba12-zeit-z' }),
      Object.assign(knopf('🏙️ ' + tx('heute'), () => { schliessePanel(); this.ba12Zeit('heute'); }, ''), { id: 'ba12-zeit-h' }));
    panel('⏳ ' + tx('zeit'), inhalt);
  };
  P.ba12Zeit = function (wann, still) {
    const S = sc(this); for (const o of this.ba12ZeitDinge || []) o.parent?.remove(o); this.ba12ZeitDinge = [];
    const cv = this.renderer?.domElement; if (cv) cv.style.filter = wann === 'vergangenheit' ? 'sepia(0.65) saturate(1.2) brightness(1.05)' : wann === 'zukunft' ? 'hue-rotate(185deg) saturate(1.6) contrast(1.05)' : '';
    this.ba12Zeitalter = wann; $('ba12-zeit-heute')?.remove();
    // Blitz beim Sprung
    const blitz = el('div', { class: 'ba12-blitz' }); document.body.append(blitz); setTimeout(() => blitz.remove(), 700);
    if (wann === 'heute') { if (!still) sag(tx('zeit_h'), '🏙️'); return true; }
    const um = (n, r, f) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * 0.4; const o = f(i); o.position.x += this.p.x + Math.cos(a) * r; o.position.z += this.p.z + Math.sin(a) * r; S.add(o); this.ba12ZeitDinge.push(o); } };
    if (wann === 'vergangenheit') {
      um(4, 16, i => { const g = new THREE.Group(), c = ['#6aa84f', '#8fbf5a', '#7f9f6a', '#a3c47a'][i]; const k = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), mat(c)); k.scale.set(1.6, 1, 1); k.position.y = 2.2; g.add(k);
        const hals = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3.4, 10), mat(c)); hals.position.set(2.4, 3.8, 0); hals.rotation.z = -0.6; g.add(hals); const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), mat(c)); kopf.position.set(3.4, 5.3, 0); g.add(kopf);
        const sw = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.4, 8), mat(c)); sw.rotation.z = Math.PI / 2; sw.position.set(-3.4, 2, 0); g.add(sw);
        for (const [x, z] of [[1, 0.8], [1, -0.8], [-1, 0.8], [-1, -0.8]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.6, 8), mat(c)); b.position.set(x, 0.8, z); g.add(b); }
        for (const z of [0.25, -0.25]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat('#111')); a.position.set(3.85, 5.45, z); g.add(a); }
        g.userData.dino = true; g.rotation.y = Math.random() * 6.28; return g; });
      um(6, 26, () => { const v = new THREE.Mesh(new THREE.ConeGeometry(4, 6, 8), mat('#7a5a3a')); v.position.y = 3; return v; });
      sag(tx('zeit_v'), '🦕', 5000);
    } else {
      um(6, 14, i => { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.5, 20), mat(['#7df9ff', '#ff7df0', '#c6ff7d'][i % 3], { e: ['#3fe0ff', '#ff3fe0', '#9fff3f'][i % 3], ei: 0.6, m: 0.6 })); g.add(s);
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10, 0, 6.28, 0, 1.6), mat('#e8faff', { m: 0.3, r: 0.1 })); k.position.y = 0.25; g.add(k); g.position.y = 4 + i % 3 * 2; g.userData.schwebt = { a: i, y: g.position.y }; return g; });
      um(5, 30, i => { const h = 18 + i * 4; const t = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, h, 8), mat('#d6f6ff', { e: '#58d6ff', ei: 0.5, m: 0.7, r: 0.2 })); t.position.y = h / 2; return t; });
      sag(tx('zeit_z'), '🚀', 5000);
    }
    const b = el('button', { class: 'ba12-zeit-heute', id: 'ba12-zeit-heute', onclick: () => this.ba12Zeit('heute') }, '🏙️ ' + tx('heute')); document.body.append(b);
    return true;
  };
  P.ba12ZeitUpdate = function (dt) { const T0 = (this.ba12ZT = (this.ba12ZT || 0) + dt);
    for (const o of this.ba12ZeitDinge || []) { if (o.userData.schwebt) { const s = o.userData.schwebt; o.position.y = s.y + Math.sin(T0 * 1.5 + s.a) * 0.6; o.rotation.y += dt * 0.8; o.position.x += Math.cos(T0 * 0.3 + s.a) * dt * 2; o.position.z += Math.sin(T0 * 0.3 + s.a) * dt * 2; } if (o.userData.dino) o.rotation.y += dt * 0.15; } };

  // ---------- 🌀 Tor-Sprung (Teleport an jeden Ort) ----------
  P.ba12Teleport = function () {
    const S = sc(this); if (S) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 10, 40), mat('#9b6bff', { e: '#b48cff', ei: 1 })); ring.position.set(this.p.x, 1.3, this.p.z); ring.rotation.y = this.p.rot || 0; S.add(ring);
      fx(this, { dauer: 1.5, f: (dt, t) => { ring.rotation.z += dt * 6; ring.scale.setScalar(0.3 + t); }, ende: () => S.remove(ring) }); }
    if (this.wo !== 'welt') this.raus?.();
    this.ba10ReisePanel?.(); return true;
  };

  // ---------- 🎾 Hol-Ball ----------
  P.ba12Holen = function () {
    const S = sc(this); if (!S) return false; const ziel = vor(this, 10);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat('#c6ff3d', { e: '#9fd400', ei: 0.5 })); S.add(ball); const von = { x: this.p.x, z: this.p.z };
    fx(this, { dauer: 0.9, f: (dt, t) => { const k = t / 0.9; ball.position.set(von.x + (ziel.x - von.x) * k, 1.2 + Math.sin(k * Math.PI) * 3, von.z + (ziel.z - von.z) * k); } });
    this.ba12Ball = ball; $('ba12-hol')?.remove();
    const b = el('button', { class: 'ba12-hol', id: 'ba12-hol', onclick: () => this.ba12HolJetzt() }, '🎾 ' + tx('hol')); document.body.append(b);
    sag(tx('hol_info'), '🎾'); return true;
  };
  P.ba12HolJetzt = function () {
    $('ba12-hol')?.remove(); const S = sc(this); if (!S) return 0; const ball = this.ba12Ball; this.ba12Ball = null;
    const dinge = [...(this.adminDinge || []).filter(d => d.gr.parent === S).map(d => d.gr), ...(this.ba12Dinge || []).filter(o => o.parent === S)].filter(o => Math.hypot(o.position.x - this.p.x, o.position.z - this.p.z) < 40);
    if (dinge.length < 3) for (const id of ['ball', 'teddy', 'eis']) { const d = ding(this, id); const gr = d && this.adminErscheinen?.(d, null, 1); if (gr) { const a = Math.random() * 6.28; gr.position.set(this.p.x + Math.cos(a) * 12, 0, this.p.z + Math.sin(a) * 12); gr.scale.setScalar(1); dinge.push(gr); } }
    if (ball) dinge.push(ball); this.ba12HolZiele = dinge.filter(o => o !== ball);
    dinge.forEach((o, i) => { const start = o.position.clone(); const zx = this.p.x + Math.cos(i * 1.3) * 1.6, zz = this.p.z + Math.sin(i * 1.3) * 1.6;
      fx(this, { dauer: 1.2, f: (dt, t) => { const k = t / 1.2; o.position.set(start.x + (zx - start.x) * k, start.y + Math.sin(k * Math.PI) * 2.5, start.z + (zz - start.z) * k); }, ende: () => { if (o === ball) S.remove(ball); else o.position.set(zx, start.y, zz); } }); });
    SFX.wunsch?.(); const n = dinge.length - (ball ? 1 : 0); sag(tx('geholt', { n }), '🎾'); this.ba12Geholt = n; return n;
  };

  // ---------- 🍀 Glücks-Klee ----------
  P.ba12Glueck = function () {
    const ids = ['ball', 'eis', 'torte', 'teddy', 'hund', 'pony', 'krone', 'spielzeugrakete', 'papagei', 'katze'];
    let d = null; for (let i = 0; i < 12 && !d; i++) d = ding(this, ids[Math.floor(Math.random() * ids.length)]); if (!d) { console.warn('glueck: kein Ding', Object.keys(CFG.wuensche || {})); return false; }
    const gr = this.adminErscheinen?.(d, null, 1); this.wunschErfuellen?.(d, null); this.stand.geld = (this.stand.geld || 0) + 100; this.hudAktualisieren?.(); this.w7Funken?.();
    const name = (d.name?.[getLang()] || d.name?.de || d.id); sag(tx('glueck_hast', { x: name }) + ' +100 🪙', '🍀'); this.ba12GlueckDing = d.id; return !!gr || true;
  };

  // ---------- 💥 Zerbrösel-Kraft (nur Blöcke und Gegenstände) ----------
  P.ba12Zerbroeseln = function () {
    const S = sc(this); let n = 0; const R = 10, BLOCK = 1.5;
    if (this.wo === 'welt') { const w = this.stand.w7; if (w?.bloecke) for (const k of Object.keys(w.bloecke)) { const [cx, cz] = k.split(',').map(Number); if (Math.hypot(cx * BLOCK - this.p.x, cz * BLOCK - this.p.z) < R) { n += w.bloecke[k].length; this.ba12Kruemel(cx * BLOCK, cz * BLOCK); delete w.bloecke[k]; } } if (n) this.w7BloeckeZeichnen?.(); }
    for (const o of [...(this.adminDinge || []).map(d => d.gr), ...(this.ba12Dinge || [])]) if (o.parent === S && Math.hypot(o.position.x - this.p.x, o.position.z - this.p.z) < R) { this.ba12Kruemel(o.position.x, o.position.z); o.parent.remove(o); n++; }
    this.ba12Zerbroeselt = n; if (!n) { sag(tx('nix_da'), '💥'); return true; } SFX.bums?.(); sag(tx('zerbroeselt', { n }), '💥'); this.speichern?.(); return true;
  };
  P.ba12Kruemel = function (x, z) { const S = sc(this); if (!S) return; const g = new THREE.Group(); const v = [];
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), mat(['#b9b9b9', '#c98d5a', '#ffd34d'][i % 3])); m.position.set(x, 1, z); g.add(m); v.push([(Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6]); }
    S.add(g); fx(this, { dauer: 1.1, f: (dt, t) => g.children.forEach((m, i) => { m.position.set(x + v[i][0] * t, Math.max(0.1, 1 + v[i][1] * t - 9 * t * t), z + v[i][2] * t); m.rotation.x += dt * 8; }), ende: () => S.remove(g) }); };

  // ---------- 🪄 Trugbild-Stab (Illusionen, eigener Zauberstab) ----------
  P.ba12Illusion = function () {
    const S = sc(this); if (!S || !this.fig) return false; const dauer = 15 * dauerF(this); const klone = [];
    for (let i = 0; i < 3; i++) { const k = this.fig.group.clone(true); k.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.emissive?.set('#7f6bff'); } }); const a = i / 3 * 6.28; k.position.set(this.p.x + Math.cos(a) * 2.5, 0, this.p.z + Math.sin(a) * 2.5); S.add(k); klone.push(k); }
    const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.7, 8), mat('#3a2a5a')); const spitze = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), mat('#fff3a0', { e: '#ffe14d', ei: 1 })); spitze.position.y = 0.38; stab.add(spitze);
    const hand = this.fig.arme?.[1]; if (hand) { stab.position.set(0, -0.6, 0.15); hand.add(stab); }
    fx(this, { dauer, f: (dt, t) => klone.forEach((k, i) => { const a = i / 3 * 6.28 + t * 0.8; k.position.set(this.p.x + Math.cos(a) * 2.5, Math.abs(Math.sin(t * 3 + i)) * 0.3, this.p.z + Math.sin(a) * 2.5); k.rotation.y = -a; }), ende: () => { klone.forEach(k => S.remove(k)); stab.parent?.remove(stab); } });
    this.ba12Klone = klone; sag(tx('illusion_info'), '🪄'); return true;
  };

  // ---------- 🐉 Feuer-Drache (verletzt niemanden) ----------
  P.ba12Drache = function () {
    const S = sc(this); if (!S) return false; this.ba12DracheObj?.parent?.remove(this.ba12DracheObj);
    const g = new THREE.Group(), rot = mat('#c3241b', { r: 0.5 }), bauch = mat('#f0a43a');
    const k = new THREE.Mesh(new THREE.SphereGeometry(1.4, 18, 14), rot); k.scale.set(2.2, 1, 1); g.add(k); const bb = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), bauch); bb.scale.set(1.9, 0.7, 0.9); bb.position.y = -0.45; g.add(bb);
    const hals = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.4, 10), rot); hals.position.set(3, 0.9, 0); hals.rotation.z = -1; g.add(hals);
    const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), rot); kopf.scale.set(1.5, 0.9, 0.9); kopf.position.set(4.3, 1.7, 0); g.add(kopf);
    for (const z of [0.35, -0.35]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.7, 8), mat('#f5e6c8')); h.position.set(4, 2.4, z); h.rotation.z = 0.5; g.add(h); const a = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat('#ffe14d', { e: '#ffcc00', ei: 0.8 })); a.position.set(4.85, 1.95, z * 0.9); g.add(a); }
    const sw = new THREE.Mesh(new THREE.ConeGeometry(0.6, 4.5, 10), rot); sw.rotation.z = Math.PI / 2; sw.position.set(-4.5, 0, 0); g.add(sw);
    const fl = []; for (const z of [1, -1]) { const f = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.5, 0, 0), new THREE.Vector3(1.5, 0, 0), new THREE.Vector3(-0.5, 0, 5.5 * z)]), mat('#8f1a14', { r: 0.7 })); f.material.side = THREE.DoubleSide; f.geometry.computeVertexNormals(); f.position.y = 0.6; g.add(f); fl.push([f, z]); }
    // Funken-Feuer (warm, glitzernd – kein echtes Feuer, trifft niemanden: es geht nach oben in den Himmel)
    const N = 120, pos = new Float32Array(N * 3), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const funken = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#ffb02e', size: 0.35, transparent: true, opacity: 0.9 })); S.add(funken);
    const fv = Array.from({ length: N }, () => ({ t: Math.random(), v: [2 + Math.random() * 3, 3 + Math.random() * 4, (Math.random() - 0.5) * 2] }));
    S.add(g); this.ba12DracheObj = g; const dauer = 40 * dauerF(this), r = 14, mund = new THREE.Vector3();
    fx(this, { dauer, f: (dt, t) => { const a = t * 0.45; g.position.set(this.p.x + Math.cos(a) * r, 10 + Math.sin(t * 1.3) * 1.5, this.p.z + Math.sin(a) * r); g.rotation.y = -a - Math.PI / 2 + Math.PI;
      for (const [f, z] of fl) f.rotation.x = Math.sin(t * 6) * 0.5 * z; kopf.localToWorld(mund.set(0.8, 0, 0));
      const at = fg.attributes.position; fv.forEach((p, i) => { p.t += dt * 1.4; if (p.t > 1) p.t = 0; const d = new THREE.Vector3(p.v[0], p.v[1], p.v[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y); at.setXYZ(i, mund.x + d.x * p.t, mund.y + d.y * p.t + 2 * p.t * p.t, mund.z + d.z * p.t); }); at.needsUpdate = true; },
      ende: () => { S.remove(g); S.remove(funken); if (this.ba12DracheObj === g) this.ba12DracheObj = null; } });
    sag(tx('drache_info'), '🐉', 5000); return true;
  };

  // ---------- ✏️ Mal-Stift (Zeichnung wird echt) ----------
  P.ba12Stift = function () {
    const c = el('canvas', { width: 360, height: 360, class: 'ba12-leinwand', id: 'ba12-leinwand' }); const x = c.getContext('2d'); x.lineWidth = 10; x.lineCap = x.lineJoin = 'round'; let farbe = '#e53935', malt = false, striche = 0;
    const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 360 / r.width, (e.clientY - r.top) * 360 / r.height]; };
    c.addEventListener('pointerdown', e => { e.preventDefault(); malt = true; x.strokeStyle = farbe; x.beginPath(); x.moveTo(...pos(e)); striche++; });
    c.addEventListener('pointermove', e => { if (!malt) return; x.lineTo(...pos(e)); x.stroke(); });
    for (const ev of ['pointerup', 'pointerleave']) c.addEventListener(ev, () => { malt = false; });
    const farben = el('div', { class: 'knopf-reihe' }, ...['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#111111'].map(f => el('button', { class: 'ba12-farbe', style: `background:${f}`, onclick: () => { farbe = f; } })));
    const fertig = knopf('✨ ' + tx('stift_fertig'), () => { schliessePanel(); this.ba12StiftEcht(c, striche); }, 'gruen'); fertig.id = 'ba12-stift-fertig';
    panel('✏️ ' + tx('stift'), el('div', {}, el('div', { class: 'info-zeile' }, tx('stift_info')), c, farben, el('div', { class: 'knopf-reihe' }, knopf('🧽 ' + tx('stift_neu'), () => { x.clearRect(0, 0, 360, 360); striche = 0; }), fertig)));
    this.ba12Leinwand = c; return true;
  };
  P.ba12StiftEcht = function (canvas, striche = 1) {
    const S = sc(this); if (!S) return false; const tex = new THREE.CanvasTexture(canvas); const g = new THREE.Group();
    for (const z of [0, 0.02]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide })); m.position.set(0, 1.6, z); g.add(m); }
    const p = vor(this, 3); g.position.set(p.x, 0, p.z); g.rotation.y = (this.p.rot || 0) + Math.PI; g.scale.setScalar(0.01); S.add(g); (this.ba12Dinge ||= []).push(g);
    fx(this, { dauer: 0.8, f: (dt, t) => g.scale.setScalar(Math.max(0.01, t / 0.8)) }); this.w7Funken?.(); this.ba12Gezeichnet = (this.ba12Gezeichnet || 0) + 1;
    sag(tx('stift_da'), '✏️'); return true;
  };

  // ---------- 🌈 Alle-Kräfte-Kraft ----------
  P.ba12JedeKraft = function () {
    const alt = [['ba9-licht', '✨', () => this.ba9SuperLicht?.()], ['ba10-glanz', '🌟', () => this.ba10Glanz?.()], ['ba10-unsichtbar', '👻', () => this.ba10Unsichtbar?.()], ['ba9-zauber', '🪄', () => this.ba9Zauberhaende?.()], ['ba9-frieren', '🧊', () => this.ba9Einfrieren?.()]];
    const knoepfe = [...KRAEFTE12.filter(k => k.id !== 'jede').map(k => Object.assign(knopf(`${k.icon} ${tx(k.id)}`, () => { schliessePanel(); this.ba12Kraft(k.id); }, 'gruen'), { id: 'ba12-j-' + k.id })),
      ...alt.filter(([id]) => document.getElementById(id)).map(([id, icon, f]) => knopf(`${icon} ${document.getElementById(id).textContent.replace(/^\S+\s/, '')}`, () => { schliessePanel(); f(); }, 'blau'))];
    panel('🌈 ' + tx('jede'), el('div', {}, el('div', { class: 'info-zeile' }, tx('jede_info')), el('div', { class: 'ba12-kraft-gitter' }, ...knoepfe))); return true;
  };

  // ================= Einbau =================
  const altStart = P.w7Start; P.w7Start = function (...a) { const r = altStart?.apply(this, a); try { this.ba12KraftKnopf(); } catch (e) { console.warn('ba12c', e); } return r; };
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); this.ba12ZeitUpdate(dt); };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); this.ba12ZeitUpdate(dt); };
  const altBet = P.betreten; P.betreten = function (...a) { if (this.ba12Zeitalter && this.ba12Zeitalter !== 'heute') this.ba12Zeit('heute', true); return altBet.apply(this, a); };
  const altRaus = P.raus; P.raus = function (...a) { if (this.ba12Zeitalter && this.ba12Zeitalter !== 'heute') this.ba12Zeit('heute', true); $('ba12-hol')?.remove(); return altRaus.apply(this, a); };
}
