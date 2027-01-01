// A tiny music box that never repeats itself. Each place has its own scale.
const SCALES = { laos: [0, 2, 4, 7, 9],
  space: [0, 2, 4, 7, 9], varkala: [0, 2, 4, 7, 9], calicut: [0, 2, 4, 7, 9], coimbatore: [0, 2, 5, 7, 9], guruvayoor: [0, 1, 4, 7, 8], reception: [0, 2, 4, 7, 11], jaipur: [0, 2, 4, 5, 9], ooty: [0, 2, 5, 7, 9], bangalore: [0, 4, 5, 7, 11], ladakh: [0, 3, 5, 7, 10], delhi: [0, 2, 3, 7, 8], sea: [0, 2, 4, 7, 11],
};
const AIR = { laos: [520, 0.045], calicut: [480, 0.05], coimbatore: [300, 0.06], guruvayoor: [600, 0.02], reception: [420, 0.06], varkala: [500, 0.05], jaipur: [900, 0.035], ooty: [800, 0.04], bangalore: [1500, 0.016], ladakh: [700, 0.045], delhi: [380, 0.04], sea: [420, 0.045], space: [200, 0.03] };
const ROOT = { laos: 53, calicut: 52, coimbatore: 50, guruvayoor: 50, reception: 53, space: 50, varkala: 50, jaipur: 52, ooty: 49, bangalore: 48, ladakh: 45, delhi: 47, sea: 50 };
export class Music {
  on = true; mood = 'space'; duckv = 1;
  start() {
    if (this.ac) { this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const a = this.ac = new AC(); a.resume();
    this.out = a.createGain(); this.out.gain.value = 0; const cp = a.createDynamicsCompressor(); this.out.connect(cp).connect(a.destination);
    const len = a.sampleRate * 3.5, ir = a.createBuffer(2, len, a.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    this.rev = a.createConvolver(); this.rev.buffer = ir; const rg = a.createGain(); rg.gain.value = 0.5; this.rev.connect(rg).connect(this.out);
    this.bus = a.createGain(); this.bus.connect(this.out); this.bus.connect(this.rev);
    const nb = a.createBuffer(1, a.sampleRate * 4, a.sampleRate), nd = nb.getChannelData(0); let l = 0; for (let i = 0; i < nd.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; nd[i] = l * 6; } this.noise = nb;
    const n = a.createBufferSource(); n.buffer = nb; n.loop = true; this.nf = a.createBiquadFilter(); this.nf.type = 'bandpass'; this.nf.Q.value = 0.4; this.ng = a.createGain(); this.ng.gain.value = 0; n.connect(this.nf).connect(this.ng).connect(this.out); n.start();
    this.#vol(3); this.setMood(this.mood); this.#pad(); this.#tune();
  }
  rest(away) { if (!this.ac) return; if (away) this.ac.suspend(); else this.ac.resume().catch(() => {}); }
  #vol(s = 0.6) { if (this.ac) this.out.gain.setTargetAtTime(this.on ? 0.75 * this.duckv : 0, this.ac.currentTime, s / 3); }
  toggle() { this.on = !this.on; this.#vol(); return this.on; }
  duck(v) { this.duckv = v; this.#vol(1.5); }
  setMood(m) { this.mood = m; if (!this.ac) return; const [f, g] = AIR[m] || AIR.space; this.nf.frequency.setTargetAtTime(f, this.ac.currentTime, 1); this.ng.gain.setTargetAtTime(g * 2.2, this.ac.currentTime, 1.5); }
  #hz(deg, oct = 1) { const s = SCALES[this.mood]; return 440 * Math.pow(2, (ROOT[this.mood] + 12 * (oct + Math.floor(deg / s.length)) + s[((deg % s.length) + s.length) % s.length] - 69) / 12); }
  #note(f, v, when, d = 2.2) {
    const a = this.ac; for (const [m, g, k] of [[1, 1, 1], [2.997, 0.22, 0.4], [5.4, 0.07, 0.16]]) { const o = a.createOscillator(), e = a.createGain(); o.frequency.value = f * m; e.gain.setValueAtTime(0, when); e.gain.linearRampToValueAtTime(v * g, when + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, when + d * k); o.connect(e).connect(this.bus); o.start(when); o.stop(when + d * k + 0.05); }
  }
  pluck(n = 0) { if (!this.ac) return; this.#note(this.#hz(n % 10, 2), 0.16, this.ac.currentTime); }
  chime() { if (!this.ac) return; [0, 2, 4, 5, 7, 9].forEach((d, i) => this.#note(this.#hz(d, 2), 0.13, this.ac.currentTime + i * 0.11, 3)); }
  whoosh() { if (!this.ac) return; const a = this.ac, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime; n.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(1500, t + 1); f.frequency.exponentialRampToValueAtTime(240, t + 2.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 2.5); n.connect(f).connect(g).connect(this.bus); n.start(t); n.stop(t + 2.6); }
  whistle() { if (!this.ac) return; const a = this.ac, t = a.currentTime; for (const [s, d] of [[0, 0.35], [0.5, 0.9]]) for (const f of [587, 740, 880]) { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.96, t + s); o.frequency.linearRampToValueAtTime(f, t + s + 0.08); g.gain.setValueAtTime(0, t + s); g.gain.linearRampToValueAtTime(0.05, t + s + 0.05); g.gain.setValueAtTime(0.05, t + s + d * 0.7); g.gain.linearRampToValueAtTime(0, t + s + d); o.connect(g).connect(this.bus); o.start(t + s); o.stop(t + s + d + 0.05); } }
  beat() { if (!this.ac) return; const a = this.ac, t = a.currentTime; for (let i = 0; i < 8; i++) { const q = t + i * 0.25; if (i % 2 === 0) { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(130, q); o.frequency.exponentialRampToValueAtTime(42, q + 0.16); g.gain.setValueAtTime(0.32, q); g.gain.exponentialRampToValueAtTime(0.001, q + 0.24); o.connect(g).connect(this.out); o.start(q); o.stop(q + 0.26); } this.#note(this.#hz([0, 2, 4, 2, 5, 4, 2, 4][i], 2), 0.1, q, 0.9); } }
  bell() { if (!this.ac) return; const t = this.ac.currentTime; for (const [m, g, d] of [[1, 0.14, 4], [2.02, 0.09, 3], [2.74, 0.06, 2.2], [4.1, 0.03, 1.2], [0.5, 0.06, 4.5]]) { const o = this.ac.createOscillator(), e = this.ac.createGain(); o.frequency.value = 622 * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e).connect(this.bus); o.start(t); o.stop(t + d); } }
  boom() { if (!this.ac) return; const a = this.ac, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime; n.buffer = this.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(70, t + 0.9); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3); n.connect(f).connect(g).connect(this.bus); n.start(t, Math.random() * 2); n.stop(t + 1.4); this.#note(this.#hz(Math.floor(Math.random() * 8), 2), 0.05, t, 1.6); }
  #pad() {
    const a = this.ac, t = a.currentTime, deg = [0, 3, 1, 4][(this.pi = (this.pi ?? -1) + 1) % 4];
    if (this.on && !document.hidden) for (const [d, v] of [[deg, 0.05], [deg + 2, 0.032], [deg + 4, 0.028]]) for (const q of [-5, 5]) { const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = this.#hz(d, 0); o.detune.value = q; f.frequency.value = 700; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 3.5); g.gain.linearRampToValueAtTime(0, t + 10.5); o.connect(f).connect(g).connect(this.bus); o.start(t); o.stop(t + 11); }
    setTimeout(() => this.#pad(), 7000);
  }
  #tune() {
    if (this.on && !document.hidden) { const t = this.ac.currentTime + 0.05; let d = Math.floor(Math.random() * 6); const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { this.#note(this.#hz(d, 1 + (Math.random() > 0.6)), 0.05 + Math.random() * 0.03, t + i * 0.42); d = Math.max(0, d + Math.floor(Math.random() * 5) - 2); } }
    setTimeout(() => this.#tune(), 2600 + Math.random() * 2600);
  }
}
