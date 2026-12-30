import { mobileFilms as films } from './films.js';

const $ = (s, r = document) => r.querySelector(s);
const feed = $('#feed');
const hint = $('.m-hint');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const orientation = matchMedia('(orientation: landscape)');
const desktop = matchMedia('(min-width: 700px) and (min-height: 500px) and (orientation: landscape)');
/* Bump when any /media/*-mobile.mp4 changes so cached cuts are not reused. */
const MEDIA_V = 2;

let muted = true, active = 0, target = null, chatOpen = false, manualPause = false;
let nextTimer = 0, targetTimer = 0, rotateA = 0, rotateB = 0;
const cards = [], vids = [], srcs = [];
const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
const slowConnection = () => Boolean(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')));
let slowNet = slowConnection();

films.forEach(f => {
  const base = f.media || f.id;
  const card = document.createElement('article');
  card.className = 'card';
  const v = document.createElement('video');
  v.muted = true;
  v.defaultMuted = true;
  v.setAttribute('muted', '');
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.preload = 'none';
  v.poster = f.poster || `/media/${base}-mobile.webp`;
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
  srcs.push(`/media/${base}-mobile.mp4?v=${MEDIA_V}`);
});

/* Only the active film and its neighbours keep a source. Everything else shows its poster,
   so the first film gets the bandwidth instead of six cuts competing at once. */
function ensureSource(i, preload = 'auto') {
  const v = vids[i];
  if (!v) return;
  if (!v.getAttribute('src')) {
    v.preload = preload;
    v.src = srcs[i];
    v.load();
  } else if (preload === 'auto') {
    v.preload = 'auto';
  }
}

function unload(i) {
  const v = vids[i];
  if (!v?.getAttribute('src')) return;
  v.pause();
  v.removeAttribute('src');
  v.preload = 'none';
  v.load();
}

function keepWindow(i) {
  const prev = (i - 1 + vids.length) % vids.length;
  const next = (i + 1) % vids.length;
  vids.forEach((_, j) => {
    if (j !== i && j !== prev && j !== next) unload(j);
  });
}

function rewind(v) {
  if (v.readyState < 1) return;
  try { v.currentTime = 0; } catch { /* No metadata yet. */ }
}

/* Buffer the next film once the current one is actually playing, never before. */
function scheduleNext(i) {
  clearTimeout(nextTimer);
  if (slowNet || vids.length < 2 || chatOpen || document.hidden) return;
  nextTimer = setTimeout(() => {
    if (slowNet || active !== i || chatOpen || document.hidden) return;
    const v = vids[i];
    if (v.paused || v.readyState < 3) return;
    ensureSource((i + 1) % vids.length, 'auto');
  }, 500);
}

function bufferAhead(v) {
  const b = v.buffered, d = v.duration;
  if (!b.length || !Number.isFinite(d)) return Infinity;
  const end = b.end(b.length - 1);
  if (end >= d - 0.15) return Infinity; // Fully buffered: a short tail is not starvation.
  return end - v.currentTime;
}

/* If preloading the next film starts eating the current film's buffer, drop the preload
   and stop preloading ahead. The film on screen always gets the bandwidth. */
function easeNetwork(i) {
  if (slowNet) return;
  slowNet = true;
  clearTimeout(nextTimer);
  const next = (i + 1) % vids.length;
  if (next !== active && vids[next]?.getAttribute('src')) unload(next);
}

function keepActiveFed(i) {
  if (i !== active || slowNet || chatOpen || document.hidden) return;
  const v = vids[i], next = (i + 1) % vids.length;
  if (next === i || v.paused || v.readyState < 3) return;
  if (!vids[next]?.getAttribute('src')) return;
  if (bufferAhead(v) < 0.8 && v.currentTime > 0.5) easeNetwork(i);
}

function playActive(i) {
  const v = vids[i];
  if (!v) return;
  let p;
  try { p = v.play(); } catch { return; }
  if (p && typeof p.then === 'function') p.then(() => scheduleNext(i), () => {});
  else scheduleNext(i);
}

function activate(i, reset = false) {
  if (!cards[i]) return;
  active = i;
  manualPause = false;
  clearTimeout(nextTimer);
  vids.forEach((v, j) => { if (j !== i) v.pause(); });
  const v = vids[i];
  v.muted = muted;
  ensureSource(i, 'auto');
  if (reset) rewind(v);
  if (!chatOpen && !document.hidden) playActive(i);
  keepWindow(i);
}

function releaseTarget() {
  if (target === null) return;
  clearTimeout(targetTimer);
  target = null;
}

function go(i) {
  if (!cards.length) return;
  const n = (i + cards.length) % cards.length;
  if (n === active) return;
  const wrap = Math.abs(n - active) > 1;
  const instant = calm || wrap;
  target = n;
  clearTimeout(targetTimer);
  activate(n, true);
  hint?.classList.add('hide');
  feed.scrollTo({ top: cards[n].offsetTop, behavior: instant ? 'auto' : 'smooth' });
  /* Touch, wheel, or this timer releases the lock. */
  targetTimer = setTimeout(() => { if (target === n) target = null; }, instant ? 80 : 1800);
}

const hideHint = () => hint?.classList.add('hide');
setTimeout(hideHint, 5000);
feed.addEventListener('scroll', hideHint, { passive: true, once: true });
feed.addEventListener('wheel', releaseTarget, { passive: true });

/* Desktop wheel: one film per trackpad gesture or mouse-wheel notch, anywhere on the page. */
let wheelSum = 0, wheelAt = 0, wheelQuiet = 0, wheelGesture = null, wheelUsed = false;
addEventListener('wheel', e => {
  if (!desktop.matches || chatOpen || e.ctrlKey || e.metaKey) return;
  if (e.target instanceof Element && e.target.closest('.lu,.lu-scrim')) return;
  e.preventDefault();
  const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  const d = raw * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
  if (!wheelGesture) {
    wheelGesture = e.deltaMode === 0 && Math.abs(d) < 90 ? 'precise' : 'notch';
    wheelUsed = false;
  }
  clearTimeout(wheelQuiet);
  wheelQuiet = setTimeout(() => { wheelGesture = null; wheelSum = 0; wheelUsed = false; }, 160);
  const now = performance.now();
  if (wheelGesture === 'precise') {
    if (wheelUsed) return;
    wheelSum += d;
    if (Math.abs(wheelSum) < 30) return;
    wheelUsed = true;
    go(active + Math.sign(wheelSum));
    wheelSum = 0;
    return;
  }
  if (now < wheelAt) return;
  const dir = Math.sign(d);
  if (!dir) return;
  wheelAt = now + 350;
  go(active + dir);
}, { passive: false });

/* Desktop keyboard: up/down browse films, space pauses the current one. */
addEventListener('keydown', e => {
  if (chatOpen || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const el = e.target instanceof Element ? e.target : null;
  if (el?.closest('input,textarea,select,[contenteditable]')) return;
  if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(active + 1); }
  else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(active - 1); }
  else if (e.key === ' ' && (!el || el === document.body || el === document.documentElement)) { e.preventDefault(); vids[active]?.click(); }
});

vids.forEach((v, i) => {
  v.addEventListener('ended', () => { if (i === active && target === null) go(active + 1); });
  v.addEventListener('timeupdate', () => keepActiveFed(i));
  v.addEventListener('progress', () => keepActiveFed(i));
  v.addEventListener('waiting', () => { if (i === active && v.currentTime > 0.5 && v.currentTime < v.duration - 1) easeNetwork(i); });
  v.addEventListener('click', () => {
    if (i !== active) return;
    if (v.paused) { manualPause = false; playActive(i); }
    else { manualPause = true; v.pause(); }
  });
});

conn?.addEventListener?.('change', () => {
  slowNet = slowConnection();
  if (!slowNet && !chatOpen && !document.hidden && vids[active] && !vids[active].paused) scheduleNext(active);
});

const io = new IntersectionObserver(entries => {
  if (target !== null) return;
  let pick = -1, best = 0;
  for (const e of entries) {
    if (!e.isIntersecting || e.intersectionRatio < .6 || e.intersectionRatio <= best) continue;
    const i = cards.indexOf(e.target);
    if (i >= 0) { pick = i; best = e.intersectionRatio; }
  }
  if (pick < 0) return;
  if (pick !== active) activate(pick, true);
  else if (!chatOpen && !document.hidden && !manualPause && vids[pick].paused) playActive(pick);
}, { threshold: [0, .6, 1] });
cards.forEach(c => io.observe(c));
activate(0, true);

/* Rotation / real width changes keep the current film aligned and playing.
   Height-only resizes (mobile browser bars) are ignored so they never snap the feed back. */
function snapActive() {
  if (!cards[active]) return;
  target = active;
  clearTimeout(targetTimer);
  feed.scrollTo({ top: cards[active].offsetTop, behavior: 'auto' });
}

let lastLandscape = orientation.matches, lastWidth = innerWidth;
function handleViewportChange() {
  const landscape = orientation.matches, width = innerWidth;
  if (!desktop.matches && landscape === lastLandscape && Math.abs(width - lastWidth) <= 1) return;
  lastLandscape = landscape;
  lastWidth = width;
  target = active;
  clearTimeout(targetTimer);
  clearTimeout(rotateA);
  clearTimeout(rotateB);
  rotateA = setTimeout(() => {
    snapActive();
    rotateB = setTimeout(() => {
      snapActive();
      targetTimer = setTimeout(() => { if (target === active) target = null; }, 80);
      const v = vids[active];
      if (v && !chatOpen && !document.hidden && !manualPause && v.paused) playActive(active);
    }, 260);
  }, 60);
}
if (orientation.addEventListener) orientation.addEventListener('change', handleViewportChange);
else orientation.addListener?.(handleViewportChange);
addEventListener('orientationchange', handleViewportChange);
addEventListener('resize', handleViewportChange);

/* Landscape also accepts left/right swipe; vertical swipe still works everywhere. */
let touchX = 0, touchY = 0;
feed.addEventListener('touchstart', e => {
  releaseTarget();
  const t = e.changedTouches[0];
  touchX = t.clientX; touchY = t.clientY;
}, { passive: true });
feed.addEventListener('touchend', e => {
  if (!orientation.matches || target !== null) return;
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
  const v = vids[active];
  if (v && v.paused && !chatOpen && !document.hidden && !manualPause) playActive(active);
});

/* Lu chat + browser voice. WhatsApp opens wa.me only once WHATSAPP_NUMBER is configured.
   Lu's module is loaded on first tap so the films start without waiting for chat code. */
let lu, cfg, agentModule;
const agent = async () => {
  if (lu) return lu;
  agentModule ??= import('./agent.js').catch(err => { agentModule = null; throw err; });
  const { start } = await agentModule;
  return (lu ??= start({ films, show: async () => true, play: () => {}, closeTheatre: () => {} }));
};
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
  if (chatOpen) {
    clearTimeout(nextTimer);
    vids[active]?.pause();
  } else if (!document.hidden && !manualPause) {
    playActive(active);
  }
}).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearTimeout(nextTimer);
    vids[active]?.pause();
  } else if (!chatOpen && !manualPause) {
    playActive(active);
  }
});
