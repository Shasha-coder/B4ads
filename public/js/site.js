import { films } from './films.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const thrifty = navigator.connection?.saveData === true;
const theatre = $('.theatre');
root.classList.add('js');

/* Header and Lu launcher appear once the hero starts scrolling. */
const onScroll = () => root.classList.toggle('scrolled', scrollY > 32);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* Hero wall: the looping tiles load and play only while the hero is on screen. */
const hero = $('.hero');
const wallVideos = [...document.querySelectorAll('.wall video')];
let heroSeen = false, wallTimer = 0;
function wallUpdate() {
  const run = heroSeen && !document.hidden && !calm && !thrifty;
  clearTimeout(wallTimer);
  if (!run) { for (const v of wallVideos) v.pause(); return; }
  wallTimer = setTimeout(() => {
    for (const v of wallVideos) {
      if (!v.offsetWidth || !heroSeen || document.hidden) continue;
      if (!v.getAttribute('src')) v.src = v.dataset.src;
      v.muted = true;
      v.play().catch(() => {});
    }
  }, 320);
}
if (hero && wallVideos.length) {
  new IntersectionObserver(([e]) => { heroSeen = e.isIntersecting; wallUpdate(); }, { threshold: .04 }).observe(hero);
  document.addEventListener('visibilitychange', wallUpdate);
  matchMedia('(min-width: 821px)').addEventListener('change', wallUpdate);
}

/* Trending Now: numbered film cards. */
const trend = $('#trendRow');
films.forEach((f, i) => {
  const card = document.createElement('button');
  card.className = 'trend-card';
  card.type = 'button';
  card.dataset.film = f.id;
  card.setAttribute('role', 'listitem');
  card.setAttribute('aria-label', `${f.title} — ${f.sells}. Watch the film`);
  const img = new Image(480, 854);
  img.src = `/media/${f.id}.webp`;
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  const rank = document.createElement('span');
  rank.className = 'rank';
  rank.setAttribute('aria-hidden', 'true');
  rank.textContent = String(i + 1);
  const meta = document.createElement('span');
  meta.className = 'meta';
  const title = document.createElement('strong');
  title.textContent = f.title;
  const sells = document.createElement('span');
  sells.textContent = f.sells;
  meta.append(title, sells);
  card.append(img, rank, meta);
  trend.append(card);
});
/* FAQ accordion. */
for (const q of document.querySelectorAll('.faq-q')) {
  q.addEventListener('click', () => {
    const item = q.closest('.faq-item');
    const open = item.classList.toggle('open');
    q.setAttribute('aria-expanded', String(open));
  });
}

/* Theatre: the full film with sound. */
let watching = films[0];
export function play(id) {
  const f = films.find(x => x.id === id) || films[0];
  watching = f;
  const v = $('video', theatre);
  $('h2', theatre).textContent = f.title;
  $('.what', theatre).textContent = f.sells;
  $('.how', theatre).textContent = f.line;
  v.poster = `/media/${f.id}.webp`;
  v.src = `/media/${f.id}.mp4`;
  if (!theatre.open) theatre.showModal();
  v.play().catch(() => {});
}
theatre.addEventListener('close', () => {
  const v = $('video', theatre);
  v.pause();
  v.removeAttribute('src');
  v.load();
});

/* Lu can bring a film to the row without opening the theatre. */
export async function show(id) {
  const i = films.findIndex(f => f.id === id);
  const card = trend.children[i];
  if (!card) return false;
  for (const c of trend.children) c.classList.toggle('spot', c === card);
  card.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', inline: 'center', block: 'center' });
  clearTimeout(show.timer);
  show.timer = setTimeout(() => card.classList.remove('spot'), 3200);
  return true;
}

/* Lu loads only when someone wants to talk. */
let lu;
const agent = () => (lu ??= import('./agent.js').then(m => m.start({ films, show, play, closeTheatre: () => theatre.open && theatre.close() })));
document.addEventListener('pointerover', e => { if (e.target.closest?.('[data-talk],[data-ask]')) agent(); }, { passive: true });
document.addEventListener('click', async e => {
  const film = e.target.closest('[data-film]');
  if (film) { play(film.dataset.film); return; }
  const talk = e.target.closest('[data-talk]');
  if (!talk) return;
  const about = talk.dataset.talk === 'film' ? `I want an ad like ${watching.title}.` : '';
  if (theatre.open) theatre.close();
  (await agent()).open(about);
});
for (const ask of document.querySelectorAll('[data-ask]')) {
  ask.addEventListener('submit', async e => {
    e.preventDefault();
    const input = ask.querySelector('input[name="sell"]');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    (await agent()).open(`I sell: ${text}. What would my impossible moment be?`);
  });
}
if (/^#(talk|paid)$/.test(location.hash)) agent().then(a => a.open('', location.hash.slice(1)));
