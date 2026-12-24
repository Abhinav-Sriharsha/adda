import * as THREE from 'three';

// Each creator films in their own world: a set behind the action, a way of moving the camera,
// and something on screen that belongs only to them. Sets move but never carry facts.
const flat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
const add = (g, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = 1) => { const n = new THREE.Mesh(geo, m); n.position.set(x, y, z); n.scale.set(sx, sy, sz); g.add(n); return n; };
const P = new THREE.PlaneGeometry(1, 1), C = new THREE.CircleGeometry(0.5, 40), R = new THREE.RingGeometry(0.44, 0.5, 48), T = new THREE.CircleGeometry(0.5, 3);
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wrap = (v, lo, hi) => { const s = hi - lo; return ((v - lo) % s + s) % s + lo; };

// Sets are drawn in a space about 12 wide and 24 tall and follow the camera
const SETS = {
  teja(g, l) { // a running track with speed lines
    const lanes = [-1, 0, 1].map(i => { const n = add(g, P, flat(l.accent, 0.1), i * 4.4, 0, 0, 0.22, 40); n.rotation.z = -0.32; return n; });
    const s = Array.from({ length: 16 }, (_, i) => { const n = add(g, P, flat(i % 3 ? l.base : l.accent, 0.13 + rand(i) * 0.2), 0, 0, 0.1, 0.07 + rand(i + 9) * 0.16, 2 + rand(i + 4) * 4); n.rotation.z = -0.32; return n; });
    return t => s.forEach((n, i) => { const y = wrap(rand(i + 2) * 30 - t * (4 + rand(i) * 6), -15, 15); n.position.set((rand(i + 30) - 0.5) * 15 + y * 0.33, y, 0.1); });
  },
  priya(g, l) { // a spotlight sweeping an evidence board
    const cone = add(g, T, flat(l.base, 0.09), 0, 4, 0, 16, 22); cone.rotation.z = Math.PI / 2;
    const pins = [[-4.4, 7], [3.8, 8.3], [4.7, 1.5], [-4.9, -3.4], [4.2, -6.4]];
    pins.forEach(([x, y], i) => { const n = add(g, P, flat(l.base, 0.13), x, y, 0, 2.2, 2.7); n.rotation.z = (rand(i) - 0.5) * 0.4; add(g, C, flat(l.accent, 0.8), x, y + 1.1, 0.1, 0.24);
      const [a, b] = pins[(i + 1) % pins.length], d = Math.hypot(a - x, b - y), s = add(g, P, flat(l.accent, 0.3), (a + x) / 2, (b + y) / 2 + 1.1, 0.05, d, 0.05); s.rotation.z = Math.atan2(b - y, a - x); });
    return t => { cone.rotation.z = Math.PI / 2 + Math.sin(t * 0.5) * 0.22; cone.position.x = Math.sin(t * 0.5) * -2; };
  },
  interviewer(g, l) { // an empty room, blinds, and a clock you cannot ignore
    for (let i = 0; i < 9; i++) add(g, P, flat(l.base, 0.12), 0, 10 - i * 1.15, 0, 13, 0.5);
    add(g, C, flat('#ffffff', 0.55), 3.7, 5.6, 0.1, 3); add(g, R, flat(l.accent, 0.5), 3.7, 5.6, 0.15, 3);
    const hand = new THREE.Group(); hand.position.set(3.7, 5.6, 0.2); g.add(hand); add(hand, P, flat(l.accent, 0.75), 0, 0.5, 0, 0.09, 1.1);
    return t => { hand.rotation.z = -Math.floor(t) * Math.PI / 30 * 5; };
  },
  boardroom(g, l) { // a checkered table running off into the distance
    const b = new THREE.Group(); b.rotation.x = -1.05; b.position.set(0, -5, 0); g.add(b);
    for (let x = -5; x <= 5; x++) for (let y = -4; y <= 9; y++) if ((x + y) % 2 === 0) add(b, P, flat(l.base, 0.12), x * 1.9, y * 1.9, 0, 1.9);
    const tokens = Array.from({ length: 6 }, (_, i) => add(g, C, flat(i % 2 ? l.accent : l.base, 0.28), (rand(i) - 0.5) * 11, 3 + rand(i + 7) * 8, 0, 0.9 + rand(i + 3)));
    return t => tokens.forEach((n, i) => { n.scale.x = n.scale.y * Math.abs(Math.cos(t * 0.7 + i)) + 0.02; });
  },
  hood(g, l) { // sinking through layers
    const rows = Array.from({ length: 11 }, (_, i) => { const r = new THREE.Group(); g.add(r); add(r, P, flat(l.base, 0.1 + (i % 3) * 0.05), 0, 0, 0, 16, 0.06); for (let k = 0; k < 7; k++) add(r, P, flat(l.base, 0.1), -6 + k * 2 + (i % 2), -0.55, 0, 1.3, 0.75); return r; });
    const beam = add(g, P, flat(l.accent, 0.08), 0, 0, 0.1, 4.5, 40);
    return t => { rows.forEach((r, i) => { r.position.y = wrap(i * 2.6 + t * 1.3, -14, 14.6); }); beam.position.x = Math.sin(t * 0.4) * 1.5; };
  },
  larry(g, l) { // sunburst wallpaper from another decade
    const w = new THREE.Group(); g.add(w); for (let i = 0; i < 14; i++) { const h = new THREE.Group(); h.rotation.z = i / 14 * Math.PI * 2; add(h, T, flat(l.base, i % 2 ? 0.2 : 0.09), 0, 9, 0, 5, 22).rotation.z = -Math.PI / 2; w.add(h); }
    const scratch = [0, 1, 2].map(i => add(g, P, flat(l.accent, 0.3), 0, 0, 0.2, 0.03, 40));
    return t => { w.rotation.z = t * 0.05; const k = Math.floor(t * 9); scratch.forEach((s, i) => { s.visible = rand(k + i * 7) > 0.7; s.position.x = (rand(k + i) - 0.5) * 12; }); };
  },
  intern(g, l) { // doodles and question marks in the margin
    const q = Array.from({ length: 9 }, (_, i) => { const n = new THREE.Group(); const m = flat(i % 2 ? l.accent : l.base, i % 2 ? 0.3 : 0.75); add(n, new THREE.RingGeometry(0.3, 0.46, 24, 1, -Math.PI / 2, Math.PI * 1.45), m, 0, 0.5); add(n, P, m, 0, 0, 0, 0.16, 0.3); add(n, C, m, 0, -0.42, 0, 0.24); g.add(n); return n; });
    return t => q.forEach((n, i) => { n.position.set((rand(i) - 0.5) * 12, wrap(rand(i + 5) * 26 + t * (0.6 + rand(i) * 0.9), -13, 13), 0); n.rotation.z = Math.sin(t * 1.3 + i) * 0.4; n.scale.setScalar(1.2 + rand(i + 8) * 1.7); });
  },
  rhea(g, l) { // falling code blocks and a tear in the picture
    const b = Array.from({ length: 34 }, (_, i) => add(g, P, flat(i % 5 ? '#000000' : l.accent, i % 5 ? 0.16 : 0.22), 0, 0, 0, 0.55, 0.55)); const tear = [0, 1].map(() => add(g, P, flat(l.accent, 0.2), 0, 0, 0.3, 16, 0.3));
    return t => { b.forEach((n, i) => { n.position.set(Math.round((rand(i) - 0.5) * 20) * 0.65, Math.round(wrap(rand(i + 3) * 28 - t * (1.5 + rand(i + 1) * 2.5), -14, 14) / 0.65) * 0.65, 0); }); const k = Math.floor(t * 12); tear.forEach((n, i) => { n.visible = rand(k + i * 31) > 0.86; n.position.y = (rand(k + i) - 0.5) * 20; n.scale.y = 0.1 + rand(k) * 0.9; }); };
  },
  'big-o-bhai'(g, l) { // a night match: stands, crowd, floodlights
    const m = [flat(l.accent, 0.5), flat('#ffffff', 0.35), flat('#7fa6ff', 0.6)], crowd = [];
    for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) crowd.push(add(g, C, m[Math.floor(rand(r * 20 + k) * 3)], -6.6 + k * 0.94 + (r % 2) * 0.45, 5.2 + r * 0.95, -r * 0.01, 0.7));
    add(g, C, flat('#1c9a55', 0.5), 0, -11, 0, 26, 17); for (const s of [-1, 1]) { const b = add(g, T, flat('#ffffff', 0.12), s * 4.5, 5, 0.2, 8, 15); b.rotation.z = Math.PI / 2 + s * 0.35; }
    return (t, e) => crowd.forEach((n, i) => { const r = Math.floor(i / 15); n.position.y = 5.2 + r * 0.95 + Math.abs(Math.sin(t * 3 + (i % 15) * 0.55)) * (0.15 + e * 0.35); });
  },
  'bill-shock'(g, l) { // a receipt that never stops printing
    const roll = add(g, P, flat('#ffffff', 0.5), 0, 0, 0, 9.2, 40); const rows = Array.from({ length: 22 }, (_, i) => { const r = new THREE.Group(); g.add(r); add(r, P, flat(l.accent, 0.13), -2.6 + rand(i) * 0.4, 0, 0.1, 2.2 + rand(i) * 1.6, 0.22); add(r, P, flat(l.accent, i % 6 ? 0.13 : 0.3), 3.3, 0, 0.1, 1 + rand(i + 2) * 0.6, 0.22); return r; });
    return t => rows.forEach((r, i) => { r.position.y = wrap(i * 1.3 + Math.floor(t * 2.5) * 0.35, -14.3, 14.3); });
  }
};

// Camera temperament: push while a scene runs, sway, hand shake, lean, cut speed, and when to cut to the face
export const CAMERA = {
  teja: { push: 0.112, sway: 0.78, hand: 0.0066, lean: 0.05, cut: 0.65, face: [0.45, 0.62] },
  priya: { push: 0.091, sway: 0.42, hand: 0.0, lean: 0, cut: 1.38, face: [0.4, 0.72] },
  interviewer: { push: 0.021, sway: 0.0, hand: 0.0, lean: 0, cut: 0.08, face: [0.5, 0.8] },
  boardroom: { push: 0.035, sway: 1.08, hand: 0.0, lean: 0, cut: 1.00, tilt: 14, face: [0.45, 0.65] },
  hood: { push: 0.21, sway: 0.18, hand: 0.0, lean: 0, cut: 1.75, drop: 5, face: [0.45, 0.6] },
  larry: { push: 0.042, sway: 0.3, hand: 0.0022, lean: 0, cut: 0.88, face: [0.35, 0.7] },
  intern: { push: 0.035, sway: 0.48, hand: 0.0303, lean: 0.03, cut: 0.65, face: [0.35, 0.7] },
  rhea: { push: 0.07, sway: 0.6, hand: 0.0055, lean: -0.04, cut: 0.65, face: [0.45, 0.65] },
  'big-o-bhai': { push: 0.098, sway: 0.96, hand: 0.011, lean: 0.03, cut: 0.65, face: [0.42, 0.62] },
  'bill-shock': { push: 0.028, sway: 0.12, hand: 0.0, lean: 0, cut: 0.65, face: [0.5, 0.78] }
};

export function makeWorld(id, look) {
  const root = new THREE.Group(), live = (SETS[id] || (() => () => {}))(root, look); root.renderOrder = -1; root.traverse(n => { n.renderOrder = -1; });
  return { root, live, dispose() { root.traverse(n => n.material?.dispose()); } };
}

// Screen furniture, as plain elements over the picture. Returns a function called every frame.
export function makeHud(id, node, info) {
  const box = document.createElement('div'); box.className = 'hud'; box.ariaHidden = 'true'; node.append(box);
  const put = (cls, text = '') => { const e = document.createElement('div'); e.className = cls; e.textContent = text; box.append(e); return e; };
  const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  if (id === 'teja') { const a = put('chip'); return t => { a.textContent = `RUN ${(t).toFixed(1)}s`; }; }
  if (id === 'priya') { put('corners'); const a = put('rec'); return t => { a.textContent = `REC ${mmss(t)}`; a.classList.toggle('blink', t % 1 > 0.5); }; }
  if (id === 'interviewer') { const a = put('timer'); return (t, total) => { a.textContent = mmss(Math.max(0, Math.ceil(total - t))); }; }
  if (id === 'boardroom') { const a = put('chip'); return (t, total, n) => { a.textContent = `Turn ${n + 1}`; }; }
  if (id === 'hood') { const a = put('depth'), b = document.createElement('i'); a.append(b); return (t, total) => { b.style.top = `${t / total * 100}%`; }; }
  if (id === 'larry') { put('frame'); put('grain'); return () => {}; }
  if (id === 'intern') { put('chip', 'day 1, still here'); return () => {}; }
  if (id === 'rhea') { put('scan'); const a = put('chip', '> connected'); return t => { a.textContent = '> watching' + '.'.repeat(Math.max(0, Math.floor(t * 2) % 4)); }; }
  if (id === 'big-o-bhai') { const a = put('board'); return (t, total, n) => { a.textContent = `LIVE   Over ${n + 1}.${Math.min(5, Math.floor(t * 2) % 6)}`; }; }
  if (id === 'bill-shock') { put('chip', 'AUDIT IN PROGRESS'); return () => {}; }
  return () => {};
}
