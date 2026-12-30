import { films } from './films.js';
import { start } from './agent.js';

const $ = (s, r = document) => r.querySelector(s);
const feed = $('#feed');
const hint = $('.m-hint');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let muted = true, active = 0, target = null, chatOpen = false;
const cards = [], vids = [];

films.forEach(f => {
  const card = document.createElement('article');
  card.className = 'card';
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.preload = 'metadata';
  v.poster = `/media/${f.media || f.id}-mobile.webp`;
  v.src = `/media/${f.media || f.id}-mobile.mp4`;
  const cap = document.createElement('div');
  cap.className = 'cap';
  const who = document.createElement('p'); who.className = 'who'; who.textContent = '@adillu';
  const h2 = document.createElement('h2'); h2.textContent = f.title;
  const line = document.createElement('p'); line.className = 'line'; line.textContent = f.line;
  const sells = document.createElement('p'); sells.className = 'sells'; sells.textContent = f.sells;
  cap.append(who, h2, line, sells);
  card.append(v, cap);
  feed.append(card);
  cards.push(card);
  vids.push(v);
});

function activate(i, reset = false) {
  if (!cards[i]) return;
  active = i;
  vids.forEach((v, j) => {
    v.muted = muted;
    if (j === i) {
      if (reset) { try { v.currentTime = 0; } catch { /* No metadata yet. */ } }
      if (!chatOpen) v.play().catch(() => {});
    } else v.pause();
  });
  /* Buffer the next vertical film while this one plays so auto-advance stays smooth. */
  const next = vids[(i + 1) % vids.length];
  if (next && next.preload !== 'auto') {
    next.preload = 'auto';
    try { next.load(); } catch { /* Ignore. */ }
  }
}
function go(i) {
  const n = (i + cards.length) % cards.length;
  target = n;
  const nv = vids[n];
  nv.muted = muted;
  try { nv.currentTime = 0; } catch { /* No metadata yet. */ }
  if (!chatOpen) nv.play().catch(() => {});
  vids[active]?.pause();
  active = n;
  cards[n].scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  setTimeout(() => { if (target === n) target = null; }, 850);
  hint?.classList.add('hide');
}
const hideHint = () => hint?.classList.add('hide');
setTimeout(hideHint, 5000);
feed.addEventListener('scroll', hideHint, { passive: true, once: true });

vids.forEach((v, i) => {
  v.addEventListener('ended', () => { if (i === active && target === null) go(active + 1); });
  v.addEventListener('click', () => { if (i === active) { if (v.paused) v.play().catch(() => {}); else v.pause(); } });
});

const io = new IntersectionObserver(entries => {
  if (target !== null) return;
  for (const e of entries) {
    if (!e.isIntersecting || e.intersectionRatio < .6) continue;
    const i = cards.indexOf(e.target);
    if (i < 0) continue;
    if (i !== active) activate(i, true);
    else if (vids[i].paused && !chatOpen) vids[i].play().catch(() => {});
  }
}, { threshold: [0, .6, 1] });
cards.forEach(c => io.observe(c));
activate(0, true);

/* Rotation / viewport changes: keep the current film aligned and playing. */
let realignTimer = 0;
function realign() {
  if (!cards[active]) return;
  target = active;
  feed.scrollTo({ top: cards[active].offsetTop, behavior: 'auto' });
  clearTimeout(realignTimer);
  realignTimer = setTimeout(() => {
    if (target === active) target = null;
    const v = vids[active];
    if (v && !chatOpen && !document.hidden) { v.muted = muted; v.play().catch(() => {}); }
  }, 220);
}
const orientation = matchMedia('(orientation: landscape)');
const onRotate = () => { realign(); setTimeout(realign, 280); };
if (orientation.addEventListener) orientation.addEventListener('change', onRotate);
else orientation.addListener?.(onRotate);
addEventListener('orientationchange', onRotate);
addEventListener('resize', () => { clearTimeout(realignTimer); realignTimer = setTimeout(realign, 90); });
visualViewport?.addEventListener('resize', () => { clearTimeout(realignTimer); realignTimer = setTimeout(realign, 90); });

/* Landscape also accepts left/right swipe; vertical swipe still works everywhere. */
let touchX = 0, touchY = 0;
feed.addEventListener('touchstart', e => {
  const t = e.changedTouches[0];
  touchX = t.clientX; touchY = t.clientY;
}, { passive: true });
feed.addEventListener('touchend', e => {
  if (!matchMedia('(orientation: landscape)').matches || target !== null) return;
  const t = e.changedTouches[0], dx = t.clientX - touchX, dy = t.clientY - touchY;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    hint?.classList.add('hide');
    go(active + (dx < 0 ? 1 : -1));
  }
}, { passive: true });

const soundBtn = $('[data-sound]');
soundBtn?.addEventListener('click', () => {
  muted = !muted;
  soundBtn.setAttribute('aria-pressed', String(!muted));
  soundBtn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  vids.forEach(v => { v.muted = muted; });
  if (!chatOpen) vids[active]?.play().catch(() => {});
});

/* Lu chat + browser voice. WhatsApp opens wa.me only once WHATSAPP_NUMBER is configured. */
let lu, cfg;
const agent = () => (lu ??= start({ films, show: async () => true, play: () => {}, closeTheatre: () => {} }));
const getConfig = () => (cfg ??= fetch('/api/config').then(r => (r.ok ? r.json() : {})).catch(() => ({})));
$('[data-ads]')?.addEventListener('click', async () => {
  const c = await getConfig();
  if (c.whatsapp) {
    location.href = `https://wa.me/${c.whatsapp}?text=${encodeURIComponent('Hi Adillu, I need ads.')}`;
    return;
  }
  const a = await agent();
  await a.open('I need ads.');
});
$('[data-voice]')?.addEventListener('click', async () => {
  const a = await agent();
  await a.open();
  a.voice();
});

/* Pause the film while the Lu sheet is open, resume when it closes. */
new MutationObserver(() => {
  const open = document.documentElement.classList.contains('with-lu');
  if (open === chatOpen) return;
  chatOpen = open;
  if (chatOpen) vids[active]?.pause();
  else if (!document.hidden) vids[active]?.play().catch(() => {});
}).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) vids[active]?.pause();
  else if (!chatOpen) vids[active]?.play().catch(() => {});
});
