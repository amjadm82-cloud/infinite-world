// Bauauftrag 10 – Teil 2: 5) Sprechende Leute (sichere Kinder-KI, Mikrofon statt Schreiben, merkt sich Dinge, Zeitbegrenzung)
// + Szene «Ich bin der Boss des Universums» (Bürgermeister, Tanz-Duell, Publikum jubelt). 8) Chat NUR mit bekannten Kindern:
// Name + Alter, Anfrage, BEIDE Eltern bestätigen mit grünem Knopf, Filter; Ryan und Adam von Anfang an verbunden.
// 10) Berufe: YouTuber (Video im Spiel aufnehmen, im Spiel-Kino zeigen – keine echte Plattform), Koch, Tierpfleger, Taxifahrer, Architekt.
import * as THREE from '../vendor/three.module.min.js';
import { getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich, sprichRolle } from './sound.js';
import { hoere, kannHoeren, kiBereit, kiLeute, HOER, haltenKnopf, kiAnbieter } from './ki.js';
import { LiveGespraech, liveMoeglich } from './live.js';
import { istGesperrt } from './kifilter.js';
import { verboten } from './ba8b.js';
import { figur, mat } from './models.js';
import { schildTextur } from './textures.js';
import { Handy } from './handy.js';
import { tanzBewegung } from './wuensche7.js';
import { istPrivat } from './ba10.js';
import { t10 } from './texte10.js';

const L3 = (de, en, ar) => ({ de, en, ar });
const lx = o => o[getLang()] || o.de;
const BM = { pitch: 0.75, rate: 0.95 };
const UNIV = /(boss|chef|herrscher|könig|koenig|king)\s*(des|vom|of the|of)\s*(universums|universum|universe|weltalls|alls)|زعيم الكون|ملك الكون/i;
const NAMEN = ['Lena', 'Tom', 'Omar', 'Mia', 'Karl', 'Nora', 'Samir', 'Lea', 'Ben', 'Yara', 'Finn', 'Lina', 'Jonas', 'Amira', 'Paul', 'Zoe', 'Elias', 'Sara'];
const ROLLEN = [L3('Bäckerin', 'baker', 'خبّازة'), L3('Gärtner', 'gardener', 'بستاني'), L3('Briefträgerin', 'postwoman', 'ساعية بريد'), L3('Malerin', 'painter', 'رسّامة'), L3('Erfinder', 'inventor', 'مخترع'),
  L3('Busfahrerin', 'bus driver', 'سائقة حافلة'), L3('Eisverkäufer', 'ice cream seller', 'بائع بوظة'), L3('Musikerin', 'musician', 'موسيقية'), L3('Bauer', 'farmer', 'مزارع'), L3('Bibliothekarin', 'librarian', 'أمينة مكتبة')];
const DORF = [{ n: 'Bauer Bruno', r: L3('Bauer vom Dorf', 'village farmer', 'مزارع القرية'), shirt: '#7cb342', hut: 'muetze', hf: '#f4d35e', schurz: '#8d6e63' }, { n: 'Bäckerin Rosa', r: L3('Bäckerin vom Dorf', 'village baker', 'خبّازة القرية'), shirt: '#ffffff', hut: 'muetze', hf: '#ffffff', schurz: '#f8bbd0' },
  { n: 'Schmied Theo', r: L3('Werkzeug-Macher', 'tool maker', 'صانع أدوات'), shirt: '#5d4037', hut: 'kappe', hf: '#3e2723', schurz: '#424242' }, { n: 'Hirtin Ida', r: L3('Schafhirtin', 'shepherdess', 'راعية غنم'), shirt: '#4fc3f7', hut: 'zylinder', hf: '#a1887f', schurz: '#e1f5fe' },
  { n: 'Fischer Ole', r: L3('Fischer', 'fisherman', 'صياد سمك'), shirt: '#ffb300', hut: 'muetze', hf: '#1565c0', schurz: '#0d47a1' }, { n: 'Kräuter-Oma Elsa', r: L3('Kräuter-Oma', 'herb granny', 'جدة الأعشاب'), shirt: '#9575cd', hut: 'krone', hf: '#7cb342', schurz: '#c5e1a5' }];
// Offline-Antworten (ohne Internet oder ohne Eltern-Freigabe für die KI)
const OFF = [
  [/hallo|hi\b|hey|guten tag|servus|hello|مرحبا|اهلا|السلام/i, L3(['Hallo {k}! Schön, dich zu sehen!', 'Hey {k}! Was machst du heute?'], ['Hello {k}! Nice to see you!', 'Hey {k}! What are you doing today?'], ['مرحبًا {k}! سعيد برؤيتك!', 'أهلًا {k}! ماذا تفعل اليوم؟'])],
  [/wer bist|wie heisst du|wie heißt du|who are you|your name|من انت|ما اسمك/i, L3(['Ich bin {n}, {r} hier in der Stadt.'], ['I am {n}, {r} here in town.'], ['أنا {n}، {r} هنا في المدينة.'])],
  [/wie geht|how are you|كيف حالك/i, L3(['Mir geht es super, danke! Und dir?'], ['I am great, thanks! And you?'], ['أنا بخير، شكرًا! وأنت؟'])],
  [/witz|joke|نكتة/i, L3(['Warum können Geister nicht lügen? Weil man durch sie hindurchsieht! Haha!', 'Was macht ein Pirat am Computer? Er drückt die Enter-Taste! Hihi!'], ['Why did the cookie go to the doctor? It felt crummy! Haha!'], ['لماذا ذهبت الكعكة إلى الطبيب؟ لأنها شعرت بالتفتت! ههه'])],
  [/tier|hund|katze|animal|dog|cat|حيوان|كلب|قطة/i, L3(['Ich liebe Tiere! Hast du im Spiel schon den Zoo-Laden gesehen?'], ['I love animals! Have you seen the pet shop in the game?'], ['أحب الحيوانات! هل رأيت متجر الحيوانات في اللعبة؟'])],
  [/spiel|spielen|play|game|العب|لعبة/i, L3(['Probier mal den Lava-Parkour – oben gibt es einen Wunsch!', 'Weisst du, was Spass macht? Buchstaben sammeln beim Autofahren!'], ['Try the lava parkour – there is a wish at the top!'], ['جرّب باركور الحمم – في القمة أمنية!'])],
  [/farbe|color|colour|لون/i, L3(['Meine Lieblingsfarbe ist Gold – wie ein Glitzer-Blitz!'], ['My favourite colour is gold – like a sparkle flash!'], ['لوني المفضل هو الذهبي – مثل وميض لامع!'])],
  [/boss|chef|زعيم/i, L3(['Ryan und Adam sind die Bosse der Welt. Das weiss hier jeder!'], ['Ryan and Adam are the bosses of the world. Everybody knows that!'], ['ريان وآدم هما زعيما العالم. الكل يعرف ذلك!'])],
  [/danke|thank|شكرا/i, L3(['Gern geschehen, {k}!'], ['You are welcome, {k}!'], ['على الرحب والسعة يا {k}!'])],
  [/tschüss|tschuess|bye|ciao|مع السلامة|باي/i, L3(['Tschüss {k}! Bis bald!'], ['Bye {k}! See you soon!'], ['مع السلامة يا {k}! إلى اللقاء!'])]
];
const SONST = L3(['Oh, spannend! Erzähl mir mehr.', 'Cool! Und was machst du als Nächstes im Spiel?', 'Das gefällt mir! Weisst du schon, wo das Spiel-Kino ist?'], ['Oh, exciting! Tell me more.', 'Cool! What will you do next in the game?'], ['رائع! أخبرني المزيد.', 'جميل! ماذا ستفعل بعد ذلك في اللعبة؟']);
const pick = a => a[(Math.random() * a.length) | 0];

export function ba10bEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  CFG.ba10 = Object.assign({ redeMinuten: 15, chatWarteMs: 12000, ytSek: 8 }, CFG.ba10 || {});
  CFG.ba10.redeMinuten ??= 15; CFG.ba10.chatWarteMs ??= 12000; CFG.ba10.ytSek ??= 8;
  const kindName = g => g.spielerName?.(g.sp) || g.sp.name;

  // ================= 5) SPRECHENDE LEUTE =================
  P.ba10Person = function (n) {
    if (n.ki10) return n.ki10; const i = (this.npc || []).indexOf(n); const k = i >= 0 ? i : (Math.random() * 99) | 0;
    return (n.ki10 = { key: 'p' + k, name: NAMEN[k % NAMEN.length], rolle: lx(ROLLEN[k % ROLLEN.length]), stimme: { pitch: 0.9 + (k % 5) * 0.08, rate: 1 }, n, obj: n.obj });
  };
  P.ba10DorfBauen = function () {
    const P0 = this.stadt?.d?.platz; if (!P0 || this.ba10Dorf || !this.ba10FreieFlaeche) return; const f = this.ba10FreieFlaeche(P0.x + 30, P0.z - 45, 6); if (!f) return;
    const gr = new THREE.Group(); gr.position.set(f.x, 0, f.z); this.welt.add(gr); this.ba10Dorf = [];
    const stand = new THREE.Group(); const tisch = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 1.4), mat('#a1887f')); tisch.position.y = 0.5; stand.add(tisch);
    for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 2), mat(i % 2 ? '#ffffff' : '#e53935')); d.position.set(-1.6 + i * 0.8, 2.4, 0); d.rotation.x = 0.25; stand.add(d); }
    for (const sx of [-1.9, 1.9]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), mat('#6d4c41')); p.position.set(sx, 1.2, 0.6); stand.add(p); }
    for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat(['#ff7043', '#ffca28', '#66bb6a', '#ab47bc', '#ef5350', '#ffa726'][i])); o.position.set(-1.5 + i * 0.6, 1.15, 0); stand.add(o); }
    stand.position.set(0, 0, -2.5); gr.add(stand);
    DORF.forEach((d, i) => {
      const fg = figur({ shirt: d.shirt, hose: '#5d4037', haare: ['#3b2617', '#d7ccc8', '#212121', '#ffcc80', '#8d6e63', '#eeeeee'][i], haut: ['#e0ac84', '#c68642', '#f1c27d', '#8d5524', '#e0ac84', '#f1c27d'][i], maedchen: i % 2 === 1 });
      fg.setKleider?.({ shirt: d.shirt, hose: '#5d4037', hut: d.hut, hutFarbe: d.hf });
      const schurz = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.05), mat(d.schurz)); schurz.position.set(0, 0.95, 0.2); fg.group.add(schurz); // eigenes Design: Schürze
      const a = (i / DORF.length) * Math.PI * 1.4 - 0.7; fg.group.position.set(Math.sin(a) * 4.5, 0, Math.cos(a) * 3); fg.group.rotation.y = a + Math.PI; gr.add(fg.group);
      const schild = this.namensSchild(fg.group, d.n, '#6d4c41'); schild.position.y = 2.3;
      const wx = f.x + fg.group.position.x, wz = f.z + fg.group.position.z;
      this.ba10Dorf.push({ key: 'd' + i, name: d.n, rolle: lx(d.r), stimme: { pitch: 0.8 + i * 0.07, rate: 0.98 }, fig: fg, obj: fg.group, welt: { x: wx, z: wz }, dorf: true });
    });
    this.ba10DorfOrt = { x: f.x, z: f.z };
  };
  P.ba10NaechstePerson = function (pos, r = 2.8) {
    let best = null, bd = r;
    for (const d of this.ba10Dorf || []) { const dd = Math.hypot(d.welt.x - pos.x, d.welt.z - pos.z); if (dd < bd) { bd = dd; best = d; } }
    for (const n of this.passanten || this.npc || []) { if (n.auto || !n.fig || !n.obj.visible || n.frage) continue; const dd = Math.hypot(n.obj.position.x - pos.x, n.obj.position.z - pos.z); if (dd < bd) { bd = dd; best = this.ba10Person(n); } }
    return best;
  };
  P.ba10RedeHeute = function () { const tag = new Date().toISOString().slice(0, 10); const r = this.stand.ba10Rede ||= { tag, sek: 0 }; if (r.tag !== tag) { r.tag = tag; r.sek = 0; } return r; };
  P.ba10RedeRest = function () { return Math.max(0, CFG.ba10.redeMinuten * 60 - this.ba10RedeHeute().sek); };
  P.ba10Merken = function (person, text) {
    const m = (this.stand.ba10Merk ||= {})[person.key] ||= { mag: [] }; const x = String(text);
    const nm = x.match(/(?:ich hei(?:ss|ß)e|my name is|اسمي)\s+([\p{L}]{2,16})/iu); if (nm) m.name = nm[1];
    const mg = x.match(/(?:ich mag|ich liebe|mein lieblings\p{L}* ist|i like|i love|my favou?rite \p{L}+ is|أحب)\s+([\p{L} ]{2,30})/iu);
    if (mg) { const w = mg[1].trim().split(/\s+/).slice(0, 3).join(' '); if (!m.mag.includes(w)) m.mag.push(w); m.mag = m.mag.slice(-6); }
    m.zuletzt = Date.now(); this.speichern?.(); return m;
  };
  P.ba10MerkText = function (person) { const m = this.stand.ba10Merk?.[person.key]; if (!m) return ''; return [m.name ? 'heisst ' + m.name : '', m.mag?.length ? 'mag ' + m.mag.join(', ') : ''].filter(Boolean).join('; '); };
  P.ba10OfflineAntwort = function (person, text) {
    const m = this.stand.ba10Merk?.[person.key] || {}; const k = m.name || kindName(this);
    const r = OFF.find(([re]) => re.test(text)); let a = pick(lx(r ? r[1] : SONST));
    if (!r && m.mag?.length && Math.random() < 0.6) a = lx(L3(`Du magst ja ${m.mag[m.mag.length - 1]} – das habe ich mir gemerkt! ` + a, `You like ${m.mag[m.mag.length - 1]} – I remembered! ` + a, `أنت تحب ${m.mag[m.mag.length - 1]} – تذكرت ذلك! ` + a));
    return a.replaceAll('{k}', k).replaceAll('{n}', person.name).replaceAll('{r}', person.rolle);
  };
  P.ba10RedenSag = async function (person, text, log, st) {
    const blase = (wer, x) => { log.append(el('div', { class: 'ba10-blase ' + wer }, (wer === 'kind' ? '🗣️ ' : '💬 ') + x)); log.scrollTop = log.scrollHeight; };
    text = String(text || '').trim(); if (!text) { st.textContent = '🤔 ' + (HOER.leise ? t10('mic_leise') : t10('nochmal')); return; }
    blase('kind', text); (this.ba10RedeLog ||= []).push({ p: person.key, kind: text });
    let a;
    if (istPrivat(text)) { a = t10('reden_privat'); this.ba10PrivatGeblockt = (this.ba10PrivatGeblockt || 0) + 1; }
    else if (istGesperrt(text) || verboten(text)) { a = t10('reden_filter'); this.ba10FilterGeblockt = (this.ba10FilterGeblockt || 0) + 1; }
    else if (UNIV.test(text)) { blase('figur', '😮 ' + person.name + ': ' + (getLang() === 'de' ? 'Oh! Da kommt der Bürgermeister!' : getLang() === 'en' ? 'Oh! Here comes the mayor!' : 'أوه! ها هو العمدة قادم!')); setTimeout(() => { schliessePanel(); this.ba10Universum(); }, 1200); return; }
    else {
      this.ba10Merken(person, text);
      if (kiBereit() && CFG.ki?.leuteKi !== false) { try { a = await kiLeute(person, person.verlauf ||= [], text, kindName(this), this.ba10MerkText(person)); if (istGesperrt(a) || istPrivat(a)) a = this.ba10OfflineAntwort(person, text); else { person.verlauf.push({ role: 'user', parts: [{ text }] }, { role: 'model', parts: [{ text: a }] }); person.verlauf = person.verlauf.slice(-10); this.ba10KiAntworten = (this.ba10KiAntworten || 0) + 1; } } catch { a = this.ba10OfflineAntwort(person, text); } }
      else a = this.ba10OfflineAntwort(person, text);
    }
    blase('figur', person.name + ': ' + a); this.ba10RedeLog.push({ p: person.key, figur: a }); this.ba10Antworten = (this.ba10Antworten || 0) + 1;
    await sprichRolle(a, person.stimme, getLang());
  };
  P.ba10Reden = function (person) {
    if (!person) return; this.ba10RedePerson = person; if (person.n) person.n.pause = Math.max(person.n.pause || 0, 600);
    const o = person.obj; if (o) o.rotation.y = Math.atan2(this.p.x - (person.welt?.x ?? o.position.x), this.p.z - (person.welt?.z ?? o.position.z)) - (o.parent && o.parent !== this.welt ? o.parent.rotation.y : 0);
    const log = el('div', { class: 'ba10-log', id: 'ba10-log' }), st = el('div', { class: 'info-zeile', id: 'ba10-reden-st' });
    const restText = () => { const r = Math.ceil(this.ba10RedeRest() / 60); st.textContent = r > 0 ? '⏱️ ' + t10('reden_rest', { n: r }) : '⏰ ' + t10('reden_limit'); };
    const mic = el('button', { class: 'ba10-gross-mic im-panel gruen', id: 'ba10-reden-mic' }, '🎤', el('span', {}, t10('mic_halten')));
    haltenKnopf(mic, async (opts) => {
      if (mic.classList.contains('hoert')) return; if (this.ba10RedeRest() <= 0) { restText(); sprich(null, t10('reden_limit')); return; }
      mic.classList.add('hoert'); st.textContent = '👂 ' + t10('reden_hoert'); const x = await hoere(z => { st.textContent = '🗣️ ' + z; }, undefined, 1, opts); mic.classList.remove('hoert'); restText();
      await this.ba10RedenSag(person, x, log, st);
    });
    restText();
    // Bauauftrag 11: echtes Live-Gespräch (Azure gpt-realtime-mini über den Vermittler): Sprech-Erkennung, Auflegen nach Stille
    const liveOk = kiAnbieter() === 'azure' && kiBereit() && liveMoeglich(CFG.ki);
    const live = el('button', { class: 'ba10-gross-mic im-panel blau', id: 'ba10-live' }, '📞', el('span', {}, t10('live_start')));
    const liveStop = () => { this.ba10Live?.stop('fertig'); };
    live.onclick = async () => {
      if (this.ba10Live) return liveStop(); if (this.ba10RedeRest() <= 0) { restText(); sprich(null, t10('reden_limit')); return; }
      live.classList.add('hoert'); live.lastChild.textContent = t10('live_auf'); st.textContent = '🔌 …'; let fig = null, du = null;
      const L = this.ba10Live = new LiveGespraech(CFG.ki, {
        zustand: z => { if (z === 'hoert') st.textContent = '👂 ' + t10('live_info'); },
        du: x => { if (!du) { du = el('div', { class: 'ba10-blase kind' }); log.append(du); } du.textContent = '🧒 ' + x; fig = null; if (UNIV.test(x)) { liveStop(); this.ba10Universum(); } },
        rayan: x => { if (!fig) { fig = el('div', { class: 'ba10-blase figur' }); log.append(fig); du = null; } fig.textContent = '💬 ' + person.name + ': ' + x; log.scrollTop = 1e6; },
        filter: () => { log.append(el('div', { class: 'ba10-blase figur' }, '🙂 ' + t10('reden_filter'))); },
        ende: (g) => { this.ba10Live = null; live.classList.remove('hoert'); live.lastChild.textContent = t10('live_start'); st.textContent = g === 'stille' ? '👋 ' + t10('live_stille') : g === 'limit' ? '⏰ ' + t10('live_limit') : ''; if (!g || g === 'fertig') restText(); }
      }, { name: person.name, rolle: person.rolle });
      try { await L.start(getLang()); } catch (e) { L.stop('fehler'); st.textContent = e?.message === 'limit' ? '⏰ ' + t10('live_limit') : '🙂 ' + t10('reden_kein_live'); }
    };
    panel('🗣️ ' + person.name, el('div', { class: 'ba10-reden' }, el('div', { class: 'ba10-reden-kopf' }, el('span', { class: 'ba10-gesicht' }, person.dorf ? '🧑‍🌾' : '🙂'), el('span', {}, `${person.name} · ${person.rolle}`)),
      log, ...(liveOk ? [live] : []), kannHoeren() ? mic : el('div', { class: 'info-zeile' }, t10('reden_kein_mikro')), st, el('div', { class: 'ba10-hinweis' }, '🔒 ' + t10('chat_privat'))), () => { liveStop(); this.ba10RedePerson = null; if (person.n) person.n.pause = 1; });
    const hallo = this.ba10OfflineAntwort(person, 'hallo'); log.append(el('div', { class: 'ba10-blase figur' }, '💬 ' + person.name + ': ' + hallo)); sprichRolle(hallo, person.stimme, getLang());
  };

  // ---------- Szene: «Ich bin der Boss des Universums» → Bürgermeister kommt, Tanz-Duell, Publikum jubelt ----------
  const ZUEGE = [['dreh', '🌀'], ['huepf', '🦘'], ['arme', '🙌'], ['wackel', '💃']];
  P.ba10Universum = function () {
    if (this.wo !== 'welt' || this.ba10Duell) return; this.ba10UnivZahl = (this.ba10UnivZahl || 0) + 1; sprich(null, t10('univ'));
    const bm = figur({ shirt: '#1b1b1b', hose: '#1b1b1b', haare: '#9e9e9e', haut: '#e0ac84', brille: true }); bm.setKleider?.({ shirt: '#1b1b1b', hose: '#1b1b1b', hut: 'zylinder', hutFarbe: '#111' });
    const v = { x: Math.sin(this.p.rot), z: Math.cos(this.p.rot) }; bm.group.position.set(this.p.x + v.x * 10, 0, this.p.z + v.z * 10); this.welt.add(bm.group);
    const ziel = { x: this.p.x + v.x * 3, z: this.p.z + v.z * 3 };
    const publikum = (this.ba9Leute?.(35) || []).slice(0, 12); const extra = [];
    for (const d of this.ba10Dorf || []) if (publikum.length < 12 && Math.hypot(d.welt.x - this.p.x, d.welt.z - this.p.z) < 35) publikum.push({ fig: d.fig, obj: d.fig.group, dorf: true });
    // zu wenig Leute in der Nähe? Dann kommen Zuschauer dazu (nach dem Duell gehen sie wieder)
    for (let i = publikum.length; i < 8; i++) { const f = figur({ shirt: ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#1abc9c', '#e67e22', '#ecf0f1'][i], hose: '#2c3e50', haare: '#3b2617', haut: ['#e0ac84', '#c68642', '#f1c27d', '#8d5524'][i % 4], maedchen: i % 2 === 0 }); this.welt.add(f.group); extra.push(f.group); publikum.push({ fig: f, obj: f.group }); } publikum.forEach((x, i) => { if (x.n) x.n.pause = 120; if (x.dorf) return; const a = i / Math.max(1, publikum.length) * Math.PI * 2; x.obj.position.set(this.p.x + v.x * 1.5 + Math.cos(a) * 6, 0, this.p.z + v.z * 1.5 + Math.sin(a) * 6); x.obj.rotation.y = Math.atan2(this.p.x - x.obj.position.x, this.p.z - x.obj.position.z); });
    const D = this.ba10Duell = { bm, ziel, publikum, extra, runde: 0, ich: 0, er: 0, t: 0, phase: 'kommt' };
    const st = el('div', { class: 'info-zeile', id: 'ba10-u-st' }, '🎩 …'); const reihe = el('div', { class: 'knopf-reihe', id: 'ba10-u-reihe' }); const meter = el('div', { class: 'ba10-meter' }, el('div', { class: 'ba10-meter-f', id: 'ba10-u-meter' }));
    panel('👑 ' + t10('univ_titel'), el('div', {}, el('div', { class: 'polizei-kopf' }, '🎩💃'), st, meter, reihe), () => { this.ba10DuellEnde(true); });
    setTimeout(async () => { if (this.ba10Duell !== D) return; D.phase = 'bereit'; st.textContent = '🎩 ' + t10('univ_bm'); await sprichRolle(t10('univ_bm'), BM, getLang()); if (this.ba10Duell !== D) return;
      const los = knopf(t10('univ_los'), () => { reihe.replaceChildren(); this.ba10DuellRunde(); }, 'gruen bank-gross'); los.id = 'ba10-u-los'; reihe.replaceChildren(los); }, 1800);
  };
  P.ba10DuellRunde = function () {
    const D = this.ba10Duell; if (!D) return; const st = $('ba10-u-st'), reihe = $('ba10-u-reihe'); if (!st || !reihe) return;
    if (D.runde >= 3) return this.ba10DuellAus(); D.runde++; D.phase = 'ich'; const z = ZUEGE[(Math.random() * ZUEGE.length) | 0]; D.ziel10 = z[0]; D.zugStart = performance.now();
    st.textContent = `🎵 ${D.runde}/3 – ${z[1]} !`; sprich(null, z[1] === '🌀' ? (getLang() === 'de' ? 'Drehen!' : getLang() === 'en' ? 'Spin!' : 'دوران!') : z[1] === '🦘' ? (getLang() === 'de' ? 'Hüpfen!' : getLang() === 'en' ? 'Jump!' : 'اقفز!') : z[1] === '🙌' ? (getLang() === 'de' ? 'Arme hoch!' : getLang() === 'en' ? 'Arms up!' : 'ارفع يديك!') : (getLang() === 'de' ? 'Wackeln!' : getLang() === 'en' ? 'Wiggle!' : 'اهتز!'));
    reihe.replaceChildren(...ZUEGE.map(([id, ic]) => { const b = knopf(ic, () => this.ba10DuellZug(id), 'blau ba10-zug'); b.id = 'ba10-u-m-' + id; return b; }));
  };
  P.ba10DuellZug = function (id) {
    const D = this.ba10Duell; if (!D || D.phase !== 'ich') return; D.phase = 'er'; const ok = id === D.ziel10; D.tanz = { tanz: ok ? 'huepfer' : 'wackeln', t: 0 };
    if (ok) { D.ich += (performance.now() - D.zugStart) < 4000 ? 2 : 1; for (const x of D.publikum) this.ba9Reaktion?.(x, 'jubeln', 2.5); SFX.muenze?.(); }
    D.er += D.runde === 2 ? 2 : 1; // der Bürgermeister tanzt ordentlich, aber nicht perfekt
    const m = $('ba10-u-meter'); if (m) m.style.width = Math.round(100 * D.ich / Math.max(1, D.ich + D.er)) + '%';
    $('ba10-u-reihe')?.replaceChildren(); setTimeout(() => this.ba10DuellRunde(), 1500);
  };
  P.ba10DuellAus = function () {
    const D = this.ba10Duell; if (!D) return; D.phase = 'ende'; const sieg = D.ich >= D.er; const st = $('ba10-u-st'), reihe = $('ba10-u-reihe');
    for (const x of D.publikum) this.ba9Reaktion?.(x, 'jubeln', 4);
    if (sieg) { this.stand.ba10UnivBoss = true; this.ba10UnivSieg = (this.ba10UnivSieg || 0) + 1; if (!this.ba10UnivSchild) { this.ba10UnivSchild = this.namensSchild(this.fig.group, '👑 ' + t10('univ_titel'), '#6a1b9a'); this.ba10UnivSchild.scale.set(3, 0.62, 1); this.ba10UnivSchild.position.y = 3.05; } this.speichern?.(); this.ba9SuperLicht?.(true); }
    const m = sieg ? t10('univ_sieg') : t10('univ_knapp'); if (st) st.textContent = (sieg ? '🎉 ' : '🎩 ') + m; sprichRolle(m, BM, getLang());
    if (reihe) { const b = sieg ? knopf('👑 OK', () => schliessePanel(), 'gruen') : knopf('🔁 ' + t10('univ_los'), () => { D.runde = 0; D.ich = 0; D.er = 0; this.ba10DuellRunde(); }, 'gruen'); b.id = 'ba10-u-ende'; reihe.replaceChildren(b); }
  };
  P.ba10DuellEnde = function () { const D = this.ba10Duell; if (!D) return; this.ba10Duell = null; setTimeout(() => { this.welt.remove(D.bm.group); for (const o of D.extra || []) this.welt.remove(o); for (const x of D.publikum) if (x.n) x.n.pause = 1; }, 4000); };
  P.ba10DuellUpdate = function (dt) {
    const D = this.ba10Duell; if (!D) return; D.t += dt; const g = D.bm.group;
    if (D.phase === 'kommt') { g.position.x += (D.ziel.x - g.position.x) * Math.min(1, dt * 1.6); g.position.z += (D.ziel.z - g.position.z) * Math.min(1, dt * 1.6); g.rotation.y = Math.atan2(this.p.x - g.position.x, this.p.z - g.position.z); D.bm.update(dt, 2, false); }
    else if (D.phase === 'er' || D.phase === 'ende') { tanzBewegung({ fig: D.bm, tanz: 'wackeln' }, D.t, dt); g.position.x = D.ziel.x; g.position.z = D.ziel.z; if (D.tanz) { D.tanz.t += dt; tanzBewegung({ fig: this.fig, tanz: D.tanz.tanz }, D.tanz.t, dt); this.fig.group.position.set(this.p.x, 0, this.p.z); } }
    else D.bm.update(dt, 0, false);
    for (const o of D.extra || []) { o.rotation.y = Math.atan2(this.p.x - o.position.x, this.p.z - o.position.z); }
  };

  // ================= 8) CHAT – nur mit bekannten Kindern, beide Eltern bestätigen =================
  const nrm = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  P.ba10ChatDaten = function () {
    const c = this.stand.ba10Chat ||= { freunde: {}, verlauf: {} };
    const RA = { ryan: 'adam', adam: 'ryan' }; const b = RA[this.sp.id]; // Ryan und Adam sind von Anfang an verbunden
    if (b && !c.freunde[b]) { const s = (this.CFG_spieler || []).find?.(x => x.id === b); c.freunde[b] = { name: b === 'ryan' ? 'Ryan' : 'Adam', ok: true, fest: true }; }
    return c;
  };
  P.ba10ChatErlaubt = function () { return (this.ba10Profil?.chat ?? true) !== false; };
  P.ba10ElternTor = function (box, text, weiter) {
    const a = 6 + ((Math.random() * 4) | 0), b = 6 + ((Math.random() * 4) | 0); const feld = el('input', { type: 'number', class: 'rayan-feld', id: 'ba10-tor-feld', placeholder: '?' });
    const meld = el('div', { class: 'info-zeile' }); feld.addEventListener('keydown', e => e.stopPropagation());
    const ja = knopf(t10('chat_ja'), () => { if (parseInt(feld.value, 10) !== a * b) { meld.textContent = '❌'; SFX.fehler?.(); return; } weiter(true); }, 'gruen bank-gross'); ja.id = 'ba10-tor-ja';
    const nein = knopf(t10('chat_nein'), () => weiter(false), 'rot'); nein.id = 'ba10-tor-nein';
    box.replaceChildren(el('div', { class: 'info-zeile' }, text), el('div', { class: 'info-zeile' }, '👪 ' + t10('chat_eltern')), el('div', { class: 'info-zeile' }, (getLang() === 'de' ? `Elternfrage: Wie viel ist ${a} × ${b}?` : getLang() === 'en' ? `Parent question: what is ${a} × ${b}?` : `سؤال للوالدين: كم يساوي ${a} × ${b}؟`)), feld, meld, el('div', { class: 'knopf-reihe' }, ja, nein));
    this.ba10TorLoesung = a * b; // für Tests
  };
  P.ba10ChatFilter = function (x) { x = String(x || '').trim(); if (!x || x.length > 200) return false; return !(istGesperrt(x) || verboten(x) || istPrivat(x) || /(dumm|blöd|bloed|idiot|hasse dich|stupid|hate you|غبي|اكرهك)/i.test(x)); };
  P.ba10ChatPanel = function () {
    const c = this.ba10ChatDaten(); const inhalt = el('div', { class: 'ba10-chat', id: 'ba10-chat' });
    if (!this.ba10ChatErlaubt()) { panel('💬 ' + t10('chat'), el('div', { class: 'info-zeile' }, t10('chat_aus'))); return; }
    const liste = Object.entries(c.freunde).filter(([, f]) => f.ok);
    const neuBox = el('div', { class: 'ba10-chat-neu', id: 'ba10-chat-neu' });
    const name = el('input', { type: 'text', class: 'rayan-feld', id: 'ba10-c-name', placeholder: t10('chat_name'), dir: 'auto' }), alter = el('input', { type: 'number', class: 'rayan-feld', id: 'ba10-c-alter', placeholder: t10('chat_alter') });
    for (const f of [name, alter]) f.addEventListener('keydown', e => e.stopPropagation());
    const st = el('div', { class: 'info-zeile', id: 'ba10-c-st' }, '🔒 ' + t10('chat_fremd'));
    const add = knopf(t10('chat_neu'), () => { const n = name.value.trim(), a = parseInt(alter.value, 10); if (!n || !a) { st.textContent = '⚠️ ' + t10('eltern_fehlt'); return; }
      this.ba10ElternTor(neuBox, t10('chat_anfrage', { x: kindName(this) }) + ' → ' + n, ok => { if (!ok) { this.ba10ChatPanel(); return; } this.ba10ChatAnfragen(n, a); }); }, 'blau'); add.id = 'ba10-c-add';
    neuBox.append(name, alter, add);
    inhalt.append(el('div', { class: 'h2' }, '👫 ' + t10('chat_freunde')), liste.length ? el('div', { class: 'knopf-reihe' }, ...liste.map(([id, f]) => { const b = knopf('💬 ' + f.name, () => this.ba10ChatMit(id), 'gruen'); b.id = 'ba10-c-f-' + id; return b; })) : el('div', { class: 'info-zeile' }, t10('chat_leer')), neuBox, st);
    panel('💬 ' + t10('chat'), inhalt);
  };
  P.ba10ChatAnfragen = function (name, alter) {
    const id = Math.random().toString(36).slice(2, 9); this.ba10Anfrage = { id, name, alter, t: Date.now(), da: false };
    this.netz?.senden({ typ: 'chat10', art: 'suche', id, name, alter, vonName: kindName(this), vonAlter: this.ba10Profil?.alter || null });
    const st = $('ba10-c-st') || $('ba10-chat-neu'); if (st) st.textContent = '⏳ ' + t10('chat_wartet', { x: name });
    clearTimeout(this.ba10AnfrageT); this.ba10AnfrageT = setTimeout(() => { if (this.ba10Anfrage?.id === id && !this.ba10Anfrage.da) { this.ba10Anfrage = null; const e = $('ba10-c-st') || $('ba10-chat-neu'); if (e) e.textContent = '🤷 ' + t10('chat_nicht'); toast('🤷 ' + t10('chat_nicht'), 3500); } }, CFG.ba10.chatWarteMs);
  };
  P.ba10ChatMit = function (id) {
    const c = this.ba10ChatDaten(), f = c.freunde[id]; if (!f?.ok) { toast('🔒 ' + t10('chat_fremd'), 3000); return; } this.ba10ChatOffen = id;
    const log = el('div', { class: 'ba10-log', id: 'ba10-c-log' }); const zeichne = () => { log.replaceChildren(...(c.verlauf[id] || []).map(m => el('div', { class: 'ba10-blase ' + (m.ich ? 'kind' : 'figur') }, (m.ich ? '' : f.name + ': ') + m.x))); log.scrollTop = log.scrollHeight; }; this.ba10ChatZeichne = zeichne;
    const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'ba10-c-feld', placeholder: t10('chat_schreib'), dir: 'auto', maxlength: '200' }); const st = el('div', { class: 'info-zeile', id: 'ba10-c-meld' }, '🔒 ' + t10('chat_privat'));
    const senden = () => { const r = this.ba10ChatSenden(id, feld.value); if (r) { feld.value = ''; zeichne(); st.textContent = '🔒 ' + t10('chat_privat'); } else st.textContent = t10('chat_blockiert'); };
    feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') senden(); });
    const sb = knopf('➤', senden, 'blau'); sb.id = 'ba10-c-senden';
    const mic = knopf('🎤', () => {}, 'gruen'); mic.id = 'ba10-c-mic'; mic.dataset.ohneFrage = '1'; haltenKnopf(mic, async (opts) => { mic.classList.add('hoert'); const x = await hoere(z => { feld.value = z; }, undefined, 1, opts); mic.classList.remove('hoert'); if (x) feld.value = x; });
    panel('💬 ' + t10('chat_mit', { x: f.name }), el('div', { class: 'ba10-chat' }, log, el('div', { class: 'knopf-reihe ba10-c-zeile' }, kannHoeren() ? mic : '', feld, sb), st), () => { this.ba10ChatOffen = null; });
    zeichne();
  };
  P.ba10ChatSenden = function (id, x) {
    const c = this.ba10ChatDaten(); if (!c.freunde[id]?.ok) return false; x = String(x || '').trim(); if (!x) return false;
    if (!this.ba10ChatFilter(x)) { this.ba10ChatGeblockt = (this.ba10ChatGeblockt || 0) + 1; SFX.fehler?.(); return false; }
    (c.verlauf[id] ||= []).push({ ich: true, x, z: Date.now() }); c.verlauf[id] = c.verlauf[id].slice(-50); this.netz?.senden({ typ: 'chat10', art: 'msg', an: id, x, name: kindName(this) }); this.speichern?.(); return true;
  };
  P.ba10ChatEmpfang = function (von, d) {
    if (d.art === 'suche') { // passt Name + Alter zu diesem Kind? Dann fragen die Eltern HIER
      if (!this.ba10ChatErlaubt() || von === this.sp.id) return; const p = this.ba10Profil || {}; if (nrm(p.name || this.sp.name) !== nrm(d.name) || (p.alter && +d.alter !== +p.alter)) return;
      this.netz?.senden({ typ: 'chat10', art: 'da', an: von, id: d.id });
      const box = el('div', { class: 'ba10-chat-anfrage', id: 'ba10-anfrage' }); SFX.klick?.();
      this.ba10ElternTor(box, '💬 ' + t10('chat_anfrage', { x: d.vonName || von }), ok => { schliessePanel(); this.netz?.senden({ typ: 'chat10', art: ok ? 'ok' : 'nein', an: von, id: d.id, name: kindName(this), alter: p.alter || null });
        if (ok) { const c = this.ba10ChatDaten(); c.freunde[von] = { name: d.vonName || von, alter: d.vonAlter, ok: true }; this.speichern?.(); toast('✅ ' + t10('chat_ok', { x: d.vonName || von }), 3500); } });
      panel('💬 ' + t10('chat'), box); return;
    }
    if (d.an !== this.sp.id) return;
    const A = this.ba10Anfrage;
    if (d.art === 'da' && A?.id === d.id) { A.da = true; return; }
    if ((d.art === 'ok' || d.art === 'nein') && A?.id === d.id) { this.ba10Anfrage = null; clearTimeout(this.ba10AnfrageT);
      if (d.art === 'ok') { const c = this.ba10ChatDaten(); c.freunde[von] = { name: d.name || A.name, alter: d.alter, ok: true }; this.speichern?.(); toast('✅ ' + t10('chat_ok', { x: d.name || A.name }), 3500); if ($('ba10-chat')) this.ba10ChatPanel(); }
      else toast('🙂 ' + t10('chat_abgelehnt'), 3500); return; }
    if (d.art === 'msg') { const c = this.ba10ChatDaten(); if (!c.freunde[von]?.ok || !this.ba10ChatFilter(d.x)) return; // nur Freunde, nur nette Nachrichten
      (c.verlauf[von] ||= []).push({ ich: false, x: String(d.x).slice(0, 200), z: Date.now() }); c.verlauf[von] = c.verlauf[von].slice(-50); this.speichern?.();
      if (this.ba10ChatOffen === von) this.ba10ChatZeichne?.(); else toast(t10('chat_neu_nachricht', { x: c.freunde[von].name, y: String(d.x).slice(0, 40) }), 3500); SFX.klick?.(); }
  };

  // ================= 10) BERUFE =================
  const KOCH = { pizza: [['🫓', L3('Teig', 'dough', 'عجين')], ['🍅', L3('Tomatensauce', 'tomato sauce', 'صلصة طماطم')], ['🧀', L3('Käse', 'cheese', 'جبن')], ['🔥', L3('Ofen', 'oven', 'فرن')]],
    pfannkuchen: [['🌾', L3('Mehl', 'flour', 'طحين')], ['🥛', L3('Milch', 'milk', 'حليب')], ['🥚', L3('Eier', 'eggs', 'بيض')], ['🍳', L3('Pfanne', 'pan', 'مقلاة')]],
    salat: [['🥬', L3('Salat', 'lettuce', 'خس')], ['🍅', L3('Tomaten', 'tomatoes', 'طماطم')], ['🥒', L3('Gurke', 'cucumber', 'خيار')], ['🫙', L3('Sauce', 'dressing', 'صلصة')]] };
  const TIERE = [['🐶', L3('Hund', 'dog', 'كلب')], ['🐱', L3('Katze', 'cat', 'قطة')], ['🐰', L3('Hase', 'rabbit', 'أرنب')], ['🐴', L3('Pony', 'pony', 'مهر')]];
  const BRAUCHT = [['💧', L3('Wasser', 'water', 'ماء')], ['🥕', L3('Futter', 'food', 'طعام')], ['🪮', L3('Bürsten', 'brushing', 'تمشيط')], ['🤗', L3('Streicheln', 'cuddles', 'مداعبة')], ['🎾', L3('Spielen', 'playing', 'لعب')]];
  const LOHN = { yt: 0, koch: 300, tier: 300, taxi: 500, arch: 800 };
  P.ba10Lohn = function (job, betrag) { this.stand.geld += betrag; this.stand.ba10JobGeld = (this.stand.ba10JobGeld || 0) + betrag; (this.ba10JobsFertig ||= []).push(job); this.hudAktualisieren?.(); this.speichern?.(); SFX.muenze?.(); toast('💼 ' + t10('fertig', { x: '🪙 ' + geld(betrag) }), 3000); };
  P.ba10JobsPanel = function () {
    const J = [['yt', '🎬'], ['koch', '👨‍🍳'], ['tier', '🐾'], ['taxi', '🚕'], ['arch', '🏗️']];
    panel('💼 ' + t10('jobs'), el('div', { class: 'ba10-jobs' }, el('div', { class: 'info-zeile' }, t10('jobs_info')), ...J.map(([id, ic]) => { const b = knopf(`${ic} ${t10(id)}` + (LOHN[id] ? ` · 🪙 ${geld(LOHN[id])}` : ' · 👀'), () => this['ba10Job_' + id](), 'blau'); b.id = 'ba10-j-' + id; return b; })));
  };
  // --- YouTuber: Bilder aus dem Spiel aufnehmen (nur im Spiel), im Spiel-Kino zeigen ---
  P.ba10Job_yt = function () {
    const vids = this.ba10Videos ||= [];
    const auf = knopf(t10('yt_auf'), () => { schliessePanel(); this.ba10Aufnehmen(); }, 'rot bank-gross'); auf.id = 'ba10-yt-auf';
    panel('🎬 ' + t10('yt'), el('div', {}, el('div', { class: 'info-zeile' }, t10('yt_info')), auf, vids.length ? el('div', { class: 'h2' }, t10('yt_videos')) : '', ...vids.map((v, i) => el('div', { class: 'info-zeile' }, `📼 ${v.titel} · 👀 ${v.zuschauer}`))));
  };
  P.ba10Aufnehmen = function () {
    if (this.ba10Rec) return; const R = this.ba10Rec = { frames: [], t0: performance.now(), letzt: 0 }; const sek = CFG.ba10.ytSek;
    const badge = el('div', { class: 'ba10-rec', id: 'ba10-rec' }, t10('yt_laeuft', { n: sek })); document.body.append(badge);
    const iv = setInterval(() => { const rest = Math.max(0, Math.ceil(sek - (performance.now() - R.t0) / 1000)); badge.textContent = t10('yt_laeuft', { n: rest }); if (rest <= 0) { clearInterval(iv); badge.remove(); this.ba10Rec = null; this.ba10AufnahmeFertig(R.frames); } }, 250);
  };
  P.ba10RenderHaken = function () {
    if (this.renderer.ba10) return; const r = this.renderer, alt = r.render.bind(r); r.ba10 = true; const c = document.createElement('canvas'); c.width = 256; c.height = 144; const x = c.getContext('2d');
    r.render = (sc, k) => { alt(sc, k); const R = this.ba10Rec; if (!R) return; const jetzt = performance.now(); if (jetzt - R.letzt < 240 || R.frames.length >= 48) return; R.letzt = jetzt;
      try { x.drawImage(r.domElement, 0, 0, 256, 144); R.frames.push(c.toDataURL('image/jpeg', 0.6)); } catch {} };
  };
  P.ba10AufnahmeFertig = function (frames) {
    if (!frames.length) { toast('🎬 …', 2000); return; } const img = el('img', { class: 'ba10-vorschau', id: 'ba10-yt-bild', src: frames[0] }); let i = 0; const iv = setInterval(() => { if (!img.isConnected) return clearInterval(iv); i = (i + 1) % frames.length; img.src = frames[i]; }, 250);
    const titel = el('input', { type: 'text', class: 'rayan-feld', id: 'ba10-yt-titel', placeholder: t10('yt_titel'), maxlength: '40', dir: 'auto' }); titel.addEventListener('keydown', e => e.stopPropagation());
    const meld = el('div', { class: 'info-zeile', id: 'ba10-yt-meld' });
    const zeigen = knopf(t10('yt_zeigen'), () => { let t = titel.value.trim() || (kindName(this) + ' – Video ' + ((this.ba10Videos?.length || 0) + 1)); if (!this.ba10ChatFilter(t)) { meld.textContent = t10('chat_blockiert'); return; }
      const zuschauer = 50 + ((Math.random() * 350) | 0); const v = { titel: t, frames, zuschauer, z: Date.now() }; (this.ba10Videos ||= []).unshift(v); this.ba10Videos = this.ba10Videos.slice(0, 5);
      (this.stand.ba10VideoListe ||= []).unshift({ titel: t, zuschauer, z: v.z }); this.stand.ba10VideoListe = this.stand.ba10VideoListe.slice(0, 20);
      this.ba10KinoZeigen(v); this.ba10Lohn('yt', zuschauer * 2); meld.textContent = '📺 ' + t10('yt_gezeigt') + ' ' + t10('yt_zuschauer', { n: zuschauer, g: geld(zuschauer * 2) }); sprich(null, t10('yt_gezeigt')); }, 'gruen bank-gross'); zeigen.id = 'ba10-yt-zeigen';
    panel('🎬 ' + t10('yt_fertig'), el('div', {}, img, titel, zeigen, meld));
  };
  P.ba10KinoBauen = function () {
    const P0 = this.stadt?.d?.platz; if (!P0 || this.ba10Kino || !this.ba10FreieFlaeche) return; const f = this.ba10FreieFlaeche(P0.x + 40, P0.z + 5, 4); if (!f) return;
    const gr = new THREE.Group(); gr.position.set(f.x, 0, f.z); gr.rotation.y = Math.atan2(P0.x - f.x, P0.z - f.z); this.welt.add(gr);
    const rahmen = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.2, 0.4), mat('#263238')); rahmen.position.y = 4; gr.add(rahmen);
    for (const sx of [-3.6, 3.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4, 0.35), mat('#37474f')); b.position.set(sx, 1, 0); gr.add(b); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 288; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 288); x.fillStyle = '#ffd23f'; x.font = 'bold 40px system-ui'; x.textAlign = 'center'; x.fillText('🎬 ' + t10('yt_kino'), 256, 150);
    const tex = new THREE.CanvasTexture(c); const bild = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), new THREE.MeshBasicMaterial({ map: tex })); bild.position.set(0, 4, 0.21); gr.add(bild);
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.2), new THREE.MeshBasicMaterial({ map: schildTextur(t10('yt_kino'), '🎬', '#6a1b9a'), transparent: true })); schild.position.set(0, 7.2, 0.2); gr.add(schild);
    this.ba10Kino = { gr, c, x, tex, video: null, i: 0, t: 0, ort: { x: f.x + Math.sin(gr.rotation.y) * 6, z: f.z + Math.cos(gr.rotation.y) * 6 } };
  };
  P.ba10KinoZeigen = function (v) { if (!this.ba10Kino) this.ba10KinoBauen(); const K = this.ba10Kino; if (!K) return; K.video = v; K.i = 0; K.bilder = v.frames.map(s => { const im = new Image(); im.src = s; return im; }); this.ba10KinoGezeigt = (this.ba10KinoGezeigt || 0) + 1; };
  P.ba10KinoUpdate = function (dt) {
    const K = this.ba10Kino; if (!K?.video || !K.bilder?.length) return; K.t += dt; if (K.t < 0.25) return; K.t = 0; K.i = (K.i + 1) % K.bilder.length; const im = K.bilder[K.i]; if (!im.complete) return;
    K.x.drawImage(im, 0, 0, 512, 288); K.x.fillStyle = '#000a'; K.x.fillRect(0, 248, 512, 40); K.x.fillStyle = '#fff'; K.x.font = 'bold 24px system-ui'; K.x.textAlign = 'left'; K.x.fillText('▶ ' + K.video.titel + '  👀 ' + K.video.zuschauer, 12, 276); K.tex.needsUpdate = true;
  };
  // --- Koch ---
  P.ba10Job_koch = function () {
    const ids = Object.keys(KOCH), rz = ids[(Math.random() * ids.length) | 0], schritte = KOCH[rz]; let pos = 0; this.ba10KochRezept = rz;
    const st = el('div', { class: 'info-zeile', id: 'ba10-koch-st' }, '📜 ' + schritte.map(([ic, w]) => ic + ' ' + lx(w)).join(' → '));
    const reihe = el('div', { class: 'knopf-reihe', id: 'ba10-koch-reihe' }, ...[...schritte].sort(() => Math.random() - 0.5).map(([ic, w], k) => { const b = knopf(ic + ' ' + lx(w), () => {
      if (schritte[pos][0] === ic) { pos++; b.disabled = true; b.classList.add('ok'); sprich(null, lx(w)); if (pos >= schritte.length) { st.textContent = '🎉 ' + t10('koch_ok'); this.ba10Lohn('koch', LOHN.koch); } }
      else { st.textContent = '🙂 ' + t10('koch_falsch', { x: schritte[pos][0] + ' ' + lx(schritte[pos][1]) }); sprich(null, st.textContent.replace(/^\S+\s/, '')); } }, 'blau'); b.dataset.ic = ic; return b; }));
    panel('👨‍🍳 ' + t10('koch'), el('div', {}, el('div', { class: 'info-zeile' }, t10('koch_info')), st, reihe)); this.ba10KochSchritte = schritte.map(s => s[0]);
  };
  // --- Tierpfleger ---
  P.ba10Job_tier = function () {
    const tier = TIERE[(Math.random() * TIERE.length) | 0]; const will = [...BRAUCHT].sort(() => Math.random() - 0.5).slice(0, 3); let pos = 0; this.ba10TierWill = will.map(w => w[0]);
    const st = el('div', { class: 'info-zeile', id: 'ba10-tier-st' }); const zeig = () => { st.textContent = pos < will.length ? `${tier[0]} ${t10('tier_will', { x: lx(tier[1]), y: will[pos][0] + ' ' + lx(will[pos][1]) })}` : '💖 ' + t10('tier_ok'); sprich(null, st.textContent.replace(/^\S+\s/, '')); };
    const reihe = el('div', { class: 'knopf-reihe', id: 'ba10-tier-reihe' }, ...BRAUCHT.map(([ic, w]) => { const b = knopf(ic + ' ' + lx(w), () => { if (pos >= will.length) return; if (will[pos][0] === ic) { pos++; SFX.muenze?.(); zeig(); if (pos >= will.length) this.ba10Lohn('tier', LOHN.tier); } else SFX.bums?.(); }, 'blau'); b.dataset.ic = ic; return b; }));
    panel('🐾 ' + t10('tier'), el('div', {}, el('div', { class: 'tier-gross', style: 'font-size:70px;text-align:center' }, tier[0]), el('div', { class: 'info-zeile' }, t10('tier_info')), st, reihe)); zeig();
  };
  // --- Taxi ---
  P.ba10Job_taxi = function () {
    const pos = this.imAuto ? this.auto : this.p; const L = (this.ortFuerGps?.() || []).filter(o => Math.hypot(o.x - pos.x, o.z - pos.z) > 60); if (!L.length) return; const o = L[(Math.random() * L.length) | 0];
    this.ba10Taxi = { o }; schliessePanel(); this.navigiere?.(o); const m = t10('taxi_info', { x: `${o.icon || ''} ${o.name}` }); sprechblase('🚕 ' + m, 5000); sprich(null, m); toast(t10('taxi_aktiv', { x: o.name }), 3000);
  };
  // --- Architekt ---
  const bloeckeZahl = g => Object.values(g.stand.w7?.bloecke || {}).reduce((a, b) => a + (Array.isArray(b) ? b.length : 1), 0);
  P.ba10Job_arch = function () { this.ba10Arch = { start: bloeckeZahl(this) }; schliessePanel(); const m = t10('arch_info'); sprechblase('🏗️ ' + m, 5000); sprich(null, m); };
  P.ba10JobsUpdate = function () {
    const T = this.ba10Taxi; if (T) { const pos = this.imAuto ? this.auto : this.p; if (Math.hypot(T.o.x - pos.x, T.o.z - pos.z) < 12) { this.ba10Taxi = null; sprechblase('🚕 ' + t10('taxi_da'), 3500); sprich(null, t10('taxi_da')); this.ba10Lohn('taxi', LOHN.taxi); } }
    const A = this.ba10Arch; if (A) { const n = bloeckeZahl(this) - A.start; const ch = $('block-chip'); if (n >= 5) { this.ba10Arch = null; sprechblase('🏗️ ' + t10('arch_ok'), 3500); this.ba10Lohn('arch', LOHN.arch); } else if (n !== A.n) { A.n = n; toast(t10('arch_stand', { n: Math.max(0, n) }), 1500); } }
  };

  // ================= Einbau =================
  const altOeffnen = Handy.prototype.oeffnen;
  Handy.prototype.oeffnen = function () {
    altOeffnen.call(this); const g = this.g; const apps = document.querySelector('#panel .handy-apps'); if (!apps) return;
    if (!$('h-chat10')) apps.append(el('button', { class: 'handy-app', id: 'h-chat10', onclick: () => { SFX.klick?.(); g.ba10ChatPanel(); } }, el('span', { class: 'ic' }, '💬'), t10('chat')));
    if (!$('h-jobs10')) apps.append(el('button', { class: 'handy-app', id: 'h-jobs10', onclick: () => { SFX.klick?.(); g.ba10JobsPanel(); } }, el('span', { class: 'ic' }, '💼'), t10('jobs')));
  };
  const altStart = P.w7Start;
  P.w7Start = function () { const r = altStart.apply(this, arguments); try { this.ba10DorfBauen(); this.ba10KinoBauen(); this.ba10RenderHaken(); this.ba10ChatDaten(); } catch (e) { console.warn('ba10b', e); } return r; };
  const altWelt = P.w7Welt;
  P.w7Welt = function (dt) {
    const r = altWelt.apply(this, arguments); this.ba10DuellUpdate(dt); this.ba10KinoUpdate(dt);
    for (const d of this.ba10Dorf || []) { d.fig.update(dt, 0, false); }
    if (this.ba10RedePerson && panelOffen()) { const R = this.ba10RedeHeute(); R.sek += dt; }
    if ((this.ba10JobT = (this.ba10JobT || 0) + dt) > 0.5) { this.ba10JobT = 0; this.ba10JobsUpdate(); }
    return r;
  };
  const altWA = P.w7WeltAktion;
  P.w7WeltAktion = function (pos) {
    const a = altWA ? altWA.apply(this, arguments) : null; if (a) return a;
    const K = this.ba10Kino; if (K?.video && Math.hypot(K.ort.x - pos.x, K.ort.z - pos.z) < 3) return { text: '🎬 ' + t10('yt_kino'), f: () => this.ba10Job_yt() };
    if (this.imAuto) return null; const p = this.ba10NaechstePerson(pos); if (p) return { text: '🗣️ ' + t10('reden') + ': ' + p.name, f: () => this.ba10Reden(p) };
    return null;
  };
  const altGps = P.ortFuerGps;
  P.ortFuerGps = function () { const L = altGps.apply(this, arguments); const K = this.ba10Kino; if (K && !L.some(o => o.id === 'kino')) L.push({ id: 'kino', name: t10('yt_kino'), icon: '🎬', farbe: '#6a1b9a', x: K.ort.x, z: K.ort.z, sprach: 'weg_haus' }); const D = this.ba10DorfOrt; if (D && !L.some(o => o.id === 'dorf')) L.push({ id: 'dorf', name: getLang() === 'en' ? 'Village market' : getLang() === 'ar' ? 'سوق القرية' : 'Dorf-Markt', icon: '🧺', farbe: '#7cb342', x: D.x, z: D.z + 4, sprach: 'weg_haus' }); return L; };
  const altNetz = P.netzDaten;
  P.netzDaten = function (von, d) { if (d?.typ === 'chat10') { this.ba10ChatEmpfang(von, d); return; } return altNetz.apply(this, arguments); };
}
