// The last stretch: lanterns, fireworks, then the first sunrise.
import * as THREE from 'three';
import { makeSky, makeWater, glow, lean, rng, C, TAU, damp, lerp, sampleText, Parts, us, silhouette, fbm } from '../kit.js';

const LOOK = {
  film: { top: '#050920', mid: '#0e1a48', low: '#2c3f7c', sun: -0.35, glow: 0, stars: 1, cloud: 0, cam: [0, 3.1, 15], look: [0, 3.35, 0] },
  letter: { top: '#0a1136', mid: '#2b2f78', low: '#a3568c', sun: -0.16, glow: 0.35, stars: 0.8, cloud: 0.25, cam: [0, 4, 15], look: [0, 7, 0] },
  finale: { top: '#060a26', mid: '#171d55', low: '#5a3a7c', sun: -0.2, glow: 0.2, stars: 0.9, cloud: 0.1, cam: [0, 3, 16], look: [0, 9.5, -10] },
  dawn: { top: '#2b4f9c', mid: '#d37ba6', low: '#ffb585', sun: 0.07, glow: 1.1, stars: 0.05, cloud: 0.85, cam: [0, 3, 16], look: [0, 9.5, -10] },
};
export function seaScene(ctx) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.1, 900), r = rng(33);
  const sky = makeSky({ cloudCol: '#ff9a9a', sunCol: '#ffc98a', sunSize: 0.055, milky: 0.5, stars: 1 }); scene.add(sky);
  const sea = makeWater(460, 460, { deep: '#0a1230', haze: '#2c3f7c', far: 210, glitter: '#ffd6a6', wave: 0.5, mirror: 1 }, ctx.res); scene.add(sea);
  scene.add(new THREE.HemisphereLight('#a9a6ff', '#4a2c55', 1.5)); const hills = silhouette(480, 9, '#1a1f4c', (u) => 0.12 + 0.75 * fbm(u * 11, 6)); hills.position.z = -165; scene.add(hills);

  // Us, watching, in a little boat
  const B = new Parts(); { const n = 24, v = []; void n; void v; } const boat = new THREE.Group(); { const g = new THREE.SphereGeometry(1, 28, 12, 0, TAU, Math.PI / 2, Math.PI / 2); B.add(g, '#5a2f42', { at: [0, 0.42, 0], scale: [0.95, 0.5, 2] }); B.add(new THREE.TorusGeometry(1, 0.05, 6, 40), '#ffb98a', { at: [0, 0.42, 0], rot: [Math.PI / 2, 0, 0], scale: [0.95, 2, 1] }); B.box(1.4, 0.06, 0.4, '#a3603f', [0, 0.34, 0.3]); boat.add(B.mesh()); const w = us({ sit: true, apart: 0.46 }); w.position.set(0, 0.36, 0.3); w.rotation.y = Math.PI; boat.add(w); const l = glow('#ffb35c', 1.1, 0.8); l.position.set(0, 0.75, -1.6); boat.add(l); } boat.position.set(0, 0, 7.6); boat.scale.setScalar(0.8); scene.add(boat);

  // Sky lanterns
  const lg = new THREE.CylinderGeometry(0.5, 0.34, 1.05, 12, 1, true), lm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ y=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(mix(vec3(1.25,.72,.32),vec3(.92,.22,.24),pow(clamp(y,0.,1.),.8)),1.); }' }), lanterns = [];
  const addL = (x, y, z, s = 1) => { if (lanterns.length > 40) scene.remove(lanterns.shift()); const g = new THREE.Group(); g.add(new THREE.Mesh(lg, lm)); const q = glow('#ff9348', 3.4, 0.5); g.add(q); g.position.set(x, y, z); g.userData = { p: r() * 9, v: 0.22 + r() * 0.25, s, k: 0 }; g.scale.setScalar(0); scene.add(g); lanterns.push(g); };
  for (let i = 0; i < 26; i++) addL((r() - 0.5) * 60, 1 + r() * 24, -10 - r() * 50, 0.8 + r() * 0.5);

  // Fireworks, flown entirely on the graphics card
  const N = ctx.mobile ? 14000 : 26000, K = 1.55, g = new THREE.BufferGeometry(), A = { position: 3, vel: 3, col: 3, info: 4 }; for (const k in A) { const a = new THREE.BufferAttribute(new Float32Array(N * A[k]), A[k]); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } for (let i = 0; i < N; i++) g.attributes.info.setXYZW(i, -99, 1, 1, 0);
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute vec3 vel,col; attribute vec4 info; uniform float time,px; varying vec3 c; void main(){ float t=time-info.x, life=info.y; vec3 p=position; float a=0.;
      if(t>0.&&t<life){ float hold=info.w; p+=vel*(1.-exp(-${K}*t))/${K}; float g=hold>0.?max(0.,t-hold):t; p.y-=g*g*(hold>0.?.55:.42); float q=t/life; a=pow(1.-q,1.25)*(.72+.28*sin(time*26.+position.x*9.+vel.x*77.)); if(hold>0.) a=min(1.,t*3.)*smoothstep(life,hold,t)*(.8+.2*sin(time*9.+vel.x*50.)); }
      c=col*a; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=a>.003?projectionMatrix*mv:vec4(9.,9.,9.,1.); gl_PointSize=px*info.z*(26./-mv.z); }`,
    fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c*smoothstep(.5,.0,d)*1.7,1.); }' });
  const fw = new THREE.Points(g, fm); fw.frustumCulled = false; scene.add(fw);
  let head = 0; const emit = (n, f) => { const a = g.attributes, s = head; for (let i = 0; i < n; i++) { const k = (head + i) % N; f(i, k, a); } head = (head + n) % N; for (const q of Object.values(a)) { if (s + n <= N) q.addUpdateRange(s * q.itemSize, n * q.itemSize); else { q.addUpdateRange(s * q.itemSize, (N - s) * q.itemSize); q.addUpdateRange(0, ((s + n) % N) * q.itemSize); } q.needsUpdate = true; } };
  const PAL = [['#ff3d7f', '#ffd0df'], ['#ffc447', '#fff0c0'], ['#59b7ff', '#e2f3ff'], ['#ff7a45', '#ffe08a'], ['#c77bff', '#ffc6ef'], ['#4fe0b4', '#eafff6']].map((p) => p.map(C)); let T = 0; const queue = [];
  const burst = (x, y, z, kind = Math.floor(r() * 4), pal = PAL[Math.floor(r() * PAL.length)], size = 1) => {
    const n = ctx.mobile ? 380 : 620; ctx.audio.boom(); emit(n, (i, k, a) => {
      let u = r() * 2 - 1, q = r() * TAU, s = (kind === 1 ? (i % 3 ? 11 : 5.5) : 7.5 + r() * 3.2) * size, v = Math.sqrt(1 - u * u), X = Math.cos(q) * v, Y = u, Z = Math.sin(q) * v, life = 1.9 + r() * 1.1;
      if (kind === 2) { const h = (i / n) * TAU; X = 16 * Math.sin(h) ** 3 / 17; Y = (13 * Math.cos(h) - 5 * Math.cos(2 * h) - 2 * Math.cos(3 * h) - Math.cos(4 * h)) / 17; Z = (r() - 0.5) * 0.12; s = 11 * size * (i % 4 ? 1 : 0.6 + r() * 0.4); life = 2.5 + r() * 0.5; } if (kind === 3) { life = 3 + r() * 1.2; s = (4 + r() * 6) * size; }
      const c = pal[i % 4 ? 0 : 1]; a.position.setXYZ(k, x, y, z); a.vel.setXYZ(k, X * s, Y * s, Z * s); a.col.setXYZ(k, c.r, c.g, c.b); a.info.setXYZW(k, T, life, 3 + r() * 3.5, 0); });
  };
  const rocket = (x, y, z, then) => { const d = 0.95; const vy = (y * K) / (1 - Math.exp(-K * d)); emit(70, (i, k, a) => { const q = i / 70; a.position.setXYZ(k, x + (r() - 0.5) * 0.1, 0, z); a.vel.setXYZ(k, (r() - 0.5) * 0.25, vy * (1 - q * 0.04), 0); a.col.setXYZ(k, 1, 0.75, 0.45); a.info.setXYZW(k, T + q * 0.12, d + 0.1 - q * 0.1, 4 - q * 2.6, 0); }); queue.push([T + d, then]); sea.ring(x, z, 1); };
  const words = {}; const word = (lines, y, w, pal, hold = 3.4) => { const key = lines.join(), n = ctx.mobile ? 3000 : 5200; const p = (words[key] ||= sampleText(lines, '"Berkshire Swash"', n)), z = -10; ctx.audio.boom(); ctx.audio.chime(); emit(n, (i, k, a) => { const tx = p[i * 2] * w, ty = p[i * 2 + 1] * w, c = pal[i % 5 ? 0 : 1]; a.position.setXYZ(k, 0, y, z); a.vel.setXYZ(k, tx * K * 1.02, ty * K * 1.02, (r() - 0.5) * 0.3); a.col.setXYZ(k, c.r * 0.8, c.g * 0.8, c.b * 0.8); a.info.setXYZW(k, T, hold + 1.5 + r() * 0.9, 2 + r() * 2.2, hold); }); };

  const cur = { ...Object.fromEntries(['top', 'mid', 'low'].map((k) => [k, C(LOOK.film[k])])), sun: -0.35, glow: 0, stars: 1, cloud: 0, cam: [...LOOK.film.cam], look: [...LOOK.film.look] }; let mode = 'film', want = LOOK.film, show = [], began = 0, snap = true; const v = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = C('#fff');
  const api = {
    scene, camera, fov: 42, hfov: 27, shift: [0, 0], shiftTall: [0, 0.06], bloom: [0.35, 0.7, 0.86],
    resize(st) { fm.uniforms.px.value = st.ratio * st.h / 810 * (st.aspect < 0.9 ? 1.1 : 1); },
    setMode(m) {
      if (ctx.stage.current !== api && ctx.stage.next !== api) snap = true; mode = m; want = LOOK[m]; began = T = ctx.stage.time; queue.length = 0; show = [];
      api.bloom = m === 'finale' ? [0.75, 0.8, 0.6] : m === 'film' ? [0.22, 0.6, 0.97] : [0.5, 0.7, 0.8];
      if (m === 'finale') {
        const w = Math.min(12, 9.6 * Math.max(0.55, ctx.stage.aspect * 0.78)), y = ctx.stage.aspect < 0.9 ? 13 : 11; const at = (t, f) => show.push([t, f]);
        at(1.3, () => rocket(-7 * w / 12, 11, -12, () => burst(-7 * w / 12, 11, -12, 0))); at(1.9, () => rocket(7 * w / 12, 13, -12, () => burst(7 * w / 12, 13, -12, 1))); at(3.2, () => rocket(0, y, -10, () => word(['Happy', 'New Year'], y, w, [C('#ffb0c8'), C('#fff3d0')]))); at(9.2, () => rocket(0, y, -10, () => word(['Hridya'], y, w * 1.02, [C('#ff4f8d'), C('#ffe3ec')], 4)));
        at(15.6, () => { for (const k of [-1, 0, 1]) rocket(k * 8 * w / 12, 11 + (k === 0 ? 4 : 0), -13, () => burst(k * 8 * w / 12, 11 + (k === 0 ? 4 : 0), -13, k === 0 ? 2 : 3, PAL[k === 0 ? 0 : 1], k === 0 ? 1.25 : 1)); }); at(18, () => { want = LOOK.dawn; api.bloom = [0.45, 0.75, 0.82]; });
      }
    },
    pointer(type, e) {
      const ray = ctx.stage.cast(e.ndc); ctx.canvas.style.cursor = 'pointer'; if (type !== 'down') return;
      const hit = ray.ray.intersectPlane(plane, v);
      if (mode === 'finale') { ray.ray.at(24 / Math.max(0.3, -ray.ray.direction.z), v); const x = v.x, y = Math.max(5, v.y), z = v.z; rocket(x, y, z, () => burst(x, y, z)); return; }
      if (hit && hit.distanceTo(camera.position) < 120) { const h = hit.clone(); sea.ring(h.x, h.z, 1); addL(h.x, 0.6, h.z, 0.9); } else { ray.ray.at(34, v); addL(v.x, v.y, v.z, 1); } ctx.audio.pluck(Math.floor(r() * 8));
    },
    update(dt, t, e) {
      T = t; fm.uniforms.time.value = sky.u.time.value = sea.u.time.value = t; const k = snap ? 1 : 1 - Math.exp(-dt * (want === LOOK.dawn ? 0.28 : 1.1)); snap = false;
      for (const q of ['top', 'mid', 'low']) cur[q].lerp(tmp.set(want[q]), k); for (const q of ['sun', 'glow', 'stars', 'cloud']) cur[q] = lerp(cur[q], want[q], k); for (let i = 0; i < 3; i++) { cur.cam[i] = lerp(cur.cam[i], want.cam[i], k); cur.look[i] = lerp(cur.look[i], want.look[i], k); }
      sky.u.top.value.copy(cur.top); sky.u.mid.value.copy(cur.mid); sky.u.low.value.copy(cur.low); sky.u.glow.value = cur.glow; sky.u.stars.value = cur.stars; sky.u.milky.value = cur.stars * 0.6; sky.u.cloud.value = cur.cloud; sky.u.sun.value.set(0.04, cur.sun, -1).normalize(); sea.u.sun.value.copy(sky.u.sun.value); sea.u.haze.value.copy(cur.low); hills.material.color.copy(cur.mid).multiplyScalar(0.55).lerp(cur.low, 0.25);
      lean(camera, cur.cam, cur.look, mode === 'film' ? { x: 0, y: 0 } : e, mode === 'film' ? 0 : t, 0.8);
      boat.position.y = Math.sin(t * 0.9) * 0.04; boat.rotation.z = Math.sin(t * 0.7) * 0.02; boat.position.x = mode === 'film' ? damp(boat.position.x, ctx.stage.aspect < 0.9 ? 0 : -5.6, 1, dt) : damp(boat.position.x, mode === 'finale' ? 0 : -4.6, 1, dt); boat.position.z = damp(boat.position.z, mode === 'finale' ? 3 : 4.6, 1, dt); boat.visible = mode !== 'film' || ctx.stage.aspect > 0.9;
      for (const q of lanterns) { const u = q.userData; u.k = Math.min(1, u.k + dt * 0.9); q.position.y += u.v * dt; q.position.x += Math.sin(t * 0.3 + u.p) * 0.12 * dt; if (q.position.y > 32) { q.position.y = 0.4; u.k = 0; } const s = u.s * u.k * (mode === 'film' && Math.abs(q.position.x / (15 - q.position.z) * 15) < 4.4 ? 0 : 1) * (mode === 'finale' ? 0.8 : 1); q.scale.setScalar(damp(q.scale.x, s, 3, dt)); q.rotation.z = Math.sin(t * 0.8 + u.p) * 0.07; }
      if (mode === 'finale') { while (show.length && T - began > show[0][0]) show.shift()[1](); if (!show.length && T - began > 24 && Math.random() < dt * 0.22) { const x = (Math.random() - 0.5) * 20, y = 9 + Math.random() * 7; rocket(x, y, -14, () => burst(x, y, -14, undefined, undefined, 0.8)); } }
      for (let i = queue.length - 1; i >= 0; i--) if (T >= queue[i][0]) queue.splice(i, 1)[0][1]();
    },
  };
  return api;
}
