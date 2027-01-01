// Kayaking through the mangroves, golden hour, the channel always opening up ahead.
import * as THREE from 'three';
import { makeSky, makeWater, scatter, windy, rng, loft, Parts, us, glow, lean, TAU, lerp, clamp, damp, C, FAIR, TAN } from '../kit.js';

const LEN = 44, mid = (z) => Math.sin((z / LEN) * TAU) * 1.7 + Math.sin((z / LEN) * TAU * 2 + 1) * 0.5, slope = (z) => (mid(z + 0.1) - mid(z - 0.1)) / 0.2;

// Arching stilt roots, a few leaning trunks, and a heavy crown that reaches over the water (+x).
function mangrove(seed, leaves) {
  const r = rng(seed), P = new Parts(), bark = ['#6b4a3a', '#7d5a45', '#5a3d34'], top = [];
  const tube = (pts, a, b, c) => { const k = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(k, 7, 1, 5), p = g.attributes.position; for (let i = 0; i <= 7; i++) { const o = k.getPointAt(i / 7), w = lerp(a, b, i / 7); for (let j = 0; j < 6; j++) { const n = i * 6 + j; p.setXYZ(n, o.x + (p.getX(n) - o.x) * w, o.y + (p.getY(n) - o.y) * w, o.z + (p.getZ(n) - o.z) * w); } } P.add(g, c); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), fork = V(0, 1.5 + r() * 0.4, 0);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + r() * 0.4, R = 0.9 + r() * 1.25, y = fork.y * (0.55 + r() * 0.5), c = Math.cos(a), s = Math.sin(a); tube([V(c * 0.08, y, s * 0.08), V(c * R * 0.5, y * (0.86 + r() * 0.12), s * R * 0.5), V(c * R * 0.9, y * 0.42, s * R * 0.9), V(c * R * 1.04, -0.4, s * R * 1.04)], 0.085, 0.045, bark[i % 3]); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + r(), e = V(0.9 + Math.cos(a) * 1.5, 3.9 + r() * 1.5, Math.sin(a) * 1.7); tube([fork.clone().setY(1), V(e.x * 0.2, 2.3, e.z * 0.3), V(e.x * 0.6, 3.1 + r() * 0.5, e.z * 0.7), e], 0.15, 0.05, bark[i % 3]); top.push(e, V(e.x * 1.5 + 0.4, e.y - 0.4, e.z * 1.35)); }
  top.push(V(0.6, 5.6, 0), V(-1, 4.6, 0.3));
  // leaves, all in one go
  const pos = [], nor = [], col = [], pal = ['#2f7d4a', '#479a4c', '#7cba4a', '#256a48', '#b8cf58'].map(C), q = new THREE.Quaternion(), eu = new THREE.Euler(), v = V(), L = [[-0.5, 0, 0], [0, 0.07, 0.17], [0.5, 0, 0], [-0.5, 0, 0], [0.5, 0, 0], [0, 0.07, -0.17]];
  for (let i = 0; i < leaves; i++) { const c = top[i % top.length], a = r() * TAU, u = r() * 2 - 1, R = 1.35 * Math.cbrt(r()), k = Math.sqrt(1 - u * u), x = c.x + Math.cos(a) * k * R, y = c.y + u * R * 0.62, z = c.z + Math.sin(a) * k * R; q.setFromEuler(eu.set((r() - 0.5) * 1.6, r() * TAU, (r() - 0.5) * 1.6)); const s = 0.3 + r() * 0.22, m = pal[Math.min(4, Math.floor(r() * 3 + (u > 0.2 ? 1.6 : 0)))], sh = 0.55 + 0.45 * clamp(u * 0.5 + 0.6); for (const l of L) { v.set(...l).multiplyScalar(s).applyQuaternion(q); pos.push(x + v.x, y + v.y, z + v.z); nor.push(Math.cos(a) * k * 0.6, 0.75 + u * 0.4, Math.sin(a) * k * 0.6); col.push(m.r * sh, m.g * sh, m.b * sh); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); P.list.push(g); return P.geo();
}

export function varkalaScene(ctx) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 900), r = rng(11), haze = '#f7d48a', sun = [0.02, 0.13, -1];
  scene.fog = new THREE.Fog(haze, 12, 74);
  const sky = makeSky({ top: '#4f9fb0', mid: '#c9d9a0', low: '#ffd27e', sunCol: '#fff0b0', sun, sunSize: 0.05, glow: 1.15, cloud: 0.5, cloudCol: '#fff0c8' }); scene.add(sky);
  scene.add(new THREE.HemisphereLight('#e9f5c0', '#3c5a3c', 1.9)); const key = new THREE.DirectionalLight('#ffe09a', 2.6); key.position.set(-3, 8, -7); scene.add(key); const fill = new THREE.DirectionalLight('#ffe9c8', 1.3); fill.position.set(3, 5, 9); scene.add(fill);
  const water = makeWater(160, 240, { deep: '#12463f', haze, far: 90, glitter: '#fff0b8', sun, wave: 0.55, mirror: 0.9 }, ctx.res); water.position.z = -60; scene.add(water);

  // One stretch of mangrove, repeated as she paddles
  const mat = windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#1d3a12', emissiveIntensity: 0.35 }), 0.003), lists = [[], [], []]; let li = 0;
  const put = (side, x, z, s) => lists[li++ % 3].push([x, -0.05, z, side < 0 ? (r() - 0.5) * 0.7 : Math.PI + (r() - 0.5) * 0.7, s]);
  for (const side of [-1, 1]) { for (let i = 0; i < 12; i++) { const z = -(i + 0.5 + (r() - 0.5) * 0.4) * (LEN / 12); put(side, mid(z) + side * (5 + r() * 0.8), z, 0.92 + r() * 0.25); } for (let i = 0; i < 9; i++) { const z = -(i + 0.5) * (LEN / 9); put(side, mid(z) + side * (8.6 + r() * 1.6), z, 1.25 + r() * 0.35); } }
  const geos = [3, 8, 21].map((s) => mangrove(s, ctx.mobile ? 420 : 800)), bush = new THREE.IcosahedronGeometry(1, 1), bm = new THREE.MeshLambertMaterial({ color: '#3d7a48', flatShading: true }), egret = (() => { const P = new Parts(), w = '#fffdf4'; P.add(new THREE.SphereGeometry(0.17, 12, 8), w, { at: [0, 0.5, 0], scale: [0.75, 0.8, 1.5] }); P.add(new THREE.CapsuleGeometry(0.04, 0.3, 4, 8), w, { at: [0, 0.74, 0.22], rot: [0.25, 0, 0] }); P.add(new THREE.SphereGeometry(0.065, 10, 8), w, { at: [0, 0.95, 0.28] }); P.add(new THREE.ConeGeometry(0.022, 0.2, 6), '#ffb02e', { at: [0, 0.94, 0.42], rot: [Math.PI / 2, 0, 0] }); for (const q of [-0.05, 0.05]) P.add(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), '#2a2a2a', { at: [q, 0.2, 0] }); return P.geo(); })();
  const perch = []; for (const [z, side] of [[-9, 1], [-21, -1], [-35, 1]]) perch.push([mid(z) + side * 3.55, 0.1, z, side * -1.2, 1.25]); const logs = new Parts(); for (const p of perch) logs.add(new THREE.SphereGeometry(0.5, 10, 6), '#4d4a3a', { at: [p[0], -0.1, p[2]], scale: [1.3, 0.55, 1] }); const logm = logs.mesh(), eg = new THREE.MeshLambertMaterial({ vertexColors: true });
  const far = []; for (let i = 0; i < 22; i++) for (const s of [-1, 1]) far.push([s * (13 + r() * 2), 1.5, -(i + 0.5) * 2, r() * 6, 3 + r() * 1.8]);
  const chunks = [0, 1, 2].map(() => { const g = new THREE.Group(); lists.forEach((l, i) => g.add(scatter(geos[i], mat, l))); g.add(scatter(bush, bm, far), scatter(egret, eg, perch), new THREE.Mesh(logm.geometry, logm.material)); scene.add(g); return g; });

  // Light coming down through the leaves
  const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 } }, vertexShader: 'varying vec2 u; varying float id; void main(){ u=uv; id=modelMatrix[3].x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; varying float id; uniform float time; void main(){ float a=smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x)*smoothstep(0.,.35,u.y)*smoothstep(1.,.8,u.y); gl_FragColor=vec4(vec3(1.,.86,.5)*a*(.15+.07*sin(time*.5+id*3.)),1.); }' });
  for (const [x, z, w] of [[-3.4, -7, 1.5], [1.6, -12, 2.2], [-1.2, -18, 2.6], [3.6, -5, 1.2], [-4.2, -25, 3.2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 11), sm); m.position.set(x, 4.4, z); m.rotation.z = -0.35; scene.add(m); }

  // Us, in the kayak
  const kayak = new THREE.Group(); {
    const P = new Parts(); P.add(loft((u, v, o) => { const x = lerp(-1.75, 1.75, u), q = v * 2 - 1, w = 0.36 * Math.pow(1 - Math.pow(Math.abs(x / 1.77), 2.4), 0.7); o.set(q * w, 0.2 + Math.pow(Math.abs(x / 1.75), 3) * 0.2 - 0.3 * (1 - q * q), x); }, 30, 10), '#ffb41f'); P.add(loft((u, v, o) => { const x = lerp(-1.74, 1.74, u), q = v * 2 - 1, w = 0.375 * Math.pow(1 - Math.pow(Math.abs(x / 1.77), 2.4), 0.7); o.set(q * w, 0.2 + Math.pow(Math.abs(x / 1.75), 3) * 0.2 - 0.06 * (1 - q * q), x); }, 30, 4), '#ff7a2e');
    kayak.add(P.mesh()); for (const [side, z] of [[-1, -0.72], [1, 0.5]]) { const q = us({ sit: true, apart: 0, vest: true, one: side, skip: [-1, 1] }); q.position.set(0, 0.06, z); q.rotation.y = Math.PI; kayak.add(q); }
    kayak.pads = [-0.96, 0.26].map((z, n) => { const pad = new Parts(); pad.add(new THREE.CylinderGeometry(0.02, 0.02, 2, 8), '#2a2036', { rot: [0, 0, Math.PI / 2] }); for (const q of [-1, 1]) { pad.add(new THREE.SphereGeometry(0.13, 12, 8), '#ff3d85', { at: [q * 1.05, 0, 0], scale: [1.6, 0.25, 0.85] }); pad.add(new THREE.SphereGeometry(0.06, 10, 8), n ? TAN : FAIR, { at: [q * 0.3, 0, 0] }); } const m = pad.mesh(); m.position.set(0, 0.56, z); kayak.add(m); return m; });
    const rod = new THREE.CylinderGeometry(0.046, 0.052, 1, 10), knob = new THREE.SphereGeometry(0.054, 12, 10); kayak.arms = [-0.72, 0.5].flatMap((z, n) => { const m = new THREE.MeshLambertMaterial({ color: n ? '#2f57a8' : '#f0367a' }); return [-1, 1].map((q) => { const a = { n, q, s: new THREE.Vector3(q * 0.185, 0.6, z), h: new THREE.Vector3(), e: new THREE.Vector3(), up: new THREE.Mesh(rod, m), low: new THREE.Mesh(rod, m), el: new THREE.Mesh(knob, m) }, sh = new THREE.Mesh(knob, m); sh.position.copy(a.s); sh.scale.setScalar(1.2); kayak.add(a.up, a.low, a.el, sh); return a; }); });
    const Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), span = (m, a, b) => { d.copy(b).sub(a); m.scale.y = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); };
    kayak.reach = () => { for (const a of kayak.arms) { const p = kayak.pads[a.n]; p.updateMatrix(); a.h.set(a.q * 0.3, 0, 0).applyMatrix4(p.matrix); a.e.copy(a.s).lerp(a.h, 0.5); a.e.x += a.q * 0.1; a.e.y -= 0.09; a.e.z += 0.04; a.el.position.copy(a.e); span(a.up, a.s, a.e); span(a.low, a.e, a.h); } };
  } kayak.scale.setScalar(1.3); scene.add(kayak);
  const KZ = 3.1; let way = 0, speed = 1.5, boost = 0, off = 0.9, wantOff = 0.9, aim = 0.9, drift = 0, push = 0, yaw = null, stroke = 0, wake = 0, cx = mid(10), lx = 0;

  // White birds, flushed out of the trees by every touch
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([-0.9, 0.3, 0.1, 0, 0, 0.22, 0, 0, -0.2, 0.9, 0.3, 0.1, 0, 0, -0.2, 0, 0, 0.22], 3)); const bmt = new THREE.MeshBasicMaterial({ color: '#fffbe9', side: THREE.DoubleSide }), birds = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(bg, bmt); m.visible = false; scene.add(m); return { m, t: 99, v: new THREE.Vector3(), p: r() * 9 }; }); let bi = 0;
  const flush = (x, z, n) => { for (let i = 0; i < n; i++) { const b = birds[bi++ % 24]; b.t = -i * 0.12; b.m.position.set(x + (r() - 0.5) * 1.6, 1.2 + r() * 1.4, z + (r() - 0.5) * 2); b.v.set((x > 0 ? -1 : 1) * (0.3 + r() * 0.9), 1.1 + r() * 0.8, -3.2 - r() * 2); } };
  // Fireflies, and leaves on the water
  const flies = Array.from({ length: ctx.mobile ? 22 : 40 }, () => { const g = glow('#ffe98a', 0.26, 0.9); g.userData = { x: (r() - 0.5) * 9, y: 0.5 + r() * 3.4, z: 5 - r() * 26, p: r() * 20 }; scene.add(g); return g; });
  const leaves = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.09 + r() * 0.06, 6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: ['#e8c34a', '#8fbf4a', '#ef8a3a'][i % 3] })); m.scale.z = 0.55; m.userData = { x: (r() - 0.5) * 6, z: -r() * 50, a: r() * 6 }; scene.add(m); return m; });
  let count = 0, last = 0; const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();

  return {
    scene, camera, fov: 42, hfov: 34, shift: [0, 0], shiftTall: [0, 0.02], bloom: [0.3, 0.7, 0.9],
    pointer(type, e) {
      ctx.canvas.style.cursor = 'pointer'; const ok = ctx.stage.cast(e.ndc).ray.intersectPlane(plane, hit) && hit.distanceTo(camera.position) < 45;
      if (type === 'move' && ok && performance.now() - last > 170) { last = performance.now(); water.ring(hit.x, hit.z, 0.2); }
      if (type === 'down') { if (ok) water.ring(hit.x, hit.z, 1); const x = ok ? hit.x : e.ndc.x * 6; wantOff = clamp(x - mid((ok ? Math.max(hit.z, -14) : -6) - way), -0.9, 1.7); boost = Math.min(3, boost + 1.5); flush(x > cx ? cx + 4.2 : cx - 4.2, -5 - r() * 6, 5); ctx.audio.pluck(count); ctx.progress('varkala', ++count); }
    },
    update(dt, t, e) {
      // a tap is a wish, not a shove: it eases in, and the boat has weight
      boost *= Math.exp(-dt * 0.7); push = damp(push, boost, 2.6, dt); speed = damp(speed, 1.5 + push, 1.8, dt); way += speed * dt; water.u.time.value = sky.u.time.value = sm.uniforms.time.value = t; water.u.flow.value = way;
      const s = way % LEN; chunks.forEach((g, i) => (g.position.z = s + LEN - i * LEN));
      // the kayak keeps to the channel, wherever she points it
      aim = damp(aim, wantOff, 2, dt); drift += ((aim - off) * 2.1 - drift * 2.9) * dt; off += drift * dt; const x = mid(KZ - way) + off; kayak.position.set(x, Math.sin(t * 1.1) * 0.025, KZ); const head = Math.atan(slope(KZ - way)) - Math.atan2(drift, speed) * 0.75; yaw = yaw === null ? head : damp(yaw, head, 3.5, dt); kayak.rotation.y = yaw; stroke += dt * (1.5 + speed * 0.9); kayak.rotation.z = Math.sin(stroke) * 0.035; kayak.pads.forEach((p, i) => { const q = stroke + i * 0.25; p.rotation.z = Math.sin(q) * 0.5; p.rotation.y = Math.cos(q) * 0.45; }); kayak.reach();
      wake -= dt * (0.5 + speed * 0.6); if (wake < 0) { wake = 1; const q = Math.sin(stroke) > 0 ? -1 : 1; water.ring(x + q * 1.25, KZ - 0.5, 0.32); }
      cx = damp(cx, x * 0.8 - 0.5, 2.5, dt); lx = damp(lx, mid(-10 - way) * 0.4 + x * 0.35 - 0.4, 2, dt); lean(camera, [cx, 2.55, 9.3], [lx, 1.95, -6], e, t, 0.5);
      for (const b of birds) { b.t += dt; b.m.visible = b.t > 0 && b.t < 5; if (!b.m.visible) continue; b.m.position.addScaledVector(b.v, dt); b.m.scale.set(0.5, 0.5 * Math.sin(t * 11 + b.p) * 1.8, 0.5); b.m.rotation.y = Math.atan2(-b.v.x, -b.v.z) + Math.PI; }
      for (const g of flies) { const u = g.userData, z = ((u.z + way * 0.9 + 21) % 27 + 27) % 27 - 21; g.position.set(u.x + mid(z - way) + Math.sin(t * 0.7 + u.p) * 0.5, u.y + Math.sin(t * 0.9 + u.p * 2) * 0.3, z); g.material.opacity = Math.max(0, Math.sin(t * 1.6 + u.p)) * 0.9; }
      for (const m of leaves) { const u = m.userData, z = ((u.z + way + 42) % 50 + 50) % 50 - 42; m.position.set(u.x + mid(z - way), 0.02, z); m.rotation.y = u.a + t * 0.1; }
    },
  };
}
