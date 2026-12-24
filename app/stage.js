import * as THREE from 'three';
import { make } from './shapes.js';

// One renderer for the whole app: phones allow only a few WebGL contexts.
// Objects are matched between scenes by id, so they move instead of cutting.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOVE = still ? 0.001 : 0.55;
const ease = t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const spring = t => t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 7.5) * (1 - t); // a small overshoot, so things land instead of stopping
const mix = (a, b, t) => a + (b - a) * t;
const packetGeo = new THREE.SphereGeometry(0.09, 12, 8), linkGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
const FIXED = { good: '#1fae6b', bad: '#e0182d' };

export class Stage {
  constructor() {
    this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 120);
    const sun = new THREE.DirectionalLight('#fff', 2.4); sun.position.set(-4, 7, 9);
    this.scene.add(sun, new THREE.HemisphereLight('#fff', '#888', 1.7));
    this.labels = document.createElement('div'); this.labels.className = 'labels';
    // Slow shapes far behind give every camera move some depth
    this.back = [[-4, 5, 5.5], [5, -4, 7], [-5.5, -7, 4], [4.5, 8, 3.5], [0, 0, 11]].map(([x, y, r]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r / 2, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.07, depthWrite: false })); m.position.set(x, y, -9); m.renderOrder = -1; m.userData = { x, y }; this.scene.add(m); return m; });
    this.shades = new Map(); this.shadeGeo = new THREE.CircleGeometry(0.5, 32);
    this.things = new Map(); this.links = new Map();
    this.size = new ResizeObserver(() => this.resize());
    this.tick = this.tick.bind(this);
  }

  mount(el, look) {
    this.unmount(); this.el = el; this.look = look;
    el.prepend(this.gl.domElement, this.labels); this.relight(look); this.talking = null; this.along = 0;
    this.size.observe(el); this.resize();
    this.last = performance.now(); this.frame = requestAnimationFrame(this.tick);
  }

  unmount() {
    cancelAnimationFrame(this.frame); this.size.disconnect();
    for (const t of this.things.values()) this.drop(t);
    for (const l of this.links.values()) this.dropLink(l);
    this.things.clear(); this.links.clear(); this.shade();
    this.gl.domElement.remove(); this.labels.remove();
    this.el = null; this.cam = null;
  }

  relight(look) { this.look = look; this.back.forEach((m, i) => m.material.color.set(i % 2 ? look.accent : look.base)); }
  // Frames whatever is on stage, so a small group is filmed close and a wide one from further back
  frameFor(scene) {
    let l = 9, r = -9, b = 9, t = -9;
    for (const o of scene.objects || []) { if (Math.abs(o.at[0]) > 5.5 || Math.abs(o.at[1]) > 6) continue; const w = (o.shape === 'hero' ? o.size[1] * 0.75 : o.shape === 'number' ? o.size[1] * 2.6 : o.size[0]) / 2, h = o.size[1] / 2, y = o.shape === 'bar' ? o.at[1] + h : o.at[1]; l = Math.min(l, o.at[0] - w); r = Math.max(r, o.at[0] + w); b = Math.min(b, y - h - (o.label ? 0.35 : 0)); t = Math.max(t, y + h); }
    if (r < l) return { x: 0, y: 0, wide: 4.3, tall: 4.2 };
    return { x: (l + r) / 2, y: (b + t) / 2, wide: Math.min(4.9, Math.max(2.4, (r - l) / 2 + 0.6)), tall: Math.min(5, Math.max(2.3, (t - b) / 2 + 0.2)) };
  }

  drop(t) { this.scene.remove(t.mesh); t.form.dispose(); t.label.remove(); }
  dropLink(l) { this.scene.remove(l.group); l.material.dispose(); }
  resize() {
    if (!this.el) return;
    this.w = this.el.clientWidth; this.h = this.el.clientHeight;
    this.gl.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / this.h; this.camera.updateProjectionMatrix();
  }
  color(name) { return new THREE.Color(FIXED[name] || (name === 'accent' ? this.look.accent : this.look.base)); }

  show(scene, opening = false) {
    const seen = new Set();
    for (const o of scene.objects || []) {
      seen.add(o.id);
      const to = { at: o.at, size: o.size, color: this.color(o.color), alpha: o.color === 'dim' ? 0.28 : 1 };
      let t = this.things.get(o.id);
      if (t && t.shape !== o.shape) { this.scene.remove(t.mesh); t.form.dispose(); t.form = make(o.shape); t.mesh = t.form.root; t.shape = o.shape; this.scene.add(t.mesh); }
      if (!t) {
        const form = make(o.shape), mesh = form.root;
        const label = document.createElement('span');
        this.scene.add(mesh); this.labels.append(label);
        t = { form, mesh, label, shape: o.shape, now: { at: [...o.at], size: o.size.map(v => v * 0.5), color: to.color.clone(), alpha: 0, value: o.value ?? 0 } };
        this.things.set(o.id, t);
      }
      t.form.data(o); t.o = o; to.value = o.value ?? 0;
      if (o.shape !== 'number') t.label.textContent = o.label ?? '';
      t.from = { at: [...t.now.at], size: [...t.now.size], color: t.now.color.clone(), alpha: t.now.alpha, value: t.now.value };
      t.to = to; t.t = 0; t.gone = false;
    }
    for (const [id, t] of this.things) if (!seen.has(id)) {
      t.from = { at: [...t.now.at], size: [...t.now.size], color: t.now.color.clone(), alpha: t.now.alpha, value: t.now.value };
      t.to = { ...t.from, alpha: 0 }; t.t = 0; t.gone = true;
    }
    const wired = new Set();
    for (const l of scene.links || []) {
      const key = l.from + '>' + l.to; wired.add(key);
      let k = this.links.get(key);
      if (!k) {
        const group = new THREE.Group(), material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
        const line = new THREE.Mesh(linkGeo, material);
        const packets = [0, 1, 2].map(() => new THREE.Mesh(packetGeo, material));
        group.add(line, ...packets); this.scene.add(group);
        k = { group, line, packets, material, from: l.from, to: l.to, phase: 0 };
        this.links.set(key, k);
      }
      k.flow = !!l.flow && l.state !== 'dead'; k.speed = l.state === 'slow' ? 0.12 : 0.5; k.gone = false;
      k.goal = l.state === 'dead' ? 0.35 : 0.9;
      material_color(k.material, l.state === 'dead' ? FIXED.bad : this.look.ink);
    }
    for (const [key, k] of this.links) if (!wired.has(key)) { k.gone = true; k.goal = 0; }
    const f = this.frameFor(scene), own = scene.cam || {}, c = { ...f, zoom: own.zoom ?? 1, tilt: own.tilt ?? 0 };
    if (own.x !== undefined || own.y !== undefined) Object.assign(c, { x: own.x ?? 0, y: own.y ?? 0, wide: 4.3, tall: 4.2 });
    this.count = (this.count || 0) + 1; this.side = this.count % 2 ? 1 : -1; this.kick = 1; this.along = 0;
    if (opening && !still) { // open on a face, or tight on the subject, then pull back
      const h = (scene.objects || []).find(o => o.shape === 'hero');
      this.cam = h ? { x: h.at[0], y: h.at[1] + h.size[1] * 0.16, wide: h.size[1] * 0.3, tall: h.size[1] * 0.3, zoom: 1, tilt: 0 } : { ...c, zoom: c.zoom * 1.9 };
    }
    this.camFrom = this.cam ? { ...this.cam } : { ...c }; this.cam ||= { ...c }; this.camTo = this.wideShot = c; this.camT = 0; this.camLen = opening ? 1.1 : 0.7;
    this.jolt = (scene.objects || []).some(o => o.mood === 'shock') || (scene.links || []).some(l => l.state === 'dead') ? 1 : 0;
  }

  // Cuts to a character's face, or back to the whole scene
  focus(who) {
    const t = who && [...this.things.values()].find(t => t.shape === 'hero' && t.o.who === who && !t.gone);
    const h = t && t.to; if (who && !h) return;
    const c = h ? { x: h.at[0], y: h.at[1] + h.size[1] * 0.04, wide: h.size[1] * 0.5, tall: h.size[1] * 0.56, zoom: 1, tilt: 0 } : this.wideShot; if (!c) return;
    this.camFrom = { ...this.cam }; this.camTo = c; this.camT = 0; this.camLen = still ? 0.001 : 0.28; this.side = -(this.side || 1);
  }

  // A soft shadow under each character keeps them on the ground
  shade() {
    for (const [id, t] of this.things) if (t.shape === 'hero') {
      let m = this.shades.get(id);
      if (!m) { m = new THREE.Mesh(this.shadeGeo, new THREE.MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false })); this.shades.set(id, m); this.scene.add(m); }
      const s = t.now.size[1]; m.position.set(t.now.at[0], t.now.at[1] - s * 0.47, t.now.at[2] - 0.25); m.scale.set(s * 0.5, s * 0.075, 1); m.material.opacity = 0.2 * t.now.alpha;
    }
    for (const [id, m] of this.shades) if (!this.things.has(id)) { this.scene.remove(m); m.material.dispose(); this.shades.delete(id); }
  }

  tick(ms) {
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min((ms - this.last) / 1000, 0.05); this.last = ms;
    this.step(dt, ms / 1000);
  }

  step(dt, time) {
    if (!this.cam) return;
    for (const [id, t] of this.things) {
      t.t = Math.min(1, t.t + dt / MOVE); const e = ease(t.t), p0 = spring(t.t), n = t.now;
      for (let i = 0; i < 3; i++) { n.at[i] = mix(t.from.at[i], t.to.at[i], e); n.size[i] = Math.max(0.001, mix(t.from.size[i], t.to.size[i], t.gone ? e : p0)); }
      n.color.copy(t.from.color).lerp(t.to.color, e); n.alpha = mix(t.from.alpha, t.to.alpha, e); n.value = mix(t.from.value, t.to.value, e);
      t.mesh.position.set(...n.at); if (t.form.uniform) t.mesh.scale.setScalar(n.size[1]); else t.mesh.scale.set(...n.size);
      t.form.paint(n.color, n.alpha); t.form.live(time, !!this.talking && t.o.who === this.talking);
      if (t.gone && t.t === 1) { this.drop(t); this.things.delete(id); }
    }
    this.camT = Math.min(1, this.camT + dt / (still ? 0.001 : this.camLen || 0.7)); const e = 1 - (1 - this.camT) ** 3;
    for (const k of ['x', 'y', 'wide', 'tall', 'zoom', 'tilt']) this.cam[k] = mix(this.camFrom[k], this.camTo[k], e);
    // Fit 8.6 units across and 8.4 up, leaving room for the words above and below
    const half = Math.tan(THREE.MathUtils.degToRad(17.5));
    const push = still ? 1 : 1 + 0.07 * Math.min(1, this.along || 0); // always creeping in
    const d = Math.max(this.cam.wide / (half * this.camera.aspect), this.cam.tall / (half * 0.56)) / this.cam.zoom / push;
    const tilt = THREE.MathUtils.degToRad(this.cam.tilt), sway = still ? 0 : (this.side || 1) * (0.1 - 0.16 * Math.min(1, this.along || 0)) + Math.sin(time * 0.6) * 0.02;
    this.jolt = Math.max(0, (this.jolt || 0) - dt * 2.6); const jx = still ? 0 : Math.sin(time * 71) * 0.09 * this.jolt, jy = still ? 0 : Math.cos(time * 83) * 0.09 * this.jolt;
    const look = this.cam.y - d * half * 0.1; // the subject sits a little above the middle, over the captions
    this.camera.position.set(this.cam.x + Math.sin(sway) * d + jx, look + Math.sin(tilt) * d + jy, Math.cos(tilt) * d);
    this.camera.lookAt(this.cam.x + jx, look + jy, 0);
    this.back.forEach((m, i) => m.position.set(m.userData.x + Math.sin(time * 0.22 + i * 2) * 1.1, m.userData.y + Math.cos(time * 0.18 + i) * 1.1, -9));
    this.shade(); this.camera.updateMatrixWorld();

    const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
    for (const [key, k] of this.links) {
      const a = this.things.get(k.from)?.mesh, b = this.things.get(k.to)?.mesh;
      k.material.opacity += ((k.goal ?? 0) - k.material.opacity) * Math.min(1, dt * 6);
      if (!a || !b || (k.gone && k.material.opacity < 0.02)) { this.dropLink(k); this.links.delete(key); continue; }
      v.subVectors(b.position, a.position); const len = v.length() || 0.001;
      k.line.position.copy(a.position).addScaledVector(v, 0.5); k.line.scale.set(1, len, 1);
      k.line.quaternion.setFromUnitVectors(up, v.clone().normalize());
      k.phase = (k.phase + dt * k.speed) % 1;
      k.packets.forEach((p, i) => { p.visible = k.flow; p.position.copy(a.position).addScaledVector(v, (k.phase + i / 3) % 1); p.position.z += 0.12; });
    }
    this.gl.render(this.scene, this.camera);

    const pxPerUnit = this.h / (2 * half * d);
    for (const t of this.things.values()) {
      if (t.shape === 'number') { // counts up or down to its new value
        const dec = Number.isInteger(t.to.value) ? 0 : 1, px = t.now.size[1] * pxPerUnit;
        t.label.textContent = (t.o.prefix || '') + t.now.value.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (t.o.suffix || '');
        v.set(...t.now.at).project(this.camera);
        Object.assign(t.label.style, { fontSize: Math.min(px, this.w * 0.92 / (t.label.textContent.length * 0.6)) + 'px', fontWeight: 900, opacity: t.now.alpha,
          color: t.o.color === 'base' ? this.look.ink : '#' + t.now.color.getHexString(), transform: `translate(${(v.x + 1) / 2 * this.w}px,${(1 - v.y) / 2 * this.h}px) translate(-50%,-50%)` });
        continue;
      }
      if (!t.label.textContent) { t.label.style.opacity = 0; continue; }
      v.set(t.now.at[0], t.now.at[1], t.now.at[2] + t.now.size[2] / 2).project(this.camera);
      const wide = t.now.size[0] * pxPerUnit;
      const px = Math.max(13, Math.min(26, wide / (t.label.textContent.length * 0.62)));
      const below = ['hero', 'code', 'bill', 'phone', 'bar'].includes(t.shape);
      const outside = below || px * t.label.textContent.length * 0.56 > wide; // too small to hold its label, so it goes below
      const drop = outside ? (t.shape === 'bar' ? 0 : t.now.size[1] * pxPerUnit / 2) + px * 0.75 : 0;
      t.label.style.fontSize = px + 'px';
      t.label.style.color = outside ? this.look.ink : t.now.color.getHSL({}).l > 0.5 ? '#111' : '#fff';
      t.label.style.opacity = t.to.alpha < 1 && !t.gone ? Math.min(1, t.now.alpha * 2.4) : t.now.alpha;
      t.label.style.transform = `translate(${(v.x + 1) / 2 * this.w}px,${(1 - v.y) / 2 * this.h + drop}px) translate(-50%,-50%)`;
    }
  }
}
function material_color(m, c) { m.color.set(c); }
