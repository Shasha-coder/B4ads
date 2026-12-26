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
           RIGHT the ETS film (square 1:1, 9.2 s) with its corner speaker and no
           copy block. She swipes the ETS bus out of the phone app in front of
           Rogers Place → the bus launches through the air → lands beside her with
           dust/debris FX, unharmed → clean Bolt-style end card (blue: ETS /
           ONE TAP → ONE RIDE; then white: ETS / THE COMFORT YOU NEED + tap ripple).
           Autoplays muted in view, loops; stacks steps-then-video on mobile.
- Search:  nav "Search" (round button on mobile) opens a full-screen search. All
           films loop fast in a marquee; typing or chips filter by name / tags /
           meta (house renovation → 5 kitchen films; wipe → 1 film centred still;
           ETS → the ETS film). "All" clears. Tap a result: kitchen films jump into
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
styles.css    carousel, steps, featured, search + marquee, popups, palette
main.js       carousel engine, featured video, search (FILMS index + filter + marquee
              playback), chat popup, lead form
assets/
  dots.svg                     tiny halftone dot background (1568×600)
  videos/deck-*.mp4            5 placeholder Before/After films (6 s, 3:4)
  videos/ets-bus-comfort.mp4   ETS ad, 720×720, 9.2 s, 1.3 MB (with sound)
  videos/study.mp4             full 11.8 s kitchen study (source for deck-kitchen)
  posters/deck-*.jpg, ets-bus-comfort.jpg
  fonts/                       flodesk-sans-400/500, courier-prime-400/700
dev-server.mjs                 static server with HTTP Range
```

## The ETS film (built in `../motion-studio`)

1. **Action shot — HappyWan** `happywan-prime` 1080P reference-to-video, 5 s, 1:1
   (`out/ets/ets-v2-1080.mp4`, 1440×1440). References: bus cut-out (Image 1),
   Rogers Place (Image 2), ETS app screen mock `out/ets/ref-app.png` (Image 3).
   Prompt `out/ets/prompt-v2.txt`: POV phone with the ETS app → thumb swipes the bus
   card → the real ETS bus launches out of the phone, whip-pans to Rogers Place →
   lands beside a woman in a beige coat with dust/debris/pigeons, unharmed.
2. **End card — Remotion** `src/ets/EtsEnd.tsx` (`EtsEnd` composition, 720×720,
   126 frames): flat ETS blue + white wordmark, "ONE TAP" → "ONE RIDE", invert to
   white + blue wordmark + "THE COMFORT YOU NEED", tap ripple. Output
   `out/ets/ets-end-v2.mp4`.
3. **Sound:** clip audio (fade out at the cut) + end-card SFX `sfx-end2.wav` (ducked)
   + clear VO `vo2.wav` (Eric_v3.1, "ETS. The comfort you need.") landing on the
   white card, loudness −14 LUFS.
4. **Cut:** `out/ets/ets-ad-v2-master.mp4` (720×720, 9.23 s) → web cut
   `ets-bus-comfort-v2-720.mp4`, copied to `assets/videos/ets-bus-comfort.mp4`.

## Run locally

```bash
cd B4ads
node dev-server.mjs 8000
# open http://127.0.0.1:8000/
```

## Add or rename a film for search

`main.js` → `FILMS` array (inside the SEARCH block):

```js
{ name: 'Kitchen renovation', meta: 'House renovation · Before → after · 0:06',
  tags: 'house renovation kitchen home interior before after',   // search keywords
  src: 'assets/videos/deck-kitchen.mp4', poster: 'assets/posters/deck-kitchen.jpg',
  carousel: 0 }   // index of the matching reel card, or -1 to scroll to #featured
```

Search is token-based: every typed word must appear in name, tags or meta
(`house renovation` → the five kitchen films; `ets` / `bus` → the ETS film).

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
- **Before going live:** the five kitchen clips are placeholders; activate FormSubmit
  once; make the repo public → Settings → Pages → Deploy from `main` / root.
