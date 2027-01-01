// Golden hour in Jaipur. Forts along the hills, a lake below, and a rooftop made for kites.
import * as THREE from 'three';
import { makeSky, makeWater, ridged, NOISE, Parts, us, glow, lean, rng, C, fbm, noise, TAU, lerp, damp, silhouette } from '../kit.js';

export function jaipurScene(ctx) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 900), r = rng(4);
  const sun = new THREE.Vector3(-0.08, 0.16, -1).normalize();
  const sky = makeSky({ top: '#2f7fa8', mid: '#f0a070', low: '#ffcf7d', sunCol: '#fff0b8', sun: sun.toArray(), sunSize: 0.062, glow: 0.85, cloud: 0.55, cloudCol: '#ffb090' }); scene.add(sky);
  scene.add(new THREE.HemisphereLight('#ffc9a0', '#8a3f38', 1.7)); const key = new THREE.DirectionalLight('#ffce85', 3); key.position.set(-10, 6, -4); scene.add(key);
  scene.fog = new THREE.Fog('#ffb878', 40, 210);

  // The Aravallis, and the lake under the fort
  const lake = makeWater(300, 62, { deep: '#7a3f55', haze: '#ffbd80', far: 160, glitter: '#fff0b8', sun: sun.toArray(), wave: 0.5, mirror: 0.95 }, ctx.res); lake.position.set(0, -5, -34); scene.add(lake);
  const S = THREE.MathUtils.smoothstep;
  const H = (x, z) => { const rise = S(-z, 50, 118), near = S(-z, 46, 58); return -5.3 + near * 2.2 + rise * (9 + 17 * ridged(x * 0.011 + 2, z * 0.012, 5)) + fbm(x * 0.09, z * 0.09, 4) * 2.6 * near; };
  const g = new THREE.PlaneGeometry(380, 130, 300, 110); g.rotateX(-Math.PI / 2); g.translate(0, 0, -108);
  const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i))); g.computeVertexNormals();
  const land = new THREE.ShaderMaterial({
    uniforms: { haze: { value: C('#ffb884') } }, vertexShader: 'varying vec3 vN,vW; void main(){ vN=normal; vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vN,vW; uniform vec3 haze; ${NOISE} void main(){ float d=length(vW-cameraPosition); float l=max(dot(normalize(vN),normalize(vec3(-.8,.5,.35))),0.); float s=smoothstep(.45,.62,fbm(vW.xz*.55)); vec3 c=mix(vec3(.66,.30,.20),vec3(.34,.27,.13),s)*(.42+l*1.05); gl_FragColor=vec4(mix(c,haze,clamp((d-50.)/150.,0.,.78)),1.); }` });
  scene.add(new THREE.Mesh(g, land));
  const far = silhouette(620, 26, '#eda382', (u) => 0.35 + fbm(u * 9, 3) * 0.7); far.position.set(0, 0, -188); scene.add(far);
  // The long wall that climbs the ridge, with a second fort at the top
  const W = new Parts(); { const pt = (i) => { const x = -46 + i * 2.1, z = -94 + Math.sin(i * 0.32) * 7; return [x, H(x, z), z]; }; for (let i = 0; i < 66; i++) { const [x, y, z] = pt(i), [x2, y2, z2] = pt(i + 1), L = Math.hypot(x2 - x, z2 - z); W.add(new THREE.BoxGeometry(L + 0.3, 2.5, 0.9), '#dc9a63', { at: [(x + x2) / 2, (y + y2) / 2 + 0.9, (z + z2) / 2], rot: [0, -Math.atan2(z2 - z, x2 - x), Math.atan2(y2 - y, L)] }); if (i % 5 === 0) { W.add(new THREE.CylinderGeometry(1.15, 1.35, 4.4, 14), '#e7a86e', { at: [x, y + 1.5, z] }); W.add(new THREE.CylinderGeometry(1.35, 1.2, 0.4, 14), '#c98250', { at: [x, y + 3.7, z] }); } } } scene.add(W.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));

  // The fort
  const F = new Parts(), a = '#d9924c', b = '#c67b40', dk = '#7c3d33';
  const tower = (x, z, rad, h, col = a) => { F.add(new THREE.CylinderGeometry(rad, rad * 1.28, h, 20), col, { at: [x, h / 2, z] }); F.add(new THREE.CylinderGeometry(rad * 1.1, rad * 1.02, 0.5, 20), b, { at: [x, h, z] }); for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; F.box(0.36, 0.6, 0.24, a, [x + Math.cos(q) * rad * 1.03, h + 0.5, z + Math.sin(q) * rad * 1.03], [0, -q + Math.PI / 2, 0]); } F.box(0.14, 0.7, 0.1, dk, [x, h * 0.66, z + rad * 1.14]); };
  for (let i = 0; i < 13; i++) { const u = i / 12, x = lerp(-17, 17, u), z = 5.5 * Math.sin(u * Math.PI); tower(x, z, 1.3 + (i % 3 === 0 ? 0.35 : 0), 5 + (i % 2) * 0.9 + (i % 3 === 0 ? 0.9 : 0)); if (i < 12) { const x2 = lerp(-17, 17, (i + 1) / 12), z2 = 5.5 * Math.sin(((i + 1) / 12) * Math.PI), L = Math.hypot(x2 - x, z2 - z); F.box(L, 4.7, 1, b, [(x + x2) / 2, 2.35, (z + z2) / 2 - 0.2], [0, -Math.atan2(z2 - z, x2 - x), 0]); for (let k = 0; k < 4; k++) F.box(0.4, 0.5, 0.3, a, [lerp(x, x2, (k + 0.5) / 4), 4.95, lerp(z, z2, (k + 0.5) / 4) + 0.1]); } }
  const chhatri = (x, y, z, s) => { for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU; F.add(new THREE.CylinderGeometry(0.09 * s, 0.11 * s, 1.3 * s, 6), a, { at: [x + Math.cos(q) * 0.8 * s, y + 0.65 * s, z + Math.sin(q) * 0.8 * s] }); } F.add(new THREE.CylinderGeometry(1.25 * s, 1.1 * s, 0.14 * s, 18), b, { at: [x, y + 1.35 * s, z] }); F.add(new THREE.SphereGeometry(0.92 * s, 18, 10, 0, TAU, 0, Math.PI / 2), a, { at: [x, y + 1.4 * s, z], scale: [1, 1.08, 1] }); F.add(new THREE.ConeGeometry(0.09 * s, 0.7 * s, 6), dk, { at: [x, y + 2.65 * s, z] }); };
  const block = (x, z, w, h, d) => { F.box(w, h, d, a, [x, h / 2, z]); F.box(w + 0.4, 0.28, d + 0.4, b, [x, h, z]); for (let y = 5.6; y < h - 0.6; y += 1.5) for (let k = 0; k < Math.floor(w / 1.1); k++) { const px = x - w / 2 + 0.65 + k * 1.1; F.box(0.44, 0.8, 0.1, dk, [px, y, z + d / 2 + 0.02]); F.box(0.66, 0.1, 0.3, b, [px, y + 0.48, z + d / 2 + 0.08]); } };
  block(-5, -1, 7.5, 10.2, 5); block(2.6, -2, 6.5, 12.6, 5); block(9, -1, 5, 8.8, 4); block(-11, -1, 4, 7.9, 4);
  chhatri(-7.6, 10.3, 0.4, 0.85); chhatri(-2.5, 10.3, 0.4, 0.85); chhatri(2.6, 12.7, -1, 1.3); chhatri(0.1, 12.7, 0, 0.7); chhatri(5.1, 12.7, 0, 0.7); chhatri(9, 8.9, 0, 1); chhatri(-11, 8, 0, 0.9);
  const fort = F.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 20, 0, TAU, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#c97a4a' }));
  const hp = hill.geometry.attributes.position; for (let i = 0; i < hp.count; i++) { const k = 1 + (noise(hp.getX(i) * 7, hp.getZ(i) * 7) - 0.5) * 0.2; hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k); } hill.geometry.computeVertexNormals();
  hill.scale.set(33, 10, 17); hill.position.set(15, -5.5, -70); scene.add(hill); fort.position.set(15, 2.4, -66); scene.add(fort);
  const wl = new Parts(); for (let i = 0; i < 34; i++) { const k = [[-5, -1, 7.5, 10.2], [2.6, -2, 6.5, 12.6], [9, -1, 5, 8.8]][i % 3]; wl.box(0.34, 0.62, 0.1, '#ffe08a', [k[0] - k[2] / 2 + 0.65 + Math.floor(r() * Math.floor(k[2] / 1.1)) * 1.1, 5.6 + Math.floor(r() * ((k[3] - 6.2) / 1.5)) * 1.5, k[1] + 2.58 + (k[2] === 5 ? -0.5 : 0)]); }
  const w = wl.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); w.position.copy(fort.position); scene.add(w);

  // Scrub on the slopes
  const T = new Parts(); for (let i = 0; i < 60; i++) { const x = -70 + r() * 150, z = -59 - r() * 26; if (Math.abs(x - 15) < 27) continue; const y = H(x, z), s = 0.7 + r() * 0.8; for (let k = 0; k < 3; k++) T.add(new THREE.IcosahedronGeometry(1, 1), k % 2 ? '#6a7040' : '#4f6138', { at: [x + (r() - 0.5) * 2 * s, y + 0.8 * s, z], scale: [1.3 * s, 0.9 * s, s] }); } scene.add(T.mesh());

  // Our rooftop: pink walls, white paint, one pavilion
  const Q = new Parts(), pk = '#e2786c', pl = '#f09a88', wt = '#fff0e2'; {
    Q.box(60, 0.3, 14, '#c9665f', [0, -0.15, 2.2]); for (let i = 0; i < 17; i++) for (let k = 0; k < 5; k++) if ((i + k) % 2) Q.box(1.5, 0.02, 1.5, '#d77a70', [-12 + i * 1.5, 0.01, -3.6 + k * 1.5]);
    Q.box(60, 0.62, 0.34, pk, [0, 0.31, -4.6]); Q.box(60, 0.1, 0.5, wt, [0, 0.66, -4.6]);
    for (let i = 0; i < 46; i++) { const x = -23 + i; Q.add(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 16, 1, false, 0, Math.PI), pl, { at: [x, 0.71, -4.6], rot: [Math.PI / 2, 0, Math.PI / 2] }); Q.box(0.34, 0.34, 0.02, wt, [x, 0.33, -4.42]); Q.box(0.26, 0.26, 0.03, pk, [x, 0.33, -4.415]); }
    const cx = 8.9, cz = -2.7, R = 1.75; Q.add(new THREE.CylinderGeometry(R + 0.4, R + 0.5, 0.4, 8), pl, { at: [cx, 0.2, cz] });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + TAU / 16, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; Q.add(new THREE.CylinderGeometry(0.11, 0.15, 2.9, 10), pk, { at: [x, 1.85, z] }); Q.add(new THREE.CylinderGeometry(0.2, 0.13, 0.25, 10), wt, { at: [x, 3.2, z] }); Q.box(0.3, 0.3, 0.3, wt, [x, 0.5, z]); const b = a + TAU / 8, mx = cx + Math.cos((a + b) / 2) * R * 0.925, mz = cz + Math.sin((a + b) / 2) * R * 0.925; Q.add(new THREE.TorusGeometry(0.58, 0.07, 6, 18, Math.PI), pl, { at: [mx, 2.75, mz], rot: [0, -(a + b) / 2 + Math.PI / 2, 0] }); }
    Q.add(new THREE.CylinderGeometry(R + 0.35, R + 0.25, 0.35, 8), pk, { at: [cx, 3.5, cz] }); Q.add(new THREE.CylinderGeometry(R + 0.85, R + 0.4, 0.14, 24), wt, { at: [cx, 3.7, cz] }); Q.add(new THREE.SphereGeometry(R * 0.98, 28, 14, 0, TAU, 0, Math.PI / 2), pl, { at: [cx, 3.75, cz], scale: [1, 1.02, 1] }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; Q.add(new THREE.TorusGeometry(R * 0.985, 0.022, 4, 20, Math.PI / 2), wt, { at: [cx, 3.75, cz], rot: [0, a, 0], scale: [1, 1.02, 1] }); } Q.add(new THREE.SphereGeometry(0.2, 12, 8), '#ffd36b', { at: [cx, 5.65, cz] }); Q.add(new THREE.ConeGeometry(0.08, 0.6, 8), '#ffd36b', { at: [cx, 6.05, cz] });
  } scene.add(Q.mesh());

  // Us, at the edge of the roof
  const ux = 3.1, uz = -3.1, we = us({ apart: 0.5 }); we.position.set(ux, 0, uz); we.rotation.y = Math.PI; we.scale.setScalar(1.12); scene.add(we);

  // Kites: real spars, a bowed string, a tail that follows
  const COL = [['#f0367a', '#ffe1ea'], ['#1c6fd6', '#ffd24a'], ['#ffb400', '#c81d52'], ['#0f9b8e', '#fff3d6'], ['#8c2bd1', '#ffb7d0'], ['#e8442e', '#ffe08a'], ['#ffffff', '#f0367a']];
  const kites = [];
  const launch = (target, i, instant) => {
    const [c1, c2] = COL[i % COL.length], grp = new THREE.Group(), P = new Parts();
    const tri = (v, c) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); P.add(q, c); };
    tri([0, 1, 0, -0.95, 0.08, -0.16, 0, 0.08, 0.05], c1); tri([0, 1, 0, 0, 0.08, 0.05, 0.95, 0.08, -0.16], c2); tri([-0.95, 0.08, -0.16, 0, -1, 0, 0, 0.08, 0.05], c2); tri([0.95, 0.08, -0.16, 0, 0.08, 0.05, 0, -1, 0], c1); tri([0, -0.86, 0, -0.3, -1.3, 0, 0.3, -1.3, 0], c1);
    grp.add(P.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }))); scene.add(grp);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3)); const str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: '#fff3dc', transparent: true, opacity: 0.55, fog: false })); str.frustumCulled = false; scene.add(str);
    const tg = new THREE.PlaneGeometry(1, 1, 22, 1), tail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: c1, side: THREE.DoubleSide, fog: false })); tail.frustumCulled = false; scene.add(tail);
    const k = { grp, str, tail, home: target.clone(), pos: instant ? target.clone() : new THREE.Vector3(ux + (i % 2 ? 0.5 : 0), we.position.y + 1, uz), v: new THREE.Vector3(), p: r() * 9, s: 0.9 + r() * 0.3, hist: [], hand: new THREE.Vector3(ux + (i % 2 ? 0.45 : -0.45), 1.25, uz - 0.2) }; kites.push(k);
    if (kites.length > 16) { const o = kites.splice(2, 1)[0]; scene.remove(o.grp, o.str, o.tail); }
  };
  launch(new THREE.Vector3(-0.6, 9.4, -19), 0, true); launch(new THREE.Vector3(6.2, 12.2, -24), 1, true);
  let count = 0; const follow = new THREE.Vector3(), tmp = new THREE.Vector3(), d = new THREE.Vector3();
  return {
    scene, camera, fov: 40, hfov: 31, shift: [0, 0], shiftTall: [0, 0.03], bloom: [0.26, 0.6, 0.93],
    pointer(type, e) {
      ctx.canvas.style.cursor = 'pointer'; const ray = ctx.stage.cast(e.ndc).ray;
      if (type === 'move') follow.copy(ray.direction).multiplyScalar(1); // kites lean toward her hand
      if (type === 'down') { const q = ray.at((15 + r() * 14) / Math.max(0.2, -ray.direction.z), tmp).clone(); q.y = Math.max(q.y, 5); launch(q, ++count + 1); ctx.audio.pluck(count + 2); ctx.progress('jaipur', count); }
    },
    update(dt, t, e) {
      sky.u.time.value = lake.u.time.value = t; lean(camera, [0.6, 2.7, 6.2], [1.6, 4.9, -12], e, t, 0.7);
      kites.forEach((k, i) => {
        const pull = i === 0 ? 4 : 1.1;
        tmp.copy(k.home).add(d.set(Math.sin(t * 0.6 + k.p) * 1.3 + follow.x * pull, Math.sin(t * 0.9 + k.p * 2) * 0.65 + (follow.y - 0.15) * pull, Math.cos(t * 0.5 + k.p) * 1.2)).sub(k.pos);
        k.v.addScaledVector(tmp, dt * 1.7).multiplyScalar(Math.exp(-dt * 1.9)); k.pos.addScaledVector(k.v, dt);
        k.grp.position.copy(k.pos); k.grp.scale.setScalar(k.s * 1.05); k.grp.rotation.set(-0.3, 0.25, -k.v.x * 0.2 + Math.sin(t * 1.7 + k.p) * 0.2);
        const p = k.str.geometry.attributes.position; for (let j = 0; j < 25; j++) { const u = j / 24; p.setXYZ(j, lerp(k.hand.x, k.pos.x, u), lerp(k.hand.y, k.pos.y, u) - Math.sin(u * Math.PI) * 1.4, lerp(k.hand.z, k.pos.z, u)); } p.needsUpdate = true;
        const q = k.tail.geometry.attributes.position, n = 23, bx = k.pos.x + Math.sin(k.grp.rotation.z) * 1.1 * k.s, by = k.pos.y - 1.2 * k.s; for (let j = 0; j < n; j++) { const u = j / (n - 1), x = bx + Math.sin(t * 3.4 - u * 7 + k.p) * u * 0.55 + u * 1.5 - k.v.x * u * 0.4, y = by - u * 2.5; q.setXYZ(j, x - 0.06, y, k.pos.z); q.setXYZ(j + n, x + 0.06, y + Math.sin(u * 30) * 0.05, k.pos.z); } q.needsUpdate = true;
      });
    },
  };
}
