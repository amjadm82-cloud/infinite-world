// GPS: grosse Karte, Route auf dem Strassennetz (A*), grüner Pfeil in 3D und Autopilot-Pfad.
import * as THREE from '../vendor/three.module.min.js';
import { $ } from './ui.js';

export class Navi {
  constructor(daten, scene) {
    this.d = daten; this.scene = scene;
    const N = daten.graph.nodes.length; this.adj = Array.from({ length: N }, () => []);
    const e = daten.graph.edges; for (let i = 0; i < e.length; i += 2) { const a = e[i], b = e[i + 1]; const [ax, az] = daten.graph.nodes[a], [bx, bz] = daten.graph.nodes[b]; const w = Math.hypot(ax - bx, az - bz); this.adj[a].push([b, w]); this.adj[b].push([a, w]); }
    this.route = null; this.ziel = null;
    // 3D: Band auf der Strasse und schwebender Pfeil
    this.bandMat = new THREE.MeshBasicMaterial({ color: '#2ecc71', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    this.band = null;
    const pf = new THREE.Shape(); pf.moveTo(0, 1.6); pf.lineTo(1.1, 0.2); pf.lineTo(0.4, 0.2); pf.lineTo(0.4, -1.2); pf.lineTo(-0.4, -1.2); pf.lineTo(-0.4, 0.2); pf.lineTo(-1.1, 0.2); pf.closePath();
    const g = new THREE.ExtrudeGeometry(pf, { depth: 0.3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0);
    this.pfeil = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#2ecc71', emissive: '#1e9e55', emissiveIntensity: 0.8 })); this.pfeil.visible = false; scene.add(this.pfeil);
    this.zielSaeule = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#2ecc71', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
    this.zielSaeule.visible = false; scene.add(this.zielSaeule);
  }
  naechsterKnoten(x, z) { let b = -1, bd = 1e18; this.d.graph.nodes.forEach(([nx, nz], i) => { const d = (nx - x) ** 2 + (nz - z) ** 2; if (d < bd && this.adj[i].length) { bd = d; b = i; } }); return b; }
  aStern(s, t) {
    const N = this.adj.length, g = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), zu = new Uint8Array(N);
    const [tx, tz] = this.d.graph.nodes[t]; const h = i => Math.hypot(this.d.graph.nodes[i][0] - tx, this.d.graph.nodes[i][1] - tz);
    const heap = [[h(s), s]]; g[s] = 0;
    const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    while (heap.length) { const [, v] = pop(); if (zu[v]) continue; zu[v] = 1; if (v === t) break; for (const [u, w] of this.adj[v]) { const ng = g[v] + w; if (ng < g[u]) { g[u] = ng; prev[u] = v; push(ng + h(u), u); } } }
    if (!isFinite(g[t])) return null; const pfad = []; for (let v = t; v >= 0; v = prev[v]) pfad.push(this.d.graph.nodes[v]); return pfad.reverse();
  }
  // Route berechnen von (x,z) zum Ziel {x,z,name}
  starte(x, z, ziel) {
    const s = this.naechsterKnoten(x, z), t = this.naechsterKnoten(ziel.x, ziel.z); if (s < 0 || t < 0) return false;
    const p = this.aStern(s, t); if (!p) return false;
    this.route = [[x, z], ...p, [ziel.x, ziel.z]]; this.ziel = ziel; this.zeigeBand(); this.pfeil.visible = true;
    this.zielSaeule.position.set(ziel.x, 20, ziel.z); this.zielSaeule.visible = true; this.fortschritt = 0; this.letzteAnsage = null;
    return true;
  }
  stop() { this.route = null; this.ziel = null; this.pfeil.visible = false; this.zielSaeule.visible = false; if (this.band) { this.scene.remove(this.band); this.band.geometry.dispose(); this.band = null; } }
  zeigeBand() {
    if (this.band) { this.scene.remove(this.band); this.band.geometry.dispose(); }
    const pos = [], r = this.route, w = 1.4;
    for (let i = 1; i < r.length; i++) { const [ax, az] = r[i - 1], [bx, bz] = r[i]; const L = Math.hypot(bx - ax, bz - az) || 1; const nx = -(bz - az) / L * w, nz = (bx - ax) / L * w; const y = 0.35;
      pos.push(ax - nx, y, az - nz, bx - nx, y, bz - nz, bx + nx, y, bz + nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, ax + nx, y, az + nz); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.band = new THREE.Mesh(g, this.bandMat); this.band.renderOrder = 2; this.band.material.side = THREE.DoubleSide; this.scene.add(this.band);
  }
  // Punkt auf der Route vor dem Spieler (für Pfeil und Autopilot)
  vorausPunkt(x, z, abstand) {
    const r = this.route; if (!r) return null;
    let bi = this.fortschritt || 0, bd = 1e18, bt = 0;
    for (let i = Math.max(0, bi - 2); i < Math.min(r.length - 1, bi + 12); i++) { const [ax, az] = r[i], [bx, bz] = r[i + 1]; const dx = bx - ax, dz = bz - az; const L2 = dx * dx + dz * dz || 1; let tt = ((x - ax) * dx + (z - az) * dz) / L2; tt = Math.max(0, Math.min(1, tt)); const d = (ax + dx * tt - x) ** 2 + (az + dz * tt - z) ** 2; if (d < bd) { bd = d; bi = i; bt = tt; } }
    this.fortschritt = bi;
    let rest = abstand, i = bi, px = r[i][0] + (r[i + 1][0] - r[i][0]) * bt, pz = r[i][1] + (r[i + 1][1] - r[i][1]) * bt;
    while (i < r.length - 1) { const [bx, bz] = r[i + 1]; const L = Math.hypot(bx - px, bz - pz); if (L >= rest) return { x: px + (bx - px) * rest / L, z: pz + (bz - pz) * rest / L, i, abw: Math.sqrt(bd) }; rest -= L; px = bx; pz = bz; i++; }
    return { x: px, z: pz, i, ende: true, abw: Math.sqrt(bd) };
  }
  restDistanz(x, z) { const r = this.route; if (!r) return 0; let d = 0; const i0 = this.fortschritt || 0; d += Math.hypot(r[i0 + 1][0] - x, r[i0 + 1][1] - z); for (let i = i0 + 1; i < r.length - 1; i++) d += Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]); return d; }
  // Nächste Abbiegung (für Ansage links/rechts)
  abbiegung(x, z) {
    const r = this.route; if (!r) return null; const i0 = this.fortschritt || 0; let weg = Math.hypot(r[Math.min(i0 + 1, r.length - 1)][0] - x, r[Math.min(i0 + 1, r.length - 1)][1] - z);
    for (let i = i0 + 1; i < r.length - 1 && weg < 60; i++) {
      const a = r[i - 1], b = r[i], c = r[i + 1]; const h1 = Math.atan2(b[0] - a[0], b[1] - a[1]), h2 = Math.atan2(c[0] - b[0], c[1] - b[1]); let dh = h2 - h1; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
      if (Math.abs(dh) > 0.9 && Math.hypot(c[0] - b[0], c[1] - b[1]) > 8) return { knoten: i, weg, richtung: dh > 0 ? 'links' : 'rechts' };
      weg += Math.hypot(c[0] - b[0], c[1] - b[1]);
    }
    return null;
  }
  update(x, z, y, zeit) {
    if (!this.route) return;
    const p = this.vorausPunkt(x, z, 9); if (!p) return;
    this.pfeil.position.set(x + (p.x - x) * 0.5, y + 3.2 + Math.sin(zeit * 4) * 0.2, z + (p.z - z) * 0.5);
    this.pfeil.rotation.y = Math.atan2(p.x - x, p.z - z) + Math.PI;
    this.pfeil.scale.setScalar(1.1);
    this.bandMat.opacity = 0.45 + Math.sin(zeit * 3) * 0.1;
  }
}

// ---------- Grosse Karte ----------
export class Karte {
  constructor(daten) {
    this.d = daten; this.cv = $('karte-canvas'); this.g = this.cv.getContext('2d'); this.orte = [];
    this.cv.addEventListener('pointerdown', e => this.tipp(e));
    try { this.modus = localStorage.getItem('iw-karte-modus') || 'weg'; } catch { this.modus = 'weg'; }
    $('km-weg').addEventListener('click', () => this.setzeModus('weg')); $('km-beam').addEventListener('click', () => this.setzeModus('beam'));
  }
  setzeModus(m) {
    this.modus = m; try { localStorage.setItem('iw-karte-modus', m); } catch {}
    $('km-weg').classList.toggle('an', m === 'weg'); $('km-beam').classList.toggle('an', m === 'beam'); $('karte').classList.toggle('beam', m === 'beam');
    $('karte-tipp').dataset.t = m === 'beam' ? 'beam_tipp' : 'karte_tipp'; $('karte-tipp').textContent = this.text ? this.text($('karte-tipp').dataset.t) : '';
  }
  waehle(o) { (this.modus === 'beam' ? this.beiBeam : this.beiWahl)?.(o); }
  oeffne(orte, spieler, freunde, beiWahl, beiBeam, text) {
    this.orte = orte; this.spieler = spieler; this.freunde = freunde; this.beiWahl = beiWahl; this.beiBeam = beiBeam; this.text = text;
    $('karte').hidden = false; this.setzeModus(this.modus); this.zeichne();
    const liste = $('karte-liste'); liste.innerHTML = '';
    for (const o of orte) { const b = document.createElement('button'); b.innerHTML = `<span class="gi">${o.icon}</span>${o.name}`; b.style.borderBottom = `5px solid ${o.farbe}`; b.onclick = () => this.waehle(o); liste.append(b); }
  }
  schliesse() { $('karte').hidden = true; }
  zeichne() {
    const cv = this.cv, dpr = Math.min(2, devicePixelRatio || 1); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
    const g = this.g, [x0, z0, x1, z1] = this.d.bounds; const pad = 20 * dpr, oben = 70 * dpr, unten = 150 * dpr;
    const s = Math.min((cv.width - 2 * pad) / (x1 - x0), (cv.height - oben - unten) / (z1 - z0));
    const ox = (cv.width - (x1 - x0) * s) / 2, oz = oben + (cv.height - oben - unten - (z1 - z0) * s) / 2;
    this.P = (x, z) => [ox + (x - x0) * s, oz + (z - z0) * s]; this.Pinv = (a, b) => [x0 + (a - ox) / s, z0 + (b - oz) / s]; this.s = s; this.dpr = dpr;
    g.fillStyle = '#eef0e6'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#f7f4ec'; const [a0, b0] = this.P(x0, z0); g.fillRect(a0, b0, (x1 - x0) * s, (z1 - z0) * s);
    const poly = (p, fill) => { g.beginPath(); p.forEach(([x, z], i) => { const [a, b] = this.P(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fillStyle = fill; g.fill(); };
    for (const w of this.d.green) poly(w.p, '#bfe3a8');
    for (const w of this.d.water) poly(w.p, '#8cc8ec');
    for (const b of this.d.buildings) poly(b.p, b.shop ? '#ffd8a8' : '#d9d2c5');
    g.lineCap = g.lineJoin = 'round';
    for (const pass of [0, 1]) for (const r of this.d.roads) { if (r.w < 4 && pass === 0) continue; g.beginPath(); r.p.forEach(([x, z], i) => { const [a, b] = this.P(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.strokeStyle = pass ? '#ffffff' : '#b8b0a2'; g.lineWidth = Math.max(1.5 * dpr, r.w * s * (pass ? 0.8 : 1.1)); g.stroke(); }
    // Strassennamen (jeder Name einmal, an seinem längsten Stück)
    if (!this.namen) { const best = new Map(); for (const r of this.d.roads) { if (!r.name || r.w < 4) continue; let L = 0; for (let k = 1; k < r.p.length; k++) L += Math.hypot(r.p[k][0] - r.p[k - 1][0], r.p[k][1] - r.p[k - 1][1]); if (L > 60 && (!best.has(r.name) || best.get(r.name).L < L)) best.set(r.name, { r, L }); } this.namen = [...best.values()]; }
    g.font = `700 ${11 * dpr}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3 * dpr; g.strokeStyle = '#ffffff'; g.fillStyle = '#4a4f57';
    for (const { r, L } of this.namen) { if (L * s < g.measureText(r.name).width * 1.1) continue; let acc = 0, k = 1; for (; k < r.p.length; k++) { const l = Math.hypot(r.p[k][0] - r.p[k - 1][0], r.p[k][1] - r.p[k - 1][1]); if (acc + l >= L / 2) break; acc += l; } k = Math.min(k, r.p.length - 1);
      const [a1, b1] = this.P(...r.p[k - 1]), [a2, b2] = this.P(...r.p[k]); let w = Math.atan2(b2 - b1, a2 - a1); if (w > Math.PI / 2) w -= Math.PI; if (w < -Math.PI / 2) w += Math.PI;
      g.save(); g.translate((a1 + a2) / 2, (b1 + b2) / 2); g.rotate(w); g.strokeText(r.name, 0, 0); g.fillText(r.name, 0, 0); g.restore(); }
    // Platz
    const [px, pz] = this.P(this.d.platz.x, this.d.platz.z); g.beginPath(); g.arc(px, pz, this.d.platz.r * s, 0, 7); g.fillStyle = '#ffe8a3'; g.fill();
    // Route
    if (this.route) { g.beginPath(); this.route.forEach(([x, z], i) => { const [a, b] = this.P(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.strokeStyle = '#27ae60'; g.lineWidth = 7 * dpr; g.stroke(); }
    // Orte
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const o of this.orte) { const [a, b] = this.P(o.x, o.z); g.beginPath(); g.arc(a, b, 19 * dpr, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4 * dpr; g.strokeStyle = o.farbe; g.stroke(); g.font = `${22 * dpr}px sans-serif`; g.fillStyle = '#000'; g.fillText(o.icon, a, b + 1 * dpr); g.font = `800 ${12 * dpr}px sans-serif`; g.fillStyle = '#1b2a41'; g.fillText(o.name, a, b + 30 * dpr); }
    // Freunde und ich
    for (const f of this.freunde || []) { const [a, b] = this.P(f.x, f.z); g.beginPath(); g.arc(a, b, 9 * dpr, 0, 7); g.fillStyle = f.farbe; g.fill(); g.lineWidth = 3 * dpr; g.strokeStyle = '#fff'; g.stroke(); g.font = `800 ${13 * dpr}px sans-serif`; g.fillStyle = '#1b2a41'; g.fillText(f.name, a, b - 18 * dpr); }
    const sp = this.spieler; if (sp) { const [a, b] = this.P(sp.x, sp.z); g.save(); g.translate(a, b); g.rotate(-sp.rot + Math.PI); g.beginPath(); g.moveTo(0, -16 * dpr); g.lineTo(11 * dpr, 12 * dpr); g.lineTo(0, 6 * dpr); g.lineTo(-11 * dpr, 12 * dpr); g.closePath(); g.fillStyle = sp.farbe || '#e74c3c'; g.fill(); g.lineWidth = 3 * dpr; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
  }
  tipp(e) {
    const r = this.cv.getBoundingClientRect(); const x = (e.clientX - r.left) * this.dpr, y = (e.clientY - r.top) * this.dpr;
    let best = null, bd = 40 * this.dpr; for (const o of this.orte) { const [a, b] = this.P(o.x, o.z); const d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = o; } }
    if (best) return this.waehle(best);
    if (this.modus === 'beam') { const [wx, wz] = this.Pinv(x, y); const [x0, z0, x1, z1] = this.d.bounds; if (wx > x0 && wx < x1 && wz > z0 && wz < z1) this.beiBeam?.({ x: wx, z: wz, name: null }); }
  }
}
