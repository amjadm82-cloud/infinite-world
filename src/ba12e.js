// Version 12.1 – Ergänzungen 2+3 (Ryan): weitere Kraft-Arten, nur die Kräfte selbst, eigene Namen (nichts aus einer Serie),
// nichts verletzt Menschen, keine Gedankenkontrolle. Stopp-Kraft weiter nur nach Papas OK (nicht eingebaut).
// Neu: Schutz-Blase, Natur-Zauber (Wasser/Wind/Blitz – harmlos), Doppel-Ich, Riesen-Kraft (heben), Gold-Mut, Erfinder-Werkstatt,
// Kräfte-Pause (nur Kräfte von Freunden, nie Menschen), Herzens-Blick, Kraft-Geschenk (Ryan gibt Adam eine Kraft), Wunsch-Wort.
// Trugbild-Stab: vorher wählen – verschwindet beim Anfassen oder «festes Trugbild» (beim Anfassen nur ein Windstoss mit Blättern).
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';
import { hoere } from './ki.js';
import { mat } from './models.js';
import { KRAEFTE12 } from './ba12c.js';
import { staerkeFaktor } from './ba12.js';

const T = {
  de: { schild: 'Schutz-Blase', elemente: 'Natur-Zauber', wasser: 'Wasser', wind: 'Wind', blitz: 'Blitz', doppel: 'Doppel-Ich', riese: 'Riesen-Kraft', mut: 'Gold-Mut', erfinder: 'Erfinder-Werkstatt', pause: 'Kräfte-Pause', herz: 'Herzens-Blick', geschenk: 'Kraft-Geschenk', wort: 'Wunsch-Wort',
    schild_info: 'Eine Schutz-Blase umgibt dich!', wasser_info: 'Ein Wasser-Brunnen – nur zum Nasswerden, ganz harmlos.', wind_info: 'Ein Wirbelwind wirbelt Sachen sanft herum.', blitz_info: 'Ein heller Blitz – nur Licht und Funken, er trifft niemanden.',
    doppel_info: 'Doppel-Ich: drei von dir laufen mit!', riese_info: 'Riesen-Kraft: du hebst {x} hoch!', riese_nix: 'einen grossen Stein', mut_info: 'Gold-Mut: du springst höher und hast vor nichts Angst!',
    trampolin: 'Trampolin', rucksack: 'Propeller-Rucksack', laterne: 'Super-Laterne', erfinder_info: 'Du hast ein {x} erfunden!', pause_info: 'Kräfte-Pause: die Kräfte deiner Freunde machen kurz Pause.', pause_bekommen: '{x} hat eine Kräfte-Pause gemacht – deine Kräfte ruhen kurz.',
    herz_frage: 'Was wünschst du dir am meisten?', herz_zeigt: 'Herzenswunsch von {n}: {x}', herz_geheim: '{n} hat noch keinen Herzenswunsch verraten.', ich: 'dir',
    geschenk_wahl: 'Welche Kraft schenkst du?', geschenk_an: 'Wem schenkst du sie?', geschenk_ok: 'Du hast {n} die Kraft {x} geschenkt!', geschenk_bekommen: '{n} hat dir die Kraft {x} geschenkt!', niemand: 'Gerade ist kein Freund im Spiel. Spielt zusammen, dann klappt es.',
    wort_frage: 'Sag ein Wunsch-Wort, z. B. fliegen, riesig, unsichtbar, schnell!', wort_ok: 'Wunsch-Kraft «{x}»!', wort_nix: 'Daraus mache ich eine Funkel-Kraft!',
    trug_wahl: 'Was soll das Trugbild beim Anfassen tun?', trug_weg: 'Verschwinden', trug_fest: 'Festes Trugbild (Windstoss)', pause_blockiert: 'Deine Kräfte machen gerade Pause.' },
  en: { schild: 'Shield bubble', elemente: 'Nature magic', wasser: 'Water', wind: 'Wind', blitz: 'Lightning', doppel: 'Double me', riese: 'Giant strength', mut: 'Golden courage', erfinder: 'Inventor workshop', pause: 'Power pause', herz: 'Heart look', geschenk: 'Power gift', wort: 'Wish word',
    schild_info: 'A shield bubble surrounds you!', wasser_info: 'A water fountain – just splashy, totally harmless.', wind_info: 'A whirlwind gently spins things around.', blitz_info: 'A bright flash – only light and sparks, it hits nobody.',
    doppel_info: 'Double me: three of you walk along!', riese_info: 'Giant strength: you lift {x}!', riese_nix: 'a big rock', mut_info: 'Golden courage: you jump higher and fear nothing!',
    trampolin: 'trampoline', rucksack: 'propeller backpack', laterne: 'super lantern', erfinder_info: 'You invented a {x}!', pause_info: 'Power pause: your friends\u2019 powers rest for a moment.', pause_bekommen: '{x} made a power pause – your powers rest for a moment.',
    herz_frage: 'What do you wish for most?', herz_zeigt: 'Heart wish of {n}: {x}', herz_geheim: '{n} has not told their heart wish yet.', ich: 'you',
    geschenk_wahl: 'Which power do you give?', geschenk_an: 'Who gets it?', geschenk_ok: 'You gave {n} the power {x}!', geschenk_bekommen: '{n} gave you the power {x}!', niemand: 'No friend is playing right now. Play together, then it works.',
    wort_frage: 'Say a wish word, e.g. fly, giant, invisible, fast!', wort_ok: 'Wish power «{x}»!', wort_nix: 'I will turn it into a sparkle power!',
    trug_wahl: 'What should the mirage do when touched?', trug_weg: 'Disappear', trug_fest: 'Solid mirage (gust of wind)', pause_blockiert: 'Your powers are resting right now.' },
  ar: { schild: 'فقاعة الحماية', elemente: 'سحر الطبيعة', wasser: 'ماء', wind: 'رياح', blitz: 'برق', doppel: 'نسخ مني', riese: 'قوة العملاق', mut: 'الشجاعة الذهبية', erfinder: 'ورشة المخترع', pause: 'استراحة القوى', herz: 'نظرة القلب', geschenk: 'هدية القوة', wort: 'كلمة الأمنية',
    schild_info: 'فقاعة حماية تحيط بك!', wasser_info: 'نافورة ماء – للبلل فقط، غير مؤذية.', wind_info: 'زوبعة تدير الأشياء بلطف.', blitz_info: 'وميض ساطع – ضوء وشرر فقط، لا يصيب أحداً.',
    doppel_info: 'ثلاث نسخ منك تمشي معك!', riese_info: 'قوة العملاق: ترفع {x}!', riese_nix: 'صخرة كبيرة', mut_info: 'الشجاعة الذهبية: تقفز أعلى ولا تخاف شيئاً!',
    trampolin: 'ترامبولين', rucksack: 'حقيبة مروحية', laterne: 'فانوس خارق', erfinder_info: 'اخترعت {x}!', pause_info: 'استراحة القوى: قوى أصدقائك ترتاح قليلاً.', pause_bekommen: '{x} عمل استراحة قوى – قواك ترتاح قليلاً.',
    herz_frage: 'ما أكثر شيء تتمناه؟', herz_zeigt: 'أمنية قلب {n}: {x}', herz_geheim: '{n} لم يخبر بأمنيته بعد.', ich: 'أنت',
    geschenk_wahl: 'أي قوة تهدي؟', geschenk_an: 'لمن تهديها؟', geschenk_ok: 'أهديت {n} قوة {x}!', geschenk_bekommen: '{n} أهداك قوة {x}!', niemand: 'لا يوجد صديق يلعب الآن. العبوا معاً.',
    wort_frage: 'قل كلمة أمنية، مثل: طيران، عملاق، اختفاء، سريع!', wort_ok: 'قوة الأمنية «{x}»!', wort_nix: 'سأجعلها قوة لمعان!',
    trug_wahl: 'ماذا يفعل الوهم عند لمسه؟', trug_weg: 'يختفي', trug_fest: 'وهم ثابت (هبة ريح)', pause_blockiert: 'قواك ترتاح الآن.' }
};
const tx = (k, v = {}) => String((T[getLang()] || T.de)[k] ?? T.de[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const sag = (m, icon = '🌟', ms = 4000) => { sprechblase(icon + ' ' + m, ms); sprich(null, m); };

export const NEU12E = [['schild', '🛡️'], ['elemente', '🌊'], ['doppel', '👯'], ['riese', '💪'], ['mut', '🦁'], ['erfinder', '🔧'], ['pause', '⏸️'], ['herz', '💖'], ['geschenk', '🎁'], ['wort', '🗣️']];
// Wunsch-Wort → Kraft (Wörter in DE/EN/AR)
export const WORT_KRAFT = [
  ['fliegen', /flieg|flug|fly|flying|طير|طيران/], ['riesig', /ries|gross|groß|giant|big|huge|عملاق|كبير/], ['klein', /klein|winzig|tiny|small|صغير/], ['unsichtbar', /unsicht|invis|اختف|مخفي/],
  ['schnell', /schnell|rennen|fast|speed|run|سريع/], ['springen', /spring|hüpf|jump|قفز/], ['leuchten', /leucht|licht|glow|light|ضوء|نور/], ['stark', /stark|kraft|strong|قوي/],
  ['feuer', /feuer|drache|fire|dragon|نار|تنين/], ['wasser', /wasser|water|ماء/], ['wind', /wind|sturm|storm|ريح|رياح/], ['blitz', /blitz|donner|lightning|thunder|برق/], ['zeit', /zeit|time|زمن|وقت/], ['schild', /schutz|schild|shield|حماية|درع/]
];

export function ba12eEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const sc = g => g.wo === 'welt' ? g.welt : g.innen?.scene;
  const fx = (g, e) => (g.ba9Effekte ||= []).push({ t: 0, ...e });
  const vor = (g, d) => ({ x: g.p.x + Math.sin(g.p.rot || 0) * d, z: g.p.z + Math.cos(g.p.rot || 0) * d });
  const dauer = (g, s) => s * staerkeFaktor(g.stand.ba12?.diamanten);
  const darf = g => !!g.istRA?.();
  const geschenkt = (g, id) => (g.stand.ba12?.geschenkt?.[id] || 0) > Date.now();
  for (const [id, icon] of NEU12E) if (!KRAEFTE12.some(k => k.id === id)) KRAEFTE12.splice(KRAEFTE12.length - 1, 0, { id, icon });
  const kraftName = id => { const k = KRAEFTE12.find(x => x.id === id); const n = document.getElementById('ba12-k-' + id)?.textContent?.replace(/^\S+\s/, ''); return k ? `${k.icon} ${T[getLang()]?.[id] || n || id}` : id; };
  const aktiv = []; // laufende Kraft-Sachen (für die Kräfte-Pause)
  const merk = (o) => { aktiv.push(o); return o; };

  // ---------- Schutz-Blase ----------
  P.ba12Schild = function () { const S = sc(this); const b = new THREE.Mesh(new THREE.SphereGeometry(1.4, 28, 20), new THREE.MeshStandardMaterial({ color: '#7fd8ff', emissive: '#3fb8ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.28, depthWrite: false })); S.add(merk(b));
    this.ba12SchildBis = Date.now() + dauer(this, 30) * 1000; fx(this, { dauer: dauer(this, 30), f: (dt, t) => { b.position.set(this.p.x, (this.p.y || 0) + 1, this.p.z); b.scale.setScalar(1 + Math.sin(t * 4) * 0.04); b.material.opacity = 0.22 + Math.sin(t * 3) * 0.06; }, ende: () => S.remove(b) });
    sag(tx('schild_info'), '🛡️'); return true; };
  // ---------- Natur-Zauber (harmlos) ----------
  P.ba12Elemente = function (art) {
    if (!art) { panel('🌊 ' + tx('elemente'), el('div', { class: 'knopf-reihe' }, ...[['wasser', '💧'], ['wind', '🌪️'], ['blitz', '⚡']].map(([a, i]) => Object.assign(knopf(`${i} ${tx(a)}`, () => { schliessePanel(); this.ba12Elemente(a); }, 'gruen'), { id: 'ba12-el-' + a })))); return true; }
    const S = sc(this), p = vor(this, 4), N = 160, pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const farbe = { wasser: '#5ec8ff', wind: '#9bd77a', blitz: '#fff59d' }[art]; const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: farbe, size: art === 'wind' ? 0.25 : 0.18, transparent: true, opacity: 0.9 })); S.add(merk(pts));
    const v = Array.from({ length: N }, () => ({ t: Math.random(), a: Math.random() * 6.28, r: Math.random() })); this.ba12Element = art;
    if (art === 'blitz') { const bolt = new THREE.Group(); let y = 18, x = p.x, z = p.z; while (y > 0) { const ny = y - 2, nx = x + (Math.random() - 0.5) * 1.6, nz = z + (Math.random() - 0.5) * 1.6; const len = Math.hypot(nx - x, 2, nz - z);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 6), mat('#ffffff', { e: '#fff59d', ei: 2 })); seg.position.set((x + nx) / 2, (y + ny) / 2, (z + nz) / 2); seg.lookAt(nx, ny, nz); seg.rotateX(Math.PI / 2); bolt.add(seg); x = nx; y = ny; z = nz; }
      S.add(merk(bolt)); const l = new THREE.PointLight('#fffbe0', 30, 40); l.position.set(p.x, 6, p.z); S.add(l); fx(this, { dauer: 0.6, f: (dt, t) => { bolt.visible = Math.sin(t * 40) > -0.3; }, ende: () => { S.remove(bolt); S.remove(l); } }); }
    const D = art === 'blitz' ? 2 : dauer(this, 12);
    fx(this, { dauer: D, f: (dt, t) => { const at = g.attributes.position; v.forEach((q, i) => { q.t += dt * (art === 'blitz' ? 1.5 : 0.6); if (q.t > 1) q.t = 0; let x, y, z;
        if (art === 'wasser') { const r = q.r * 1.2 * q.t * 2; x = p.x + Math.cos(q.a) * r; z = p.z + Math.sin(q.a) * r; y = 7 * q.t - 9 * q.t * q.t * 1.2 + 0.2; }
        else if (art === 'wind') { const a = q.a + t * 4 + q.t * 6; const r = 0.4 + q.t * 2.2; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; y = q.t * 6; }
        else { x = p.x + Math.cos(q.a) * q.t * 3; z = p.z + Math.sin(q.a) * q.t * 3; y = 0.3 + q.r * 2 * (1 - q.t); }
        at.setXYZ(i, x, Math.max(0.05, y), z); }); at.needsUpdate = true;
        if (art === 'wind') for (const d of this.adminDinge || []) { const o = d.gr; if (o.parent === S && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 3.5) { o.rotation.y += dt * 3; o.position.y = Math.max(0, Math.sin(t * 2) * 1.2); } } },
      ende: () => { S.remove(pts); if (art === 'wind') for (const d of this.adminDinge || []) d.gr.position.y = 0; } });
    sag(tx(art + '_info'), { wasser: '💧', wind: '🌪️', blitz: '⚡' }[art]); return true;
  };
  // ---------- Doppel-Ich (echte Kopien laufen mit) ----------
  P.ba12Doppel = function () { const S = sc(this); if (!this.fig) return false; const kopien = []; const D = dauer(this, 20);
    for (let i = 0; i < 3; i++) { const k = this.fig.group.clone(true); S.add(merk(k)); kopien.push(k); }
    const weg = []; fx(this, { dauer: D, f: () => { weg.push([this.p.x, this.p.z, this.p.rot]); if (weg.length > 60) weg.shift(); kopien.forEach((k, i) => { const e = weg[Math.max(0, weg.length - 1 - (i + 1) * 8)]; const seit = (i - 1) * 1.3;
        k.position.set(e[0] + Math.cos(e[2]) * seit, 0, e[1] - Math.sin(e[2]) * seit); k.rotation.y = e[2]; }); }, ende: () => kopien.forEach(k => S.remove(k)) });
    this.ba12Kopien = kopien; sag(tx('doppel_info'), '👯'); return true; };
  // ---------- Riesen-Kraft (etwas Grosses hochheben) ----------
  P.ba12Riese = function () { const S = sc(this); let o = null, name = tx('riese_nix');
    const kand = [...(this.adminDinge || []).filter(d => d.gr.parent === S).map(d => ({ o: d.gr, n: d.d?.name?.[getLang()] || d.d?.name?.de })), ...(this.ba12Dinge || []).filter(x => x.parent === S).map(x => ({ o: x, n: x.userData.name }))]
      .map(k => ({ ...k, d: Math.hypot(k.o.position.x - this.p.x, k.o.position.z - this.p.z) })).filter(k => k.d < 10).sort((a, b) => a.d - b.d)[0];
    if (kand) { o = kand.o; name = kand.n || name; } else { o = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9), mat('#8d8478', { r: 1 })); const p = vor(this, 1.5); o.position.set(p.x, 0.9, p.z); S.add(o); (this.ba12Dinge ||= []).push(o); o.userData.name = name; }
    const start = o.position.clone(); const D = dauer(this, 8);
    fx(this, { dauer: D, f: (dt, t) => { const k = Math.min(1, t / 0.8), runter = t > D - 0.8 ? (D - t) / 0.8 : 1; const h = (this.p.y || 0) + 2.6;
        o.position.set(this.p.x + (start.x - this.p.x) * (1 - k), start.y + (h - start.y) * k * runter, this.p.z + (start.z - this.p.z) * (1 - k)); if (this.fig?.arme) this.fig.arme.forEach(a => { a.rotation.x = -2.9 * k * runter; }); },
      ende: () => { const p = vor(this, 1.6); o.position.set(p.x, start.y, p.z); if (this.fig?.arme) this.fig.arme.forEach(a => { a.rotation.x = 0; }); SFX.bums?.(); } });
    this.ba12Gehoben = o; sag(tx('riese_info', { x: name }), '💪'); return true; };
  // ---------- Gold-Mut ----------
  P.ba12Mut = function () { const S = sc(this), D = dauer(this, 25); const aura = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 40), mat('#ffd54f', { e: '#ffb300', ei: 1.2 })); aura.rotation.x = Math.PI / 2; S.add(merk(aura));
    const alt = CFG.bewegung.sprungHoehe; CFG.bewegung.sprungHoehe = alt * 1.6; this.ba12MutAn = true;
    fx(this, { dauer: D, f: (dt, t) => { aura.position.set(this.p.x, (this.p.y || 0) + 0.1 + (t * 1.5 % 1.8), this.p.z); aura.scale.setScalar(1 + Math.sin(t * 6) * 0.1); }, ende: () => { S.remove(aura); CFG.bewegung.sprungHoehe = alt; this.ba12MutAn = false; } });
    sag(tx('mut_info'), '🦁'); return true; };
  // ---------- Erfinder-Werkstatt ----------
  P.ba12Erfinder = function (was) {
    if (!was) { panel('🔧 ' + tx('erfinder'), el('div', { class: 'knopf-reihe' }, ...[['trampolin', '🤸'], ['rucksack', '🚁'], ['laterne', '🏮']].map(([a, i]) => Object.assign(knopf(`${i} ${tx(a)}`, () => { schliessePanel(); this.ba12Erfinder(a); }, 'gruen'), { id: 'ba12-erf-' + a })))); return true; }
    const S = sc(this), p = vor(this, 2.5);
    if (was === 'trampolin') { const g = new THREE.Group(); const tuch = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.08, 28), mat('#1e88e5')); tuch.position.y = 0.55; g.add(tuch); const rand = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 8, 32), mat('#ffca28')); rand.rotation.x = Math.PI / 2; rand.position.y = 0.58; g.add(rand);
      for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6), mat('#555')); b.position.set(Math.cos(i * 1.05) * 1.2, 0.27, Math.sin(i * 1.05) * 1.2); g.add(b); }
      g.position.set(p.x, 0, p.z); g.userData.name = tx('trampolin'); g.userData.trampolin = true; S.add(g); (this.ba12Dinge ||= []).push(g); }
    else if (was === 'rucksack') { const D = dauer(this, 14); const pr = new THREE.Group(); const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), mat('#555')); stange.position.y = 0.2; pr.add(stange);
      const blatt = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.14), mat('#e53935')); blatt.position.y = 0.42; pr.add(blatt); pr.position.y = 1.85; this.fig.group.add(pr);
      fx(this, { dauer: D, f: (dt, t) => { blatt.rotation.y += dt * 30; if (t < D - 1) { this.p.vy = (this.p.y || 0) < 6 ? 5 : 0.4 + Math.sin(t * 3) * 0.3; } }, ende: () => pr.parent?.remove(pr) }); }
    else { const l = new THREE.PointLight('#fff3c4', 6, 26); const lat = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mat('#fff3c4', { e: '#ffe082', ei: 1.5 })); lat.add(l); S.add(merk(lat));
      fx(this, { dauer: dauer(this, 60), f: (dt, t) => lat.position.set(this.p.x + Math.sin(t) * 0.8, (this.p.y || 0) + 2.4, this.p.z + Math.cos(t) * 0.8), ende: () => S.remove(lat) }); }
    this.ba12Erfunden = was; this.w7Funken?.(); sag(tx('erfinder_info', { x: tx(was) }), '🔧'); return true;
  };
  P.ba12TrampolinCheck = function () { if ((this.p.y || 0) > 0.2) return; for (const o of this.ba12Dinge || []) if (o.userData.trampolin && o.parent && Math.hypot(o.position.x - this.p.x, o.position.z - this.p.z) < 1.1) { this.p.vy = 16; SFX.sprung?.(); this.ba12Trampolin = (this.ba12Trampolin || 0) + 1; } };
  // ---------- Kräfte-Pause (nur Kräfte von Freunden, nie Menschen selbst) ----------
  P.ba12Pause = function () { this.netz?.senden?.({ typ: 'ba12', art: 'pause', sek: 10, name: this.spielerName?.(this.sp) || '' }); this.ba12PauseGesendet = (this.ba12PauseGesendet || 0) + 1; sag(tx('pause_info'), '⏸️'); return true; };
  P.ba12PauseBekommen = function (sek, name) { this.ba12PauseBis = Date.now() + sek * 1000; for (const o of aktiv) o.parent?.remove(o); aktiv.length = 0; if (this.ba12DracheObj) this.ba12DracheObj.parent?.remove(this.ba12DracheObj); (this.ba12Klone || []).forEach(k => k.parent?.remove(k)); if (this.ba12Zeitalter && this.ba12Zeitalter !== 'heute') this.ba12Zeit('heute', true);
    sag(tx('pause_bekommen', { x: name || '?' }), '⏸️'); };
  // ---------- Herzens-Blick ----------
  P.ba12Herz = function () {
    const freunde = [...(this.freunde?.values?.() || [])].filter(f => f.daten);
    const zeig = (name, wunsch) => { const m = wunsch ? tx('herz_zeigt', { n: name, x: wunsch }) : tx('herz_geheim', { n: name }); const S = sc(this);
      const herz = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), mat('#ff4f8b', { e: '#ff2f6b', ei: 1 })); herz.scale.set(1.2, 1, 0.6); S.add(herz);
      fx(this, { dauer: 6, f: (dt, t) => { herz.position.set(this.p.x, (this.p.y || 0) + 2.6 + Math.sin(t * 3) * 0.1, this.p.z); herz.scale.setScalar(1 + Math.sin(t * 8) * 0.12); }, ende: () => S.remove(herz) }); sag(m, '💖', 6000); this.ba12HerzGezeigt = m; };
    const meins = async () => { let w = this.stand.ba12.herzenswunsch; if (!w) { sprechblase('💖 ' + tx('herz_frage'), 4000); w = await hoere(() => {}, undefined, 1, { frage: false }); if (w) { this.stand.ba12.herzenswunsch = w; this.speichern?.(); } } zeig(tx('ich'), w); };
    if (!freunde.length) { meins(); return true; }
    panel('💖 ' + tx('herz'), el('div', { class: 'knopf-reihe' }, knopf('🙋 ' + tx('ich'), () => { schliessePanel(); meins(); }, 'gruen'),
      ...freunde.map(f => knopf('💖 ' + f.name, () => { schliessePanel(); this.netz?.senden?.({ typ: 'ba12', art: 'herz?', an: f.daten?.id || f.id }); this.ba12HerzWarte = f.name; setTimeout(() => { if (this.ba12HerzWarte === f.name) { this.ba12HerzWarte = null; zeig(f.name, null); } }, 4000); }, 'blau'))));
    this.ba12HerzZeig = zeig; return true;
  };
  // ---------- Kraft-Geschenk (Ryan gibt Adam eine Kraft) ----------
  P.ba12Geschenk = function () {
    const freunde = [...(this.freunde?.values?.() || [])].filter(f => f.daten);
    if (!freunde.length) { sag(tx('niemand'), '🎁'); return true; }
    const kraefte = KRAEFTE12.filter(k => !['geschenk', 'pause', 'jede'].includes(k.id));
    panel('🎁 ' + tx('geschenk_wahl'), el('div', { class: 'ba12-kraft-gitter' }, ...kraefte.map(k => knopf(kraftName(k.id), () => { schliessePanel();
      panel('🎁 ' + tx('geschenk_an'), el('div', { class: 'knopf-reihe' }, ...freunde.map(f => knopf('🎁 ' + f.name, () => { schliessePanel(); this.netz?.senden?.({ typ: 'ba12', art: 'geschenk', an: f.daten?.id || f.id, kraft: k.id, name: this.spielerName?.(this.sp) || '' }); this.ba12Geschenkt = k.id; sag(tx('geschenk_ok', { n: f.name, x: kraftName(k.id) }), '🎁'); }, 'gruen')))); }, 'gruen'))));
    return true;
  };
  P.ba12GeschenkBekommen = function (kraft, name) { const s = this.stand.ba12; (s.geschenkt ||= {})[kraft] = Date.now() + 15 * 60000; this.speichern?.(); this.w7Funken?.(); sag(tx('geschenk_bekommen', { n: name || '?', x: kraftName(kraft) }), '🎁', 6000); this.ba12Kraft(kraft, { geschenk: true }); };
  // ---------- Wunsch-Wort ----------
  P.ba12Wort = async function (wort) {
    if (wort == null) { sprechblase('🗣️ ' + tx('wort_frage'), 5000); sprich(null, tx('wort_frage')); wort = await hoere(() => {}, undefined, 1, { frage: false }); if (!wort) return false; }
    const w = String(wort).toLowerCase(); const art = (WORT_KRAFT.find(([, re]) => re.test(w)) || [])[0] || 'funkel'; this.ba12WortKraft = art;
    const f = this.fig?.group, S = sc(this), D = dauer(this, 20);
    switch (art) {
      case 'fliegen': return this.ba12Erfinder('rucksack') && (sag(tx('wort_ok', { x: wort }), '🗣️'), true);
      case 'riesig': case 'klein': { const z = art === 'riesig' ? 2.4 : 0.45; fx(this, { dauer: D, f: (dt, t) => f && f.scale.setScalar(1 + (z - 1) * Math.min(1, t / 0.6, (D - t) / 0.6)), ende: () => f && f.scale.setScalar(1) }); break; }
      case 'unsichtbar': this.ba10Unsichtbar ? this.ba10Unsichtbar() : f && (f.visible = false, setTimeout(() => { f.visible = true; }, D * 1000)); break;
      case 'schnell': case 'stark': { const k = art === 'schnell' ? 'laufen' : 'sprungHoehe', alt = CFG.bewegung[k]; CFG.bewegung[k] = alt * 1.9; setTimeout(() => { CFG.bewegung[k] = alt; }, D * 1000); if (art === 'stark') this.ba12Riese(); break; }
      case 'springen': this.ba12Mut(); break; case 'leuchten': this.ba9SuperLicht ? this.ba9SuperLicht() : this.ba12Erfinder('laterne'); break;
      case 'feuer': this.ba12Drache(); break; case 'wasser': case 'wind': case 'blitz': this.ba12Elemente(art); break; case 'zeit': this.ba12ZeitPanel(); break; case 'schild': this.ba12Schild(); break;
      default: { const N = 60, pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ff9cf0', size: 0.16, transparent: true })); S.add(merk(pts));
        const alt = CFG.bewegung.laufen; CFG.bewegung.laufen = alt * 1.3;
        fx(this, { dauer: D, f: (dt, t) => { const a = g.attributes.position; for (let i = 0; i < N; i++) { const w2 = i / N * 6.28 + t * 2; a.setXYZ(i, this.p.x + Math.cos(w2) * 0.9, (this.p.y || 0) + (i % 10) * 0.2, this.p.z + Math.sin(w2) * 0.9); } a.needsUpdate = true; }, ende: () => { S.remove(pts); CFG.bewegung.laufen = alt; } });
        sag(`${tx('wort_ok', { x: wort })} ${tx('wort_nix')}`, '✨'); return true; }
    }
    sag(tx('wort_ok', { x: wort }), '🗣️'); return true;
  };
  // ---------- Trugbild-Stab: vorher wählen ----------
  const altIll = P.ba12Illusion;
  P.ba12Illusion = function (art) {
    if (!art) { panel('🪄 ' + tx('trug_wahl'), el('div', { class: 'knopf-reihe' }, Object.assign(knopf('💨 ' + tx('trug_weg'), () => { schliessePanel(); this.ba12Illusion('weg'); }, 'gruen'), { id: 'ba12-trug-weg' }),
      Object.assign(knopf('🌬️ ' + tx('trug_fest'), () => { schliessePanel(); this.ba12Illusion('fest'); }, 'blau'), { id: 'ba12-trug-fest' }))); return true; }
    const r = altIll.call(this); this.ba12TrugArt = art; (this.ba12Klone || []).forEach(k => { k.userData.trug = art; k.userData.wind = 0; }); return r;
  };
  P.ba12TrugCheck = function (dt) {
    for (const k of this.ba12Klone || []) { if (!k.parent) continue; const d = Math.hypot(k.position.x - this.p.x, k.position.z - this.p.z); k.userData.wind = Math.max(0, (k.userData.wind || 0) - dt); if (d > 0.9) continue;
      if (k.userData.trug === 'weg') { this.ba12Puff(k.position, '#c9b8ff'); k.parent.remove(k); this.ba12TrugWeg = (this.ba12TrugWeg || 0) + 1; }
      else if (k.userData.trug === 'fest' && !k.userData.wind) { k.userData.wind = 1.5; this.ba12Blaetter(k.position); this.ba12Windstoss = (this.ba12Windstoss || 0) + 1; } }
  };
  P.ba12Puff = function (p, farbe) { const S = sc(this), N = 40, pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: farbe, size: 0.2, transparent: true })); S.add(pts);
    const v = Array.from({ length: N }, () => [(Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3]); fx(this, { dauer: 0.9, f: (dt, t) => { const a = g.attributes.position; v.forEach((q, i) => a.setXYZ(i, p.x + q[0] * t, 1 + q[1] * t, p.z + q[2] * t)); a.needsUpdate = true; pts.material.opacity = 1 - t / 0.9; }, ende: () => S.remove(pts) }); };
  P.ba12Blaetter = function (p) { const S = sc(this), g = new THREE.Group(); const farben = ['#7cb342', '#c0ca33', '#ef6c00', '#8d6e63'];
    for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), new THREE.MeshStandardMaterial({ color: farben[i % 4], side: THREE.DoubleSide })); g.add(b); } S.add(g);
    const v = g.children.map(() => [(Math.random() - 0.5) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4]);
    fx(this, { dauer: 1.6, f: (dt, t) => g.children.forEach((b, i) => { b.position.set(p.x + v[i][0] * t, 0.6 + v[i][1] * t - 1.2 * t * t, p.z + v[i][2] * t); b.rotation.x += dt * 9; b.rotation.y += dt * 7; }), ende: () => S.remove(g) });
    const ox = this.p.x - p.x, oz = this.p.z - p.z, d = Math.hypot(ox, oz) || 1; this.p.x += ox / d * 0.5; this.p.z += oz / d * 0.5; SFX.klick?.(); };

  // ================= Einbau =================
  const altKraft = P.ba12Kraft;
  const NEU = { schild: g => g.ba12Schild(), elemente: (g, o) => g.ba12Elemente(o?.art), doppel: g => g.ba12Doppel(), riese: g => g.ba12Riese(), mut: g => g.ba12Mut(), erfinder: (g, o) => g.ba12Erfinder(o?.was),
    pause: g => g.ba12Pause(), herz: g => g.ba12Herz(), geschenk: g => g.ba12Geschenk(), wort: (g, o) => g.ba12Wort(o?.wort) };
  P.ba12Kraft = function (id, opt) {
    if ((this.ba12PauseBis || 0) > Date.now()) { toast('⏸️ ' + tx('pause_blockiert'), 2500); return false; }
    // geschenkte Kraft: auch wer nicht Ryan/Adam ist, darf sie 15 Minuten nutzen
    if (!darf(this) && geschenkt(this, id)) { const ra = this.istRA; this.istRA = () => true; try { return this.ba12Kraft(id, opt); } finally { this.istRA = ra; } }
    if (NEU[id]) { if (!darf(this)) { toast('🔒', 1500); return false; } SFX.wunsch?.(); (this.ba12KraftZahl ||= {})[id] = (this.ba12KraftZahl[id] || 0) + 1; return NEU[id](this, opt) ?? true; }
    return altKraft.call(this, id, opt);
  };
  const altPanel = P.ba12KraftPanel;
  P.ba12KraftPanel = function () { altPanel.call(this); for (const [id, icon] of NEU12E) { const b = $('ba12-k-' + id); if (b) b.textContent = `${icon} ${tx(id)}`; } };
  const altNetz = P.netzDaten;
  P.netzDaten = function (von, d) {
    if (d?.typ === 'ba12') { const ich = this.sp?.id;
      if (d.art === 'pause') this.ba12PauseBekommen(d.sek || 10, d.name);
      else if (d.art === 'geschenk' && (!d.an || d.an === ich)) this.ba12GeschenkBekommen(d.kraft, d.name);
      else if (d.art === 'herz?' && (!d.an || d.an === ich)) this.netz?.senden?.({ typ: 'ba12', art: 'herz!', an: von, wunsch: this.stand.ba12?.herzenswunsch || null, name: this.spielerName?.(this.sp) || '' });
      else if (d.art === 'herz!' && this.ba12HerzWarte) { const n = this.ba12HerzWarte; this.ba12HerzWarte = null; this.ba12HerzZeig?.(d.name || n, d.wunsch); }
      return; }
    return altNetz.call(this, von, d);
  };
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); this.ba12TrampolinCheck(); this.ba12TrugCheck(dt); };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); this.ba12TrampolinCheck(); this.ba12TrugCheck(dt); };
}
