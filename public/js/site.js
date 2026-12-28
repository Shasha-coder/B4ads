import { films } from './films.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const stage = $('.stage'), screen = $('.screen video'), theatre = $('.theatre');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const thrifty = navigator.connection?.saveData === true;
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
const src = f => `/media/${f.id}-loop.mp4`;
root.classList.add('js');

/* The reel: shut the doors, change the room, open on the next film. */
let now = 0, busy = false, paused = calm || thrifty, seen = true;
const pauseBtn = $('[data-pause]');
const progress = $('[data-progress]');
const total = $('[data-total]');
if (total) total.textContent = String(films.length).padStart(2, '0');

/* Films colour the page. Each section below sets its own palette. */
function paint() {
  const f = films[now];
  for (const k of ['bg', 'ink', 'mark']) root.style.setProperty('--' + k, f[k]);
  $('meta[name=theme-color]').content = f.bg;
}
function room(f) {
  paint();
  const i = Math.max(0, films.indexOf(f));
  $('[data-title]').textContent = f.title;
  $('[data-sells]').textContent = f.sells;
  const num = $('[data-num]');
  if (num) num.textContent = String(i + 1).padStart(2, '0');
}
function run() {
  if (!paused && seen && !theatre.open && !document.hidden) screen.play().catch(() => {});
  else screen.pause();
}
function load(f) {
  screen.poster = `/media/${f.id}.webp`;
  if (progress) progress.style.transform = 'scaleX(0)';
  if (paused && !screen.src) return;
  screen.src = src(f);
  screen.preload = 'auto';
}
export async function show(id) {
  const next = typeof id === 'number' ? id : films.findIndex(f => f.id === id);
  if (next < 0 || busy) return false;
  if (next === now && stage.classList.contains('open')) return true;
  busy = true;
  stage.classList.add('shutting');
  stage.classList.remove('open');
  await wait(560);
  now = next;
  room(films[now]);
  load(films[now]);
  await wait(160);
  stage.classList.remove('shutting');
  stage.classList.add('open');
  run();
  await wait(900);
  busy = false;
  return true;
}
const step = () => show((now + 1) % films.length);
screen.addEventListener('ended', () => (root.classList.contains('with-lu') ? screen.play().catch(() => {}) : step())); // Hold the film while Lu talks about it.
screen.addEventListener('timeupdate', () => {
  if (!progress) return;
  const d = screen.duration;
  progress.style.transform = `scaleX(${d > 0 && Number.isFinite(d) ? Math.min(1, screen.currentTime / d) : 0})`;
});
$('[data-next]').addEventListener('click', step);
function setPaused(v) {
  paused = v;
  pauseBtn.setAttribute('aria-pressed', v);
  pauseBtn.setAttribute('aria-label', v ? 'Play films' : 'Pause films');
  if (!v && !screen.src) load(films[now]);
  run();
}
pauseBtn.addEventListener('click', () => setPaused(!paused));
document.addEventListener('visibilitychange', run);
new IntersectionObserver(([e]) => {
  seen = e.intersectionRatio > .25;
  root.classList.toggle('scrolled', !seen);
  run();
}, { threshold: [0, .25, .5] }).observe(stage);

room(films[now]);
setPaused(paused);
wait(650).then(() => { stage.classList.add('open', 'ready'); run(); });

/* Pointing at the small logo tucks the letters behind the l's and brings them back. */
$('.logo').addEventListener('pointerenter', () => {
  if (calm) return;
  document.querySelectorAll('.tuck span').forEach((el, i) => {
    if (el.getAnimations().some(a => a.playState === 'running')) return;
    const away = `translateX(${i ? -140 : 110}%)`, easing = 'cubic-bezier(.72,0,.14,1)';
    el.animate([{ transform: 'none', easing }, { transform: away, offset: .42 }, { transform: away, offset: .5, easing }, { transform: 'none' }], 1400);
  });
});

/* Theatre: the full film with sound. */
let watching = films[0];
export function play(id) {
  const f = films.find(x => x.id === id) || films[now];
  watching = f;
  const v = $('video', theatre);
  theatre.style.setProperty('--d', f.bg);
  theatre.style.setProperty('--i', f.ink);
  theatre.style.setProperty('--m', f.mark);
  $('h2', theatre).textContent = f.title;
  $('.what', theatre).textContent = f.sells;
  $('.how', theatre).textContent = f.line;
  v.poster = `/media/${f.id}.webp`;
  v.src = `/media/${f.id}.mp4`;
  if (!theatre.open) theatre.showModal();
  run();
  v.play().catch(() => {});
}
theatre.addEventListener('close', () => {
  const v = $('video', theatre);
  v.pause();
  v.removeAttribute('src');
  v.load();
  run();
});
$('.screen').addEventListener('click', () => play(films[now].id));

/* The before and after door. */
const slide = $('.slide'), range = $('input', slide);
range.addEventListener('input', () => slide.style.setProperty('--cut', range.value + '%'));

/* The wall of films. Only the open door plays. */
const wall = $('.doors');
const wide = matchMedia('(min-width: 821px)');
films.forEach((f, i) => {
  const b = document.createElement('button');
  b.className = 'door';
  b.type = 'button';
  b.style.setProperty('--d', f.bg);
  b.style.setProperty('--i', f.ink);
  const no = document.createElement('i');
  no.className = 'no';
  no.setAttribute('aria-hidden', 'true');
  no.textContent = String(i + 1).padStart(2, '0');
  const img = new Image(480, 854);
  img.loading = 'lazy'; img.decoding = 'async'; img.alt = ''; img.src = `/media/${f.id}.webp`;
  const name = document.createElement('span'), small = document.createElement('small');
  small.textContent = f.sells;
  name.append(f.title, small);
  b.append(img, no, name);
  b.setAttribute('aria-label', `Watch ${f.title}. ${f.line}`);
  b.addEventListener('pointerenter', () => wide.matches && openDoor(b, f));
  b.addEventListener('focus', () => wide.matches && openDoor(b, f));
  b.addEventListener('click', () => play(f.id));
  wall.append(b);
});
function openDoor(b, f) {
  if (b.classList.contains('on') && $('video', b)) return;
  for (const d of wall.children) { d.classList.toggle('on', d === b); $('video', d)?.remove(); }
  if (calm || thrifty) return;
  const v = document.createElement('video');
  Object.assign(v, { muted: true, loop: true, playsInline: true, src: src(f) });
  v.addEventListener('playing', () => v.classList.add('live'), { once: true });
  b.insertBefore(v, b.lastChild);
  v.play().catch(() => {});
}
wall.children[0].classList.add('on');
new IntersectionObserver(([e]) => {
  if (e.isIntersecting && wide.matches) { const i = [...wall.children].findIndex(d => d.classList.contains('on')); openDoor(wall.children[i], films[i]); }
  else for (const d of wall.children) $('video', d)?.remove();
}, { threshold: .3 }).observe(wall);

/* Lu loads only when someone wants to talk. */
let lu;
const agent = () => (lu ??= import('./agent.js').then(m => m.start({ films, show, play, closeTheatre: () => theatre.open && theatre.close() })));
document.addEventListener('pointerover', e => { if (e.target.closest?.('[data-talk],[data-ask]')) agent(); }, { passive: true });
document.addEventListener('click', async e => {
  const talk = e.target.closest('[data-talk]'), watch = e.target.closest('[data-play]');
  if (watch) return play(watch.dataset.play);
  if (!talk) return;
  const about = talk.dataset.talk === 'film' ? `I want an ad like ${watching.title}.` : '';
  if (theatre.open) theatre.close();
  (await agent()).open(about);
});
const ask = $('[data-ask]');
ask.addEventListener('submit', async e => {
  e.preventDefault();
  const input = ask.sell, text = input.value.trim();
  if (!text) return;
  input.value = '';
  (await agent()).open(`I sell: ${text}. What would my impossible moment be?`);
});
for (const chip of document.querySelectorAll('[data-fill]')) chip.addEventListener('click', () => { ask.sell.value = chip.dataset.fill; ask.requestSubmit(); });
if (/^#(talk|paid)$/.test(location.hash)) agent().then(a => a.open('', location.hash.slice(1)));
