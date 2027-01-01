// A Delhi market on a January evening, behind a fogged-up window. Wipe it.
import * as THREE from 'three';
import { makeSky, makeWater, Parts, us, glow, lean, rng, TAU, heartShape } from '../kit.js';

export function delhiScene(ctx) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 900), r = rng(17), haze = '#e59a98';
  scene.fog = new THREE.Fog(haze, 20, 120); const sun = [-0.34, 0.14, -1];
  const sky = makeSky({ top: '#44549c', mid: '#c07aa6', low: '#ffb08c', sunCol: '#ffd3a0', sun, sunSize: 0.055, glow: 0.8, cloud: 0.35, cloudCol: '#ffd0c4' }); scene.add(sky);
  scene.add(new THREE.HemisphereLight('#d9c8ff', '#7a5560', 1.9)); const key = new THREE.DirectionalLight('#ffd2a0', 2.3); key.position.set(-9, 8, 7); scene.add(key);
  const road = makeWater(7.4, 170, { deep: '#4a4560', haze, far: 100, glitter: '#ffd9a8', sun, wave: 0.16, mirror: 0.8 }, ctx.res); road.position.set(0, 0, -58); scene.add(road);
  const P = new Parts(); for (const s of [-1, 1]) { P.box(9, 0.24, 180, '#b98a86', [s * 8.3, 0.02, -60]); P.box(0.3, 0.3, 180, '#ecc9b8', [s * 3.8, 0.04, -60]); }

  // India Gate
  const G = new Parts(), st = '#e9b27c', s2 = '#d99a66', s3 = '#f6cb98'; {
    const s = new THREE.Shape(); s.moveTo(-5.1, 0); s.lineTo(5.1, 0); s.lineTo(5.1, 12); s.lineTo(-5.1, 12); s.closePath(); const h = new THREE.Path(); h.moveTo(-2.15, 0.01); h.lineTo(-2.15, 6.6); h.absarc(0, 6.6, 2.15, Math.PI, 0, true); h.lineTo(2.15, 0.01); h.closePath(); s.holes.push(h);
    G.add(new THREE.ExtrudeGeometry(s, { depth: 4.4, bevelEnabled: false, curveSegments: 28 }), st, { at: [0, 0, -2.2] });
    const ring = new THREE.Shape(); ring.absarc(0, 0, 2.5, 0, Math.PI); ring.absarc(0, 0, 2.15, Math.PI, 0, true); G.add(new THREE.ExtrudeGeometry(ring, { depth: 4.7, bevelEnabled: false, curveSegments: 28 }), s3, { at: [0, 6.6, -2.35] });
    for (const x of [-3.62, 3.62]) { G.box(3.3, 1.1, 4.8, s2, [x, 0.55, 0]); G.box(3.15, 0.22, 4.66, s3, [x, 1.2, 0]); G.box(3.15, 0.3, 4.66, s3, [x, 6.6, 0]); for (const z of [-2.24, 2.24]) { G.box(1.7, 3.9, 0.06, s2, [x, 3.9, z]); G.add(new THREE.TorusGeometry(0.46, 0.08, 8, 24), s3, { at: [x, 8.3, z] }); } }
    for (const x of [-5.12, 5.12]) { G.box(0.05, 4.4, 1.7, '#8a5148', [x, 3.4, 0]); G.add(new THREE.CylinderGeometry(0.85, 0.85, 0.05, 24), '#8a5148', { at: [x, 5.6, 0], rot: [0, 0, Math.PI / 2] }); }
    G.box(11, 0.34, 5.3, s3, [0, 9.55, 0]); G.box(10.7, 0.24, 5, s2, [0, 9.27, 0]); G.box(11.1, 0.36, 5.4, s3, [0, 12.1, 0]); G.box(8.2, 0.75, 4.4, st, [0, 12.6, 0]); G.box(6.4, 0.75, 3.7, s2, [0, 13.3, 0]); G.box(4.5, 0.6, 3, st, [0, 13.9, 0]); G.add(new THREE.CylinderGeometry(1.5, 1.05, 0.55, 28), s3, { at: [0, 14.4, 0] });
    G.box(14, 0.22, 8, s2, [0, 0.11, 0]); G.box(12.6, 0.24, 6.8, s3, [0, 0.3, 0]);
  }
  const gate = G.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); gate.position.set(0, 0, -74); gate.scale.setScalar(1.25); scene.add(gate);
  { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.font = '600 84px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '26px'; x.fillStyle = '#7d4038'; x.fillText('INDIA', 268, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.12), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(0, 10.85, 2.24); gate.add(m); }
  const inner = glow('#ffb054', 9, 0.5); inner.position.set(0, 4, -75); scene.add(inner); for (const x of [-3.6, 3.6]) { const g = glow('#ffb054', 6, 0.38); g.position.set(x * 1.3, 1.5, -70); scene.add(g); }

  // The market lane
  const L0 = [];
  const M = new Parts(), cols = ['#f0367a', '#ffb400', '#1c86c9', '#1f9d6b', '#e8502e', '#8c3bd1', '#fff0dc', '#d01f4c'], pick = () => cols[Math.floor(r() * cols.length)];
  const names = ['Kurtas', 'Juttis', 'Jhumkas', 'Chaat', 'Chai', 'Dupattas', 'Bangles', 'Books', 'Shawls', 'Momos'];
  const sign = (text, bg, x, y, z, s) => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, 512, 128); q.strokeStyle = '#fff4e0'; q.lineWidth = 6; q.strokeRect(10, 10, 492, 108); q.fillStyle = '#fff4e0'; q.font = '84px "Berkshire Swash"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 256, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = -s * 1.12; scene.add(m); };
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) {
    const z = 1.2 - i * 5.2, x = s * 5.9, c1 = cols[(i * 3 + (s > 0 ? 1 : 0)) % 8], c2 = c1 === '#fff0dc' ? '#d01f4c' : '#fff0dc';
    for (const a of [-2.15, 2.15]) { M.box(0.09, 2.9, 0.09, '#5a3540', [s * 4.55, 1.5, z + a]); }
    for (let k = 0; k < 8; k++) { const zz = z - 2.1 + k * 0.6, col = k % 2 ? c1 : c2; M.box(3.1, 0.05, 0.6, col, [s * 5.75, 3.18, zz], [0, 0, s * 0.2]); M.add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 14, 1, false, 0, Math.PI), col, { at: [s * 4.24, 2.9, zz], rot: [0, 0, -s * Math.PI / 2] }); }
    M.box(1.7, 0.9, 4, '#8d4b41', [x, 0.5, z]); M.box(1.9, 0.07, 4.2, '#c97f58', [x, 0.98, z]);
    const kind = (i + (s > 0 ? 1 : 0)) % 3;
    if (kind === 0) { for (let k = 0; k < 9; k++) { const c = pick(), zz = z - 1.8 + k * 0.45; M.add(new THREE.CapsuleGeometry(0.13, 0.95, 4, 8), c, { at: [s * 4.95, 2.05, zz], scale: [0.45, 1, 1.25] }); M.box(0.06, 0.1, 0.62, c, [s * 4.95, 2.52, zz]); } for (let k = 0; k < 16; k++) M.box(0.5, 0.09, 0.62, pick(), [s * (5.35 + (k % 2) * 0.62), 1.06 + Math.floor(k / 8) * 0.1, z - 1.6 + (k % 8) * 0.46]); }
    if (kind === 1) for (let k = 0; k < 44; k++) M.add(new THREE.SphereGeometry(0.13 + r() * 0.05, 8, 6), cols[(Math.floor(k / 11) * 2 + i) % 8], { at: [s * (5.25 + r() * 1), 1.12 + r() * 0.2, z - 1.8 + Math.floor(k / 11) * 1.05 + r() * 0.85] });
    if (kind === 2) for (let k = 0; k < 20; k++) { const a = [s * (5.2 + (k % 3) * 0.42), 1.22, z - 1.8 + Math.floor(k / 3) * 0.58]; M.add(k % 2 ? new THREE.CylinderGeometry(0.15, 0.1, 0.42, 10) : new THREE.ConeGeometry(0.19, 0.5, 12), k % 3 ? '#ffb83d' : pick(), { at: a }); }
    const h = 6.5 + r() * 3.4, w = ['#d9907f', '#c9788a', '#e3a982', '#b87597'][i % 4]; M.box(5, h, 5.1, w, [s * 10.1, h / 2, z]); M.box(5.4, 0.25, 5.2, '#f6d2bc', [s * 10, h, z]); M.box(5.3, 0.16, 5.2, '#f6d2bc', [s * 9.95, 4.25, z]);
    for (let y = 5; y < h - 1; y += 1.9) for (const a of [-1.5, 0, 1.5]) { M.box(0.12, 1.25, 0.86, '#6a3a4d', [s * 7.57, y + 0.3, z + a]); L0.push([s * 7.5, y + 0.3, z + a, r() > 0.35]); }
    if (i < 7) sign(names[(i * 2 + (s > 0 ? 1 : 0)) % 10], ['#8c1f52', '#175a86', '#b5411f', '#1d6a4c'][(i + (s > 0 ? 2 : 0)) % 4], s * 4.5, 3.75, z + 0.2, s);
    const gl = glow('#ffb35a', 3.4, 0.5); gl.position.set(s * 5.1, 2.45, z); scene.add(gl); const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe6ae' })); b.position.copy(gl.position); scene.add(b);
  }
  scene.add(M.mesh()); scene.add(P.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
  const win = new Parts(); for (const [x, y, z, on] of L0) win.box(0.08, 1.05, 0.66, on ? '#ffcf86' : '#4a3560', [x, y, z]); scene.add(win.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
  for (const z of [-3, -19, -35]) { const l = new THREE.PointLight('#ffae5c', 46, 17); l.position.set(0, 4.2, z); scene.add(l); }
  // strings of bulbs, criss-crossing overhead
  { const pts = [], wire = []; for (let i = 0; i < 13; i++) { const z = 1 - i * 4.2, A = new THREE.Vector3(-4.7, 5.1, z), B2 = new THREE.Vector3(4.7, 5.1, z - 2.6 * (i % 2 ? 1 : -1)); let p = null; for (let k = 0; k <= 16; k++) { const q = A.clone().lerp(B2, k / 16); q.y -= Math.sin((k / 16) * Math.PI) * 0.75; if (p) wire.push(p, q); pts.push([q.x, q.y - 0.1, q.z]); p = q; } } const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial(), pts.length), o = new THREE.Object3D(); pts.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(['#ffd98a', '#ffe9bd', '#ff9db9'][i % 3])); }); im.frustumCulled = false; scene.add(im); scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: '#5a3a50' }))); }
  const we = us({ apart: 0.44 }); we.position.set(0.9, 0.02, -1.6); we.rotation.y = Math.PI; we.scale.setScalar(1.15); scene.add(we);
  const bags = new Parts(); [['#ffb400', -0.5, 0.52], ['#1f9d6b', -0.62, 0.47], ['#fff0dc', -0.1, 0.5], ['#e8502e', 0.52, 0.5]].forEach(([c, x, y], i) => { bags.box(0.24, 0.32, 0.16, c, [x, y, i % 2 ? 0.06 : -0.04]); bags.add(new THREE.TorusGeometry(0.07, 0.012, 5, 12, Math.PI), '#4a2a38', { at: [x, y + 0.16, i % 2 ? 0.06 : -0.04] }); }); we.add(bags.mesh());
  const gd = glow('#ffd3b0', 0.1, 0); scene.add(gd);

  // Pigeons
  const birds = []; for (let i = 0; i < 16; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0.16, 0, 0, 0, 0.1, 0, 0, -0.1, 0.5, 0.16, 0, 0, 0, -0.1, 0, 0, 0.1], 3)); const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#5a4258', side: THREE.DoubleSide })); b.userData = { p: r() * 9, R: 6 + r() * 5, h: 13 + r() * 7, s: 0.3 + r() * 0.16 }; scene.add(b); birds.push(b); }

  // The glass
  const W = 768; const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); let HH = 432, tex = null, wiped = false, prev = null, fade = 1; const drips = [];
  const stroke = (a, b, w, s = 1) => { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (w * 0.22))); x.globalCompositeOperation = 'source-over'; for (let i = 0; i <= n; i++) { const px = a.x + ((b.x - a.x) * i) / n, py = a.y + ((b.y - a.y) * i) / n, g = x.createRadialGradient(px, py, w * 0.55, px, py, w); g.addColorStop(0, `rgba(0,0,0,${s})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, w, 0, TAU); x.fill(); } tex.needsUpdate = true; };
  const reset = () => {
    HH = Math.round(W * innerHeight / innerWidth); cv.width = W; cv.height = HH; x.fillStyle = '#fff'; x.fillRect(0, 0, W, HH); tex?.dispose(); tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.colorSpace = THREE.NoColorSpace;
    // someone got here first
    const tall = innerHeight > innerWidth, s = Math.min(W * (tall ? 0.13 : 0.062), HH * 0.15), cx = W * (tall ? 0.5 : 0.64), cy = HH * 0.3, pts = heartShape(1).getPoints(24), w = s * 0.13; for (let i = 1; i < pts.length; i++) stroke({ x: cx + pts[i - 1].x * s, y: cy - pts[i - 1].y * s }, { x: cx + pts[i].x * s, y: cy - pts[i].y * s }, w, 0.8);
    const L = (ps, ox) => { for (let i = 1; i < ps.length; i++) stroke({ x: cx + (ox + ps[i - 1][0]) * s, y: cy + ps[i - 1][1] * s }, { x: cx + (ox + ps[i][0]) * s, y: cy + ps[i][1] * s }, w, 0.8); };
    L([[-0.3, -0.6], [-0.3, 0.6]], -1.95); L([[0.3, -0.6], [0.3, 0.6]], -1.95); L([[-0.3, 0], [0.3, 0]], -1.95); L([[-0.3, 0.6], [-0.3, -0.6], [0.1, -0.6], [0.34, -0.3], [0.1, 0], [-0.3, 0]], 1.95); wiped = false; prev = null; drips.length = 0; fade = 1;
  };
  const measure = () => { const d = x.getImageData(0, 0, W, HH).data; let n = 0, c = 0; for (let i = 0; i < d.length; i += 4 * 37) { n++; if (d[i] < 110) c++; } return c / n; };
  let lastM = 0; reset();
  const api = {
    scene, camera, floor: 0.04, floorShade: 0.3, fov: 44, hfov: 30, shift: [0, 0], shiftTall: [0, 0.03], bloom: [0.34, 0.6, 0.9], get glass() { return tex; },
    enter() { reset(); }, resize() { if (Math.abs(HH - Math.round(W * innerHeight / innerWidth)) > 40) reset(); },
    pointer(type, e) {
      ctx.canvas.style.cursor = 'grab'; const q = { x: e.x / innerWidth * W, y: e.y / innerHeight * HH }, w = innerWidth < 700 ? W * 0.095 : W * 0.046;
      if (type === 'up') { prev = null; return; } if (type === 'move' && !e.down && e.touch) return;
      stroke(type === 'down' || !prev ? q : prev, q, w); if (Math.random() < 0.06) drips.push({ x: q.x + (r() - 0.5) * w, y: q.y + w * 0.6, v: 24 + r() * 40, l: 40 + r() * 130, w: 2.4 + r() * 2.4 }); prev = q;
      if (!wiped && performance.now() - lastM > 300) { lastM = performance.now(); if (measure() > 0.3) { wiped = true; ctx.progress('delhi', 1); } }
    },
    update(dt, t, e) {
      sky.u.time.value = road.u.time.value = t; lean(camera, [-0.3, 2.5, 6.4], [-0.1, 4, -14], e, t, 0.6);
      we.position.y = 0.02 + Math.abs(Math.sin(t * 2.4)) * 0.02; we.rotation.z = Math.sin(t * 2.4) * 0.012;
      birds.forEach((b) => { const u = b.userData, a = t * u.s + u.p; b.position.set(Math.cos(a) * u.R * 1.5, u.h + Math.sin(t + u.p) * 0.6, -50 + Math.sin(a) * u.R); b.rotation.y = -a; b.scale.y = Math.sin(t * 9 + u.p) * 1.8; });
      for (let i = drips.length - 1; i >= 0; i--) { const d = drips[i], s = Math.min(d.v * dt * (0.4 + Math.random()), d.l); stroke({ x: d.x, y: d.y }, { x: d.x, y: d.y + s }, d.w, 0.75); d.y += s; d.l -= s; if (d.l <= 0) drips.splice(i, 1); }
      if (wiped && fade > 0) { fade -= dt * 0.35; x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 1.6)})`; x.fillRect(0, 0, W, HH); if (fade <= 0) { x.fillStyle = '#000'; x.fillRect(0, 0, W, HH); } tex.needsUpdate = true; }
    },
  };
  return api;
}
