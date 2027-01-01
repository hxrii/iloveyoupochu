// One renderer, many worlds. Worlds dissolve into each other like mist.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { NOISE, beat } from './kit.js';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
// One world melting into the next, and Delhi's fogged window. Only runs while one of those is happening.
const melt = (glass) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
  uniforms: { tA: { value: null }, tB: { value: null }, mixv: { value: 0 }, aspect: { value: 1 }, time: { value: 0 }, tint: { value: new THREE.Color('#ff9fb5') }, gA: { value: null }, gB: { value: null }, useA: { value: 0 }, useB: { value: 0 }, mist: { value: new THREE.Color('#c9cfe0') } }, vertexShader: VERT, defines: glass ? { GLASS: 1 } : {},
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tA,tB; uniform float mixv,aspect,time; uniform vec3 tint; ${NOISE}
    #ifdef GLASS
    uniform sampler2D gA,gB; uniform float useA,useB; uniform vec3 mist;
    // blurred light, beads of water, and the clear path a finger leaves
    vec3 world(sampler2D t, sampler2D g, float use, vec2 uv){
      if(use<.5) return texture2D(t,uv).rgb;
      float m=texture2D(g,uv).r; vec2 e=vec2(.0025,.0025*aspect);
      vec2 grad=vec2(texture2D(g,uv+vec2(e.x,0.)).r-texture2D(g,uv-vec2(e.x,0.)).r, texture2D(g,uv+vec2(0.,e.y)).r-texture2D(g,uv-vec2(0.,e.y)).r);
      vec2 q=uv*vec2(aspect,1.);
      float bead=smoothstep(.62,.9,vnoise(q*95.))*.6+smoothstep(.7,.95,vnoise(q*210.+9.))*.4;
      vec2 j=(vec2(vnoise(q*160.),vnoise(q*160.+37.))-.5)*.02;
      vec3 blur=textureLod(t,uv+j,5.2).rgb*.5+textureLod(t,uv-j*1.7,6.2).rgb*.5;
      vec3 fog=blur*.62+mist*(.30+.10*fbm(q*2.3))+bead*.035;
      vec3 wet=texture2D(t,uv-grad*.05).rgb;
      float rim=clamp(dot(grad,normalize(vec2(-.5,1.))),-1.,1.);
      return mix(wet,fog,smoothstep(.02,.9,m))+rim*.10*mist;
    }
    #define SA(u) world(tA,gA,useA,u)
    #define SB(u) world(tB,gB,useB,u)
    #else
    #define SA(u) texture2D(tA,u).rgb
    #define SB(u) texture2D(tB,u).rgb
    #endif
    void main(){
      vec2 uv=vUv; if(mixv<=0.){ gl_FragColor=vec4(clamp(SA(uv),0.,40.),1.); return; }
      vec2 p=(uv-.5)*vec2(aspect,1.);
      float n=fbm(p*2.6+vec2(time*.06,0.))*.75+length(p)*.32, k=mixv*1.5-.22, w=smoothstep(k+.16,k-.16,n), edge=w*(1.-w)*4.;
      vec2 push=p*.10; vec3 A=SA(uv-push*mixv), B=SB(uv+push*(1.-mixv)*.8);
      gl_FragColor=vec4(clamp(mix(A,B,w)+tint*edge*.30,0.,40.),1.);
    }` });
// Everything else in a single pass straight to the screen: glow, tone, contrast, vignette, and a breath of grain so skies never band.
const finish = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
  uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, time: { value: 0 } }, vertexShader: VERT,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse,tBloom; uniform float time;
    void main(){
      vec4 g=texture2D(tBloom,vUv); gl_FragColor=vec4(clamp(texture2D(tDiffuse,vUv).rgb,0.,40.)+g.rgb*g.a,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 c=gl_FragColor.rgb; c=mix(c,c*c*(3.-2.*c),.20); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.05); vec2 q=vUv-.5; c*=1.-dot(q,q)*.42;
      float n=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(n-.5)*.022,1.);
    }` });
// The glow, kept to itself instead of being painted back over a full-size picture.
class Glow extends UnrealBloomPass {
  constructor() {
    super(new THREE.Vector2(4, 4), 0.5, 0.6, 0.8);
    for (const t of [this.renderTargetBright, ...this.renderTargetsHorizontal, ...this.renderTargetsVertical]) t.depthBuffer = false;
    const m = this.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'clamp( texture2D( tDiffuse, vUv ), 0., 40. )');
  }
  get texture() { return this.renderTargetsHorizontal[0].texture; }
  make(r, source) {
    const q = this._fsQuad, put = (m, t) => { q.material = m; r.setRenderTarget(t); q.render(r); }, X = UnrealBloomPass.BlurDirectionX, Y = UnrealBloomPass.BlurDirectionY;
    this.highPassUniforms.tDiffuse.value = source; this.highPassUniforms.luminosityThreshold.value = this.threshold; put(this.materialHighPassFilter, this.renderTargetBright);
    let from = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) { const m = this.separableBlurMaterials[i], u = m.uniforms, h = this.renderTargetsHorizontal[i], v = this.renderTargetsVertical[i]; u.colorTexture.value = from.texture; u.direction.value = X; put(m, h); u.colorTexture.value = h.texture; u.direction.value = Y; put(m, v); from = v; }
    const c = this.compositeMaterial; c.uniforms.bloomStrength.value = this.strength; c.uniforms.bloomRadius.value = this.radius; c.uniforms.bloomTintColors.value = this.bloomTintColors; put(c, this.renderTargetsHorizontal[0]);
  }
}

const BLOOM = [0.5, 0.6, 0.8];
export class Stage {
  constructor(canvas, { reduced }) {
    this.reduced = reduced;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    const touch = matchMedia('(pointer:coarse)').matches; this.tablet = touch && Math.min(innerWidth, innerHeight) >= 700; this.mobile = touch && !this.tablet;
    this.ratio = this.top = this.best = Math.min(devicePixelRatio || 1, 1.5);
    r.setPixelRatio(this.ratio);
    const half = { type: THREE.HalfFloatType, generateMipmaps: false }, full = () => new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 4, resolveDepthBuffer: false });
    this.a = full(); this.b = full(); this.mid = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false });
    this.tiny = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType });
    this.bloom = new Glow(); this.melt = melt(); this.window = melt(true); this.quad = new FullScreenQuad(this.melt); for (const m of [this.melt, this.window]) { this.quad.material = m; r.setRenderTarget(this.tiny); this.quad.render(r); } r.setRenderTarget(null); /* ready before they are needed */ this.finish = new FullScreenQuad(finish());
    this.worlds = {}; this.current = null; this.next = null;
    this.pointer = new THREE.Vector2(); this.eased = new THREE.Vector2(); this.halfway = new THREE.Vector2();
    this.ray = new THREE.Raycaster();
    this.time = 0; this.look = new THREE.Vector3(); this.spot = new THREE.Vector3();
    this.#listen(canvas);
    // Safari sends a burst of these as its toolbar slides; answer once, and only if the size really changed
    let due = 0; addEventListener('resize', () => { cancelAnimationFrame(due); due = requestAnimationFrame(() => { if (innerWidth !== this.w || innerHeight !== this.h) this.resize(); }); });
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
    this.#size();
    for (const k in this.worlds) this.fit(this.worlds[k]);
  }
  #size() {
    const W = Math.round(this.w * this.ratio), H = Math.round(this.h * this.ratio); this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(this.w, this.h, false);
    for (const t of [this.a, this.b, this.mid]) t.setSize(W, H); this.bloom.setSize(W / 2, H / 2); this.melt.uniforms.aspect.value = this.window.uniforms.aspect.value = this.w / this.h; this.still = null;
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
  #aim(w) { if (!w?.sun) return; const d = w.camera.getWorldDirection(this.look); d.y = 0; const c = this.spot.copy(w.camera.position).addScaledVector(d.normalize(), (w.reach ?? 17) * 0.82); c.y = 1; c.set(Math.round(c.x), 1, Math.round(c.z)); if (w.aimed?.distanceTo(c) < 2.5) return; w.aimed = c.clone(); w.sun.target.position.copy(c); w.sun.position.copy(c).addScaledVector(w.sunDir, 50); w.sun.target.updateMatrixWorld(); }
  // Send the next world to the graphics card in small bites while she is looking at this one, so arriving there never stutters.
  async warm(w) {
    if (!w || w.warmed || w === this.current || w === this.next || w.id === 'globe') return; w.warmed = true;
    const all = [], shown = [], cam = w.camera.clone(), R = this.renderer, tick = () => new Promise((r) => requestAnimationFrame(() => r())); w.scene.traverse((o) => { if (!o.visible) { shown.push(o); } if (o.isLight) o.layers.enable(7); else if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && !o.getRenderTarget) all.push(o); });
    const rt = this.tiny; cam.layers.set(7); let i = 0;
    while (i < all.length) { await tick(); if (this.next || this.current === w) { await new Promise((r) => setTimeout(r, 200)); if (this.current === w || this.next === w) break; continue; } const bite = []; let n = 0; while (i < all.length && n < 60000 && bite.length < 24) { const o = all[i++]; n += o.geometry?.attributes?.position?.count || 0; bite.push([o, o.frustumCulled]); o.frustumCulled = false; o.layers.enable(7); } for (const o of shown) o.visible = true; R.shadowMap.needsUpdate = false; const t = R.getRenderTarget(); R.setRenderTarget(rt); R.render(w.scene, cam); R.setRenderTarget(t); for (const o of shown) o.visible = false; for (const [o, c] of bite) { o.frustumCulled = c; o.layers.disable(7); } }
  }
  cast(ndc) { const w = this.next || this.current; w.camera.updateMatrixWorld(); this.ray.setFromCamera(ndc, w.camera); return this.ray; }
  go(id, seconds = 1.8) {
    const w = this.worlds[id];
    if (!w || w === (this.next || this.current)) return Promise.resolve();
    if (this.next) this.#finish();
    w.enter?.();
    if (!this.current) { this.current = w; return Promise.resolve(); }
    // sharpness changes here, hidden under the dissolve
    if (!this.stuck) { this.before = 0; this.#sharp(Math.min(w.ratio ?? this.best, this.best)); }
    this.next = w; this.tt = 0; this.td = this.reduced ? 0.6 : seconds;
    return new Promise((res) => { this.onEnd = res; });
  }
  #finish() { const old = this.current; if (old !== this.next) this.#rest(old); this.after2 = () => { this.b.dispose(); this.mid.dispose(); }; this.current = this.next; this.next = null; old.leave?.(); this.onEnd?.(); this.onEnd = null; }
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
    this.#aim(this.current); this.#aim(this.next); this.#paint();
    if (this.after2 && !this.next) { this.after2(); this.after2 = null; } if (this.after) { const f = this.after; this.after = null; f(); }
    this.#pace();
  }
  #draw(w, rt) {
    const R = this.renderer, fresh = this.shown !== w; this.shown = w; beat.n++;
    // shadows and reflections take turns, so no frame carries both (the first one in a world does)
    R.shadowMap.needsUpdate = fresh || beat.n % (this.mobile ? 4 : 2) === 0; R.setRenderTarget(rt); R.clear(); R.render(w.scene, w.camera);
  }
  #paint() {
    const R = this.renderer, A = this.current, B = this.next, t = B ? this.tt : 0, mix = t * t * (3 - 2 * t), glass = !!(A.glass || B?.glass); let out = this.a;
    // only the fogged window needs blurred copies of the picture
    for (const [w, r] of [[A, this.a], [B, this.b]]) { const m = !!w?.glass; if (w && r.texture.generateMipmaps !== m) { r.texture.generateMipmaps = m; r.texture.minFilter = m ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; r.dispose(); this.still = null; } }
    // while one world dissolves into the next, the old one is a still: half the work, and nobody can tell
    if (!B) { this.#draw(A, this.a); this.still = null; }
    else {
      if (this.still !== A) { this.#draw(A, this.a); this.still = A; } this.#draw(B, this.b);
    }
    if (B || glass) {
      const m = glass ? this.window : this.melt, u = m.uniforms; u.tA.value = this.a.texture; u.tB.value = this.b.texture; u.mixv.value = B ? Math.max(mix, 1e-5) : 0; u.time.value = this.time;
      if (glass) { u.gA.value = A.glass || null; u.useA.value = A.glass ? 1 : 0; u.gB.value = B?.glass || null; u.useB.value = B?.glass ? 1 : 0; }
      out = this.mid; this.quad.material = m; R.setRenderTarget(out); this.quad.render(R);
    }
    const a = A.bloom || BLOOM, b = B?.bloom || a; this.bloom.strength = a[0] + (b[0] - a[0]) * mix; this.bloom.radius = a[1] + (b[1] - a[1]) * mix; this.bloom.threshold = a[2] + (b[2] - a[2]) * mix; this.bloom.make(R, out.texture);
    const f = this.finish.material.uniforms; f.tDiffuse.value = out.texture; f.tBloom.value = this.bloom.texture; f.time.value = this.time; R.setRenderTarget(null); this.finish.render(R);
  }
  // If the device struggles, quietly draw fewer pixels. A heavy place only softens itself; two heavy places mean the device is slow.
  #pace() {
    if (this.next) { this.n = this.sum = this.was = 0; return; } const now = performance.now(), gap = now - (this.was || now); this.was = now; if (!gap || gap > 150) return;
    this.sum = (this.sum || 0) + gap; if ((this.n = (this.n || 0) + 1) < 36) return; const mean = this.sum / this.n, w = this.current; this.n = this.sum = 0;
    if (this.capped) { if (mean > this.capped * 1.12) { this.capped = 0; this.stuck = true; this.#sharp(1); } return; } // it was not a cap after all
    if (mean <= 19.5) { this.before = 0; return; }
    if (this.ratio > 1) { this.before ||= mean; this.#sharp(Math.max(1, this.ratio * (mean > 27 ? 0.75 : 0.88))); w.ratio = this.ratio; if (!this.heavy) this.heavy = w; else if (this.heavy !== w) this.best = this.ratio; }
    // fewer pixels changed nothing: it is Low Power Mode holding Safari at 30, so give the sharp picture back
    else if (!this.stuck && this.before && mean > this.before * 0.94) { this.capped = mean; w.ratio = undefined; this.#sharp(this.best = this.top); }
  }
  #sharp(r) { if (Math.abs(r - this.ratio) < 0.01) return; this.ratio = r; this.#size(); }
}
