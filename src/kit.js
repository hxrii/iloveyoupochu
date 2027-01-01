// Shared materials, shapes and small helpers for every world.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Every solid surface in every world: fine texture, a little relief, darker undersides, light catching the edges.
{
  const n = 32, d = new Uint8Array(n * n * n), q = new Float32Array(16 ** 3); let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < q.length; i++) q[i] = rnd(); const at = (x, y, z) => q[(x & 15) + (y & 15) * 16 + (z & 15) * 256];
  for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const f = (v) => (v & 1) * 0.5, X = x >> 1, Y = y >> 1, Z = z >> 1, a = f(x), b = f(y), c = f(z), l = (p, r2, t) => p + (r2 - p) * t; d[i] = 255 * l(l(l(at(X, Y, Z), at(X + 1, Y, Z), a), l(at(X, Y + 1, Z), at(X + 1, Y + 1, Z), a), b), l(l(at(X, Y, Z + 1), at(X + 1, Y, Z + 1), a), l(at(X, Y + 1, Z + 1), at(X + 1, Y + 1, Z + 1), a), b), c); }
  const grain = new THREE.Data3DTexture(d, n, n, n); grain.format = THREE.RedFormat; grain.wrapS = grain.wrapT = grain.wrapR = THREE.RepeatWrapping; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.magFilter = THREE.LinearFilter; grain.generateMipmaps = true; grain.unpackAlignment = 1; grain.needsUpdate = true; THREE.ShaderLib.lambert.uniforms.grain = { value: grain };
  const L = THREE.ShaderLib.lambert, put = (k, at, txt, after = true) => { L[k] = L[k].replace(at, after ? `${at}\n${txt}` : `${txt}\n${at}`); };
  put('vertexShader', '#include <common>', 'varying vec3 vOp;'); put('vertexShader', '#include <project_vertex>', 'vOp=position;\n#ifdef USE_INSTANCING\nvOp+=instanceMatrix[3].xyz*.37;\n#endif');
  put('fragmentShader', '#include <common>', `varying vec3 vOp; uniform highp sampler3D grain; float n3(vec3 x){ return textureLod(grain,x*.0625,0.).r; }`);
  put('fragmentShader', '#include <normal_fragment_maps>', `{ vec3 q=vOp+31.7; float w=length(fwidth(q)); float a=w<1.?(n3(q*1.7)-.5)*smoothstep(1.,.4,w):0., b=w<.16?(n3(q*7.)-.5)*smoothstep(.16,.04,w):0., c=w<.034?(n3(q*34.)-.5)*smoothstep(.034,.008,w):0.;
      diffuseColor.rgb*=1.+a*.24+b*.17+c*.15; float h=b*.022+c*.006; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(dt)*normal-g*.6); }`);
  put('fragmentShader', '#include <opaque_fragment>', `{ vec3 nw=inverseTransformDirection(normal,viewMatrix); float f=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.2); outgoingLight*=mix(.78,1.07,smoothstep(-1.,.7,nw.y)); outgoingLight+=(diffuseColor.rgb*.7+.06)*f*.42*(.4+.6*smoothstep(-.4,.8,nw.y)); }`, false);
}

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const C = (c) => new THREE.Color(c);
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// ── noise, in JS and in GLSL ─────────────────────────────────
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g);
}
export function fbm(x, y, o = 5) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; a *= 0.5; } return s; }
export function ridged(x, y, o = 5) { let a = 0.5, s = 0, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y) * 2 - 1); n *= n * w; w = clamp(n * 2); s += a * n; x = x * 2.07 + 11.3; y = y * 2.07 + 5.1; a *= 0.5; } return s; }
export const NOISE = `
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,3.7); a*=.5; } return s; }`;

// ── sky ──────────────────────────────────────────────────────
export function makeSky(o) {
  const d = { top: '#0b1236', mid: '#3a3a78', low: '#ff9a76', sunCol: '#ffd9a0', sun: [0.2, 0.05, -1], sunSize: 0.03, glow: 1, cloud: 0.5, cloudCol: '#ff8f8f', stars: 0, milky: 0, ...o };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: C(d.top) }, mid: { value: C(d.mid) }, low: { value: C(d.low) }, sunCol: { value: C(d.sunCol) }, cloudCol: { value: C(d.cloudCol) },
      sun: { value: new THREE.Vector3(...d.sun).normalize() }, sunSize: { value: d.sunSize }, glow: { value: d.glow }, cloud: { value: d.cloud },
      stars: { value: d.stars }, milky: { value: d.milky }, time: { value: 0 },
    },
    vertexShader: 'varying vec3 vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vD=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: `
      varying vec3 vD; uniform vec3 top,mid,low,sunCol,cloudCol,sun; uniform float sunSize,glow,cloud,stars,milky,time; ${NOISE}
      float starLayer(vec3 d,float s,float dens){
        vec3 a=abs(d); vec2 uv; float f;
        if(a.y>a.x&&a.y>a.z){uv=d.xz/a.y;f=1.;} else if(a.x>a.z){uv=d.zy/a.x;f=2.+step(0.,d.x);} else {uv=d.xy/a.z;f=4.+step(0.,d.z);}
        uv=uv*s+f*31.7; vec2 i=floor(uv),g=fract(uv)-.5; float h=hash(i);
        if(h>dens) return 0.;
        vec2 o=(vec2(hash(i+3.1),hash(i+7.7))-.5)*.7; float r=length(g-o);
        float tw=.65+.35*sin(time*(1.+h*40.)+h*600.);
        return smoothstep(.10,.0,r)*tw*(.35+.65*hash(i+1.3));
      }
      void main(){
        vec3 d=normalize(vD); float y=max(d.y,0.);
        vec3 c=mix(low,mid,smoothstep(0.,.26,y)); c=mix(c,top,smoothstep(.16,.75,y));
        float s=max(dot(d,sun),0.);
        c+=sunCol*(pow(s,6.)*.22+pow(s,48.)*.45)*glow;
        if(cloud>0.){
          vec2 q=vec2(atan(d.x,-d.z)*3.2,d.y*13.); q.x+=time*.008;
          float n=fbm(q*vec2(.8,1.)+fbm(q*.7)*1.4);
          float k=smoothstep(.48,.78,n)*smoothstep(.0,.06,d.y)*smoothstep(.62,.12,d.y)*cloud;
          c=mix(c,cloudCol*(.72+.5*pow(s,3.)),k);
        }
        c+=sunCol*smoothstep(sunSize,sunSize*.82,acos(min(s,1.)))*glow*1.3*step(.0001,sunSize);
        if(milky>0.){
          vec3 ax=normalize(vec3(.72,.42,.35)); float b=dot(d,ax); vec2 q=vec2(dot(d,normalize(vec3(-.5,.86,0.))),dot(d,normalize(vec3(.4,.3,-.87))))*2.6+b*1.5;
          float n=fbm(q*1.6+4.), n2=fbm(q*4.5+1.);
          float band=exp(-b*b*16.); float dust=smoothstep(.42,.7,fbm(q*2.4+12.))*exp(-b*b*90.);
          vec3 mw=mix(vec3(.16,.22,.46),vec3(.62,.38,.46),smoothstep(.3,.75,n))*band*(.25+n*n2*2.2);
          c+=mw*.62*(1.-dust*.85)*milky*smoothstep(-.02,.25,d.y);
        }
        if(stars>0.){ float z=smoothstep(.0,.22,d.y);
          c+=(starLayer(d,46.,.22)*1.3+starLayer(d,110.,.3)*.6)*vec3(.95,.96,1.)*stars*z; }
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), m);
  mesh.renderOrder = 4; /* last of the solid things, so it is only painted where nothing covers it */ mesh.frustumCulled = false; mesh.u = m.uniforms;
  return mesh;
}

// ── water that really reflects, with rings where you touch it ─
export const beat = { n: 0 }; // one tick per drawn picture
export function makeWater(w, h, o = {}, res = 1024) {
  const u = {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    ice: { value: o.ice || 0 }, deep: { value: C(o.deep || '#0c2036') }, haze: { value: C(o.haze || '#ff9a76') }, hazeFar: { value: o.far || 130 },
    glit: { value: C(o.glitter || '#ffd9a0') }, sun: { value: new THREE.Vector3(...(o.sun || [0.2, 0.05, -1])).normalize() },
    wave: { value: o.wave ?? 1 }, flow: { value: 0 }, time: { value: 0 }, mirror: { value: o.mirror ?? 0.9 },
    rings: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)) },
  };
  const mesh = new Reflector(new THREE.PlaneGeometry(w, h), {
    textureWidth: res, textureHeight: res, clipBias: 0.002, multisample: 2,
    shader: {
      name: 'Water', uniforms: u,
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; void main(){ vR=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform vec3 color,deep,haze,glit,sun; uniform float wave,flow,time,hazeFar,mirror,ice; uniform vec4 rings[10];
        varying vec4 vR; varying vec3 vW; ${NOISE}
        float cracks(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=vec2(hash(i+g),hash(i+g+41.)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }
        float H(vec2 p){ return vnoise(p*vec2(.55,1.5)+time*vec2(.16,.34))*.6+vnoise(p*vec2(1.5,3.6)-time*vec2(.22,.5))*.28+vnoise(p*vec2(4.,8.)+time*.7)*.1; }
        void main(){
          vec2 p=vW.xz-vec2(0.,flow); float dist=length(vW-cameraPosition); float e=.06+dist*.004;
          float h=H(p); vec2 g=vec2(H(p+vec2(e,0.))-h,H(p+vec2(0.,e))-h)/e*wave;
          for(int i=0;i<10;i++){ float a=time-rings[i].z; if(a<0.||a>7.) continue;
            vec2 v=p-rings[i].xy; float d=length(v)+.001; float fr=a*1.5;
            float env=exp(-pow((d-fr*.75)/(.35+fr*.32),2.))*exp(-a*.62)*rings[i].w;
            g+=v/d*cos((d-fr)*9.)*env*2.2; }
          float fade=1./(1.+dist*.035);
          vec3 n=normalize(vec3(-g.x*.16*fade,1.,-g.y*.16*fade));
          vec3 V=normalize(cameraPosition-vW);
          vec2 uv=vR.xy/vR.w+n.xz*vec2(.34,.5);
          vec3 R=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
          float f=pow(clamp(1.-dot(n,V),0.,1.),3.);
          vec3 c=mix(deep,R,mix(.32,mirror,smoothstep(0.,.75,f)));
          if(ice>0.){ vec2 q=p*vec2(.16,.3)+(vec2(fbm(p*.25),fbm(p*.25+9.))-.5)*1.6; float near=exp(-dist*.018);
            float snow=smoothstep(.46,.68,fbm(p*vec2(.07,.2)+3.)); c=mix(c,vec3(.17,.34,.62),.26*ice); c=mix(c,vec3(.50,.62,.92),snow*.5*ice);
            float k=smoothstep(.055,.0,cracks(q))*.8+smoothstep(.05,.0,cracks(q*2.7+5.))*.3*near; c+=vec3(.55,.72,1.)*k*(.15+.5*near)*ice; }
          vec3 hv=normalize(V+sun); float sp=pow(max(dot(normalize(vec3(-g.x*.5*fade,1.,-g.y*.5*fade)),hv),0.),240.);
          c+=glit*sp*.9;
          c=mix(c,haze,smoothstep(hazeFar*.35,hazeFar,dist));
          gl_FragColor=vec4(c,1.);
        }`,
    },
  });
  mesh.rotation.x = -Math.PI / 2; mesh.u = mesh.material.uniforms; mesh.getRenderTarget().resolveDepthBuffer = false;
  // the reflection refreshes every other picture; it is stored with its own viewpoint, so it never slides
  const reflect = mesh.onBeforeRender; let at = -9; mesh.onBeforeRender = (...a) => { const d = beat.n - at; if (d >= 0 && d < 3 && beat.n % 2 === 0) return; at = beat.n; reflect.apply(mesh, a); };
  let n = 0;
  mesh.ring = (x, z, s = 1) => { mesh.u.rings.value[n++ % 10].set(x, z - mesh.u.flow.value, mesh.u.time.value, s); };
  return mesh;
}

// ── shapes ───────────────────────────────────────────────────
export function loft(fn, nu, nv) {
  const p = [], uv = [], ix = [], v = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { fn(i / nu, j / nv, v); p.push(v.x, v.y, v.z); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
// Collect painted parts, then bake them into a single mesh.
export class Parts {
  constructor() { this.list = []; }
  add(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)));
    const c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.list.push(g); return this;
  }
  box(w, h, d, color, at, rot) { return this.add(new THREE.BoxGeometry(w, h, d), color, { at, rot }); }
  geo() { return mergeGeometries(this.list); }
  mesh(mat) { return new THREE.Mesh(this.geo(), mat || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); }
}
const clock = { value: 0 };
export const tickWind = (t) => { clock.value = t; };
export function windy(mat, amt) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.wt = clock;
    s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph=0.;
      #ifdef USE_INSTANCING
        ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z;
      #endif
      float hh=max(position.y,0.); transformed.x+=sin(wt*.9+ph+position.z*.3)*hh*hh*${amt.toFixed(5)}; transformed.y+=sin(wt*1.6+ph+position.x*1.3)*length(position.xz)*hh*${(amt * 0.9).toFixed(5)}; }`);
  };
  return mat;
}
export function palmGeometry(seed, { trunk = '#3a2530', leaf = '#1f4a3c', leaf2 = '#3f7a4a', h = 6 } = {}) {
  const r = rng(seed), P = new Parts(), lean = 0.6 + r() * 1.6;
  const at = (t) => new THREE.Vector3(lean * t * t, h * t, 0);
  P.add(loft((u, v, o) => { const c = at(u), a = v * TAU, q = lerp(0.19, 0.085, u) * (1 + 0.08 * Math.sin(u * 70)); o.set(c.x + Math.cos(a) * q, c.y, Math.sin(a) * q); }, 22, 7), trunk);
  const top = at(1), tri = (col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const A = [], B = [];
  const N = 17;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU * 2.0 + r() * 0.5, L = 2.5 + r() * 0.8, up = 0.15 + (i / N) * 1.9, dr = 1.7 + r() * 0.9;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-dir.z, 0, dir.x);
    const pt = (s) => top.clone().addScaledVector(dir, L * s * (1 - 0.18 * s)).add(new THREE.Vector3(0, up * s - dr * s * s, 0));
    const K = 20;
    for (let k = 1; k < K; k++) {
      const s = k / K, p = pt(s), q = pt(s + 0.034), l = 0.85 * Math.sin(Math.PI * Math.pow(s, 0.7)) + 0.12;
      for (const sg of [-1, 1]) {
        const tip = p.clone().addScaledVector(side, sg * l * 0.75).addScaledVector(dir, l * 0.45); tip.y -= l * (0.35 + 0.3 * s);
        (i % 3 ? A : B).push(p.x, p.y, p.z, q.x, q.y, q.z, tip.x, tip.y, tip.z);
      }
    }
  }
  P.add(tri(A), leaf).add(tri(B), leaf2);
  for (let i = 0; i < 5; i++) P.add(new THREE.SphereGeometry(0.15, 8, 6), '#6b4a2c', { at: [top.x + Math.cos(i * 1.3) * 0.2, top.y - 0.16, Math.sin(i * 1.3) * 0.2] });
  return P.geo();
}
export function scatter(geo, mat, list) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D();
  list.forEach((q, i) => { d.position.set(q[0], q[1], q[2]); d.rotation.set(0, q[3] || 0, 0); d.scale.setScalar(q[4] || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.frustumCulled = false; return m;
}
// She is very fair; he is wheat-brown.
export const FAIR = '#ffdcc8', TAN = '#8f5f48';
// A rounded limb between two points.
export function limb(P, a, b, r, c) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q), m = A.add(B).multiplyScalar(0.5); P.add(new THREE.CapsuleGeometry(r, d.length(), 5, 10), c, { at: m.toArray(), rot: [e.x, e.y, e.z] }); return P; }
// The two of us. Somewhere in every place.
export function us({ sit = false, apart = 0.42, vest = false, up = false, bags = false, one: only = 0, hc = '#f0367a', mc = '#2f57a8', coat = false, skip = [], bust = false, knees = false } = {}) {
  const P = new Parts(), hair = '#17101a';
  const one = (x, top, her) => {
    const s = her ? 0.94 : 1.02, y = sit ? 0.12 : 0.62, skin = her ? FAIR : TAN, leg = her ? '#3d4f86' : '#26314f';
    if (bust) { /* only the top half is seen */ } else if (knees) { for (const q of [-1, 1]) { const k = q < 0 ? 0 : 0.07; limb(P, [x + q * 0.085, 0.13, 0.03], [x + q * 0.1, 0.37 - k, 0.34 + k], 0.075, leg); limb(P, [x + q * 0.1, 0.37 - k, 0.34 + k], [x + q * 0.1, 0.1, 0.5 + k * 2.4], 0.06, leg); P.add(new THREE.SphereGeometry(0.08, 12, 8), her ? '#fff1f4' : '#f4f6ff', { at: [x + q * 0.1, 0.055, 0.55 + k * 2.4], scale: [0.85, 0.66, 1.45] }); } } else if (sit) { for (const q of [-0.07, 0.07]) P.add(new THREE.CapsuleGeometry(0.07, 0.34, 4, 8), her ? '#2c2340' : '#1d2438', { at: [x + q, 0.1, 0.2], rot: [Math.PI / 2, 0, 0] }); }
    else for (const q of [-0.07, 0.07]) P.add(new THREE.CapsuleGeometry(0.065, 0.5, 4, 8), her ? '#2c2340' : '#1d2438', { at: [x + q, 0.32, 0] });
    P.add(new THREE.CapsuleGeometry(0.155 * s, 0.32 * s, 6, 12), top, { at: [x, y + 0.26, 0] });
    for (const q of [-1, 1]) if (skip.includes(q)) continue; else if (up) { P.add(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), top, { at: [x + q * 0.26 * s, y + 0.58, 0], rot: [0, 0, -q * 0.45] }); P.add(new THREE.CapsuleGeometry(0.04, 0.24, 4, 8), skin, { at: [x + q * 0.31 * s, y + 0.9, 0], rot: [0, 0, q * 0.15] }); } else P.add(new THREE.CapsuleGeometry(0.05, 0.32, 4, 8), top, { at: [x + q * 0.18 * s, y + 0.22, 0.03], rot: [0.15, 0, q * 0.2] });
    if (bags) { P.add(new THREE.CapsuleGeometry(0.15, 0.2, 4, 10), her ? '#ffb62e' : '#3c8f6a', { at: [x, y + 0.24, -0.2], scale: [1, 1, 0.62] }); P.add(new THREE.CapsuleGeometry(0.09, 0.08, 4, 8), her ? '#e8862a' : '#2c6d50', { at: [x, y + 0.15, -0.3], scale: [1, 1, 0.5] }); }
    P.add(new THREE.SphereGeometry(0.125, 20, 16), skin, { at: [x, y + 0.66 * s, 0] }); P.add(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10), skin, { at: [x, y + 0.53 * s, 0] }); P.add(new THREE.TorusGeometry(0.075, 0.026, 6, 16), her ? '#ffd9e6' : '#1f3d78', { at: [x, y + 0.49 * s, 0.005], rot: [Math.PI / 2, 0, 0] });
    for (const q of [-1, 1]) { P.add(new THREE.SphereGeometry(0.028, 8, 6), skin, { at: [x + q * 0.125, y + 0.65 * s, 0] }); if (skip.includes(q)) { /* drawn by the scene */ } else if (!up) P.add(new THREE.SphereGeometry(0.05, 10, 8), skin, { at: [x + q * 0.225 * s, y + 0.005, 0.06] }); else P.add(new THREE.SphereGeometry(0.052, 10, 8), skin, { at: [x + q * 0.29 * s, y + 1.06, 0] }); if (!bust && !knees) P.add(new THREE.SphereGeometry(0.082, 12, 8), her ? '#fff1f4' : '#f4f6ff', { at: sit ? [x + q * 0.07, 0.12, 0.46] : [x + q * 0.07, 0.05, 0.045], scale: sit ? [0.85, 1.25, 0.7] : [0.85, 0.62, 1.4] }); }
    if (!her) P.add(new THREE.SphereGeometry(0.1, 12, 8), hair, { at: [x + 0.015, y + 0.8 * s, 0.015], scale: [1.2, 0.6, 1.1] }); else if (!sit) P.add(new THREE.CylinderGeometry(0.155, 0.235, 0.26, 18, 1, true), top, { at: [x, y + 0.02, 0] });
    P.add(new THREE.SphereGeometry(0.142, 16, 12), hair, { at: [x, y + 0.69 * s, -0.025] });
    if (her) P.add(new THREE.CapsuleGeometry(0.115, 0.26, 4, 10), hair, { at: [x, y + 0.5, -0.1] });
    if (vest) P.add(new THREE.CapsuleGeometry(0.185, 0.2, 6, 12), '#d8203f', { at: [x, y + 0.28, 0] });
  };
  if (only <= 0) one(-apart / 2, coat ? '#ffffff' : hc, true); if (only >= 0) one(apart / 2, mc, false);
  if (coat) { const x = -apart / 2, y = sit ? 0.12 : 0.62; P.add(new THREE.CapsuleGeometry(0.1, 0.3, 4, 10), '#ff8fb4', { at: [x, y + 0.27, 0.062], scale: [0.7, 1, 1] }); P.add(new THREE.TorusGeometry(0.1, 0.014, 6, 20, Math.PI * 1.1), '#2a3550', { at: [x, y + 0.4, 0.13], rot: [0.25, 0, Math.PI] }); P.add(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), '#cfd6e4', { at: [x + 0.02, y + 0.27, 0.172], rot: [Math.PI / 2, 0, 0] }); }
  return P.mesh();
}
let glowTex;
// Closed happy eyes and a smile, for whoever is facing us.
export function smile(y, x = 0) {
  const F = new Parts(), ink = '#2a1620'; for (const q of [-1, 1]) F.add(new THREE.TorusGeometry(0.024, 0.008, 5, 10, Math.PI), ink, { at: [x + q * 0.046, y + 0.02, 0.12] }); F.add(new THREE.TorusGeometry(0.036, 0.009, 5, 12, Math.PI), '#7a2436', { at: [x, y - 0.03, 0.118], rot: [0, 0, Math.PI] }); return F.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }));
}
export function glow(color, size, op = 1) {
  if (!glowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size); return s;
}
export function heartShape(s = 1) {
  const h = new THREE.Shape(); h.moveTo(0, -0.9 * s);
  h.bezierCurveTo(-0.35 * s, -0.55 * s, -1 * s, -0.15 * s, -1 * s, 0.35 * s); h.bezierCurveTo(-1 * s, 0.8 * s, -0.35 * s, 1 * s, 0, 0.5 * s);
  h.bezierCurveTo(0.35 * s, 1 * s, 1 * s, 0.8 * s, 1 * s, 0.35 * s); h.bezierCurveTo(1 * s, -0.15 * s, 0.35 * s, -0.55 * s, 0, -0.9 * s); return h;
}
export function silhouette(w, h, color, fn, n = 220) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, -2);
  for (let i = 0; i <= n; i++) s.lineTo(-w / 2 + (w * i) / n, fn(i / n) * h);
  s.lineTo(w / 2, -2);
  return new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color, fog: false }));
}
export const sampleText = (lines, font, count, seed = 3) => {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 420 * lines.length; const x = c.getContext('2d', { willReadFrequently: true });
  let px = 300; x.font = `${px}px ${font}`; const wide = Math.max(...lines.map((l) => x.measureText(l).width)); px = Math.min(300, (px * 1300) / wide);
  x.font = `${px}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  lines.forEach((l, i) => x.fillText(l, 700, c.height / 2 + (i - (lines.length - 1) / 2) * px * 1.08));
  const d = x.getImageData(0, 0, c.width, c.height).data, ok = [];
  for (let j = 0; j < c.height; j += 2) for (let i = 0; i < c.width; i += 2) if (d[(j * c.width + i) * 4 + 3] > 128) ok.push(i, j);
  const r = rng(seed), out = new Float32Array(count * 2), m = ok.length / 2;
  for (let i = 0; i < count; i++) { const k = Math.floor(r() * m) * 2; out[i * 2] = (ok[k] + r() * 2 - 700) / 700; out[i * 2 + 1] = -(ok[k + 1] + r() * 2 - c.height / 2) / 700; }
  return out;
};
// Swaying idle camera that leans toward the pointer.
export function lean(cam, base, look, e, t, amt = 0.5) {
  cam.position.set(base[0] + e.x * amt + Math.sin(t * 0.17) * 0.12, base[1] + e.y * amt * 0.35 + Math.sin(t * 0.23) * 0.06, base[2]);
  cam.lookAt(look[0] + e.x * amt * 0.25, look[1], look[2]);
}

// The two of us, dressed for the day.
export function couple({ her = {}, him = {}, garland = true, casual = false, tour = false, hold = false } = {}) {
  const H = { dress: '#fff1d6', trim: '#f0b23a', top: '#c81d52', ...her }, M = { top: '#fff6e6', bottom: '#fff6e6', trim: '#f0b23a', ...him }, hair = '#17101a';
  const lathe = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 36);
  const face = (P, y) => { for (const q of [-1, 1]) P.add(new THREE.TorusGeometry(0.024, 0.0085, 6, 12, Math.PI), hair, { at: [q * 0.052, y + 0.008, 0.128] }); P.add(new THREE.TorusGeometry(0.03, 0.007, 5, 10, Math.PI), '#8a2f3c', { at: [0, y - 0.04, 0.126], rot: [0, 0, Math.PI] }); };
  const beads = (P, y, cols, w, d) => { for (let i = 0; i < 34; i++) { const u = i / 33, a = lerp(-2.5, 2.5, u), k = Math.cos(a * 0.62); P.add(new THREE.SphereGeometry(0.042, 7, 5), cols[i % cols.length], { at: [Math.sin(a * 0.62) * w, y - Math.max(0, k) * d + (1 - Math.max(0, k)) * 0.06, 0.05 + Math.max(0, k) * 0.15] }); } };
  if (tour) return tourists(H, M, hair, face, hold);
  let skin = FAIR; const W = new Parts();
  W.add(lathe([[0.56, 0], [0.5, 0.18], [0.37, 0.55], [0.235, 0.95], [0.2, 1.06]]), H.dress); W.add(lathe([[0.572, 0], [0.545, 0.1]]), H.trim); W.add(lathe([[0.535, 0.15], [0.525, 0.18]]), H.trim);
  for (let i = -2; i <= 2; i++) W.add(new THREE.BoxGeometry(0.03, 0.9, 0.012), H.trim, { at: [i * 0.035, 0.54, 0.395], rot: [-0.32, 0, 0] });
  W.add(new THREE.CapsuleGeometry(0.17, 0.2, 6, 14), H.top, { at: [0, 1.24, 0], scale: [1, 1, 0.86] });
  if (!casual) W.add(loft((u, v, o) => { const a = lerp(-0.5, 3.4, u), w = (v - 0.5) * 0.2; o.set(Math.cos(a) * 0.2 * -1, 1.06 + Math.sin(Math.min(a, 1.57) * 1) * 0.36 + w * 0.5 - Math.max(0, a - 1.57) * 0.34, Math.sin(a + 1.2) * 0.185); }, 24, 4), H.dress); if (!casual) W.add(new THREE.BoxGeometry(0.2, 0.75, 0.03), H.dress, { at: [-0.13, 0.98, -0.2], rot: [0.12, 0, 0] }); if (!casual) W.add(new THREE.BoxGeometry(0.21, 0.07, 0.035), H.trim, { at: [-0.13, 0.63, -0.245], rot: [0.12, 0, 0] });
  for (const q of [-1, 1]) { W.add(new THREE.CapsuleGeometry(0.05, 0.16, 4, 8), H.top, { at: [q * 0.2, 1.3, 0.01], rot: [0, 0, q * 0.25] }); W.add(new THREE.CapsuleGeometry(0.04, 0.26, 4, 8), skin, { at: [q * 0.2, 1.11, 0.13], rot: [-1.15, 0, -q * 0.35] }); W.add(new THREE.TorusGeometry(0.047, 0.014, 6, 14), H.trim, { at: [q * 0.165, 1.16, 0.23], rot: [0.4, 0, 0] }); }
  W.add(new THREE.SphereGeometry(0.14, 20, 16), skin, { at: [0, 1.66, 0] }); W.add(new THREE.SphereGeometry(0.156, 20, 16, 0, TAU, 0, 1.75), hair, { at: [0, 1.68, -0.028], rot: [-0.5, 0, 0] }); W.add(new THREE.SphereGeometry(0.1, 14, 10), hair, { at: [0, 1.66, -0.17] }); W.add(new THREE.CapsuleGeometry(0.06, 0.42, 4, 10), hair, { at: [0, 1.36, -0.2] });
  if (!casual) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; W.add(new THREE.SphereGeometry(0.033, 7, 5), '#fffdf5', { at: [Math.cos(a) * 0.115, 1.66 + Math.sin(a) * 0.115, -0.185] }); } if (!casual) for (let i = 0; i < 9; i++) W.add(new THREE.SphereGeometry(0.03, 7, 5), '#fffdf5', { at: [Math.sin(i * 2) * 0.04, 1.58 - i * 0.055, -0.262] });
  face(W, 1.66); W.add(new THREE.SphereGeometry(0.013, 8, 6), '#d01f4c', { at: [0, 1.705, 0.135] }); if (!casual) W.add(new THREE.CapsuleGeometry(0.009, 0.07, 3, 6), H.trim, { at: [0, 1.765, 0.108], rot: [-0.55, 0, 0] }); for (const q of [-1, 1]) W.add(new THREE.SphereGeometry(0.022, 8, 6), H.trim, { at: [q * 0.14, 1.61, 0.02] });
  if (casual) for (const q of [-1, 1]) W.add(new THREE.CapsuleGeometry(0.06, 0.34, 4, 10), hair, { at: [q * 0.125, 1.5, -0.03], rot: [0, 0, q * 0.1] }); if (!casual) W.add(new THREE.TorusGeometry(0.1, 0.017, 6, 22), H.trim, { at: [0, 1.46, 0.045], rot: [1.15, 0, 0] }); if (!casual) W.add(new THREE.TorusGeometry(0.135, 0.014, 6, 22), H.trim, { at: [0, 1.4, 0.07], rot: [0.9, 0, 0] });
  skin = TAN; const G = new Parts();
  if (M.pants) { for (const q of [-1, 1]) G.add(new THREE.CapsuleGeometry(0.085, 0.8, 4, 10), M.bottom, { at: [q * 0.1, 0.5, 0] }); G.add(new THREE.CapsuleGeometry(0.2, 0.52, 6, 14), M.top, { at: [0, 1.24, 0], scale: [1, 1, 0.82] }); G.add(new THREE.BoxGeometry(0.02, 0.6, 0.02), M.trim, { at: [0, 1.25, 0.168] }); }
  else { G.add(lathe([[0.27, 0.05], [0.265, 0.5], [0.235, 1], [0.2, 1.1]]), M.bottom); G.add(lathe([[0.276, 0.05], [0.276, 0.14]]), M.trim); G.add(new THREE.BoxGeometry(0.05, 1, 0.02), M.trim, { at: [0.06, 0.58, 0.262] }); G.add(new THREE.CapsuleGeometry(0.19, 0.34, 6, 14), M.top, { at: [0, 1.3, 0], scale: [1, 1, 0.82] }); }
  for (const q of [-1, 1]) { G.add(new THREE.CapsuleGeometry(0.056, 0.22, 4, 8), M.top, { at: [q * 0.235, 1.38, 0.01], rot: [0, 0, q * 0.2] }); G.add(new THREE.CapsuleGeometry(0.046, 0.28, 4, 8), M.pants ? M.top : skin, { at: [q * 0.225, 1.17, 0.13], rot: [-1.15, 0, -q * 0.35] }); }
  G.add(new THREE.SphereGeometry(0.145, 20, 16), skin, { at: [0, 1.8, 0] }); G.add(new THREE.SphereGeometry(0.16, 20, 16, 0, TAU, 0, 1.55), hair, { at: [0, 1.825, -0.022], rot: [-0.42, 0, 0] }); G.add(new THREE.SphereGeometry(0.1, 12, 8), hair, { at: [0.03, 1.935, 0.03], scale: [1.25, 0.6, 1] }); face(G, 1.8); G.add(new THREE.SphereGeometry(0.147, 20, 10, 0, TAU, 1.95, 0.7), '#2a1c22', { at: [0, 1.8, 0.003] });
  if (garland) { beads(W, 1.48, ['#fffdf5', '#fffdf5', '#f0367a'], 0.2, 0.55); beads(G, 1.62, ['#fffdf5', '#fffdf5', '#f0367a'], 0.22, 0.6); }
  const g = new THREE.Group(), w = W.mesh(), m = G.mesh(); g.add(w, m); g.her = w; g.him = m; return g;
}
// The cliff dance: a wine satin gown, a black-tie suit, and a proper waltz hold. She faces -z from z .3, he faces +z from z -.3.
export function dancers() {
  const V = (q) => new THREE.Vector2(...q), hair = '#17101a', W = new Parts(), S = new Parts(), wine = '#a80f3c', gold = '#f2c469';
  const face = (P, y) => { for (const q of [-1, 1]) P.add(new THREE.TorusGeometry(0.024, 0.0085, 6, 12, Math.PI), hair, { at: [q * 0.052, y + 0.008, 0.128] }); P.add(new THREE.TorusGeometry(0.03, 0.007, 5, 10, Math.PI), '#a8203c', { at: [0, y - 0.04, 0.126], rot: [0, 0, Math.PI] }); };
  S.add(loft((u, v, o) => { const a = v * TAU, k = Math.pow(1 - u, 1.7), back = Math.max(0, -Math.cos(a)), R = 0.145 + k * (0.17 + back * 0.2) + Math.sin(a * 9) * 0.012 * k; o.set(Math.sin(a) * R, 0.015 + u * 1.07, Math.cos(a) * R * (1 + 0.1 * back * k)); }, 22, 72), wine);
  S.add(new THREE.LatheGeometry([[0.146, 1.07], [0.15, 1.13], [0.17, 1.24], [0.165, 1.33], [0.14, 1.36]].map(V), 34), wine, { scale: [1, 1, 0.9] }); S.add(new THREE.TorusGeometry(0.147, 0.013, 8, 36), gold, { at: [0, 1.085, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.93, 1] }); for (const q of [-1, 1]) S.add(new THREE.TorusGeometry(0.062, 0.022, 8, 18), wine, { at: [q * 0.185, 1.34, 0], rot: [0.3, 0, q * 0.9] });
  for (let i = 0; i < 60; i++) { const a = i * 2.4, u = (i % 12) / 12, k = Math.pow(1 - u, 1.7), R = 0.15 + k * 0.17; if (Math.cos(a) < -0.2) continue; W.add(new THREE.SphereGeometry(0.007, 5, 4), '#ffe6ae', { at: [Math.sin(a) * R, 0.03 + u * 1.07, Math.cos(a) * R] }); }
  W.add(new THREE.CapsuleGeometry(0.135, 0.06, 6, 18), FAIR, { at: [0, 1.345, 0], scale: [1.18, 0.72, 0.84] }); W.add(new THREE.CylinderGeometry(0.047, 0.056, 0.17, 14), FAIR, { at: [0, 1.48, 0] }); W.add(new THREE.TorusGeometry(0.072, 0.008, 6, 30), gold, { at: [0, 1.425, 0.022], rot: [1.25, 0, 0] }); W.add(new THREE.SphereGeometry(0.015, 10, 8), '#ff3d6a', { at: [0, 1.398, 0.098] });
  W.add(new THREE.SphereGeometry(0.14, 24, 18), FAIR, { at: [0, 1.66, 0] }); W.add(new THREE.SphereGeometry(0.157, 24, 16, 0, TAU, 0, 1.72), hair, { at: [0, 1.68, -0.026], rot: [-0.52, 0, 0] }); W.add(new THREE.SphereGeometry(0.088, 16, 12), hair, { at: [0, 1.62, -0.175] }); W.add(new THREE.TorusGeometry(0.07, 0.016, 6, 22), '#33202c', { at: [0, 1.62, -0.19] }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; W.add(new THREE.SphereGeometry(0.021, 8, 6), '#fff6e8', { at: [Math.cos(a) * 0.092, 1.625 + Math.sin(a) * 0.092, -0.165] }); } for (const q of [-1, 1]) { W.add(new THREE.SphereGeometry(0.015, 8, 6), gold, { at: [q * 0.14, 1.62, 0.015] }); W.add(new THREE.ConeGeometry(0.014, 0.055, 8), gold, { at: [q * 0.142, 1.585, 0.015] }); W.add(new THREE.SphereGeometry(0.027, 10, 8), '#ffa3a8', { at: [q * 0.079, 1.632, 0.103], scale: [1, 0.7, 0.35] }); } face(W, 1.66);
  limb(W, [-0.19, 1.355, 0], [-0.39, 1.27, 0.13], 0.042, FAIR); limb(W, [-0.39, 1.27, 0.13], [-0.53, 1.42, 0.27], 0.036, FAIR); W.add(new THREE.SphereGeometry(0.044, 12, 10), FAIR, { at: [-0.54, 1.44, 0.28] }); W.add(new THREE.TorusGeometry(0.043, 0.009, 6, 18), gold, { at: [-0.5, 1.39, 0.245], rot: [0.8, 0.5, 0.6] }); limb(W, [0.19, 1.355, 0], [0.35, 1.34, 0.2], 0.042, FAIR); limb(W, [0.35, 1.34, 0.2], [0.24, 1.5, 0.44], 0.036, FAIR); W.add(new THREE.SphereGeometry(0.046, 12, 10), FAIR, { at: [0.225, 1.52, 0.48], scale: [1, 0.65, 1.2] });
  const G = new Parts(), jet = '#181d33', satin = '#0b0e1c'; for (const q of [-1, 1]) { limb(G, [q * 0.095, 1.02, 0], [q * 0.1, 0.13, 0], 0.08, jet); G.add(new THREE.SphereGeometry(0.095, 14, 10), '#08090f', { at: [q * 0.1, 0.055, 0.045], scale: [0.82, 0.56, 1.5] }); }
  G.add(new THREE.CapsuleGeometry(0.19, 0.42, 8, 22), jet, { at: [0, 1.25, 0], scale: [1.04, 1, 0.8] }); G.add(new THREE.CylinderGeometry(0.19, 0.222, 0.2, 26), jet, { at: [0, 0.98, 0], scale: [1.02, 1, 0.84] }); const vee = (a, b, c2, z, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, z, ...b, z, ...c2, z], 3)); g.computeVertexNormals(); G.add(g, col); }; vee([0, 1.14], [0.085, 1.5], [-0.085, 1.5], 0.164, '#ffffff'); for (const q of [-1, 1]) { const P0 = [0, 1.13], P1 = [q * 0.085, 1.5], P2 = [q * 0.15, 1.37]; q > 0 ? vee(P0, P2, P1, 0.169, satin) : vee(P0, P1, P2, 0.169, satin); G.add(new THREE.SphereGeometry(0.032, 10, 8), satin, { at: [q * 0.033, 1.515, 0.15], scale: [1.15, 0.8, 0.5] }); } G.add(new THREE.SphereGeometry(0.016, 8, 6), satin, { at: [0, 1.515, 0.165] }); for (const y of [1.07, 1.0]) G.add(new THREE.SphereGeometry(0.013, 8, 6), '#30385a', { at: [0, y, 0.172] }); G.box(0.05, 0.03, 0.012, '#ff8fb0', [0.115, 1.33, 0.145], [0, 0.35, 0.12]);
  G.add(new THREE.CylinderGeometry(0.056, 0.064, 0.14, 14), TAN, { at: [0, 1.6, 0] }); G.add(new THREE.TorusGeometry(0.066, 0.016, 6, 22), '#ffffff', { at: [0, 1.545, 0.005], rot: [Math.PI / 2 + 0.15, 0, 0] }); G.add(new THREE.SphereGeometry(0.145, 24, 18), TAN, { at: [0, 1.8, 0] }); G.add(new THREE.SphereGeometry(0.16, 24, 16, 0, TAU, 0, 1.55), hair, { at: [0, 1.825, -0.022], rot: [-0.42, 0, 0] }); G.add(new THREE.SphereGeometry(0.1, 14, 10), hair, { at: [0.035, 1.93, 0.035], scale: [1.3, 0.55, 1] }); face(G, 1.8); G.add(new THREE.SphereGeometry(0.147, 22, 10, 0, TAU, 1.95, 0.7), '#2a1c22', { at: [0, 1.8, 0.003] });
  for (const q of [-1, 1]) G.add(new THREE.SphereGeometry(0.078, 14, 10), jet, { at: [q * 0.21, 1.43, 0] }); limb(G, [0.22, 1.42, 0], [0.4, 1.27, 0.14], 0.058, jet); limb(G, [0.4, 1.27, 0.14], [0.5, 1.37, 0.24], 0.05, jet); G.add(new THREE.CylinderGeometry(0.05, 0.05, 0.022, 14), '#ffffff', { at: [0.515, 1.387, 0.255], rot: [0.7, 0, -0.7] }); G.add(new THREE.SphereGeometry(0.05, 12, 10), TAN, { at: [0.545, 1.42, 0.3] }); limb(G, [-0.22, 1.42, 0], [-0.37, 1.24, 0.24], 0.058, jet); limb(G, [-0.37, 1.24, 0.24], [-0.24, 1.17, 0.5], 0.05, jet); G.add(new THREE.SphereGeometry(0.049, 12, 10), TAN, { at: [-0.19, 1.165, 0.56], scale: [0.7, 1, 1.15] });
  const g = new THREE.Group(), w = new THREE.Group(), m = G.mesh(); w.add(W.mesh(), S.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, specular: '#8a3a4c', shininess: 26 }))); g.add(w, m); g.her = w; g.him = m; return g;
}
// On holiday: her in a short summer dress with a sling bag, him in an open shirt with the camera.
function tourists(H, M, hair, face, hold) {
  const V = (q) => new THREE.Vector2(...q), W = new Parts(), jean = '#4f6ea8';
  for (const q of [-1, 1]) { limb(W, [q * 0.09, 0.95, 0], [q * 0.095, 0.16, 0], 0.07, jean); W.add(new THREE.TorusGeometry(0.073, 0.016, 6, 16), '#7f9bcb', { at: [q * 0.095, 0.17, 0], rot: [Math.PI / 2, 0, 0] }); W.add(new THREE.SphereGeometry(0.09, 14, 10), '#ffffff', { at: [q * 0.095, 0.06, 0.05], scale: [0.85, 0.66, 1.45] }); W.add(new THREE.SphereGeometry(0.088, 14, 6), '#ff7fa8', { at: [q * 0.095, 0.03, 0.05], scale: [0.9, 0.3, 1.5] }); }
  W.add(new THREE.LatheGeometry([[0.325, 0.66], [0.3, 0.72], [0.235, 0.92], [0.185, 1.07], [0.18, 1.16]].map(V), 30), H.dress); W.add(new THREE.LatheGeometry([[0.33, 0.655], [0.318, 0.7]].map(V), 30), H.trim); for (let i = 0; i < 22; i++) { const a = i * 2.4, k = (i % 5) / 4, R = lerp(0.31, 0.215, k); W.add(new THREE.SphereGeometry(0.018, 6, 5), i % 2 ? '#ffffff' : H.trim, { at: [Math.cos(a) * R, lerp(0.74, 0.97, k), Math.sin(a) * R] }); }
  W.add(new THREE.CapsuleGeometry(0.165, 0.22, 6, 16), H.dress, { at: [0, 1.25, 0], scale: [1, 1, 0.84] }); W.add(new THREE.TorusGeometry(0.17, 0.018, 6, 24), H.trim, { at: [0, 1.09, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 0.95, 1] }); W.add(new THREE.CylinderGeometry(0.05, 0.06, 0.14, 12), FAIR, { at: [0, 1.48, 0] });
  for (const q of [-1, 1]) { W.add(new THREE.SphereGeometry(0.085, 12, 10), H.dress, { at: [q * 0.2, 1.37, 0], scale: [1, 0.95, 1] }); if (hold && q > 0) continue; limb(W, [q * 0.22, 1.33, 0], [q * 0.27, 1.12, 0.03], 0.043, FAIR); limb(W, [q * 0.27, 1.12, 0.03], [q * 0.235, 0.97, 0.15], 0.038, FAIR); W.add(new THREE.SphereGeometry(0.047, 10, 8), FAIR, { at: [q * 0.23, 0.95, 0.17] }); }
  const strap = new THREE.CatmullRomCurve3([[0.13, 1.43, 0.06], [0.03, 1.3, 0.16], [-0.1, 1.12, 0.17], [-0.2, 0.98, 0.1]].map((q) => new THREE.Vector3(...q))); W.add(new THREE.TubeGeometry(strap, 20, 0.012, 6), '#7a4428'); W.box(0.07, 0.17, 0.22, '#9a5a34', [-0.25, 0.88, 0.05]); W.box(0.075, 0.07, 0.225, '#b8744a', [-0.252, 0.94, 0.05]);
  W.add(new THREE.SphereGeometry(0.14, 22, 18), FAIR, { at: [0, 1.66, 0] }); W.add(new THREE.SphereGeometry(0.157, 22, 16, 0, TAU, 0, 1.75), hair, { at: [0, 1.68, -0.028], rot: [-0.5, 0, 0] }); W.add(new THREE.CapsuleGeometry(0.115, 0.34, 6, 14), hair, { at: [0, 1.48, -0.115], scale: [1.1, 1, 0.72] }); for (const q of [-1, 1]) { W.add(new THREE.CapsuleGeometry(0.045, 0.3, 4, 10), hair, { at: [q * 0.128, 1.5, -0.02], rot: [0, 0, q * 0.08] }); W.add(new THREE.SphereGeometry(0.026, 8, 6), '#ffa3a8', { at: [q * 0.078, 1.632, 0.105], scale: [1, 0.7, 0.35] }); } face(W, 1.66);
  for (const q of [-1, 1]) { W.add(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 16), '#3a2030', { at: [q * 0.055, 1.785, 0.098], rot: [0.95, 0, 0] }); } W.add(new THREE.CylinderGeometry(0.007, 0.007, 0.05, 6), '#e6b45a', { at: [0, 1.79, 0.1], rot: [0, 0, Math.PI / 2] });
  const G = new Parts(); for (const q of [-1, 1]) { limb(G, [q * 0.1, 1.0, 0], [q * 0.11, 0.16, 0], 0.083, M.bottom); G.add(new THREE.SphereGeometry(0.1, 14, 10), '#f4f4f8', { at: [q * 0.11, 0.065, 0.05], scale: [0.85, 0.66, 1.5] }); }
  G.add(new THREE.CapsuleGeometry(0.19, 0.28, 8, 22), M.top, { at: [0, 1.32, 0], scale: [1.04, 1, 0.8] }); G.add(new THREE.CylinderGeometry(0.19, 0.212, 0.26, 26), M.top, { at: [0, 1.07, 0], scale: [1.04, 1, 0.82] }); for (const q of [-1, 1]) G.box(0.09, 0.025, 0.07, M.trim, [q * 0.052, 1.525, 0.085], [0.75, q * 0.5, q * -0.35]); for (const y of [1.45, 1.38]) G.add(new THREE.SphereGeometry(0.011, 8, 6), M.trim, { at: [0, y, 0.155] });
  for (const q of [-1, 1]) { G.add(new THREE.CapsuleGeometry(0.07, 0.13, 4, 12), M.top, { at: [q * 0.235, 1.4, 0], rot: [0, 0, q * 0.3] }); if (hold && q < 0) continue; limb(G, [q * 0.265, 1.32, 0], [q * 0.3, 1.12, 0.03], 0.047, TAN); limb(G, [q * 0.3, 1.12, 0.03], [q * 0.225, 1.02, 0.2], 0.042, TAN); G.add(new THREE.SphereGeometry(0.05, 10, 8), TAN, { at: [q * 0.21, 1.01, 0.22] }); }
  for (const q of [-1, 1]) limb(G, [q * 0.1, 1.53, 0.08], [q * 0.07, 1.25, 0.18], 0.011, '#2a2a33'); G.box(0.19, 0.12, 0.07, '#26262e', [0, 1.19, 0.2]); G.box(0.07, 0.035, 0.05, '#26262e', [0, 1.265, 0.2]); G.add(new THREE.CylinderGeometry(0.046, 0.05, 0.08, 18), '#15151b', { at: [0, 1.19, 0.265], rot: [Math.PI / 2, 0, 0] }); G.add(new THREE.CylinderGeometry(0.033, 0.033, 0.01, 16), '#6fa8e8', { at: [0, 1.19, 0.307], rot: [Math.PI / 2, 0, 0] });
  G.add(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 12), TAN, { at: [0, 1.59, 0] }); G.add(new THREE.SphereGeometry(0.145, 22, 18), TAN, { at: [0, 1.8, 0] }); G.add(new THREE.SphereGeometry(0.16, 22, 16, 0, TAU, 0, 1.55), hair, { at: [0, 1.825, -0.022], rot: [-0.42, 0, 0] }); G.add(new THREE.SphereGeometry(0.1, 12, 8), hair, { at: [0.03, 1.935, 0.03], scale: [1.25, 0.6, 1] }); face(G, 1.8); G.add(new THREE.SphereGeometry(0.147, 20, 10, 0, TAU, 1.95, 0.7), '#2a1c22', { at: [0, 1.8, 0.003] });
  const g = new THREE.Group(), w = W.mesh(), m = G.mesh(); g.add(w, m); g.her = w; g.him = m; return g;
}
// A Kerala roof: hipped, sweeping out at the eaves.
export function hipRoof(P, [x, y, z], w, d, w2, d2, h, col, edge = '#5a2a26') {
  const ring = (v, W, D) => { const p = v * 4, k = Math.floor(p) % 4, f = (p % 1) * 2 - 1; return [[f * W, D], [W, -f * D], [-f * W, -D], [-W, f * D]][k]; };
  P.add(loft((u, v, o) => { const k = Math.pow(u, 0.78), [a, b] = ring(Math.min(v, 0.99999), lerp(w, w2, k) / 2, lerp(d, d2, k) / 2); o.set(x - a, y + u * h, z + b); }, 8, 64), col);
  P.box(w + 0.06, 0.13, 0.1, edge, [x, y, z + d / 2]); P.box(0.1, 0.13, d, edge, [x - w / 2, y, z]); P.box(0.1, 0.13, d, edge, [x + w / 2, y, z]); P.box(w - 0.1, 0.05, d - 0.1, '#6a3a2c', [x, y - 0.03, z]);
}

// Our car, luggage on the roof.
export function smallCar() { const car = new THREE.Group(); { const P = new Parts(), cc = '#f5f1ea'; const s = new THREE.Shape(); s.moveTo(-1.7, 0.36); s.lineTo(1.72, 0.36); s.quadraticCurveTo(1.86, 0.5, 1.8, 0.78); s.quadraticCurveTo(1.5, 0.95, 1.0, 1.0); s.quadraticCurveTo(0.6, 1.5, 0.2, 1.54); s.lineTo(-1.0, 1.54); s.quadraticCurveTo(-1.5, 1.5, -1.7, 1.0); s.closePath(); P.add(new THREE.ExtrudeGeometry(s, { depth: 1.34, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 4, curveSegments: 12 }), cc, { at: [0, 0, -0.67] }); const w = new THREE.Shape(); w.moveTo(0.85, 1.02); w.quadraticCurveTo(0.5, 1.42, 0.16, 1.45); w.lineTo(-0.3, 1.45); w.lineTo(-0.3, 1.02); w.closePath(); const w2 = new THREE.Shape(); w2.moveTo(-0.4, 1.02); w2.lineTo(-0.4, 1.45); w2.lineTo(-0.98, 1.45); w2.quadraticCurveTo(-1.35, 1.4, -1.5, 1.02); w2.closePath(); for (const q of [w, w2]) P.add(new THREE.ExtrudeGeometry(q, { depth: 1.55, bevelEnabled: false }), '#41506b', { at: [0, 0, -0.775] }); for (const x of [-1.05, 1.1]) for (const z of [-0.7, 0.7]) { P.add(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 20), '#24222c', { at: [x, 0.33, z], rot: [Math.PI / 2, 0, 0] }); P.add(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 12), '#cfd3dc', { at: [x, 0.33, z], rot: [Math.PI / 2, 0, 0] }); } P.box(0.06, 0.16, 0.24, '#fff3c0', [1.84, 0.76, 0.5]); P.box(0.06, 0.16, 0.18, '#e02040', [-1.79, 0.86, 0.55]); P.box(1.5, 0.05, 0.9, '#7a5a46', [-0.5, 1.68, 0]); P.box(0.6, 0.34, 0.7, '#f0367a', [-0.75, 1.88, 0]); P.box(0.46, 0.26, 0.6, '#1f7f8c', [-0.15, 1.84, 0]); car.add(P.mesh()); } return car; }

// A painted board, for the signs that were really there.
export function board(text, w, h, { bg = '#fff8ec', fg = '#2a1a3a', font = '600 90px Figtree', glow: lit = false } = {}) {
  const c = document.createElement('canvas'); c.height = 160; c.width = Math.round((160 * w) / h); const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, 160); } x.font = font; const k = Math.min(1, (c.width * 0.9) / x.measureText(text).width); x.translate(c.width / 2, 84); x.scale(k, k); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg; if (lit) { x.shadowColor = fg; x.shadowBlur = 12; } x.fillText(text, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !bg }));
}
// Soft round smoke, steam, mist or powder.
let soft; export const softTex = () => { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.5, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return (soft = new THREE.CanvasTexture(c)); };
// Hearts that float up from a point.
export function heartStream(scene, n = 30, size = 0.16) {
  const g = new THREE.ShapeGeometry(heartShape(size), 10), col = ['#f0367a', '#ff7fae', '#ff4f6a', '#ffc2d6'], l = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col[i % 4], transparent: true, side: THREE.DoubleSide, fog: false })); m.visible = false; scene.add(m); return { m, t: 9, p: i * 1.7 }; }); let k = 0;
  return { add(x, y, z, c = 1, spread = 0.3) { for (let i = 0; i < c; i++) { const h = l[k++ % n]; h.t = -i * 0.09; h.m.position.set(x + (Math.random() - 0.5) * spread, y, z + (Math.random() - 0.5) * spread); h.s = 0.6 + Math.random() * 0.8; } }, update(dt, t, cam, drift = 0) { for (const h of l) { h.t += dt; h.m.visible = h.t > 0 && h.t < 2.8; if (!h.m.visible) continue; h.m.position.y += dt * 0.8; h.m.position.x += (Math.sin(t * 2.4 + h.p) * 0.3 + drift) * dt; h.m.scale.setScalar(h.s * Math.min(1, h.t * 5)); h.m.material.opacity = Math.min(1, (2.8 - h.t) / 1.2); h.m.quaternion.copy(cam.quaternion); } } };
}
