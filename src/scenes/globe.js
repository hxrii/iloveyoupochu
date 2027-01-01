// Space: the name in starlight, the lap around the sun, the flights between places, and the next pin.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { NOISE, TAU, clamp, lerp, damp, ease, C, rng, glow, heartShape, sampleText, makeSky } from '../kit.js';
import { PLACES as TRIPS, AHEAD, NAME, SPOTS } from '../content.js';

const PLACES = [...TRIPS, ...AHEAD];
const D = Math.PI / 180;
export const ll = (lat, lon, r = 1) => {
  const p = (90 - lat) * D, t = (lon + 180) * D;
  return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t));
};
export const toLatLon = (v) => {
  const n = v.clone().normalize(); let lon = Math.atan2(n.z, -n.x) / D - 180; if (lon < -180) lon += 360;
  return [90 - Math.acos(n.y) / D, lon];
};
const SUN = ll(-12, -24);

export function globeScene(ctx, tex, india) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.01, 900);
  scene.add(camera);
  const sky = makeSky({ top: '#050817', mid: '#070b20', low: '#0a1030', glow: 0, sunSize: 0, cloud: 0, stars: 0, milky: 0 });
  sky.material.fragmentShader = sky.material.fragmentShader.replace(/float y=max\(d\.y,0\.\);/, 'float y=.5+d.y*.5;').replaceAll('smoothstep(.0,.22,d.y)', '1.').replace('*smoothstep(-.02,.25,d.y)', '');
  sky.u.stars.value = 0.9; sky.u.milky.value = 0.35; scene.add(sky);

  // Earth
  const earthMat = new THREE.ShaderMaterial({
    uniforms: {
      day: { value: tex.day }, night: { value: tex.night }, iday: { value: tex.iday }, inight: { value: tex.inight }, clouds: { value: tex.clouds }, water: { value: tex.water },
      sun: { value: SUN }, time: { value: 0 }, lights: { value: 1 }, dayAmt: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv; varying vec3 vN,vP; void main(){ vUv=uv; vN=normalize(position); vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      varying vec2 vUv; varying vec3 vN,vP; uniform sampler2D day,night,iday,inight,clouds,water; uniform vec3 sun; uniform float time,lights,dayAmt;
      void main(){
        vec3 d=texture2D(day,vUv).rgb, n=texture2D(night,vUv).rgb;
        float lon=vUv.x*360.-180., lat=vUv.y*180.-90.;
        vec2 q=vec2((lon-62.)/40.,(lat-2.)/40.);
        float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y)); float k=smoothstep(0.,.09,e);
        if(k>0.){ d=mix(d,texture2D(iday,q).rgb,k); n=mix(n,texture2D(inight,q).rgb,k); }
        vec3 N=normalize(vN), V=normalize(cameraPosition-vP);
        float s=dot(N,sun); float dd=smoothstep(-.14,.5,s);
        float w=texture2D(water,vUv).r;
        vec3 dusk=vec3(1.,.38,.30)*smoothstep(-.22,.02,s)*smoothstep(.34,.0,s);
        float lum=max(0.,dot(n,vec3(.5,.4,.1))-.045);
        vec3 city=vec3(1.,.66,.36)*pow(lum*1.5,1.25)*5.*lights;
        vec3 dark=mix(vec3(.018,.034,.095),d*vec3(.20,.27,.52)+vec3(.016,.022,.06),.75);
        vec3 lit=d*1.35*dd*dayAmt+dusk*d*.9;
        float cl=texture2D(clouds,vUv+vec2(time*.0006,0.)).r;
        vec3 c=dark*(1.-dd)+lit+city*(1.-smoothstep(-.1,.2,s))*(1.-cl*.5);
        vec3 h=normalize(V+sun); c+=vec3(1.,.72,.55)*pow(max(dot(N,h),0.),60.)*w*.7*step(0.,s);
        c=mix(c,(vec3(.95,.96,1.)*dd*1.1+vec3(1.,.5,.42)*dusk+vec3(.05,.07,.15)),cl*.55);
        float f=pow(1.-max(dot(N,V),0.),2.6);
        vec3 rim=mix(vec3(.16,.27,.75),mix(vec3(1.,.42,.36),vec3(.45,.68,1.),smoothstep(.0,.5,s)),smoothstep(-.35,.1,s));
        c+=rim*f*(.35+1.1*smoothstep(-.4,.25,s));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), earthMat); scene.add(earth);
  const air = new THREE.Mesh(new THREE.SphereGeometry(1.16, 96, 64), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { sun: { value: SUN } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; uniform vec3 sun;
      void main(){ vec3 r=normalize(vP-cameraPosition); float b=length(cross(cameraPosition,r)); vec3 near=normalize(cameraPosition-r*dot(cameraPosition,r));
        float a=exp(-max(b-1.,0.)*26.)*smoothstep(1.16,1.08,b); float s=dot(near,sun);
        vec3 c=mix(vec3(.10,.18,.62),mix(vec3(1.,.36,.34),vec3(.36,.6,1.),smoothstep(.05,.55,s)),smoothstep(-.4,.08,s));
        gl_FragColor=vec4(c*a*(.35+1.5*smoothstep(-.45,.2,s)),1.); }`,
  }));
  scene.add(air);
  const sunGlow = glow('#ff8c96', 46, 0.8); sunGlow.position.copy(SUN).multiplyScalar(60); scene.add(sunGlow);
  const sunCore = glow('#fff0d8', 12, 1); sunCore.position.copy(SUN).multiplyScalar(60); scene.add(sunCore);

  // India, drawn in one line
  const pts = [], polys = india.features ? india.features.map((f) => f.geometry) : (india.geometries || [india]);
  for (const g of polys) for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) for (const ring of poly)
    for (let i = 1; i < ring.length; i++) { const a = ll(ring[i - 1][1], ring[i - 1][0], 1.0016), b = ll(ring[i][1], ring[i][0], 1.0016); pts.push(a.x, a.y, a.z, b.x, b.y, b.z); }
  const line = new LineSegments2(new LineSegmentsGeometry().setPositions(pts), new LineMaterial({ color: '#ff8fae', linewidth: 1.7, transparent: true, opacity: 0.9 }));
  scene.add(line);

  // Pins
  const heart = new THREE.ShapeGeometry(heartShape(1), 10);
  const pinGroup = new THREE.Group(); scene.add(pinGroup);
  const ringGeo = new THREE.RingGeometry(0.86, 1, 40);
  const makePin = (lat, lon, size = 0.011) => {
    const g = new THREE.Group(), n = ll(lat, lon); g.position.copy(n).multiplyScalar(1.004);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ff6f98', transparent: true, depthWrite: false, side: THREE.DoubleSide })); g.add(ring);
    const h = new THREE.Mesh(heart, new THREE.MeshBasicMaterial({ color: '#ff3d7a', side: THREE.DoubleSide })); h.scale.setScalar(size); g.add(h);
    const gl = glow('#ff3d7a', size * 9, 0.55); g.add(gl);
    g.userData = { ring, h, gl, size, n, born: 0 }; return g;
  };
  const label = (text, side) => { const c = document.createElement('canvas'), k = 64; let x = c.getContext('2d'); x.font = `600 ${k}px Figtree`; c.width = x.measureText(text).width + 30; c.height = 92; x = c.getContext('2d'); x.font = `600 ${k}px Figtree`; x.textBaseline = 'middle'; x.shadowColor = '#050817'; x.shadowBlur = 14; x.fillStyle = '#fff4ee'; x.fillText(text, 15, 46); x.fillText(text, 15, 46); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthTest: false })); s.center.set(side < 0 ? 1.08 : -0.08, 0.5); s.userData.a = c.width / c.height; s.renderOrder = 4; return s; };
  const LIST = Object.entries(SPOTS).map(([n, [la, lo]]) => [n, la, lo, PLACES.findIndex((p) => p.path && p.path.at(-1) === n || (n === 'Leh' && p.id === 'ladakh') || (n === 'Kannur' && p.id === 'bangalore'))]);
  const pins = LIST.map(([n, la, lo, i]) => { const g = makePin(la, lo, 0.0065); g.userData.place = i; g.userData.name = n; const L = label(n === 'Kannur' ? 'Kannur, home' : n, ['Calicut', 'Kannur', 'Guruvayoor', 'Ooty', 'Leh'].includes(n) ? -1 : 1); g.userData.label = L; g.add(L); pinGroup.add(g); return g; });
  let named = []; const known = new Set();

  // Flight trail and paper plane
  let curve = null, trail = null;
  const plane = new THREE.Group();
  {
    const g = new THREE.BufferGeometry();
    // nose, wing tips, keel
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1.3, -0.85, 0.12, -0.8, -0.1, 0, -0.65, 0, 0, 1.3, 0.1, 0, -0.65, 0.85, 0.12, -0.8, 0, 0, 1.3, -0.1, 0, -0.65, 0, -0.34, -0.62, 0, 0, 1.3, 0, -0.34, -0.62, 0.1, 0, -0.65], 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 0.93, 0.94, 1, 0.93, 0.94, 1, 1, 1, 0.9, 0.86, 0.92, 0.9, 0.86, 0.92, 0.75, 0.5, 0.6, 0.75, 0.5, 0.6, 0.75, 0.5, 0.6, 0.85, 0.6, 0.7, 0.85, 0.6, 0.7, 0.85, 0.6, 0.7], 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.scale.setScalar(0.017); plane.add(m); plane.add(glow('#ffc3d2', 0.09, 0.45));
  }
  plane.visible = false; scene.add(plane);
  const trailMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { p: { value: 0 }, fade: { value: 1 }, n: { value: 20 } },
    vertexShader: 'varying float u; void main(){ u=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float u; uniform float p,fade,n; void main(){ if(u>p) discard; float d=smoothstep(.25,.5,abs(fract(u*n)-.5)*1.6); float head=exp(-(p-u)*9.); gl_FragColor=vec4(mix(vec3(1.,.35,.55),vec3(1.,.86,.8),head)*(d*.75+head*.8)*fade,1.); }',
  });
  const arcs = new THREE.Group(); scene.add(arcs);
  const arc = (a, b) => {
    const A = ll(a.lat, a.lon), B = ll(b.lat, b.lon), w = A.angleTo(B), P = [];
    for (let i = 0; i <= 50; i++) { const t = i / 50; P.push(A.clone().multiplyScalar(Math.sin((1 - t) * w)).addScaledVector(B, Math.sin(t * w)).normalize().multiplyScalar(1.006 + Math.sin(t * Math.PI) * w * 0.24)); }
    return new THREE.CatmullRomCurve3(P);
  };

  // The name, written in stars
  const N = ctx.mobile ? 3200 : 5200, target = sampleText([NAME], '"Berkshire Swash"', N), r = rng(5);
  const pg = new THREE.BufferGeometry(), home = new Float32Array(N * 3), rnd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { home.set([target[i * 2], target[i * 2 + 1], 0], i * 3); rnd.set([r(), r(), r(), r()], i * 4); }
  pg.setAttribute('position', new THREE.BufferAttribute(home, 3)); pg.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
  const nameMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { form: { value: 0 }, burst: { value: 0 }, time: { value: 0 }, mouse: { value: new THREE.Vector2(9, 9) }, px: { value: 1 }, hold: { value: 0 } },
    vertexShader: `attribute vec4 rnd; uniform float form,burst,time,px,hold; uniform vec2 mouse; varying vec3 vC; varying float vA;
      void main(){
        float a=rnd.x*6.283, k=smoothstep(rnd.w*.45,rnd.w*.45+.55,form);
        vec3 far=vec3(cos(a)*(.6+rnd.y*1.6),sin(a)*(.5+rnd.y*1.1),(rnd.z-.5)*2.);
        vec3 p=mix(far,position,k*k*(3.-2.*k));
        p.xy+=vec2(sin(time*.9+rnd.x*40.),cos(time*.8+rnd.y*40.))*.0035;
        vec2 d=p.xy-mouse; float l=length(d); p.xy+=d/(l+.001)*exp(-l*l*55.)*.075;
        p.xy+=vec2(sin(time*40.+rnd.x*90.),cos(time*37.+rnd.y*90.))*.006*hold;
        float b=burst*burst; p+=vec3(normalize(position.xy+vec2(.001)+(rnd.xy-.5)*.9)*b*(1.2+rnd.z*2.6),b*rnd.y*3.);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        float tw=.55+.45*sin(time*(1.+rnd.y*4.)+rnd.x*60.);
        gl_PointSize=px*(1.1+rnd.z*rnd.z*rnd.z*4.2)*(.75+.35*tw)*(1.+hold*.4);
        vC=mix(vec3(1.,.93,.88),vec3(1.,.42,.62),step(.72,rnd.w)); vA=(.35+.65*k)*tw*(1.-burst)*(.55+.45*form);
      }`,
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.08,d); gl_FragColor=vec4(vC*a*vA*1.25,1.); }',
  });
  const name = new THREE.Points(pg, nameMat); name.frustumCulled = false; name.renderOrder = 5; camera.add(name); name.position.set(0, 0.36, -3);

  // ── camera poses ───────────────────────────────────────────
  const west = new THREE.Vector3(0, 1, 0).cross(SUN).normalize(); // perpendicular to the sun, on India's side
  if (west.dot(ll(15, 90)) < 0) west.negate();
  const dip = 48 * D, nIntro = SUN.clone().multiplyScalar(-Math.sin(dip)).addScaledVector(west, Math.cos(dip));
  const look = SUN.clone().multiplyScalar(Math.cos(0.17)).addScaledVector(nIntro, 0).normalize();
  const poses = {
    intro: () => { const p = nIntro.clone().multiplyScalar(1.5); const horizon = SUN.clone().multiplyScalar(Math.cos(0)).normalize(); const d = horizon.clone().applyAxisAngle(new THREE.Vector3().crossVectors(horizon, nIntro).normalize(), 0.2); return { p, t: p.clone().add(d), up: nIntro.clone() }; },
    lap: () => ({ p: ll(14, 52, 4.3), t: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }),
    india: () => ({ p: ll(9, 78, 2.15), t: ll(21, 79, 0.93), up: new THREE.Vector3(0, 1, 0) }),
    place: (q, d = 1.5) => ({ p: ll(q.lat - 11, q.lon + 2, d), t: ll(q.lat, q.lon, 1), up: new THREE.Vector3(0, 1, 0) }),
  };
  void look;
  const cam = { p: new THREE.Vector3(), t: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
  let move = null, mode = 'intro', spin = { lon: 0, lat: 0, vx: 0, vy: 0 }, drag = null, idle = 0, flight = null, hover = -1;
  const set = (q) => { cam.p.copy(q.p); cam.t.copy(q.t); cam.up.copy(q.up); };
  set(poses.intro());
  const slerp = (a, b, t) => { const la = a.length(), lb = b.length(), A = a.clone().normalize(), B = b.clone().normalize(), w = A.angleTo(B); if (w < 1e-4) return a.clone().lerp(b, t); return A.multiplyScalar(Math.sin((1 - t) * w)).addScaledVector(B, Math.sin(t * w)).normalize().multiplyScalar(lerp(la, lb, t)); };
  const spun = (p) => { // turn by the amount dragged
    const s = new THREE.Spherical().setFromVector3(p); s.theta += spin.lon; s.phi = clamp(s.phi + spin.lat, 0.25, Math.PI - 0.25); return new THREE.Vector3().setFromSpherical(s);
  };
  const to = (q, sec, hop = 0) => { const from = { p: cam.p.clone(), t: cam.t.clone(), up: cam.up.clone() }; spin = { lon: 0, lat: 0, vx: 0, vy: 0 }; return new Promise((res) => { move = { from, q, k: 0, sec: ctx.reduced ? 0.01 : sec, hop, res }; }); };
  const shots = { intro: [0, 0], lap: [0.17, 0] };
  const tall = { intro: [0, 0], lap: [0, 0.16] };

  const api = {
    scene, camera, fov: 38, hfov: 38, shift: [0, 0], shiftTall: [0, 0], bloom: [0.55, 0.7, 0.72],
    nameMat, pins,
    resize(st) { nameMat.uniforms.px.value = st.ratio * (st.mobile ? 1.0 : 1.25); const wide = Math.tan(camera.fov * D / 2) * 3 * st.aspect; name.scale.setScalar(Math.min(1.12, wide * 0.92)); line.material.resolution.set(st.w, st.h); name.position.y = st.aspect < 0.9 ? 0.5 : 0.34; },
    enter() { },
    setMode(m) {
      mode = m; api.shift = shots[m] || [0, 0]; api.shiftTall = tall[m] || [0, 0]; api.wantShift = true;
      plane.visible = false; arcs.visible = true; pinGroup.visible = m !== 'intro'; line.visible = m !== 'intro';
      if (m !== 'intro') nameMat.uniforms.burst.value = Math.max(nameMat.uniforms.burst.value, 0.0001);
    },
    jump(m) { set(poses[m]()); spin = { lon: 0, lat: 0, vx: 0, vy: 0 }; move = null; },
    pose: (m, s = 3) => to(poses[m](), s),
    form: 0, hold: 0, bursting: false,
        // Fly the paper plane along a chapter's path; the camera rides along behind it.
    fly(j, cut) {
      const stops = PLACES[j].path.map((name) => ({ name, lat: SPOTS[name][0], lon: SPOTS[name][1] })), end = stops.at(-1); named = stops.map((s) => s.name); known.add(named[0]); const landed = (n) => { if (!known.has(named[n])) { known.add(named[n]); ctx.audio.pluck(n + 3); } };
      pinGroup.visible = line.visible = true; arcs.visible = true; plane.fresh = true;
      if (stops.length === 1) { known.delete(named[0]); plane.visible = false; if (trail) trail.visible = false; if (cut) set(poses.india()); return to(poses.place(end, 1.22), 4).then(() => landed(0)); }
      const P = stops.slice(1).flatMap((s, n) => arc(stops[n], s).points.slice(n ? 1 : 0)); curve = new THREE.CatmullRomCurve3(P); curve.arcLengthDivisions = 600;
      const V = stops.map((s) => ll(s.lat, s.lon)), legs = V.slice(1).map((v, n) => Math.max(0.03, v.angleTo(V[n]))), total = legs.reduce((a, b) => a + b, 0), len = curve.getLength(), wide = Math.max(...legs);
      trailMat.uniforms.n.value = Math.max(8, len * (wide < 0.12 ? 190 : 70));
      if (trail) { trail.geometry.dispose(); arcs.remove(trail); } trail = new THREE.Mesh(new THREE.TubeGeometry(curve, 320, wide < 0.03 ? 0.0004 : wide < 0.12 ? 0.0009 : 0.0016, 6), trailMat); arcs.add(trail);
      const first = poses.place(stops[0], 1.24); if (cut) set(first); plane.visible = true; plane.size = wide < 0.03 ? 0.2 : wide < 0.12 ? 0.45 : 0.85;
      // Keep each hop short on the clock however far it is, and ease in and out of every stop.
      const w = legs.map((a) => 0.55 + Math.sqrt(a) * 1.5), sum = w.reduce((a, b) => a + b, 0), sec = ctx.reduced ? 0.8 : Math.min(7.5, 1.6 + sum * 1.55);
      const real = []; { let acc = 0; const pl = P.length - 1; for (let n = 1; n < stops.length; n++) real.push(curve.getUtoTmapping ? n / (stops.length - 1) : n); void acc; void pl; }
      const lens = curve.getLengths(600), at = (q) => lens[Math.round(q * 600)] / len; const marks = [0, ...real.map((q) => at(q))]; const times = [0]; w.forEach((x) => times.push(times.at(-1) + x / sum));
      return new Promise((res) => { flight = { k: 0, sec, landed, res: () => { named.forEach((_, n) => landed(n)); res(); }, marks, times, legs, start: { p: cam.p.clone(), t: cam.t.clone() } }; move = null; });
    },
    skip() { if (flight) { const f = flight; flight = null; f.res(); } if (move) { const m = move; move = null; m.res(); } },
    get flying() { return !!flight; },
    pointer(type, e) {
      if (mode === 'intro') {
        const v = new THREE.Vector3(e.ndc.x, e.ndc.y, 0.5); camera.updateMatrixWorld(); v.unproject(camera).applyMatrix4(camera.matrixWorldInverse); v.multiplyScalar(-3 / v.z).sub(name.position).divideScalar(name.scale.x);
        nameMat.uniforms.mouse.value.set(v.x, v.y); return;
      }
      if (flight) { if (type === 'down') api.skip(); return; }
      if (type === 'down') { drag = { x: e.x, y: e.y, d: 0 }; idle = 0; }
      if (type === 'move') {
        if (drag) { const dx = e.x - drag.x, dy = e.y - drag.y; drag.d += Math.abs(dx) + Math.abs(dy); drag.x = e.x; drag.y = e.y; spin.vx = -dx * 0.0032; spin.vy = -dy * 0.0026; spin.lon += spin.vx; spin.lat += spin.vy; }
        else {
          const ray = ctx.stage.cast(e.ndc).ray; hover = -1; let best = 0.03;
          if (pinGroup.visible) pins.forEach((p, i) => { const d = ray.distanceToPoint(p.position); if (p.visible && d < best && p.position.clone().sub(ray.origin).length() < camera.position.length()) { best = d; hover = i; } });
          ctx.canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab';
        }
      }
      if (type === 'up' && drag) {
        const click = drag.d < 9; drag = null; if (!click) return;
        const ray = ctx.stage.cast(e.ndc); const hit = ray.intersectObject(earth)[0]; if (!hit) return;
        { let best = 0.06, k = -1; pins.forEach((p, i) => { const d = p.position.distanceTo(hit.point); if (p.visible && d < best) { best = d; k = i; } }); if (k >= 0) ctx.onPlace?.(pins[k].userData.place); }
      }
    },
    update(dt, t, e) {
      earthMat.uniforms.time.value = nameMat.uniforms.time.value = sky.u.time.value = t;
      nameMat.uniforms.form.value = damp(nameMat.uniforms.form.value, api.form, 0.9, dt);
      nameMat.uniforms.hold.value = damp(nameMat.uniforms.hold.value, api.hold, 8, dt);
      if (api.bursting) nameMat.uniforms.burst.value = Math.min(1, nameMat.uniforms.burst.value + dt * 0.75);
      else nameMat.uniforms.burst.value = Math.max(0, nameMat.uniforms.burst.value - dt * 1.5);
      name.visible = nameMat.uniforms.burst.value < 0.995 && (mode === 'intro' || api.bursting);
      if (api.wantShift) { // ease the lens shift
        const s = ctx.stage, want = s.aspect < 0.9 ? api.shiftTall : api.shift; api.sh ||= [0, 0];
        api.sh[0] = damp(api.sh[0], want[0], 1.8, dt); api.sh[1] = damp(api.sh[1], want[1], 1.8, dt);
        camera.setViewOffset(s.w, s.h, -api.sh[0] * s.w, api.sh[1] * s.h, s.w, s.h);
      }
      if (move) {
        move.k = Math.min(1, move.k + dt / move.sec); const k = ease(move.k), m = move;
        cam.p.copy(slerp(m.from.p, m.q.p, k)); cam.p.setLength(cam.p.length() + Math.sin(k * Math.PI) * m.hop * 0.9);
        cam.t.lerpVectors(m.from.t, m.q.t, k); cam.up.lerpVectors(m.from.up, m.q.up, k).normalize();
        if (move.k >= 1) { move = null; m.res(); }
      } else if (mode === 'lap') {
        idle += dt; if (!drag) { spin.lon += spin.vx; spin.lat += spin.vy; spin.vx *= Math.exp(-dt * 2.6); spin.vy *= Math.exp(-dt * 4); if (idle > 2 && mode === 'lap' && !ctx.reduced) spin.lon -= dt * 0.02; }
      }
      const p = mode === 'lap' ? spun(cam.p) : cam.p;
      camera.position.copy(p); camera.up.copy(cam.up); camera.lookAt(cam.t);
      if (mode === 'intro') { camera.rotateY(-e.x * 0.025); camera.rotateX(e.y * 0.015); }
      if (flight) {
        const F = flight; F.k = Math.min(1, F.k + dt / F.sec); let n = 0; while (n < F.times.length - 2 && F.k > F.times[n + 1]) n++; const q = clamp((F.k - F.times[n]) / (F.times[n + 1] - F.times[n]) * 1.04), k = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2, u = clamp(lerp(F.marks[n], F.marks[n + 1], k), 0.0005, 0.999);
        trailMat.uniforms.p.value = u; const a = curve.getPointAt(u), b = curve.getTangentAt(u), up = a.clone().normalize();
        const x = new THREE.Vector3().crossVectors(up, b).normalize(), y = new THREE.Vector3().crossVectors(b, x);
        plane.position.copy(a); const qn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, b)); if (plane.fresh) { plane.quaternion.copy(qn); plane.fresh = false; } else plane.quaternion.slerp(qn, 1 - Math.exp(-dt * 9)); plane.scale.setScalar(plane.size || 1);
        { if (n > 0) for (let q = 1; q <= n; q++) F.landed(q); const [la, lo] = toLatLon(a), high = 1.17 + Math.sin(k * Math.PI) * (F.legs[n] * 1.5) + Math.min(0.1, F.legs[n] * 0.5) - (F.legs[n] < 0.032 ? 0.05 : 0), g2 = 1 - Math.exp(-dt * 2.6); cam.p.copy(slerp(cam.p, ll(la - 9 * (high - 1) * 2.2, lo + 1, high), g2)); cam.t.lerp(ll(la, lo, 1), g2); cam.up.set(0, 1, 0); camera.position.copy(cam.p); camera.up.copy(cam.up); camera.lookAt(cam.t); }
        if (flight.k >= 1) { const f = flight; flight = null; f.res(); }
      }
      { const near = clamp((camera.position.length() - 1.12) / 0.6); earthMat.uniforms.lights.value = lerp(0.3, 1, near); api.bloom[0] = lerp(0.24, 0.55, near); api.bloom[2] = lerp(0.9, 0.72, near); }
      const scale = clamp((camera.position.length() - 1) * 1.55 + 0.02, 0.12, 1.9) ;
      const pulse = (g, i, on) => { const u = g.userData, q = (t * 0.5 + i * 0.21) % 1; u.ring.scale.setScalar(u.size * scale * (1 + q * 2.6)); u.ring.material.opacity = (1 - q) * 0.8; u.born = damp(u.born, 0, 4, dt); u.h.scale.setScalar(u.size * scale * (on ? 1.5 : 1) * (1 + Math.sin(t * 2.6 + i) * 0.07) * (1 + Math.sin(u.born * 9) * u.born)); u.h.position.z = 0.002; u.gl.scale.setScalar(u.size * 9 * scale); u.h.up.copy(camera.up); u.h.quaternion.copy(g.quaternion).invert().multiply(camera.quaternion); };
      pins.forEach((g, i) => { g.visible = known.has(g.userData.name); if (!g.visible) return; pulse(g, i, i === hover); const L = g.userData.label, on = (mode === 'fly' && named.includes(g.userData.name)) || i === hover ? 1 : 0, s = 0.026 * (camera.position.distanceTo(g.position)) ; L.material.opacity = damp(L.material.opacity, on, 6, dt); L.visible = L.material.opacity > 0.02; L.scale.set(s * L.userData.a, s, 1); });
    },
  };
  return api;
}
