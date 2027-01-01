// The long drive from Bangalore to Coimbatore. Each tap is another hour on the road.
import * as THREE from 'three';
import { makeSky, NOISE, Parts, glow, lean, rng, TAU, lerp, damp, C, fbm, ridged, smallCar, palmGeometry, windy } from '../kit.js';

const HOURS = [
  { top: '#070d33', mid: '#1b2a6e', low: '#5a5aa0', land: '#1a2450', far: '#26306b', sun: -0.25, glow: 0.1, stars: 1.1, cloud: 0.15, cc: '#6a6ab8', light: 0.55, lc: '#9db0ff', head: 1 },
  { top: '#2a4b9c', mid: '#d2789c', low: '#ffbc86', land: '#54405f', far: '#8a5c8c', sun: 0.05, glow: 1, stars: 0.12, cloud: 0.85, cc: '#ff9c96', light: 1.2, lc: '#ffc39a', head: 0.7 },
  { top: '#2f84cf', mid: '#8fcbe2', low: '#e2f0dc', land: '#5d8f45', far: '#7da9a8', sun: 0.55, glow: 0.5, stars: 0, cloud: 0.95, cc: '#ffffff', light: 2.1, lc: '#fff3d4', head: 0 },
  { top: '#33408f', mid: '#c25c80', low: '#ffa25c', land: '#7a4a48', far: '#8f4f74', sun: 0.08, glow: 1.15, stars: 0.05, cloud: 0.8, cc: '#ff8a78', light: 1.3, lc: '#ffb076', head: 0.8 },
];
export function coimbatoreScene(ctx) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(44, 1, 0.1, 900), r = rng(71), V = 15;
  const sky = makeSky({ sunSize: 0.05, sun: [0.3, 0.05, -1], sunCol: '#ffdfa8', stars: 1, milky: 0.4 }); scene.add(sky); scene.fog = new THREE.Fog('#5a5aa0', 40, 190);
  const hemi = new THREE.HemisphereLight('#cfd8ff', '#6a5a60', 1.3), key = new THREE.DirectionalLight('#fff', 1); key.position.set(6, 8, 5); scene.add(hemi, key);
  const bend = (z) => Math.sin((z - 20) * 0.022) * 3.2 * Math.min(1, Math.max(0, (-z - 2) / 50)); // the road ahead curves away
  const uni = { off: { value: 0 }, haze: { value: C('#fff') }, land: { value: C('#fff') }, light: { value: 1 }, head: { value: 1 }, time: { value: 0 } };
  const BEND = 'float bend(float z){ return sin((z-20.)*.022)*3.2*clamp((-z-2.)/50.,0.,1.); }';
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 230, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -95), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: 'varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vW; uniform float off,light,head,time; uniform vec3 haze,land; ${NOISE} ${BEND}
      void main(){ float x=vW.x-bend(vW.z), z=vW.z-off; float d=length(vW-cameraPosition); float aa=.012+d*.0016;
        vec2 q=vec2(vW.x,z); float fld=vnoise(q*vec2(.045,.03)); float rows=.5+.5*sin((x+fld*3.)*3.2); vec3 c=land*(.72+.5*vnoise(q*.35)*(1.)+.22*rows*exp(-d*.02)); c=mix(c,land*vec3(1.25,1.12,.62),smoothstep(.52,.66,fld)*.65);
        float road=smoothstep(4.25+aa,4.25-aa,abs(x)); float sh=smoothstep(5.2,4.3,abs(x)); c=mix(c,vec3(.60,.42,.34)*(.35+light*.35),sh*.8);
        vec3 tar=vec3(.14,.135,.17)*(.5+light*.55)*(.92+.14*vnoise(q*vec2(7.,2.))); float w=smoothstep(.085+aa,.085-aa*.2,abs(abs(x)-3.85)); w=max(w,smoothstep(.085+aa,.085-aa*.2,abs(x))*step(.45,fract(z*.14))); tar=mix(tar,vec3(.95,.92,.86)*(.4+light*.4),w); c=mix(c,tar,road);
        float cone=exp(-pow((x-1.9)/(1.1+max(0.,-vW.z)*.16),2.))*smoothstep(1.5,-3.,vW.z)*exp(min(0.,vW.z)*.045); c+=(c*3.2+vec3(.10,.08,.05))*vec3(1.,.9,.68)*cone*head*step(vW.z,2.);
        gl_FragColor=vec4(mix(c,haze,smoothstep(36.,175.,d)),1.); }` })); scene.add(ground);
  // The ghats
  const ghat = (z, h, s) => { const m = new THREE.Mesh(new THREE.ShapeGeometry((() => { const q = new THREE.Shape(); q.moveTo(-290, -2); for (let i = 0; i <= 240; i++) { const u = i / 240; q.lineTo(-290 + 580 * u, h * (0.16 + ridged(u * 6 + s, s, 5) * (0.35 + Math.abs(u - 0.52) * 1.9))); } q.lineTo(290, -2); return q; })()), new THREE.MeshBasicMaterial({ fog: false })); m.position.z = z; scene.add(m); return m; }; const g1 = ghat(-205, 62, 2.2), g2 = ghat(-178, 34, 7.4);

  // Everything by the roadside, on a loop
  const loop = [], LEN = 200; const put = (m, x, z) => { m.userData.lx = x; m.userData.lz = z; scene.add(m); loop.push(m); };
  const leafy = windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.0012), pg = palmGeometry(13, { h: 7.5, trunk: '#6a4b48', leaf: '#2f6a4a', leaf2: '#5b9152' });
  const plain = new THREE.MeshLambertMaterial({ vertexColors: true }); const treeG = [0, 1].map((n) => { const P = new Parts(); P.add(new THREE.CylinderGeometry(0.24, 0.42, 3.4, 8), '#6b4a45', { at: [0, 1.7, 0] }); P.box(0.5, 0.35, 0.5, '#f4ece4', [0, 0.9, 0]); for (let i = 0; i < 9; i++) P.add(new THREE.IcosahedronGeometry(1.5, 2), ['#3c7a44', '#578f48', '#2f6840'][i % 3], { at: [Math.sin(i * 2.4) * 1.5, 4.3 + (i % 3) * 0.8, Math.cos(i * 2.4) * 1.5], scale: [1.15, 0.85, 1.15] }); void n; return P.geo(); });
  for (let i = 0; i < 20; i++) { for (const s of [-1, 1]) { const m = new THREE.Mesh(treeG[i % 2], plain); m.scale.setScalar(0.85 + r() * 0.5); m.rotation.y = r() * 6; put(m, s * (8.6 + r() * 2.4), -i * 10 - r() * 5); } } for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(pg, leafy); m.scale.setScalar(0.9 + r() * 0.5); m.rotation.y = r() * 6; put(m, (i % 2 ? 1 : -1) * (15 + r() * 22), -i * 11 - r() * 6); }
  const mills = []; for (let i = 0; i < 9; i++) { const q = new THREE.Group(), P = new Parts(); P.add(new THREE.CylinderGeometry(0.2, 0.42, 18, 12), '#fff6f0', { at: [0, 9, 0] }); P.box(0.8, 0.8, 1.9, '#fff6f0', [0, 18, 0.2]); q.add(new THREE.Mesh(P.geo(), plain)); const B = new Parts(); for (let k = 0; k < 3; k++) B.add(new THREE.BoxGeometry(0.42, 8, 0.1).translate(0, 4.2, 0), '#ffffff', { rot: [0, 0, (k / 3) * TAU] }); B.add(new THREE.SphereGeometry(0.5, 12, 8), '#fff'); const b = new THREE.Mesh(B.geo(), plain); b.position.set(0, 18, 1.3); q.add(b); b.userData.p = r() * 6; mills.push(b); const red = glow('#ff4050', 1.5, 0.8); red.position.set(0, 18.8, 0); q.add(red); put(q, (i % 2 ? 1 : -1) * (24 + r() * 34), -i * 22 - r() * 8); }
  const stone = (t1, t2) => { const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d'); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#ffc61a'; x.fillRect(0, 0, 256, 104); x.fillStyle = '#2c2430'; x.textAlign = 'center'; x.font = '600 40px Figtree'; x.fillText(t1, 128, 176); x.font = '600 92px Figtree'; x.fillText(t2, 128, 276); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 0.34).translate(0, 0.8, 0), new THREE.MeshLambertMaterial({ color: '#fffaf0' }))); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), new THREE.MeshLambertMaterial({ map: T })); f.position.set(0, 0.8, 0.175); m.add(f); m.rotation.y = 0.2; return m; }; [['Coimbatore', '300'], ['Coimbatore', '180'], ['Coimbatore', '60']].forEach(([a, b], i) => put(stone(a, b), -6, -25 - i * 66));
  const lampP = new Parts(); lampP.add(new THREE.CylinderGeometry(0.07, 0.11, 7, 8), '#b9b0c6', { at: [0, 3.5, 0] }); lampP.box(1.9, 0.09, 0.12, '#b9b0c6', [-0.9, 7, 0]); const lg = lampP.geo(), lampGlow = []; for (let i = 0; i < 7; i++) { const q = new THREE.Group(); q.add(new THREE.Mesh(lg, plain)); const a = glow('#ffc476', 4.5, 0.8); a.position.set(-1.8, 6.85, 0); q.add(a); lampGlow.push(a); put(q, 5.9, -i * 28.5); }

  // Our car, and the odd truck coming the other way
  const car = smallCar(); car.rotation.y = Math.PI / 2; car.scale.setScalar(1.15); scene.add(car); const tails = []; for (const z of [-0.55, 0.55]) { const q = glow('#ff3348', 0.95, 0.9); q.position.set(-1.84, 0.86, z); car.add(q); tails.push(q); const P = new Parts(); P.box(0.05, 0.16, 0.3, '#ff3a4a', [-1.8, 0.86, z]); car.add(P.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))); }
  { const P = new Parts(); P.box(0.05, 0.36, 1.05, '#33405e', [-1.67, 1.2, 0], [0, 0, -0.32]); P.box(0.04, 0.16, 0.5, '#fffaf0', [-1.84, 0.62, 0]); for (const [z, c, w] of [[-0.3, '#f0367a', 0.15], [0.3, '#2f57a8', 0.15]]) { void c; P.add(new THREE.SphereGeometry(w, 12, 10), '#17101a', { at: [-0.35, 1.28, z] }); } car.add(P.mesh()); }
  const truck = new THREE.Group(); { const P = new Parts(); P.box(2.5, 2.7, 1.7, '#e8502e', [0, 1.9, 2.4]); P.box(2.6, 0.5, 1.8, '#ffc62e', [0, 3.4, 2.4]); P.box(2.2, 0.95, 0.06, '#3a4868', [0, 2.35, 3.28]); P.box(2.3, 0.3, 0.08, '#1f9d8c', [0, 1.4, 3.28]); P.box(2.5, 2.5, 5, '#b5622f', [0, 2, -1.1]); for (let i = 0; i < 6; i++) P.box(2.56, 0.12, 5.04, i % 2 ? '#ffc62e' : '#1f9d8c', [0, 1 + i * 0.42, -1.1]); for (const z of [2.3, -0.6, -2.5]) for (const x of [-1.15, 1.15]) P.add(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), '#221d2a', { at: [x, 0.5, z], rot: [0, 0, Math.PI / 2] }); truck.add(P.mesh()); for (const x of [-0.85, 0.85]) { const q = glow('#fff0c0', 2.6, 0.9); q.position.set(x, 1, 3.5); truck.add(q); } } scene.add(truck);

  const cur = {}; for (const k in HOURS[0]) cur[k] = typeof HOURS[0][k] === 'string' ? C(HOURS[0][k]) : HOURS[0][k]; let hour = 0, count = 0, run = 0, fast = 0; const tmp = C('#fff');
  return {
    scene, camera, floor: 0.05, fov: 44, hfov: 33, shift: [0, 0], shiftTall: [-0.06, 0.03], bloom: [0.4, 0.65, 0.88], enter() { },
    pointer(type) { ctx.canvas.style.cursor = 'pointer'; if (type !== 'down') return; hour = (hour + 1) % 4; fast = 1; ctx.audio.whoosh(); ctx.audio.pluck(hour * 2); ctx.progress('coimbatore', ++count); },
    update(dt, t, e) {
      const H = HOURS[hour], f = 1 - Math.exp(-dt * 1.3); for (const k in H) { if (typeof H[k] === 'string') cur[k].lerp(tmp.set(H[k]), f); else cur[k] = lerp(cur[k], H[k], f); }
      fast = damp(fast, 0, 0.9, dt); run += dt * V * (1 + fast * 1.6); uni.off.value = run % 1000; uni.haze.value.copy(cur.low); uni.land.value.copy(cur.land); uni.light.value = cur.light; uni.head.value = cur.head; sky.u.time.value = t;
      sky.u.top.value.copy(cur.top); sky.u.mid.value.copy(cur.mid); sky.u.low.value.copy(cur.low); sky.u.cloudCol.value.copy(cur.cc); sky.u.cloud.value = cur.cloud; sky.u.stars.value = cur.stars; sky.u.milky.value = cur.stars * 0.6; sky.u.glow.value = cur.glow; sky.u.sun.value.set(0.22, cur.sun, -1).normalize(); scene.fog.color.copy(cur.low); hemi.intensity = 0.7 + cur.light * 0.75; key.intensity = cur.light * 1.2; key.color.copy(cur.lc); g2.material.color.copy(cur.far); g1.material.color.copy(cur.far).lerp(cur.low, 0.5);
      for (const m of loop) { const z = ((m.userData.lz + run) % LEN + LEN) % LEN - LEN + 14; m.position.set(m.userData.lx + bend(z), 0, z); } mills.forEach((b) => (b.rotation.z = t * 1.1 + b.userData.p)); lampGlow.forEach((q) => (q.material.opacity = 0.85 * cur.head));
      car.position.set(1.9 + Math.sin(t * 0.5) * 0.12, 0.02 + Math.sin(t * 13) * 0.008, 0); car.rotation.z = Math.sin(t * 2.1) * 0.006; car.rotation.y = Math.PI / 2 - Math.cos(t * 0.5) * 0.012; tails.forEach((q) => (q.material.opacity = 0.35 + cur.head * 0.55));
      const tz = ((t * 27) % 420) - 320; truck.position.set(-2 + bend(tz), 0, tz); truck.visible = tz > -190 && tz < 14;
      lean(camera, [0.4, 2.7, 8.2], [0.9, 3.3, -14], e, t, 0.7);
    },
  };
}
