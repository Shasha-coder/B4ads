# B4ADS — Before is the problem. After is the proof.

```
- Top:     white page + very tiny halftone dots (assets/dots.svg); brand left,
           center pill nav (Show / How it works / Search), right: Get ads videos.
           Film carousel: big center card (copy + video) flanked by portrait video
           cards, far cards peeking. Front film plays muted; on end the row scrolls
           one card over and the next film plays — endlessly.
           Floating "Talk to us" pill at the foot of the hero (opens the chat popup).
- How:     "Three steps. Zero lift." — two columns under the heading: LEFT the
           stacked steps (01 You brief / 02 We build / 03 You post + the note),
           RIGHT the independent ETS film Skip the Circles (1:1, 13.3 s).
           A parking loop transforms into a transit line on game night.
           Autoplays muted in view, loops; stacks steps-then-video on mobile.
- Search:  nav "Search" (round button on mobile) opens a full-screen search. All
           films loop fast in a marquee; typing or chips filter by name / tags /
           meta (landscaping → sodly; headlights → REVIK;
           ETS → the ETS film). "All" clears. Tap a result: carousel films jump into
           the big carousel card; ETS scrolls to the featured film.
- Chat:     draggable popup (open from "Talk to us" pill / text link). Greeting
           "Hey — I'm right here! How can I help?", scripted B4 agent + brief flow.
- Form:     every "Get ads videos" button swipes in the full-page white/orange form
           (name, email, ads select, language English/French/Spanish, details).
           Submits to the studio inbox via FormSubmit (address never on the page).
```

Palette: `#ffffff` page · `#f9f1ec` soft surfaces · `#ff402a` accent · `#141414` ink.
Fonts: Flodesk Sans (400/500) for everything, Courier Prime for tiny mono labels.

```
index.html    header, 5 carousel cards, how (3 steps), featured ETS film,
              search overlay, chat popup, lead form
review.html   ETS first, then REVIK, brikk and sodly with playback controls
styles.css    carousel, steps, featured, search + marquee, popups, palette
main.js       carousel engine, featured video, search (FILMS index + filter + marquee
              playback), chat popup, lead form
assets/
  dots.svg                     tiny halftone dot background (1568×600)
  videos/{revik,brikk,sodly}.mp4   11 s concept films, 480×640
  videos/reset-interior.mp4    fictional detailing demo, 480×640, 10.2 s
  videos/ets-skip-the-circles.mp4   independent ETS concept, 480×480, 13.3 s
  videos/deck-*.mp4            one active kitchen study and archived samples
  posters/                     JPEG covers for carousel, featured film and search
  fonts/                       flodesk-sans-400/500, courier-prime-400/700
dev-server.mjs                 static server with HTTP Range
```

## Portfolio
Reset is a fictional illustration of interior extraction. The ETS film is an
independent game-night transit concept. Neither is a client testimonial.
The five concept films are 24 fps H.264 with AAC and fast-start metadata.
The originals are unreferenced and remain available for comparison.

## Run locally

```bash
cd B4ads
node dev-server.mjs 8000
# open http://127.0.0.1:8000/
```

## Add or rename a film for search

`main.js` → `FILMS` array (inside the SEARCH block):

```js
{ name: 'Reset Auto Detailing', meta: 'Auto detailing · Concept ad · 0:10',
  tags: 'auto detailing interior coffee stain',   // search keywords
  src: 'assets/videos/reset-interior.mp4', poster: 'assets/posters/reset-interior.jpg',
  carousel: 3 }   // index of the matching reel card, or -1 to scroll to #featured
```

Search is token-based: every typed word must appear in name, tags or meta
(`house renovation` → the four kitchen films; `ets` / `lrt` → the ETS film).

## Notes

- **Carousel:** `data-pos` (`0, ±1, ±2`) drives the slots; active video `ended` calls
  `next()`, duration fallback timer; off-screen cards `inert`; videos `preload="none"`;
  corner speaker unmutes the front film; pause + next buttons; reduced motion shows
  the first poster until Play.
- **Search:** filter runs on `input`; chips set the query; `All` chip or the clear ×
  resets; Enter opens a single match; Esc / Close leaves; background inert + scroll
  locked; marquee videos play only while visible; clone set is `aria-hidden`.
- **Lead form:** posts JSON to `https://formsubmit.co/ajax/<studio inbox>`; the
  address is assembled in JS and never rendered. FormSubmit needs a one-time
  activation click in the inbox on the first submission.
- **Before going live:** the four remaining kitchen clips are placeholders; activate FormSubmit
  once; make the repo public → Settings → Pages → Deploy from `main` / root.
