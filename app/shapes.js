import * as THREE from 'three';

// Every shape returns { root, uniform, paint(color, alpha), data(object), live(time, talking) }.
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, transparent: true, ...o });
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const n = new THREE.Mesh(geo, m); n.position.set(x, y, z); return n; };
const G = {
  box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(0.5, 32, 20), disk: new THREE.CylinderGeometry(0.5, 0.5, 1, 40),
  bar: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), cone: new THREE.ConeGeometry(0.5, 1, 14), dome: new THREE.SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
  body: new THREE.CapsuleGeometry(0.2, 0.16, 8, 24), arm: new THREE.CapsuleGeometry(0.05, 0.16, 6, 12), ring: new THREE.TorusGeometry(0.5, 0.09, 10, 32),
  smile: new THREE.TorusGeometry(0.075, 0.014, 8, 18, Math.PI), plane: new THREE.PlaneGeometry(1, 1)
};

function solid(geo) {
  const m = mat('#fff'), root = mesh(geo, m);
  return { root, paint(c, a) { m.color.copy(c); m.opacity = a; m.depthWrite = a > 0.9; }, data() {}, live() {}, dispose() { m.dispose(); } };
}

// ---------- flat panels with real text ----------
function panel(draw, depth = 0.08) {
  const canvas = document.createElement('canvas'), tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const side = mat('#1c1c22'), front = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const root = new THREE.Group(), back = mesh(G.box, side); root.add(back, mesh(G.plane, front, 0, 0, 0.51)); let last = '';
  return { root, paint(c, a) { side.opacity = front.opacity = a; }, live() {}, dispose() { side.dispose(); front.dispose(); tex.dispose(); },
    data(o) {
      const key = JSON.stringify([o.lines, o.hot, o.rows, o.total, o.title, o.size]); if (key === last) return; last = key;
      const w = Math.round(o.size[0] * 200), h = Math.round(o.size[1] * 200);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; tex.dispose(); }
      draw(canvas.getContext('2d'), w, h, o); tex.needsUpdate = true;
    } };
}
const fit = (g, text, max, px, font) => { do { g.font = font.replace('$', px); } while (g.measureText(text).width > max && --px > 8); return px; };
function code(g, w, h, o) {
  g.fillStyle = '#17171d'; g.fillRect(0, 0, w, h);
  const lines = o.lines, pad = w * 0.05, step = Math.min((h - pad * 2) / lines.length, 120), long = lines.reduce((a, b) => a.length > b.length ? a : b, '');
  const px = fit(g, long, w - pad * 2, step * 0.72, '600 $px ui-monospace, Menlo, Consolas, monospace'); g.textBaseline = 'middle';
  const top = (h - step * lines.length) / 2;
  lines.forEach((l, i) => {
    const hot = o.hot?.includes(i), y = top + step * (i + 0.5);
    if (hot) { g.fillStyle = '#ffd84d'; g.fillRect(0, y - step / 2, w, step); }
    g.fillStyle = hot ? '#17171d' : o.hot?.length ? '#8c8c99' : '#f1f1f6'; g.font = `600 ${px}px ui-monospace, Menlo, Consolas, monospace`; g.fillText(l, pad, y);
  });
}
function rows(g, w, h, o, ink, top) {
  const list = o.rows || [], pad = w * 0.07, step = Math.min((h - top - (o.total ? h * 0.2 : pad)) / Math.max(list.length, 1), h * 0.16);
  g.textBaseline = 'middle'; g.fillStyle = ink;
  list.forEach(([a, b], i) => { const y = top + step * (i + 0.5), px = Math.min(step * 0.5, w * 0.085);
    g.textAlign = 'left'; fit(g, a, w * (b ? 0.56 : 0.86), px, '600 $px Figtree, system-ui'); g.fillText(a, pad, y);
    if (b) { g.textAlign = 'right'; fit(g, b, w * 0.3, px, '800 $px Figtree, system-ui'); g.fillText(b, w - pad, y); } });
  g.textAlign = 'left';
}
function bill(g, w, h, o) {
  g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#17171d'; g.textBaseline = 'middle'; g.textAlign = 'left';
  fit(g, o.title || 'Bill', w * 0.86, h * 0.09, '900 $px Figtree, system-ui'); g.fillText(o.title || 'Bill', w * 0.07, h * 0.1);
  g.fillRect(w * 0.07, h * 0.18, w * 0.86, 4); rows(g, w, h, o, '#17171d', h * 0.2);
  if (o.total) { g.fillStyle = '#e0182d'; g.fillRect(0, h * 0.82, w, h * 0.18); g.fillStyle = '#fff'; fit(g, o.total, w * 0.86, h * 0.11, '900 $px Figtree, system-ui'); g.fillText(o.total, w * 0.07, h * 0.915); }
}
function phone(g, w, h, o) {
  g.fillStyle = '#1c1c22'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w * 0.05, h * 0.03, w * 0.9, h * 0.94, w * 0.09); g.fill();
  g.fillStyle = '#1c1c22'; g.beginPath(); g.roundRect(w * 0.36, h * 0.045, w * 0.28, h * 0.022, 9); g.fill(); g.textBaseline = 'middle'; g.textAlign = 'left';
  fit(g, o.title || '', w * 0.8, h * 0.06, '900 $px Figtree, system-ui'); g.fillText(o.title || '', w * 0.1, h * 0.13); rows(g, w, h, o, '#1c1c22', h * 0.19);
}

// ---------- the cast ----------
const CAST = {
  teja: { skin: '#b9744a', top: '#1b1030', hair: '#17100f' }, priya: { skin: '#c98a62', top: '#f4f1ea', hair: '#140c10' },
  interviewer: { skin: '#dcb596', top: '#33363d', hair: '#77777a' }, boardroom: { skin: '#8a5636', top: '#7b1e2b', hair: '#1d1512' },
  hood: { skin: '#e2b08c', top: '#e8842a', hair: '#4a2c1a' }, larry: { skin: '#e3b393', top: '#6b4a2b', hair: '#f3f1ec' },
  intern: { skin: '#d79c74', top: '#3f8fe0', hair: '#5b2f1c' }, rhea: { skin: '#a4683f', top: '#18181d', hair: '#e8e8f0' },
  'big-o-bhai': { skin: '#a9693f', top: '#ffe14a', hair: '#15100e' }, 'bill-shock': { skin: '#e7bea0', top: '#f5f5ef', hair: '#6a4a33' }
};
function hero() {
  const root = new THREE.Group(), all = []; let who, mood = 'flat', parts = {}, blinkAt = Math.random() * 3;
  const M = (c, o) => { const m = mat(c, o); all.push(m); return m; };
  function build(id) {
    root.clear(); all.splice(0).forEach(m => m.dispose()); who = id;
    const l = CAST[id] || CAST.intern, skin = M(l.skin), top = M(l.top), hair = M(l.hair), dark = M('#141216'), white = M('#ffffff'), gold = M('#f2b134'), red = M('#e0182d');
    const head = new THREE.Group(); head.position.y = 0.15; const add = (g, m, x, y, z, sx, sy = sx, sz = sx, to = head) => { const n = mesh(g, m, x, y, z); n.scale.set(sx, sy, sz); to.add(n); return n; };
    const body = mesh(G.body, top, 0, -0.27, 0); root.add(body, head);
    add(G.ball, skin, 0, 0, 0, 0.48, 0.5, 0.46); add(G.ball, skin, -0.24, -0.01, 0, 0.09); add(G.ball, skin, 0.24, -0.01, 0, 0.09); add(G.ball, skin, 0, -0.03, 0.235, 0.07);
    const eyes = [-1, 1].map(s => add(G.ball, dark, s * 0.09, 0.04, 0.205, 0.06, 0.08, 0.04)), brows = [-1, 1].map(s => add(G.box, l.hair === '#f3f1ec' ? white : hair, s * 0.09, 0.115, 0.215, 0.1, 0.022, 0.02));
    const arc = add(G.smile, dark, 0, -0.1, 0.215, 1), open = add(G.ball, dark, 0, -0.12, 0.205, 0.09, 0.05, 0.04);
    const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.22, -0.17, 0); p.add(mesh(G.arm, top, 0, -0.1, 0)); const hand = mesh(G.ball, skin, 0, -0.23, 0); hand.scale.setScalar(0.11); p.add(hand); root.add(p); return p; });
    const glasses = (m, solid) => { for (const s of [-1, 1]) add(solid ? G.ball : G.ring, m, s * 0.095, 0.04, 0.225, 0.15, 0.13, solid ? 0.04 : 0.15); add(G.box, m, 0, 0.05, 0.24, 0.06, 0.015, 0.015); };
    const cap = (m, s = 1) => add(G.dome, m, 0, 0.05, -0.01, 0.53 * s, 0.48 * s, 0.52 * s);
    if (id === 'teja') { cap(hair, 0.98); for (let i = 0; i < 7; i++) { const c = add(G.cone, hair, (i - 3) * 0.06, 0.27 - Math.abs(i - 3) * 0.018, 0.03, 0.12, 0.17, 0.12); c.rotation.z = -(i - 3) * 0.16; } const b = add(G.ring, M('#ffffff'), 0, 0.12, 0, 0.48, 0.48, 0.8); b.rotation.x = Math.PI / 2; }
    if (id === 'priya') { cap(hair, 1.06); for (const s of [-1, 1]) add(G.ball, hair, s * 0.2, -0.06, -0.06, 0.2, 0.42, 0.3); add(G.ball, hair, 0, -0.02, -0.12, 0.5, 0.52, 0.34); glasses(dark); const g = new THREE.Group(); g.position.set(0, -0.27, 0.05); g.add(mesh(G.ring, gold)); g.children[0].scale.setScalar(0.17); const h = mesh(G.disk, dark, 0, -0.14, 0); h.scale.set(0.03, 0.12, 0.03); g.add(h); arms[1].add(g); }
    if (id === 'interviewer') { for (const s of [-1, 1]) add(G.ball, hair, s * 0.21, 0.02, -0.07, 0.12, 0.22, 0.25); for (const s of [-1, 1]) { const f = add(G.ring, dark, s * 0.095, 0.04, 0.225, 0.14, 0.09, 0.15); } add(G.cone, white, 0, -0.17, 0.17, 0.14, 0.1, 0.05, root).rotation.z = Math.PI; add(G.box, red, 0, -0.27, 0.2, 0.045, 0.17, 0.02, root); }
    if (id === 'boardroom') { cap(hair, 1.0); const base = add(G.disk, gold, 0, 0.27, 0, 0.3, 0.07, 0.3); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(G.cone, gold, Math.cos(a) * 0.12, 0.35, Math.sin(a) * 0.12, 0.09, 0.13, 0.09); } add(G.disk, gold, 0, -0.42, 0, 0.6, 0.07, 0.6, root); }
    if (id === 'hood') { cap(M('#ffd84d'), 1.1); add(G.disk, M('#ffd84d'), 0, 0.075, 0.03, 0.66, 0.025, 0.66); const lamp = add(G.disk, white, 0, 0.19, 0.24, 0.13, 0.05, 0.13); lamp.rotation.x = Math.PI / 2; white.emissive = new THREE.Color('#fff6c0'); white.emissiveIntensity = 0.7; }
    if (id === 'larry') { add(G.ball, hair, 0, -0.17, 0.09, 0.4, 0.3, 0.3); add(G.disk, M('#4d3a28'), 0, 0.18, 0.02, 0.54, 0.09, 0.56); add(G.dome, M('#4d3a28'), 0, 0.19, 0, 0.5, 0.2, 0.5); add(G.disk, M('#3b2c1e'), 0, 0.14, 0.2, 0.34, 0.03, 0.26); arc.position.set(0, -0.1, 0.25); open.position.set(0, -0.12, 0.235); }
    if (id === 'intern') { cap(hair, 1.05); add(G.ball, hair, 0.05, 0.24, 0.12, 0.3, 0.13, 0.2); eyes.forEach(e => { e.userData.big = 1.35; }); const c = add(G.ring, red, 0, -0.16, 0.06, 0.2, 0.26, 0.2, root); c.rotation.x = 0.5; add(G.box, white, 0, -0.33, 0.2, 0.12, 0.09, 0.02, root); }
    if (id === 'rhea') { add(G.ball, top, 0, 0.02, -0.06, 0.6, 0.62, 0.5); const r = add(G.ring, top, 0, 0, 0.1, 0.52, 0.54, 0.9); add(G.ball, hair, -0.09, 0.19, 0.14, 0.28, 0.12, 0.16); }
    if (id === 'big-o-bhai') { cap(hair, 1.04); add(G.ball, hair, 0, 0.25, 0.08, 0.34, 0.16, 0.26); glasses(dark, true); add(G.ball, hair, 0, -0.07, 0.235, 0.17, 0.035, 0.03); const mic = new THREE.Group(); mic.position.set(0, -0.26, 0.04); const s = mesh(G.disk, dark, 0, 0, 0); s.scale.set(0.045, 0.16, 0.045); const b = mesh(G.ball, M('#c9ccd6'), 0, -0.1, 0); b.scale.setScalar(0.1); mic.add(s, b); arms[1].add(mic); }
    if (id === 'bill-shock') { cap(hair, 0.98); const v = add(G.disk, M('#1fae6b'), 0, 0.12, 0.14, 0.56, 0.025, 0.42); v.rotation.x = 0.15; const b = add(G.ring, M('#137a49'), 0, 0.12, 0, 0.47, 0.47, 0.6); b.rotation.x = Math.PI / 2; add(G.ball, hair, -0.05, -0.075, 0.23, 0.13, 0.05, 0.04); add(G.ball, hair, 0.05, -0.075, 0.23, 0.13, 0.05, 0.04); }
    parts = { head, eyes, brows, arc, open, arms, body };
  }
  return { root, uniform: true, dispose() { all.forEach(m => m.dispose()); },
    data(o) { if (o.who !== who) build(o.who); mood = o.mood || 'flat'; this.who = o.who; },
    paint(c, a) { all.forEach(m => { m.opacity = a; m.depthWrite = a > 0.5; }); },
    live(time, talking) {
      const { head, eyes, brows, arc, open, arms, body } = parts; if (!head) return;
      const t = time + blinkAt, blink = t % 3.7 < 0.12, shock = mood === 'shock';
      eyes.forEach(e => { const b = e.userData.big || 1; e.scale.set(0.06 * b, blink ? 0.01 : (shock ? 0.1 : 0.08) * b, 0.04); });
      brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = { sad: -s * 0.35, smug: i ? 0.25 : 0.1, shock: 0, happy: -s * 0.1, angry: s * 0.4 }[mood] ?? 0; b.position.y = 0.115 + (shock ? 0.05 : mood === 'smug' && i ? 0.035 : 0); });
      const flap = talking ? Math.abs(Math.sin(time * 11) * Math.sin(time * 4.3 + 1)) : 0;
      open.visible = talking || shock; arc.visible = !open.visible; open.scale.set(shock && !talking ? 0.08 : 0.1, shock && !talking ? 0.1 : 0.02 + flap * 0.09, 0.04);
      const up = mood === 'happy' || mood === 'smug', down = mood === 'sad' || mood === 'angry'; arc.rotation.z = up ? Math.PI : 0; arc.scale.set(1, up || down ? 0.8 : 0.08, 1); arc.position.y = up ? -0.09 : -0.12;
      head.rotation.set(talking ? Math.sin(time * 5) * 0.05 : 0, Math.sin(t * 0.7) * 0.12, talking ? Math.sin(time * 3.1) * 0.06 : 0); head.position.y = 0.15 + Math.sin(t * 2) * 0.006;
      arms.forEach((a, i) => { const s = i ? 1 : -1, lift = shock ? 2.3 : talking ? 0.55 + Math.sin(time * 4 + i * 2) * 0.3 : 0.18; a.rotation.z = s * lift; });
    } };
}

export function make(shape) {
  if (shape === 'hero') return hero();
  if (shape === 'code') return panel(code); if (shape === 'bill') return panel(bill); if (shape === 'phone') return panel(phone);
  if (shape === 'number') return { root: new THREE.Group(), paint() {}, data() {}, live() {}, dispose() {} };
  return solid(G[shape === 'slab' ? 'box' : shape]);
}
