import './style.css';
import '@fontsource/berkshire-swash/400.css';
import '@fontsource/figtree/400.css'; import '@fontsource/figtree/400-italic.css'; import '@fontsource/figtree/600.css';
import '@fontsource/kalam/400.css'; 

import * as THREE from 'three';
import { Stage } from './stage.js';
import { tickWind } from './kit.js';
import { Music } from './audio.js';
import { globeScene, ll } from './scenes/globe.js';
import { SPOTS, PLACES as TRIPS, AHEAD, WEDDING_DATE, LETTER, LOVE } from './content.js';

const PLACES = [...TRIPS, ...AHEAD];
const $ = (id) => document.getElementById(id), body = document.body, base = import.meta.env.BASE_URL;
const HEART = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 28C7 21 3 16 3 10.500 3 6 8 3 12 5c2 1 3 2 4 4 1-2 2-3 4-4 4-2 9 1 9 5.500C29 16 25 21 16 28z"/></svg>';
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" pathLength="1"/></svg>';
const STEPS = ['intro', 'lap', ...TRIPS.map((p) => p.id), 'film', 'letter', ...AHEAD.map((p) => p.id), 'finale', 'love'];
const LABEL = { intro: 'The stars', lap: 'The Earth', film: 'The film', letter: 'The card', love: 'How much I love you', finale: 'Fireworks', ...Object.fromEntries(TRIPS.map((p) => [p.id, p.id === 'coimbatore' ? 'The long drive' : p.name])), ...Object.fromEntries(AHEAD.map((p) => [p.id, p.tab])), calicut: 'Calicut', jaipur: 'Rajasthan' };
const GROUP = (s) => PLACES.find((p) => p.id === s)?.group || s, DOTS = [...new Set(STEPS.map(GROUP))];
const WORLD = (s) => ({ intro: 'globe', lap: 'globe', film: 'deep', letter: 'orbit', finale: 'sea' })[s] || PLACES.find((p) => p.id === s)?.world || s;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('world'), audio = new Music(), movie = $('movie');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let hold = false, ready = async () => {}; // both are set once the first worlds exist
let step = null, token = 0, stage, globe, sea, world;
const seen = new Set(), been = new Set(), tally = {};
const named = (d) => (been.has(d) ? LABEL[d] : 'Not yet');

const TOUCH = matchMedia('(pointer:coarse)').matches, PHONE = TOUCH && Math.min(innerWidth, innerHeight) < 700; // an iPad gets the full picture
const ctx = {
  canvas, audio, reduced, movie, mobile: PHONE, res: PHONE ? 640 : TOUCH ? 900 : 1100,
  // A scene reports how much she has played with it; enough earns the line underneath.
  progress(id, n) {
    const p = PLACES.find((q) => q.id === id); tally[id] = Math.max(tally[id] || 0, n); if (step !== id) return; $('cue').classList.add('gone');
    [...$('ptally').children].forEach((d, i) => d.classList.toggle('on', i < tally[id]));
    if (tally[id] >= p.need && !seen.has(id)) { stamp(id); hearts(22); audio.chime(); }
  },
  onPlace: (i) => i >= 0 && go(PLACES[i].id), 
};
function stamp(id) { seen.add(id); [...$('trail').children][DOTS.indexOf(GROUP(id))]?.classList.add('seen'); }

// ── chapters ─────────────────────────────────────────────────
function show(id, kind = id) {
  if (STEPS.includes(id) && kind !== 'flight') { been.add(GROUP(id)); [...$('trail').children].forEach((b, i) => { b.lastElementChild.textContent = named(DOTS[i]); b.setAttribute('aria-label', been.has(DOTS[i]) ? LABEL[DOTS[i]] : `Chapter ${i + 1}, not visited yet`); }); }
  for (const s of document.querySelectorAll('#ui>section')) s.hidden = s.id !== (kind === 'place' ? 'place' : id);
  body.dataset.step = id; body.dataset.kind = kind; body.classList.toggle('pictures', kind === 'place' && TRIPS.some((p) => p.id === id)); canvas.style.cursor = '';
}
// Pages with several scenes play through on their own; a touch gives her a little longer.
let driftT = 0, paused = true; // scenes wait for her tap; the play button lets them run by themselves
const onward = () => { const n = STEPS[STEPS.indexOf(step) + 1], p = PLACES.find((q) => q.id === step); return p?.group && GROUP(n) === p.group ? n : null; };
function drift(ms) { clearTimeout(driftT); const n = onward(), b = $('pnext'); b.classList.remove('timed'); $('auto').hidden = !n; if (!n || hold || paused) return; void b.offsetWidth; b.style.setProperty('--dur', `${ms}ms`); b.classList.add('timed'); const mine = token; driftT = setTimeout(() => { if (mine === token) go(n); }, ms); }
function setPaused(p) { paused = p; $('auto').classList.toggle('on', p); $('auto').setAttribute('aria-label', p ? 'Play the scenes by themselves' : 'Pause here, and move on only when I tap'); drift(10000); }
setPaused(paused);
$('auto').onclick = () => { setPaused(!paused); audio.pluck(paused ? 2 : 6); };
canvas.addEventListener('pointerdown', () => body.dataset.kind === 'place' && drift(10000));
async function go(id) {
  if (!STEPS.includes(id) || id === step) return;
  clearTimeout(driftT); const mine = ++token, from = step, place = PLACES.findIndex((p) => p.id === id); step = id;
  [...$('trail').children].forEach((b, i) => (i === DOTS.indexOf(GROUP(id)) ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  $('trail').hidden = id === 'intro'; $('sound').hidden = id === 'intro' && !audio.ac; movie.classList.toggle('on', id === 'film'); $('photos').innerHTML = '';
  if (from === 'film') { movie.pause(); audio.duck(1); }
  if (from === 'intro') audio.whoosh();
  globe.skip();
  if (place >= 0) {
    if (PLACES[place].path) show('flight'); $('legs').textContent = '';
    const key = WORLD(id);
    const path = PLACES[place].path;
    if (path) {
      const near = stage.current === globe && !stage.next;
      globe.setMode('fly'); const f = globe.fly(place, !near); stage.go('globe', 1.1); audio.whoosh();
      $('legs').textContent = PLACES[place].leg || 'Every trip of ours starts here'; $('km').textContent = 'Tap to skip';
      await f;
    }
    const need = stage.worlds[key] || await ready(key); if (mine !== token) return;
    audio.setMood(GROUP(id)); need?.setView?.(id, stage.current !== need); stage.go(need ? key : 'globe', 1.7); paintPlace(PLACES[place]); show(id, 'place'); drift(10000); soon(); return;
  }
  if (!stage.worlds[WORLD(id)]) { await ready(WORLD(id)); if (mine !== token) return; }
  if (id === 'intro') { globe.jump('intro'); globe.setMode('intro'); globe.bursting = false; globe.nameMat.uniforms.form.value = 0; globe.form = 1; audio.setMood('space'); stage.go('globe'); }
  if (id === 'lap') { if (stage.current !== globe) globe.jump('lap'); globe.setMode('lap'); globe.pose('lap', from === 'intro' ? 4.2 : 1.5); audio.setMood('space'); stage.go('globe'); if (from === 'intro' && !reduced) { show('none'); await wait(1900); if (mine !== token) return; } }
  if (id === 'love') { audio.setMood('space'); askLove(0); stage.go('love'); }
  if (id === 'film') { audio.setMood('sea'); stage.go('deep'); }
  if (id === 'finale' && sea) { audio.setMood('sea'); sea.setMode(id); stage.go('sea'); }
  if (id === 'letter') { audio.setMood('sea'); resetLetter(); stage.go('orbit'); }
  stamp(id);
  show(id); soon();
}
// the next place is built and sent to the graphics card early, so the next click is instant
let soonT = 0; function soon() { clearTimeout(soonT); const n = STEPS[STEPS.indexOf(step) + 1], mine = token; if (!n) return; soonT = setTimeout(async () => { const w = await ready(WORLD(n)).catch(() => null); if (mine === token && w) stage.warm(w); }, 2100); }
const forward = () => { const i = STEPS.indexOf(step); if (i < STEPS.length - 1) go(STEPS[i + 1]); };

function paintPlace(p) {
  const words = !!p.wish; $('place').classList.toggle('words', words); $('pname').textContent = p.name; $('pwish').hidden = !words; $('pwish').textContent = p.wish || ''; $('palt').textContent = p.alt || '';
  $('ptally').innerHTML = p.need > 1 ? '<i></i>'.repeat(p.need) : ''; [...$('ptally').children].forEach((d, i) => d.classList.toggle('on', i < (tally[p.id] || 0)));
  const b = $('pnext'); if (words) b.textContent = p.next; else b.innerHTML = ICON; b.classList.toggle('round', !words); b.setAttribute('aria-label', words ? p.next : 'Next');
  const c = $('cue'); c.className = p.wipe ? 'wipe' : ''; c.style.left = `${p.cue[0]}%`; c.style.top = `${p.cue[1]}%`; void c.offsetWidth; if (tally[p.id]) c.classList.add('gone');
  const left = WEDDING_DATE && p.id === 'guruvayoor' ? Math.ceil((new Date(WEDDING_DATE) - Date.now()) / 864e5) : 0; if (left > 0) $('pname').textContent = `${left} ${left === 1 ? 'day' : 'days'} from now`;
}

// ── the letter ───────────────────────────────────────────────
function resetLetter() { $('seal').hidden = $('lhint').hidden = false; $('lnext').hidden = true; $('lline').textContent = ''; $('lline').className = ''; const o = stage.worlds.orbit; o.reset(); o.say = (i) => { if (step !== 'letter') return; if (i === 1) audio.chime(); write(LETTER[i]); if (i === 2) $('lnext').hidden = false; }; }
function write(text) { const p = $('lline'), put = () => { p.className = ''; p.textContent = text; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; }; if (!p.textContent) { put(); return; } p.classList.add('out'); setTimeout(put, 360); }
{ // it answers the moment a finger lands, not when it lifts
  const b = $('seal'), open = () => { if (!stage.worlds.orbit.open()) return; audio.start(); audio.pluck(2); audio.pluck(6); audio.whoosh(); $('lhint').hidden = b.hidden = true; canvas.focus?.(); };
  b.onpointerenter = () => stage.worlds.orbit.hover(1); b.onpointerleave = () => stage.worlds.orbit.hover(0); b.onfocus = () => stage.worlds.orbit.hover(1); b.onblur = () => stage.worlds.orbit.hover(0); b.onpointerdown = open; b.onclick = open;
}
try { localStorage.removeItem('pochu-list'); } catch {}
// ── how much ─────────────────────────────────────────────────
let asked = 0;
function askLove(n) {
  asked = n; const q = LOVE[n], box = $('love'); stage.worlds.love.ask(n);
  box.classList.toggle('end', !q.ask); $('lsay').textContent = q.say; $('lmore').textContent = q.more; $('lask').hidden = !q.ask; $('lask').textContent = q.ask || ''; $('again').hidden = !!q.ask;
  for (const el of box.children) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  if (n) { audio.whoosh(); audio.pluck(n * 2); } if (!q.ask) { setTimeout(() => step === 'love' && asked === n && (audio.chime(), hearts()), reduced ? 100 : 4200); }
}
$('lask').onclick = () => { if (asked < LOVE.length - 1) askLove(asked + 1); };
let tt; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 4200); }

// ── photos from the train window ─────────────────────────────
ctx.snap = (where) => stage.after = () => {
  const p = where(), c = document.createElement('canvas'), W = canvas.width, H = canvas.height, s = Math.min(H * 0.5, W * 0.8), x = (p.x + 1) / 2 * W - s / 2, y = (1 - p.y) / 2 * H - s / 2; c.width = c.height = 300; c.getContext('2d').drawImage(canvas, Math.max(0, Math.min(W - s, x)), Math.max(0, Math.min(H - s, y)), s, s, 0, 0, 300, 300);
  const d = document.createElement('div'); d.className = 'photo'; d.append(c); d.style.setProperty('--r', `${Math.random() * 16 - 8}deg`); d.style.setProperty('--x', `${Math.random() * 26 - 13}px`); $('photos').append(d); while ($('photos').children.length > 3) $('photos').firstChild.remove();
};

// ── the film ─────────────────────────────────────────────────
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
$('play').onclick = () => toggleFilm(); ctx.toggleFilm = () => toggleFilm();
function toggleFilm() {
  if (!movie.paused) { movie.pause(); return; }
  audio.start(); audio.duck(0); movie.muted = !audio.on;
  movie.play().catch((e) => { if (e.name === 'AbortError') return; movie.muted = true; movie.play().then(() => toast('Playing without sound. Tap the sound button to hear it.')).catch(() => { audio.duck(1); toast('The film didn’t load. Check the connection and try again.'); }); });
}
$('full').onclick = () => { const f = movie.requestFullscreen || movie.webkitRequestFullscreen || movie.webkitEnterFullscreen; f?.call(movie); };
document.addEventListener('fullscreenchange', () => { movie.controls = !!document.fullscreenElement; });
// The film plays for real behind the canvas; the bubble in scenes/deep.js is painted with its frames.
movie.onended = () => { movie.currentTime = 0; audio.duck(1); };
movie.onplay = movie.onpause = () => { const p = !movie.paused; $('play').classList.toggle('on', p); $('play').setAttribute('aria-label', p ? 'Pause the film' : 'Play the film'); if (!p) audio.duck(1); };
movie.ontimeupdate = () => { const v = movie.currentTime / (movie.duration || 1); $('seek').value = v * 1000; $('seek').style.setProperty('--v', v * 100 + '%'); $('clock').textContent = mmss(movie.currentTime); };
$('seek').oninput = (e) => { if (movie.duration) { movie.currentTime = e.target.value / 1000 * movie.duration; e.target.style.setProperty('--v', e.target.value / 10 + '%'); } };

// ── controls ─────────────────────────────────────────────────
document.querySelectorAll('[data-next]').forEach((b) => (b.onclick = forward));
$('again').onclick = () => go('intro');
$('sound').onclick = () => { audio.start(); const on = audio.toggle(); $('sound').setAttribute('aria-pressed', on); movie.muted = !on; };
$('trail').innerHTML = DOTS.map((s, i) => `<button aria-label="Chapter ${i + 1}, not visited yet"><i></i>${HEART}<span>Not yet</span></button>`).join(''); [...$('trail').children].forEach((b, i) => (b.onclick = () => { audio.start(); go(STEPS.find((s) => GROUP(s) === DOTS[i])); }));
$('flight').style.pointerEvents = 'none';
{ // press and hold
  let t0 = 0, raf; const b = $('hold');
  const tick = () => { const h = Math.min(1, (performance.now() - t0) / (reduced ? 300 : 1300)); b.style.setProperty('--h', h); globe.hold = h; if (h >= 1) { stop(); globe.bursting = true; go('lap'); } else raf = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(raf); t0 = 0; b.style.setProperty('--h', 0); if (globe) globe.hold = 0; };
  const begin = () => { if (t0 || step !== 'intro') return; audio.start(); t0 = performance.now(); tick(); };
  b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); begin(); }); b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); b.oncontextmenu = (e) => e.preventDefault();
  b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); begin(); } }); b.addEventListener('keyup', stop); b.addEventListener('blur', stop);
}
let typed = '';
addEventListener('keydown', (e) => {
  if (e.key.length === 1) { typed = (typed + e.key.toLowerCase()).slice(-5); if (typed === 'pochu') { hearts(); audio.chime(); } }
  if (e.target.matches?.('input') || step === 'intro') return;
  if (e.key === ' ' && !$('auto').hidden && !e.target.matches?.('button')) { e.preventDefault(); setPaused(!paused); }
  if (e.key === 'ArrowRight') forward(); if (e.key === 'ArrowLeft') { const i = STEPS.indexOf(step); if (i > 0) go(STEPS[i - 1]); }
});
function hearts(n = 46) { for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.innerHTML = HEART; const s = d.firstChild, a = Math.random() * 6.28, r = 200 + Math.random() * 600; s.classList.add('fly'); s.style.cssText = `left:50%;top:50%;--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;--r:${Math.random() * 400 - 200}deg;--t:${1.5 + Math.random() * 1.5}s`; body.append(s); setTimeout(() => s.remove(), 3000); } }

// ── begin ────────────────────────────────────────────────────
const progress = (v) => $('load').style.setProperty('--p', v);
async function begin() {
  stage = ctx.stage = new Stage(canvas, { reduced });
  const loader = new THREE.TextureLoader(); let n = 0;
  const T = async (f, srgb = true) => { const t = await loader.loadAsync(`${base}tex/${f}`); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; progress(++n / 12); return t; };
  const J = (f) => fetch(base + f).then((r) => r.json());
  const [day, night, iday, inight, clouds, water, india] = await Promise.all([T('day.jpg'), T('night.jpg'), T('india-day.jpg'), T('india-night.jpg'), T('clouds.jpg', false), T('water.jpg', false), J('geo-india.json'), document.fonts.load('40px "Berkshire Swash"', 'Pochu').catch(() => {}), document.fonts.load('600 40px Figtree', 'Leh').catch(() => {})]);
  clouds.wrapS = THREE.RepeatWrapping;
  globe = stage.add('globe', globeScene(ctx, { day, night, iday, inight, clouds, water }, india));
  const mods = import.meta.glob(['./scenes/*.js', '!./scenes/globe.js']);
  ctx.day = day; ctx.clouds = clouds;
  const making = {}, build = (id) => (making[id] ||= (async () => { const m = mods[`./scenes/${id}.js`]; if (!m) return; const w = stage.add(id, (await m())[`${id}Scene`](ctx)); if (id === 'sea') sea = w; try { const R = stage.renderer, was = R.getRenderTarget(); R.setRenderTarget(stage.tiny); const done = R.compileAsync(w.scene, w.camera); R.setRenderTarget(was); await Promise.race([done, wait(4000)]); } catch {} return w; })()); // compiled for the picture it is really drawn into, or it would all be compiled twice
  ready = build;
  const q = new URLSearchParams(location.search), at = q.get('at'), order = [...new Set(STEPS.map(WORLD))].filter((x) => x !== 'globe'), first = at && STEPS.includes(at) ? order.indexOf(WORLD(at)) : 0; hold = q.has('hold');
  // every world is made behind the heart, so the first page never stutters; a slow device stops waiting after a few seconds
  const line = [...order.slice(Math.max(0, first)), ...order.slice(0, Math.max(0, first))], t0 = performance.now();
  for (let i = 0; i < line.length; i++) { progress(0.5 + (i / line.length) * 0.5); await new Promise((r) => setTimeout(r)); if (i > 1 && performance.now() - t0 > 7000) break; await build(line[i]).catch((e) => { console.error(line[i], e); delete making[line[i]]; if (i < 2) throw e; }); }
  progress(1);
  let last = performance.now();
  // going to another app and back: the music and the scenes wait for her
  document.addEventListener('visibilitychange', () => { last = performance.now(); audio.rest(document.hidden); if (document.hidden) { clearTimeout(driftT); movie.pause(); } else if (body.dataset.kind === 'place') drift(10000); });
  // iPadOS sometimes takes the graphics memory of a page left in the background; come back to the same page
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const u = new URL(location); u.searchParams.set('at', step || 'intro'); const back = () => location.replace(u); if (document.hidden) document.addEventListener('visibilitychange', back, { once: true }); else setTimeout(back, 300); });
  for (const g of ['gesturestart', 'dblclick']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
  go(at && STEPS.includes(at) ? at : 'intro');
  // lift the loader only once the first page has really been drawn, then start fetching the film
  (async () => { for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r)); await wait(350); body.classList.add('ready'); $('load').classList.add('done'); await wait(950); $('load').remove(); movie.preload = 'auto'; movie.load(); })();
  // the rest is made quietly, always the next places first
  (async () => { const todo = new Set(order); while (todo.size) { const here = Math.max(0, order.indexOf(WORLD(step))), next = order.slice(here).find((x) => todo.has(x)) || [...todo][0]; todo.delete(next); if (making[next]) continue; await new Promise((r) => setTimeout(r, step === 'intro' || step === 'lap' ? 30 : 250)); while (stage.next || globe.flying) await new Promise((r) => setTimeout(r, 120)); await build(next).catch((e) => { console.error(next, e); delete making[next]; }); } })();
  stage.renderer.setAnimationLoop((now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (document.hidden) return; tickWind(stage.time); stage.frame(dt); });
}
if (import.meta.env.DEV) window.__ = { ctx, go, get stage() { return stage; }, get globe() { return globe; } };
begin().catch((err) => { console.error(err); body.classList.add('flat'); $('load').innerHTML = '<p>This needs a browser with 3D graphics turned on. Try Chrome or Safari on your phone.</p>'; });
