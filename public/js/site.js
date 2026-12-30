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

/* Hero: the three films play one after another without a pause, swiping left on each end. */
const hero = $('.hero');
const heroVids = [...document.querySelectorAll('.hero-vid')];
const heroDots = [...document.querySelectorAll('.hero-dot')];
const heroTitle = $('[data-hero-title]');
const heroNum = $('[data-hero-num]');
let cur = 0, switching = false, heroIn = false, preloadTimer = 0;

function loadVid(v) {
  if (v.getAttribute('src')) return;
  v.src = v.dataset.src;
  v.preload = 'auto';
  v.load();
}
function heroMeta(i) {
  const f = films[i];
  if (f) {
    if (heroTitle) heroTitle.textContent = f.title;
    if (heroNum) heroNum.textContent = String(i + 1).padStart(2, '0');
  }
  heroDots.forEach((d, j) => d.classList.toggle('on', j === i));
}
function heroSync() {
  const run = heroIn && !document.hidden && !calm && !thrifty && !theatre.open;
  clearTimeout(preloadTimer);
  if (run) {
    loadVid(heroVids[cur]);
    heroVids[cur].play().catch(() => {});
    const next = heroVids[(cur + 1) % heroVids.length];
    if (next) preloadTimer = setTimeout(() => { if (heroIn && !document.hidden) loadVid(next); }, 1200);
  } else heroVids[cur]?.pause();
}
async function heroAdvance(next = (cur + 1) % heroVids.length) {
  if (switching || next === cur || !heroVids[next]) return;
  switching = true;
  const out = heroVids[cur], inc = heroVids[next];
  loadVid(inc);
  inc.muted = true;
  if (!calm && !thrifty) {
    if (inc.readyState < 3) {
      await Promise.race([
        new Promise(r => inc.addEventListener('canplay', r, { once: true })),
        new Promise(r => setTimeout(r, 900))
      ]);
    }
    inc.play().catch(() => {});
  }
  heroMeta(next);
  if (!calm && !thrifty && inc.animate && out.animate) {
    const ease = 'cubic-bezier(.22,.9,.3,1)', ms = 900;
    inc.classList.add('on');
    out.classList.add('on');
    inc.style.zIndex = 3;
    out.style.zIndex = 2;
    const a = inc.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], { duration: ms, easing: ease, fill: 'both' });
    out.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-32%)' }], { duration: ms, easing: ease, fill: 'forwards' });
    await a.finished.catch(() => {});
    inc.style.zIndex = '';
    out.style.zIndex = '';
    out.getAnimations().forEach(x => x.cancel());
    out.classList.remove('on');
  } else {
    inc.classList.add('on');
    out.classList.remove('on');
  }
  out.pause();
  cur = next;
  heroDots[cur]?.style.setProperty('--p', 0);
  switching = false;
  heroSync();
}

if (hero && heroVids.length) {
  heroVids.forEach((v, i) => {
    v.addEventListener('ended', () => { if (i === cur && !switching) heroAdvance((cur + 1) % heroVids.length); });
    v.addEventListener('timeupdate', () => {
      if (i !== cur || switching) return;
      const d = v.duration;
      if (d > 0 && Number.isFinite(d)) heroDots[cur]?.style.setProperty('--p', Math.min(1, v.currentTime / d));
    });
  });
  for (const dot of heroDots) {
    dot.addEventListener('click', () => {
      const i = Number(dot.dataset.hero);
      if (i !== cur) heroAdvance(i);
    });
  }
  new IntersectionObserver(([e]) => { heroIn = e.isIntersecting; heroSync(); }, { threshold: .05 }).observe(hero);
  document.addEventListener('visibilitychange', heroSync);
  heroMeta(0);
  if (calm || thrifty) heroDots[0]?.style.setProperty('--p', 1);
}

/* Trending Now: film cards. */
const trend = $('#trendRow');
films.forEach(f => {
  const card = document.createElement('a');
  card.className = 'trend-card';
  card.href = f.page;
  card.dataset.film = f.id;
  card.setAttribute('aria-label', `${f.title} — ${f.sells}. Watch the film`);
  const img = new Image(1280, 720);
  img.src = `/media/${f.media || f.id}.webp`;
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  const meta = document.createElement('span');
  meta.className = 'meta';
  const copy = document.createElement('span');
  copy.className = 'tc-copy';
  const title = document.createElement('strong');
  title.textContent = f.title;
  const sells = document.createElement('span');
  sells.textContent = f.sells;
  copy.append(title, sells);
  const play = document.createElement('span');
  play.className = 'play-ic';
  play.setAttribute('aria-hidden', 'true');
  play.textContent = '▶';
  meta.append(copy, play);
  card.append(img, meta);
  trend.append(card);
});
const arrows = [...document.querySelectorAll('[data-scroll]')];
const arrowStep = () => (trend.firstElementChild?.getBoundingClientRect().width || 320) + 20;
const syncArrows = () => {
  const max = trend.scrollWidth - trend.clientWidth;
  for (const b of arrows) b.disabled = max <= 4 || (Number(b.dataset.scroll) < 0 ? trend.scrollLeft <= 4 : trend.scrollLeft >= max - 4);
};
for (const b of arrows) b.addEventListener('click', () => trend.scrollBy({ left: Number(b.dataset.scroll) * arrowStep(), behavior: calm ? 'auto' : 'smooth' }));
trend.addEventListener('scroll', syncArrows, { passive: true });
addEventListener('resize', syncArrows);
syncArrows();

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
  v.poster = `/media/${f.media || f.id}.webp`;
  v.src = `/media/${f.media || f.id}.mp4`;
  heroVids[cur]?.pause();
  if (!theatre.open) theatre.showModal();
  v.play().catch(() => {});
}
theatre.addEventListener('close', () => {
  const v = $('video', theatre);
  v.pause();
  v.removeAttribute('src');
  v.load();
  heroSync();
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
const phonePop = $('.phone-pop');
document.addEventListener('pointerover', e => { if (e.target.closest?.('[data-talk],[data-ask],[data-voice]')) agent(); }, { passive: true });
document.addEventListener('click', async e => {
  const phone = e.target.closest('[data-phone]');
  if (phone) {
    if (matchMedia('(max-width: 820px)').matches) { location.href = '/mobile'; return; }
    phonePop?.showModal();
    return;
  }
  if (e.target.closest('[data-close-phone]')) { phonePop?.close(); return; }
  const voice = e.target.closest('[data-voice]');
  if (voice) {
    const a = await agent();
    await a.open();
    a.voice();
    return;
  }
  const film = e.target.closest('[data-film]');
  if (film) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // Open the film's own page in a new tab.
    e.preventDefault();
    play(film.dataset.film);
    return;
  }
  const talk = e.target.closest('[data-talk]');
  if (!talk) return;
  const about = talk.dataset.talk === 'film' ? `I want an ad like ${watching.title}.` : '';
  if (theatre.open) theatre.close();
  (await agent()).open(about);
});
phonePop?.addEventListener('click', e => { if (e.target === phonePop) phonePop.close(); });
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
