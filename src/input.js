// Steuerung: Joystick links, Knöpfe rechts, Kamera mit Wischen; Tastatur am Mac.
export class Eingabe {
  constructor(canvas) {
    this.x = 0; this.y = 0;          // Bewegung (-1..1), y>0 = vorwärts
    this.kamDx = 0; this.kamDy = 0;  // Kamera drehen
    this.zoom = 0; this.tasten = new Set(); this.gedrueckt = new Set();
    const joy = document.getElementById('joystick'), knauf = document.getElementById('joy-knauf');
    let joyId = null, cx = 0, cy = 0, R = 60;
    const setze = (px, py) => {
      let dx = px - cx, dy = py - cy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; }
      knauf.style.transform = `translate(${dx}px, ${dy}px)`; this.jx = dx / R; this.jy = -dy / R;
    };
    joy.addEventListener('pointerdown', e => { e.preventDefault(); joyId = e.pointerId; joy.setPointerCapture(e.pointerId); const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width * 0.36; setze(e.clientX, e.clientY); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) setze(e.clientX, e.clientY); });
    const los = e => { if (e.pointerId !== joyId) return; joyId = null; this.jx = this.jy = 0; knauf.style.transform = ''; };
    joy.addEventListener('pointerup', los); joy.addEventListener('pointercancel', los);
    this.jx = this.jy = 0;
    // Kamera: Wischen auf der Spielfläche
    const ptrs = new Map(); let pinch = 0;
    canvas.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); ptrs.set(e.pointerId, [e.clientX, e.clientY]); const [c, d] = [...ptrs.values()]; const d1 = Math.hypot(c[0] - d[0], c[1] - d[1]); this.zoom += (d0 - d1) * 0.03; return; }
      this.kamDx += e.clientX - p[0]; this.kamDy += e.clientY - p[1]; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    });
    const weg = e => ptrs.delete(e.pointerId);
    canvas.addEventListener('pointerup', weg); canvas.addEventListener('pointercancel', weg);
    canvas.addEventListener('wheel', e => { this.zoom += e.deltaY * 0.01; e.preventDefault(); }, { passive: false });
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (!this.tasten.has(e.code)) this.gedrueckt.add(e.code);
      this.tasten.add(e.code);
      if (/Arrow|Space/.test(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => this.tasten.delete(e.code));
    addEventListener('blur', () => this.tasten.clear());
    document.addEventListener('gesturestart', e => e.preventDefault());
  }
  frame() {
    const k = this.tasten;
    let kx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let ky = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    this.x = Math.abs(this.jx) > Math.abs(kx) ? this.jx : kx;
    this.y = Math.abs(this.jy) > Math.abs(ky) ? this.jy : ky;
    if (k.has('KeyQ')) this.kamDx -= 6; if (k.has('KeyR')) this.kamDx += 6;
  }
  taste(code) { if (this.gedrueckt.has(code)) { this.gedrueckt.delete(code); return true; } return false; }
  endFrame() { this.kamDx = this.kamDy = 0; this.zoom = 0; this.gedrueckt.clear(); }
}
