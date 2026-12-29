// Films, services and guides: the header, and Lu when someone asks for her.
import { films } from './films.js';

const root = document.documentElement;
const onScroll = () => root.classList.toggle('scrolled', scrollY > 32);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

let lu;
const go = id => { const f = films.find(x => x.id === id); if (f?.page) location.assign(f.page); };
const agent = () => (lu ??= import('./agent.js').then(m => m.start({ films, show: async () => true, play: go, closeTheatre() {} })));
document.addEventListener('pointerover', e => { if (e.target.closest?.('[data-talk],[data-ask]')) agent(); }, { passive: true });
document.addEventListener('click', async e => {
  const talk = e.target.closest('[data-talk]');
  if (!talk) return;
  document.querySelector('.words>video')?.pause();
  (await agent()).open(talk.dataset.talk);
});
for (const ask of document.querySelectorAll('[data-ask]')) ask.addEventListener('submit', async e => {
  e.preventDefault();
  const input = ask.querySelector('input'), text = input.value.trim();
  if (!text) return;
  input.value = '';
  (await agent()).open(`I sell: ${text}. What would my impossible moment be?`);
});
