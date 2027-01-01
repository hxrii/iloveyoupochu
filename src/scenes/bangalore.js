// Cubbon Park in blossom, and the red library at the end of the avenue.
import * as THREE from 'three';
import { makeSky, makeWater, Parts, us, glow, lean, rng, C, TAU, lerp, scatter, windy, NOISE, damp } from '../kit.js';

export function bangaloreScene(ctx) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 900), r = rng(21);
  const sun = [0.5, 0.06, -1]; scene.fog = new THREE.Fog('#f6a3a0', 26, 130);
  const sky = makeSky({ top: '#3c62b8', mid: '#c795c9', low: '#ffbd92', sunCol: '#ffd6a0', sun, sunSize: 0, glow: 0.8, cloud: 0.9, cloudCol: '#ffc0bd' }); scene.add(sky);
  scene.add(new THREE.HemisphereLight('#dcc4ff', '#8a5560', 2.1)); const key = new THREE.DirectionalLight('#ffd0a0', 2.4); key.position.set(8, 9, 4); scene.add(key);

  // Wet road, pavements
  const road = makeWater(15, 190, { deep: '#3a3650', haze: '#f6a3a0', far: 120, glitter: '#ffd6a0', sun, wave: 0.25, mirror: 0.72 }, ctx.res); road.position.set(2, 0, -62); road.rotation.z = 0; scene.add(road);
  const P = new Parts(), kerb = '#b9a2ad', walk = '#9a7f90', lawn = '#5f8b55';
  P.box(8, 0.3, 200, walk, [-9.6, 0.05, -60]); P.box(0.4, 0.34, 200, kerb, [-5.5, 0.06, -60]); P.box(8, 0.3, 200, walk, [13.6, 0.05, -60]); P.box(0.4, 0.34, 200, kerb, [9.5, 0.06, -60]);
  P.box(60, 0.2, 200, lawn, [-43, 0.05, -60]); P.box(60, 0.2, 200, lawn, [47, 0.05, -60]);
  for (let z = 4; z > -150; z -= 7) { P.box(0.22, 0.02, 3, '#fff1e0', [2, 0.03, z]); }
  // low garden walls and hedges
  for (const x of [-14.5, 18.5]) { P.box(0.5, 1.5, 190, '#e7c3ae', [x, 0.8, -60]); P.box(0.8, 0.18, 190, '#c98f80', [x, 1.6, -60]); for (let i = 0; i < 34; i++) P.add(new THREE.IcosahedronGeometry(1, 1), i % 2 ? '#3f7350' : '#4f8858', { at: [x + (x < 0 ? -1.5 : 1.5), 1.7, 4 - i * 4.4], scale: [1.5, 1 + r() * 0.8, 2.3] }); }
  // an old bungalow with a tiled roof
  const bung = (x, z, ry) => { const q = new Parts(), cream = '#f6dcc0', tile = '#c4553f', wood = '#73403c'; q.box(11, 4.4, 7, cream, [0, 2.2, 0]); q.add(new THREE.ConeGeometry(7.6, 3.4, 4), tile, { at: [0, 6.05, 0], rot: [0, Math.PI / 4, 0], scale: [1.14, 1, 0.8] }); q.box(7, 0.25, 3, tile, [0, 3.5, 4.6], [0.22, 0, 0]); for (const k of [-3.1, -1, 1, 3.1]) q.add(new THREE.CylinderGeometry(0.13, 0.15, 3.1, 8), '#fff4e4', { at: [k, 1.6, 5.7] }); q.box(1.4, 2.7, 0.1, wood, [0, 1.5, 3.55]); for (const k of [-3.9, -2.2, 2.2, 3.9]) { q.box(1.1, 1.7, 0.12, '#fff0c2', [k, 2.2, 3.54]); q.box(0.08, 1.7, 0.16, wood, [k, 2.2, 3.56]); q.box(1.1, 0.08, 0.16, wood, [k, 2.2, 3.56]); } const m = q.mesh(); m.position.set(x, 0, z); m.rotation.y = ry; scene.add(m); };
  bung(30, -22, -0.9);
  { // the red library
    const q = new Parts(), red = '#b9342f', dk = '#8f2426', cr = '#fff1dc', W = new Parts(); q.box(44, 8, 10, red, [0, 4, 0]); q.box(45, 0.5, 11, cr, [0, 8.1, 0]); q.box(45, 0.35, 11, cr, [0, 4.4, 0]); q.box(45, 0.8, 11, cr, [0, 0.4, 0]); for (let i = 0; i < 23; i++) q.box(1, 0.9, 0.4, red, [-22 + i * 2, 8.8, 5.2]);
    for (let i = 0; i < 14; i++) { const x = -20.8 + i * 3.2; if (Math.abs(x) < 5) continue; q.box(0.45, 8, 0.5, cr, [x - 1.6, 4, 5.1]); for (const y of [2.3, 6.1]) { W.box(1.3, 2, 0.12, '#ffdf9e', [x, y, 5.06]); W.add(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 18, 1, false, 0, Math.PI), '#ffdf9e', { at: [x, y + 1, 5.06], rot: [Math.PI / 2, Math.PI / 2, 0] }); q.add(new THREE.TorusGeometry(0.72, 0.12, 6, 18, Math.PI), cr, { at: [x, y + 1, 5.15] }); } }
    q.box(10, 12, 4, red, [0, 6, 5]); q.box(10.6, 0.5, 4.6, cr, [0, 12, 5]); q.add(new THREE.ConeGeometry(7.2, 5, 4), dk, { at: [0, 14.7, 5], rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.55] }); for (const x of [-6, 6]) { q.add(new THREE.CylinderGeometry(1.5, 1.6, 14, 8), red, { at: [x, 7, 6] }); for (const y of [4.4, 8.4, 13.8]) q.add(new THREE.CylinderGeometry(1.72, 1.72, 0.4, 8), cr, { at: [x, y, 6] }); q.add(new THREE.ConeGeometry(1.9, 4.6, 8), dk, { at: [x, 16.2, 6] }); q.add(new THREE.SphereGeometry(0.25, 8, 6), '#ffd06a', { at: [x, 18.7, 6] }); } for (const x of [-3, 0, 3]) { W.box(1.9, 3.4, 0.12, '#ffdf9e', [x, 2.4, 7.06]); W.add(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 20, 1, false, 0, Math.PI), '#ffdf9e', { at: [x, 4.1, 7.06], rot: [Math.PI / 2, Math.PI / 2, 0] }); q.add(new THREE.TorusGeometry(1.06, 0.16, 6, 20, Math.PI), cr, { at: [x, 4.1, 7.15] }); W.box(1.3, 2.4, 0.12, '#ffdf9e', [x, 8.4, 7.06]); } W.add(new THREE.CylinderGeometry(0.9, 0.9, 0.14, 24), '#fff3d0', { at: [0, 13.6, 7.3], rot: [Math.PI / 2, 0, 0] });
    for (const m of [q.mesh(), W.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))]) { m.position.set(2, 0, -66); m.scale.setScalar(1.05); scene.add(m); } const g = glow('#ffc890', 34, 0.22); g.position.set(2, 7, -56); scene.add(g); }
  scene.add(P.mesh());

  // Skyline, lights coming on
  const bm = new THREE.ShaderMaterial({ uniforms: { haze: { value: C('#eda0ae') } }, vertexShader: 'varying vec3 vW,vN; varying float id; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=normal; id=instanceMatrix[3].x; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW,vN; varying float id; uniform vec3 haze; ${NOISE} void main(){ vec2 q=vec2(vW.x+vW.z,vW.y)*vec2(.62,.5); vec2 i=floor(q),f=fract(q); float w=step(.2,f.x)*step(f.x,.8)*step(.22,f.y)*step(f.y,.78); float h=hash(i+id); vec3 c=mix(vec3(.40,.26,.46),vec3(.62,.36,.48),step(.5,vN.z)*.6+.2); c=mix(c,h>.58?vec3(1.15,.82,.5):vec3(.34,.24,.44),w); gl_FragColor=vec4(mix(c,haze,clamp((-vW.z-20.)/170.,0.,.72)),1.); }` });
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0); const sk = new THREE.InstancedMesh(box, bm, 46), o = new THREE.Object3D();
  for (let i = 0; i < 46; i++) { const side = i % 3 ? 1 : -1; o.position.set(side * (30 + r() * 62), 0, -105 - r() * 45); o.scale.set(6 + r() * 7, 10 + Math.pow(r(), 2) * 26, 6 + r() * 5); o.updateMatrix(); sk.setMatrixAt(i, o.matrix); } sk.frustumCulled = false; scene.add(sk);

  // Trees: grown once, then every tip blossoms
  const grow = (seed, size) => {
    const q = rng(seed), W = new Parts(), tips = [];
    const limb = (p, dir, len, rad, n) => {
      const e = p.clone().addScaledVector(dir, len), m = p.clone().lerp(e, 0.5).add(new THREE.Vector3((q() - 0.5) * len * 0.22, 0, (q() - 0.5) * len * 0.22));
      const c = new THREE.QuadraticBezierCurve3(p, m, e), g = new THREE.TubeGeometry(c, 5, 1, 7), a = g.attributes.position; for (let i = 0; i <= 5; i++) { const ce = c.getPointAt(i / 5), k = lerp(rad, rad * 0.66, i / 5); for (let j = 0; j < 8; j++) { const ix = i * 8 + j; a.setXYZ(ix, ce.x + (a.getX(ix) - ce.x) * k, ce.y + (a.getY(ix) - ce.y) * k, ce.z + (a.getZ(ix) - ce.z) * k); } }
      W.add(g, '#5a3b4a'); if (n <= 1) tips.push(e); if (n === 0) return; if (n <= 2) tips.push(m);
      const k = n > 3 ? 3 : 2 + (q() > 0.45 ? 1 : 0), off = q() * TAU;
      for (let i = 0; i < k; i++) { const a2 = off + (i / k) * TAU, s = 0.5 + q() * 0.32, nd = dir.clone().multiplyScalar(Math.cos(s)).add(new THREE.Vector3(Math.cos(a2) * Math.sin(s), 0.1, Math.sin(a2) * Math.sin(s))).normalize(); limb(e, nd, len * (0.72 + q() * 0.12), rad * 0.66, n - 1); }
    };
    limb(new THREE.Vector3(), new THREE.Vector3(0.1, 1, 0).normalize(), 2.9 * size, 0.33 * size, 4); return { wood: W.geo(), tips };
  };
  const blossom = new THREE.BufferGeometry(); { const v = [], c = []; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU, b = a + 1.25; v.push(0, 0, 0, Math.cos(a), 0.45, Math.sin(a), Math.cos(b), 0.45, Math.sin(b)); } blossom.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); blossom.computeVertexNormals(); }
  const PINK = ['#ff7fae', '#ff9dc0', '#f45c97', '#ffc0d6', '#ea4a88', '#ffd9e5'].map(C);
  const wood = windy(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.0003), flower = windy(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#7a1f48', emissiveIntensity: 0.45 }), 0.3);
  const heads = [];
  const tree = (x, z, seed, size, per) => {
    const T = grow(seed, size), q = rng(seed + 1), G = new THREE.Group(); G.add(new THREE.Mesh(T.wood, wood)); const n = T.tips.length * per, m = new THREE.InstancedMesh(blossom, flower, n); let i = 0;
    for (const t of T.tips) for (let k = 0; k < per; k++) { const a = q() * TAU, u = q() * 2 - 1, R = 0.78 * size * Math.cbrt(q()); o.position.set(t.x + Math.cos(a) * Math.sqrt(1 - u * u) * R, t.y + u * R * 0.72, t.z + Math.sin(a) * Math.sqrt(1 - u * u) * R); o.rotation.set(q() * 6, q() * 6, q() * 6); o.scale.setScalar((0.11 + q() * 0.1) * size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, PINK[Math.floor(Math.pow(q(), 1 + (u + 1) * 0.3) * 6)]); i++; }
    m.frustumCulled = false; G.add(m); G.position.set(x, 0.2, z); G.userData = { k: 0, c: T.tips }; scene.add(G); return G;
  };
  const big = ctx.mobile ? 60 : 110, main = tree(8.3, -6.5, 5, 1.16, big); main.position.x = 10.6;
  heads.push(main); for (const [x, z, s, k] of [[-8.6, -13, 9, 1], [11.5, -20, 14, 1.05], [-9, -27, 31, 1.08], [11.6, -35, 40, 1.05], [-9, -42, 52, 1.1], [11.8, -52, 61, 1.1], [-9.2, -60, 9, 1.1]]) heads.push(tree(x, z, s, k, Math.round(big * (z > -22 ? 0.6 : 0.32))));
  // fallen petals
  { const n = 1500, m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 5), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#7a1f48', emissiveIntensity: 0.4 }), n); for (let i = 0; i < n; i++) { const h = heads[Math.floor(Math.pow(r(), 1.7) * heads.length)], a = r() * TAU, R = Math.sqrt(r()) * 6.5, x = h.position.x + Math.cos(a) * R; o.position.set(x, x > -5.3 && x < 9.3 ? 0.04 : 0.22, h.position.z + Math.sin(a) * R); o.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.5, 0, r() * 6); o.scale.setScalar(0.7 + r() * 0.9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, PINK[i % 6]); } m.frustumCulled = false; scene.add(m); }

  // Street lamps
  const L = new Parts(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = s < 0 ? -6.3 : 10.3, z = -3 - i * 14 - (s > 0 ? 9 : 0); L.add(new THREE.CylinderGeometry(0.07, 0.1, 5, 8), '#3b2c44', { at: [x, 2.6, z] }); L.add(new THREE.TorusGeometry(0.5, 0.045, 6, 14, Math.PI), '#3b2c44', { at: [x - s * 0.5, 5.1, z] }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe5ad' })); b.position.set(x - s, 4.95, z); scene.add(b); const g = glow('#ffc06a', 2.6, 0.55); g.position.copy(b.position); scene.add(g); } scene.add(L.mesh());

  // The auto
  const auto = new THREE.Group(); {
    const A = new Parts(), gr = '#1f8a4c', ye = '#ffc61a', bk = '#2a2230'; const prism = (pts, d, c, z = 0) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); A.add(g, c, { at: [0, 0, z - d / 2] }); };
    prism([[-1.25, 0.32], [1.05, 0.32], [1.32, 0.62], [1.18, 1.05], [0.95, 1.1], [0.72, 0.62], [-0.2, 0.62], [-0.3, 1.12], [-1.3, 1.12], [-1.38, 0.7]], 1.24, gr); prism([[-1.3, 1.16], [-1.22, 1.9], [-0.95, 2.12], [0.45, 2.12], [0.72, 1.98], [0.62, 1.94], [-0.3, 1.94], [-0.42, 1.16]], 1.28, ye);
    prism([[0.98, 1.1], [1.06, 1.1], [0.72, 1.96], [0.64, 1.96]], 1.16, '#bfd6e6'); A.box(0.09, 0.9, 0.06, bk, [0.84, 1.52, 0.6], [0, 0, 0.37]); A.box(0.09, 0.9, 0.06, bk, [0.84, 1.52, -0.6], [0, 0, 0.37]); A.box(0.5, 0.12, 1.1, bk, [-0.55, 0.86, 0]); A.box(0.14, 0.6, 1.1, bk, [-0.95, 1.15, 0]);
    for (const [x, z] of [[1.0, 0], [-0.85, 0.58], [-0.85, -0.58]]) { A.add(new THREE.CylinderGeometry(0.29, 0.29, 0.17, 18), bk, { at: [x, 0.29, z], rot: [Math.PI / 2, 0, 0] }); A.add(new THREE.CylinderGeometry(0.13, 0.13, 0.19, 12), '#d9ccd2', { at: [x, 0.29, z], rot: [Math.PI / 2, 0, 0] }); }
    auto.add(A.mesh()); const h = glow('#ffe7b0', 1.5, 0.9); h.position.set(1.42, 0.86, 0); auto.add(h); const t = glow('#ff3a3a', 0.7, 0.8); t.position.set(-1.45, 0.9, 0.4); auto.add(t);
  } auto.scale.setScalar(1.2); scene.add(auto);

  // Bench, and us
  const B = new Parts(); for (const z of [-0.95, 0.95]) { B.box(0.08, 0.5, 0.5, '#3b2c44', [z, 0.25, 0]); B.box(0.08, 0.6, 0.06, '#3b2c44', [z, 0.75, -0.25], [-0.15, 0, 0]); } for (let i = 0; i < 4; i++) B.box(2.2, 0.05, 0.11, '#a3603f', [0, 0.5, -0.18 + i * 0.13]); for (let i = 0; i < 3; i++) B.box(2.2, 0.1, 0.04, '#a3603f', [0, 0.72 + i * 0.15, -0.25 - i * 0.02]);
  const bench = B.mesh(), we = us({ sit: true, apart: 0.5 }); we.position.set(0, 0.44, 0); bench.add(we); bench.position.set(10.9, 0.2, -1.6); bench.rotation.y = -0.75; bench.scale.setScalar(1.18); bench.position.set(7.1, 0.02, -3.2); scene.add(bench);
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.3, 40), new THREE.MeshLambertMaterial({ color: walk })); mat.position.set(9.4, 0, -4.6); scene.add(mat); bench.position.y = 0.15;

  // Falling petals
  const NP = ctx.mobile ? 320 : 620, pm = new THREE.InstancedMesh(new THREE.CircleGeometry(0.1, 5), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#8a2352', emissiveIntensity: 0.5 }), NP), fall = [];
  for (let i = 0; i < NP; i++) { fall.push({ x: -10 + r() * 24, y: r() * 9, z: 1 - r() * 26, p: r() * 9, s: 0.6 + r(), vx: 0, vy: 0, vz: 0, on: i < 130 }); pm.setColorAt(i, PINK[i % 6]); } pm.frustumCulled = false; scene.add(pm); let next = 130;
  const shake = (h, n) => { h.userData.k = 1; for (let i = 0; i < n; i++) { const f = fall[next]; next = next + 1 >= NP ? 130 : next + 1; const c = h.userData.c[Math.floor(r() * h.userData.c.length)]; f.on = true; f.x = h.position.x + c.x + (r() - 0.5); f.y = c.y + r() * 0.6; f.z = h.position.z + c.z + (r() - 0.5); f.vx = (r() - 0.5) * 3.4 - 0.6; f.vy = 1.4 + r() * 2; f.vz = (r() - 0.3) * 3; } };
  let count = 0, last = 0; const sp = new THREE.Sphere();
  return {
    scene, camera, floor: 0.25, floorShade: 0.3, fov: 42, hfov: 32, shift: [0, 0], shiftTall: [0, 0.03], bloom: [0.3, 0.6, 0.92],
    pointer(type, e) {
      if (type === 'up') return; const caster = ctx.stage.cast(e.ndc), ray = caster.ray; let hit = null; for (const h of heads) { sp.center.set(h.position.x, 7.2, h.position.z); sp.radius = 5.2; if (ray.intersectsSphere(sp)) { hit = h; break; } }
      ctx.canvas.style.cursor = hit ? 'pointer' : ''; if (type === 'down') { const h = hit || main; shake(h, 170); ctx.audio.pluck(count); ctx.audio.pluck(count + 2); ctx.progress('bangalore', ++count); } else if (hit && performance.now() - last > 500) { last = performance.now(); shake(hit, 5); hit.userData.k = 0.25; }
    },
    update(dt, t, e) {
      sky.u.time.value = road.u.time.value = t; lean(camera, [0.6, 2.9, 9.5], [2.6, 4.2, -8], e, t, 0.9);
      for (const h of heads) { h.userData.k *= Math.exp(-dt * 2.2); h.rotation.z = Math.sin(t * 26) * 0.02 * h.userData.k; h.rotation.x = Math.cos(t * 21) * 0.014 * h.userData.k; }
      const u = (t * 0.045) % 1; auto.position.set(4.4, 0.02, lerp(-95, 24, u)); auto.rotation.set(0, -Math.PI / 2, Math.sin(t * 17) * 0.006);
      if (road.u.rings && Math.random() < dt * 1.5) road.ring(-3 + Math.random() * 10, 4 - Math.random() * 20, 0.12);
      fall.forEach((f, i) => { if (!f.on) { o.scale.setScalar(0); } else { f.vx *= Math.exp(-dt * 1.6); f.vz *= Math.exp(-dt * 1.6); f.vy += (-0.95 - f.vy) * Math.min(1, dt * 1.7); f.x += (f.vx + Math.sin(t * 1.3 + f.p) * 0.55 - 0.25) * dt; f.y += f.vy * dt; f.z += (f.vz + Math.cos(t + f.p) * 0.35) * dt; if (f.y < 0.05) { if (i < 130) { f.y = 8 + r() * 2; f.x = -9 + r() * 24; f.z = 1 - r() * 26; } else f.on = false; } o.scale.setScalar(f.s); } o.position.set(f.x, f.y, f.z); o.rotation.set(t * 1.7 + f.p, t * 1.1 + f.p * 2, f.p); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); }); pm.instanceMatrix.needsUpdate = true;
    },
  };
}

