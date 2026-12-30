// Zusammen spielen: Ryan und Adam sehen sich in derselben Stadt, wenn beide online sind (PeerJS / WebRTC).
// Ohne Internet passiert hier einfach nichts – keine Fehlermeldung, keine Wartemeldung.
export class Netz {
  constructor(raum, ich, alle, beiDaten, beiStatus) {
    this.raum = raum; this.ich = ich; this.alle = alle; this.beiDaten = beiDaten; this.beiStatus = beiStatus;
    this.peer = null; this.verb = new Map(); this.aktiv = false; this.timer = null;
  }
  id(sp) { return `${this.raum}-${sp}`; }
  start() {
    if (this.aktiv) return; this.aktiv = true;
    const versuch = () => { if (this.aktiv && navigator.onLine) this.verbinden(); };
    this.timer = setInterval(versuch, 15000); versuch();
    this._online = () => versuch(); addEventListener('online', this._online);
  }
  stop() {
    this.aktiv = false; clearInterval(this.timer); removeEventListener('online', this._online || (() => {}));
    for (const c of this.verb.values()) try { c.close(); } catch {}
    this.verb.clear(); try { this.peer && this.peer.destroy(); } catch {} this.peer = null; this.beiStatus();
  }
  verbinden() {
    if (typeof window.Peer !== 'function') return;
    if (!this.peer || this.peer.destroyed) {
      try { this.peer = new window.Peer(this.id(this.ich), { debug: 0 }); } catch { this.peer = null; return; }
      this.peer.on('open', () => this.anrufen());
      this.peer.on('connection', c => this.annehmen(c));
      this.peer.on('error', e => { if (e && e.type === 'unavailable-id') { try { this.peer.destroy(); } catch {} this.peer = null; } });
      this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch {} });
      return;
    }
    if (this.peer.open) this.anrufen();
  }
  anrufen() {
    for (const sp of this.alle) {
      if (sp === this.ich || this.verb.has(sp)) continue;
      // nur der alphabetisch kleinere Name ruft an, damit es keine doppelten Verbindungen gibt (alle 15 s neuer Versuch)
      if (this.ich > sp) continue;
      try { const c = this.peer.connect(this.id(sp), { reliable: false, metadata: { von: this.ich } }); this.annehmen(c, sp); } catch {}
    }
  }
  annehmen(c, sp) {
    sp = sp || (c.metadata && c.metadata.von) || c.peer.replace(this.raum + '-', '');
    c.on('open', () => { const alt = this.verb.get(sp); if (alt && alt !== c) try { alt.close(); } catch {} this.verb.set(sp, c); this.beiStatus(); });
    c.on('data', d => { if (d && typeof d === 'object') this.beiDaten(sp, d); });
    const weg = () => { if (this.verb.get(sp) === c) { this.verb.delete(sp); this.beiStatus(); } };
    c.on('close', weg); c.on('error', weg);
  }
  senden(d) { for (const c of this.verb.values()) if (c.open) try { c.send(d); } catch {} }
  verbunden() { return [...this.verb.keys()]; }
}
