// «Streit mit der Polizei» (Ryans Geschichte, Bauauftrag 3).
// Roter Knopf ✕ → Raum beim Chef → mit dem Chef sprechen (Mikrofon, er antwortet laut) → Plan 1 oder 2 → die Geschichte läuft
// wie ein Film; das Spiel spricht alle Rollen, auch Ryans Sätze. Das Kind schaut nur zu. Ausgang mit Zufall (config/streit.json).
// Kindgerecht: niemand wird verletzt, keine Waffen; «Gefängnis» = einsperren.
import { getLang } from './i18n.js';
import { el, toast } from './ui.js';
import { sprichRolle, stopSprechen, SFX } from './sound.js';
import { kiBereit, kiRolle, kiRolleNeu, kannHoeren, hoere } from './ki.js';

const zuf = a => Array.isArray(a) ? a[(Math.random() * a.length) | 0] : a;
const warte = ms => new Promise(r => setTimeout(r, ms));
const HINTERGRUND = {
  chef: 'linear-gradient(#6b4f3a, #3d2b1f 60%, #2a1d14)', gericht: 'linear-gradient(#8a6a44, #5a4128 60%, #3a2a1a)',
  harry: 'linear-gradient(#24476b, #16304a 60%, #0d1e30)', kamera: '#050505', news: 'linear-gradient(#1b2a4a, #0d1526)'
};

export class Streit {
  constructor(spiel, CFG) { this.g = spiel; this.CFG = CFG; this.C = CFG.streit; }
  tx(k) { const v = zuf(this.C.texte[k]); return v ? (v[getLang()] || v.de) : ''; }
  nm(id) { const p = this.C.personen[id]; return p ? (p.name[getLang()] || p.name.de) : this.g.spielerName(this.g.sp); }

  // ---------- Bühne ----------
  start() {
    if (this.lauf || !this.C) return; this.lauf = true; this.g.film = true; this.schnell = false; kiRolleNeu();
    const g = this.g; g.eingabe.x = g.eingabe.y = 0;
    this.root = el('div', { class: 'film', id: 'film' });
    this.buehne = el('div', { class: 'film-buehne' }); this.titelEl = el('div', { class: 'film-titel' }); this.textEl = el('div', { class: 'film-text' });
    this.leiste = el('div', { class: 'film-leiste' });
    this.root.append(this.buehne, this.leiste); this.buehne.append(this.titelEl, this.textEl); document.body.append(this.root);
    this.ablauf().catch(e => { console.error('Streit', e); this.ende(null); });
  }
  knoepfe(...k) { this.leiste.replaceChildren(...k, el('button', { class: 'p-knopf rot', onclick: () => this.ende(null) }, '✕ ' + this.tx('schliessen'))); }
  ich() { // eigenes Gesicht als Bild (wie auf den Plakaten), sonst Emoji
    if (!this.ichBild) { try { this.ichBild = this.g.gesichtBild().toDataURL(); } catch { this.ichBild = null; } }
    return this.ichBild;
  }
  szene(ort, leute, titel) {
    this.szeneEl?.remove(); const s = el('div', { class: 'film-szene', style: `background:${HINTERGRUND[ort] || '#222'}` }); this.personenEl = {};
    for (const id of leute) {
      const p = el('div', { class: 'film-person' });
      if (id === 'ich') { const b = this.ich(); p.append(b ? el('img', { src: b, style: 'width:min(22vw,150px);height:min(22vw,150px);border-radius:50%;border:5px solid #fff;object-fit:cover' }) : el('div', {}, '🧒')); }
      else p.append(el('div', {}, this.C.personen[id]?.icon || '🙂'));
      p.append(el('div', { class: 'name' }, this.nm(id === 'ich' ? null : id))); s.append(p); this.personenEl[id] = p;
    }
    this.buehne.prepend(s); this.szeneEl = s; this.titelEl.textContent = titel || '';
  }
  async rede(wer, text) {
    if (!this.lauf) throw new Error('zu');
    for (const [id, p] of Object.entries(this.personenEl || {})) p.classList.toggle('spricht', id === wer);
    this.textEl.textContent = `${wer === 'ich' ? this.nm(null) : this.nm(wer)}: ${text}`;
    const st = wer === 'ich' ? { pitch: 1.35, rate: 1.05 } : (this.C.personen[wer]?.stimme || {});
    if (this.schnell) { await warte(900); return; }
    await sprichRolle(text, st, getLang());
  }
  async ansage(text, ms = 2500) { this.textEl.textContent = text; if (!this.schnell) await sprichRolle(text, { pitch: 1, rate: 1 }, getLang()); await warte(this.schnell ? 100 : ms / 3); }
  bildschirm(art, bilder, titel) { // Sicherheitskamera oder Nachrichten im Video-App
    this.schirm?.remove(); const s = el('div', { class: 'film-schirm' }, el('div', { class: 'bild', style: 'transition:opacity .4s' }, bilder[0]));
    if (art === 'kamera') s.append(el('div', { class: 'rec' }, '● REC 📹 CAM 3'), el('div', { class: 'zeit' }, new Date().toLocaleTimeString().slice(0, 5) + ':07'));
    else s.append(el('div', { class: 'rec', style: 'color:#fff' }, '📱 ' + this.C.handyName + ' · ▶ ' + this.C.videoApp), el('div', { class: 'news' }, '🔴 ' + titel));
    this.buehne.append(s); this.schirm = s; return s;
  }
  lampe(farbe) { this.lampeEl?.remove(); this.lampeEl = el('div', { class: 'film-lampe' + (farbe ? ' ' + farbe : ''), style: 'position:absolute;top:14vh;left:50%;transform:translateX(-50%)' }); this.buehne.append(this.lampeEl); }

  // ---------- Ablauf ----------
  async ablauf() {
    const g = this.g;
    this.szene('chef', ['polizist', 'ich'], '🚓 ' + this.tx('titel')); this.knoepfe();
    await this.rede('polizist', this.tx('gehen'));
    this.szene('chef', ['ich', 'polizist', 'chef'], '🏢 ' + this.nm('chef'));
    await this.rede('chef', this.tx('chef_hallo'));
    // Bauauftrag 6: keine Plan-Knöpfe mehr. Das Kind erzählt die Geschichte frei ins Mikrofon, der Chef glaubt es manchmal.
    const erzaehlt = await this.gespraech();
    if (this.C.freiErzaehlen !== false) { await this.ende(await this.urteil(erzaehlt)); return; }
    const plan = await this.planWahl();
    this.leiste.replaceChildren(el('button', { class: 'p-knopf', id: 'film-schnell', onclick: () => { this.schnell = true; stopSprechen(); } }, '⏩ ' + this.tx('weiter')), el('button', { class: 'p-knopf rot', onclick: () => this.ende(null) }, '✕ ' + this.tx('schliessen')));
    await this.ansage('🎬 ' + this.tx('zuschauen'), 1200);
    const sieg = plan === 1 ? await this.plan1() : await this.plan2();
    await this.ende(sieg);
  }
  // Mit dem Chef sprechen: Mikrofon (oder Text), der Chef antwortet laut. Danach Plan wählen.
  gespraech() {
    return new Promise(res => {
      let laeuft = false, gesagt = 0;
      const sag = async (text) => {
        if (!text || laeuft) return; laeuft = true; gesagt++; this.textEl.textContent = `${this.nm(null)}: ${text}`;
        let antwort; try { if (!kiBereit()) throw 0; antwort = await kiRolle(`den Polizei-Chef in der Polizeistation`, text, this.nm(null)); } catch { antwort = this.tx('chef_offline'); }
        if (!this.lauf) return; await this.rede('chef', antwort); laeuft = false;
      };
      const mic = el('button', { class: 'p-knopf gruen gross-mic', onclick: async () => { if (laeuft) return; mic.classList.add('hoert'); this.textEl.textContent = '👂 …'; const t = await hoere(z => { this.textEl.textContent = '🗣️ ' + z; }); mic.classList.remove('hoert'); if (t) sag(t); else this.textEl.textContent = '🎤 ?'; } }, '🎤 ' + this.tx('mit_chef'));
      const feld = el('input', { type: 'text', class: 'rayan-feld', dir: 'auto', placeholder: '…' }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { sag(feld.value.trim()); feld.value = ''; } });
      const frei = this.C.freiErzaehlen !== false;
      if (frei) { this.textEl.textContent = this.tx('erzaehl_auf'); sprichRolle(this.textEl.textContent, this.C.personen.chef?.stimme || {}, getLang()); }
      const fertig = el('button', { class: 'p-knopf blau', id: frei ? 'erzaehlt' : 'plan-waehlen', onclick: async () => {
        if (frei && !gesagt) { await this.rede('chef', this.tx('erzaehl_mehr')); return; } if (!laeuft) res(gesagt); } }, frei ? '✅ ' + this.tx('fertig_erzaehlt') : '➡️ ' + this.tx('plan_waehlen'));
      this.knoepfe(...(kannHoeren() ? [mic] : []), feld, fertig);
    });
  }
  // Der Chef überlegt kurz und glaubt die frei erzählte Geschichte – oder eben nicht (Zufall).
  async urteil() {
    this.knoepfe(); this.textEl.textContent = '🤔 ' + this.tx('chef_ueberlegt'); this.lampe(null);
    for (let i = 0; i < 6; i++) { this.lampe(i % 2 ? 'gruen' : 'rot'); await warte(this.schnell ? 80 : 280); }
    const glaubt = Math.random() < (this.C.chance.geschichteGlaubt ?? 0.6); this.lampe(glaubt ? 'gruen' : 'rot'); SFX.bums?.();
    this.leiste.replaceChildren(el('button', { class: 'p-knopf', id: 'film-schnell', onclick: () => { this.schnell = true; stopSprechen(); } }, '⏩ ' + this.tx('weiter')));
    await this.rede('chef', this.tx(glaubt ? 'chef_glaubt_frei' : 'chef_glaubt_nicht_frei')); this.lampeEl?.remove();
    return glaubt;
  }
  planWahl() {
    return new Promise(res => {
      this.textEl.textContent = this.tx('plan_frage'); sprichRolle(this.tx('plan_frage'), {}, getLang());
      this.knoepfe(el('button', { class: 'p-knopf gruen bank-gross', id: 'plan-1', onclick: () => res(1) }, '1️⃣ ' + this.tx('plan1')), el('button', { class: 'p-knopf blau bank-gross', id: 'plan-2', onclick: () => res(2) }, '2️⃣ ' + this.tx('plan2')));
    });
  }
  async plan1() {
    const Z = this.C.chance;
    await this.rede('ich', this.tx('p1_ryan_1')); await this.rede('polizist', this.tx('p1_pol_1')); await this.rede('ich', this.tx('p1_ryan_2'));
    const s = this.bildschirm('kamera', ['👮‍♂️ 📱 🪑'], ''); const b = s.querySelector('.bild');
    for (const f of ['👮‍♂️ 📱 🪑', '👮‍♂️📱 🪑', '👮‍♂️👜 🪑', '🚶‍♂️💨 🪑']) { b.textContent = f; await warte(this.schnell ? 150 : 700); }
    await this.ansage('📹 ' + this.tx('p1_kamera'));
    this.schirm.remove();
    if (Math.random() < Z.chefGlaubt) { await this.rede('chef', this.tx('p1_chef_glaubt')); return true; }
    await this.rede('chef', this.tx('p1_chef_unsicher'));
    // Gericht
    this.szene('gericht', ['ich', 'richter', 'polizist'], '⚖️ ' + this.nm('richter')); this.lampe(null);
    SFX.bums?.(); await warte(200); SFX.bums?.(); await this.rede('richter', this.tx('gericht_hammer'));
    await this.rede('richter', this.tx('gericht_frage'));
    for (let i = 0; i < 6; i++) { this.lampe(i % 2 ? 'gruen' : 'rot'); await warte(this.schnell ? 80 : 280); }
    const gruen = Math.random() < Z.gerichtGruen; this.lampe(gruen ? 'gruen' : 'rot'); SFX.bums?.();
    if (gruen) { await this.rede('richter', this.tx('gericht_gruen')); return true; }
    await this.rede('richter', this.tx('gericht_rot'));
    // Grosser Chef Harry
    this.lampeEl?.remove(); this.szene('harry', ['ich', 'harry', 'polizist'], '🏛️ ' + this.nm('harry'));
    await this.rede('harry', this.tx('harry_hallo'));
    if (Math.random() < Z.harryGlaubt) { await this.rede('harry', this.tx('harry_glaubt')); return true; }
    await this.rede('harry', this.tx('harry_nicht')); return false;
  }
  async plan2() {
    const Z = this.C.chance;
    await this.rede('ich', this.tx('p2_ryan_1'));
    const nt = this.tx('news_titel'); const s = this.bildschirm('news', ['📺'], nt); const b = s.querySelector('.bild');
    const bilder = ['👮‍♂️ ➡️ 🧒📱', '🗑️👮‍♂️ 🤫', '🚿👮‍♂️ 🫧✨', '🌙🏪💰👮‍♂️ 📹'];
    const news = this.C.texte.p2_news.map(x => x[getLang()] || x.de);
    for (let i = 0; i < news.length; i++) { b.textContent = bilder[i]; for (const p of Object.values(this.personenEl)) p.classList.remove('spricht'); this.textEl.textContent = '📺 ' + news[i]; if (this.schnell) await warte(700); else await sprichRolle(news[i], this.C.personen.sprecher.stimme, getLang()); }
    this.schirm.remove();
    await this.rede('polizist', this.tx('p2_pol')); await this.rede('chef', this.tx('p2_chef'));
    this.szene('harry', ['ich', 'harry', 'anger', 'polizist'], '🏛️ ' + this.nm('harry'));
    await this.rede('harry', this.tx('p2_harry_unsicher'));
    await this.rede('anger', Math.random() < Z.angerJa ? this.tx('p2_anger_ja') : this.tx('p2_anger_weiss_nicht'));
    if (Math.random() < Z.plan2Gewinnt) { await this.rede('harry', this.tx('p2_harry_ende')); await this.ansage('🚓 ' + this.tx('pol_gefaengnis'), 1500); return true; }
    await this.rede('harry', this.tx('p2_harry_nein')); return false;
  }
  // ---------- Ende ----------
  async ende(sieg) {
    if (!this.lauf) return; this.lauf = false; stopSprechen(); const g = this.g;
    if (sieg !== null) {
      this.leiste.replaceChildren(); this.textEl.textContent = (sieg ? '🎉 ' + this.tx('gewonnen') : '😕 ' + this.tx('verloren'));
      if (sieg) SFX.wunsch?.(); else SFX.fehler?.();
      await sprichRolle(this.textEl.textContent.replace(/^\S+\s/, ''), {}, getLang()); await warte(800);
    }
    this.root?.remove(); this.root = null; g.film = false;
    if (sieg) {
      g.polizei?.fertig?.(); g.schutzBis = Date.now() + (this.CFG.regeln?.schutzSekunden || 120) * 1000; g.stand.gesucht = null; g.plakateWeg?.();
      if (g.stand.gefaengnis) g.freilassen('🎉 ' + this.tx('gewonnen'));
      const b = this.C.belohnung || 0; if (b) { g.stand.geld += b; g.hudAktualisieren(); toast(`🪙 +${b}`, 2500); }
      g.speichern();
    } else if (sieg === false && !g.stand.gefaengnis && g.polizei?.aktiv?.()) { g.polizei.fertig?.(); g.insGefaengnis({ art: 'regel', nr: 0 }); }
  }
}
