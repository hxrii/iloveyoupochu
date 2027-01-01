// One renderer, many worlds. Worlds dissolve into each other like mist.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { NOISE } from './kit.js';

class WorldPass extends Pass {
  constructor() {
    super();
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.a = rt(); this.b = rt();
    this.from = null; this.to = null; this.mix = 0;
    this.blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    this.blank.needsUpdate = true;
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: {
        tA: { value: null }, tB: { value: null }, mixv: { value: 0 }, aspect: { value: 1 }, time: { value: 0 },
        tint: { value: new THREE.Color('#ff9fb5') },
        gA: { value: null }, gB: { value: null }, useA: { value: 0 }, useB: { value: 0 },
        mist: { value: new THREE.Color('#c9cfe0') },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tA,tB,gA,gB; uniform float mixv,aspect,time,useA,useB; uniform vec3 tint,mist;
        ${NOISE}
        // fogged window: blurred light, beads of water, and the clear path a finger leaves
        vec3 world(sampler2D t, sampler2D g, float use, vec2 uv){
          vec3 sharp=texture2D(t,uv).rgb;
          if(use<.5) return sharp;
          float m=texture2D(g,uv).r;
          vec2 e=vec2(.0025,.0025*aspect);
          vec2 grad=vec2(texture2D(g,uv+vec2(e.x,0.)).r-texture2D(g,uv-vec2(e.x,0.)).r,
                         texture2D(g,uv+vec2(0.,e.y)).r-texture2D(g,uv-vec2(0.,e.y)).r);
          vec2 q=uv*vec2(aspect,1.);
          float bead=smoothstep(.62,.9,vnoise(q*95.))*.6+smoothstep(.7,.95,vnoise(q*210.+9.))*.4;
          vec2 j=(vec2(vnoise(q*160.),vnoise(q*160.+37.))-.5)*.02;
          vec3 blur=textureLod(t,uv+j,5.2).rgb*.5+textureLod(t,uv-j*1.7,6.2).rgb*.5;
          vec3 fog=blur*.62+mist*(.30+.10*fbm(q*2.3))+bead*.035;
          vec3 wet=texture2D(t,uv-grad*.05).rgb;
          float rim=clamp(dot(grad,normalize(vec2(-.5,1.))),-1.,1.);
          return mix(wet,fog,smoothstep(.02,.9,m))+rim*.10*mist;
        }
        void main(){
          vec2 uv=vUv;
          if(mixv<=0.){ gl_FragColor=vec4(clamp(world(tA,gA,useA,uv),0.,40.),1.); return; }
          vec2 p=(uv-.5)*vec2(aspect,1.);
          float n=fbm(p*2.6+vec2(time*.06,0.))*.75+length(p)*.32;
          float k=mixv*1.5-.22;
          float w=smoothstep(k+.16,k-.16,n);
          float edge=w*(1.-w)*4.;
          vec2 push=p*.10;
          vec3 A=world(tA,gA,useA,uv-push*mixv);
          vec3 B=world(tB,gB,useB,uv+push*(1.-mixv)*.8);
          gl_FragColor=vec4(clamp(mix(A,B,w)+tint*edge*.30,0.,40.),1.);
        }`,
    }));
  }
  setSize(w, h) { this.a.setSize(w, h); this.b.setSize(w, h); this.quad.material.uniforms.aspect.value = w / h; }
  render(renderer, write) {
    const u = this.quad.material.uniforms;
    const draw = (world, rt) => { renderer.shadowMap.needsUpdate = this.cast; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(world.scene, world.camera); };
    if (!this.from) return;
    // only the fogged window needs the blurred copies, and making them every frame is not free
    for (const [w, r] of [[this.from, this.a], [this.to, this.b]]) { const m = !!w?.glass; if (r.texture.generateMipmaps !== m) { r.texture.generateMipmaps = m; r.texture.minFilter = m ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; r.dispose(); } }
    // while one world dissolves into the next, the old one is a still: half the work, and nobody can tell
    if (!this.to || this.still !== this.from) { draw(this.from, this.a); this.still = this.to ? this.from : null; }
    if (this.to) draw(this.to, this.b); else this.still = null;
    u.tA.value = this.a.texture; u.tB.value = this.b.texture;
    u.gA.value = this.from.glass || this.blank; u.useA.value = this.from.glass ? 1 : 0;
    u.gB.value = this.to?.glass || this.blank; u.useB.value = this.to?.glass ? 1 : 0;
    u.mixv.value = this.to ? this.mix : 0;
    renderer.setRenderTarget(write);
    this.quad.render(renderer);
  }
}

export class Stage {
  constructor(canvas, { reduced }) {
    this.reduced = reduced;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    const touch = matchMedia('(pointer:coarse)').matches; this.tablet = touch && Math.min(innerWidth, innerHeight) >= 700; this.mobile = touch && !this.tablet;
    this.ratio = Math.min(devicePixelRatio || 1, 1.5);
    r.setPixelRatio(this.ratio);
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
    this.pass = new WorldPass();
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.5, 0.6, 0.8);
    const full = this.bloom.setSize.bind(this.bloom); this.bloom.setSize = (w, h) => full(w / 2, h / 2); this.composer.addPass(this.pass); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    // the finish: deeper contrast, soft vignette, and a breath of grain so skies never band
    this.finish = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; uniform float time; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; c=mix(c,c*c*(3.-2.*c),.20); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.05); vec2 q=u-.5; c*=1.-dot(q,q)*.42; float g=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*.022; gl_FragColor=vec4(c,1.); }' }); this.composer.addPass(this.finish);
    this.worlds = {}; this.current = null; this.next = null;
    this.pointer = new THREE.Vector2(); this.eased = new THREE.Vector2(); this.halfway = new THREE.Vector2();
    this.ray = new THREE.Raycaster();
    this.time = 0; this.slow = 0;
    this.#listen(canvas);
    addEventListener('resize', () => this.resize());
    this.resize();
  }
  #listen(c) {
    let down = false;
    const send = (type, e) => {
      this.pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
      const w = this.next || this.current;
      w?.pointer?.(type, { ndc: this.pointer.clone(), x: e.clientX, y: e.clientY, down, touch: e.pointerType !== 'mouse' });
    };
    c.addEventListener('pointerdown', (e) => { down = true; try { c.setPointerCapture(e.pointerId); } catch {} send('down', e); });
    addEventListener('pointermove', (e) => { if (e.target === c || down) send('move', e); else this.pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); });
    const up = (e) => { if (down) { down = false; send('up', e); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.w = w; this.h = h; this.aspect = w / h;
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h);
    for (const k in this.worlds) this.fit(this.worlds[k]);
  }
  // Keep the subject in frame on any screen, and lift it above the words on a phone.
  fit(world) {
    const c = world.camera, a = this.aspect;
    const v = world.fov ?? 40, hmin = world.hfov ?? 40;
    const need = 2 * Math.atan(Math.tan(hmin * Math.PI / 360) / a) * 180 / Math.PI;
    c.fov = Math.min(Math.max(v, need), 78); c.aspect = a;
    const s = a < 0.9 ? (world.shiftTall ?? [0, 0.1]) : (world.shift ?? [0, 0]);
    c.setViewOffset(this.w, this.h, -s[0] * this.w, s[1] * this.h, this.w, this.h);
    c.updateProjectionMatrix();
    world.resize?.(this);
  }
  add(id, world) { this.worlds[id] = world; if (world.camera.near === 0.1) world.camera.near = world.near ?? 0.35; world.id = id; this.fit(world); this.#shade(world); return world; }
  // The strongest sun in each world casts real shadows across whatever the camera is looking at.
  #shade(world) {
    let sun = null; world.scene.traverse((o) => { if (o.isDirectionalLight && (!sun || o.intensity > sun.intensity)) sun = o; }); if (!sun || world.flat) return;
    const R = world.reach ?? 17, c = sun.shadow.camera; sun.castShadow = true; sun.shadow.mapSize.setScalar(this.mobile ? 1024 : 2048); c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 110; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3.5; sun.shadow.intensity = world.shade ?? 0.72;
    world.sun = sun; world.sunDir = sun.position.clone().normalize(); world.scene.add(sun.target);
    world.scene.traverse((o) => { if (o.isMesh && (o.material.isMeshLambertMaterial || o.material.isMeshPhongMaterial)) { o.castShadow = !o.material.transparent && !o.userData.noShadow; o.receiveShadow = true; } });
    if (world.floor !== undefined) { const f = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: world.dark ?? '#1a1030', opacity: world.floorShade ?? 0.42, depthWrite: false })); f.position.set(0, world.floor, -25); f.receiveShadow = true; world.scene.add(f); }
  }
  // A world we have left gives its graphics memory back; it is uploaded again if she returns.
  #rest(w) { if (w.id === 'globe') return; w.scene.traverse((o) => { o.getRenderTarget?.().dispose(); if (o.isLight && o.shadow?.map) { o.shadow.map.dispose(); o.shadow.map = null; } o.geometry?.dispose(); if (o.isInstancedMesh) o.dispatchEvent({ type: 'dispose' }); }); w.aimed = null; w.warmed = false; }
  #aim(w) { if (!w?.sun) return; const d = w.camera.getWorldDirection(new THREE.Vector3()); d.y = 0; const c = w.camera.position.clone().addScaledVector(d.normalize(), (w.reach ?? 17) * 0.82); c.y = 1; c.set(Math.round(c.x), 1, Math.round(c.z)); if (w.aimed?.distanceTo(c) < 2.5) return; w.aimed = c; w.sun.target.position.copy(c); w.sun.position.copy(c).addScaledVector(w.sunDir, 50); w.sun.target.updateMatrixWorld(); }
  // Send the next world to the graphics card in small bites while she is looking at this one, so arriving there never stutters.
  async warm(w) {
    if (!w || w.warmed || w === this.current || w === this.next || w.id === 'globe') return; w.warmed = true;
    const all = [], shown = [], cam = w.camera.clone(), R = this.renderer, tick = () => new Promise((r) => requestAnimationFrame(() => r())); w.scene.traverse((o) => { if (!o.visible) { shown.push(o); } if (o.isLight) o.layers.enable(7); else if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && !o.getRenderTarget) all.push(o); });
    const rt = (this.tiny ||= new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType })); cam.layers.set(7); let i = 0;
    while (i < all.length) { await tick(); if (this.next || this.current === w) { await new Promise((r) => setTimeout(r, 200)); if (this.current === w || this.next === w) break; continue; } const bite = []; let n = 0; while (i < all.length && n < 60000 && bite.length < 24) { const o = all[i++]; n += o.geometry?.attributes?.position?.count || 0; bite.push([o, o.frustumCulled]); o.frustumCulled = false; o.layers.enable(7); } for (const o of shown) o.visible = true; R.shadowMap.needsUpdate = false; const t = R.getRenderTarget(); R.setRenderTarget(rt); R.render(w.scene, cam); R.setRenderTarget(t); for (const o of shown) o.visible = false; for (const [o, c] of bite) { o.frustumCulled = c; o.layers.disable(7); } }
  }
  cast(ndc) { const w = this.next || this.current; w.camera.updateMatrixWorld(); this.ray.setFromCamera(ndc, w.camera); return this.ray; }
  go(id, seconds = 1.8) {
    const w = this.worlds[id];
    if (!w || w === (this.next || this.current)) return Promise.resolve();
    if (this.next) this.#finish();
    w.enter?.();
    if (!this.current) { this.current = w; return Promise.resolve(); }
    this.next = w; this.tt = 0; this.td = this.reduced ? 0.6 : seconds;
    return new Promise((res) => { this.onEnd = res; });
  }
  #finish() { const old = this.current; if (old !== this.next) this.#rest(old); this.after2 = () => this.pass.b.dispose(); this.current = this.next; this.next = null; old.leave?.(); this.onEnd?.(); this.onEnd = null; }
  frame(dt) {
    this.time += dt;
    // eased twice, so a finger landing far away never yanks the camera
    this.halfway.lerp(this.pointer, 1 - Math.exp(-dt * 3.2)); this.eased.lerp(this.halfway, 1 - Math.exp(-dt * 3.2));
    const still = this.reduced ? 0 : 1;
    const e = { x: this.eased.x * still, y: this.eased.y * still };
    if (!this.next) this.current?.update(dt, this.time, e);
    if (this.next) {
      this.next.update(dt, this.time, e);
      this.tt += dt / this.td;
      if (this.tt >= 1) this.#finish();
    }
    if (!this.current) return;
    this.#aim(this.current); this.#aim(this.next); this.beat = (this.beat || 0) + 1; this.pass.cast = !!this.next || this.beat % (this.mobile ? 4 : 2) === 0; this.finish.uniforms.time.value = this.time;
    this.pass.from = this.current; this.pass.to = this.next;
    const t = this.next ? this.tt : 0;
    this.pass.mix = t * t * (3 - 2 * t);
    this.pass.quad.material.uniforms.time.value = this.time;
    const A = this.current.bloom || [0.5, 0.6, 0.8], B = this.next?.bloom || A;
    const L = (i) => A[i] + (B[i] - A[i]) * this.pass.mix;
    this.bloom.strength = L(0); this.bloom.radius = L(1); this.bloom.threshold = L(2);
    this.composer.render(); if (this.after2 && !this.next) { this.after2(); this.after2 = null; } if (this.after) { const f = this.after; this.after = null; f(); }
    // If the device struggles, quietly draw fewer pixels.
    if (this.next) { this.n = this.sum = 0; return; } const now = performance.now(), gap = now - (this.was || now); this.was = now; if (gap > 150) return;
    this.sum = (this.sum || 0) + gap; if ((this.n = (this.n || 0) + 1) < 36) return; const mean = this.sum / this.n; this.n = this.sum = 0;
    if (mean > 19.5 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio * (mean > 27 ? 0.75 : 0.88)); this.renderer.setPixelRatio(this.ratio); this.resize(); }
  }
}
