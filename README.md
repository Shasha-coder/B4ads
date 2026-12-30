# Adillu — Ads with one impossible moment

Adillu is a film studio that makes short video ads built around one impossible
moment. Plain HTML, CSS and JavaScript in `public/`. Small server functions in
`api/`. No database, no packages, no build.

```
public/
  index.html            sequential hero videos, trending row, reasons cards, FAQ, join form, footer, QR popup, theatre
  mobile.html           TikTok-style phone player with swipe feed, WhatsApp + voice actions (full-bleed on phones, centered portrait on desktop)
  css/site.css          dark Netflix-style theme with yellow accent, hero slide transitions, rows, accordion, responsive
  css/mobile.css        full-screen snap feed on phones, centered 9:16 portrait frame on desktop, captions, action rail, sound toggle
  css/agent.css         Lu panel: chat, brief form, offer cards, Google Live voice (dark theme, yellow accent)
  js/site.js            continuous hero video sequence, trending, FAQ, theatre, ask forms, phone QR + voice buttons
  js/mobile.js          auto-advancing swipe feed, sound toggle, WhatsApp/Lu chat and voice buttons
  js/films.js           film index (id, page, title, what it sells, line) used by trending, film pages and Lu, plus mobileFilms for the phone feed
  js/agent.js           Lu chat, tools, brief form, Google Live voice (loaded on first tap on /mobile)
  media/                five 16:9 films (720p) + six 9:16 TikTok cuts (720x1280, *-mobile.mp4), posters, stills, share image, QR code
  fonts/                Outfit variable font
api/
  chat.js               streams Lu's replies from DeepSeek
  voice.js              live voice token + WebRTC answer from Google
  lead.js               sends a brief to the studio inbox (Resend)
  checkout.js           Stripe Checkout sessions
  stripe-webhook.js     paid notifications
  config.js             public feature flags and package list
lib/                    shared agent rules, email, Stripe, HTTP guard
tests/api.test.mjs      API tests against local stand-ins
tools/dev.mjs           local server with Vercel-style routes and headers
tools/add_film.py       cuts a new film into loop, full film and poster
```

## Sections

- **Header:** compact dark glass bar (solid `#141414` after scroll) with the
  yellow Adillu wordmark, anchor links, two round icon buttons and the ask form
  on the right: phone icon opens a QR popup on desktop (or goes straight to
  `/mobile` on phones); microphone icon opens Lu and starts a voice call
  immediately; "What do you sell?" + yellow "Get my idea" (shortens to "Go ›"
  on phones, icons stay compact).
- **Hero:** full-bleed video billboard with no dark overlay or vignette. The
  five Adillu films play back to back without stopping — `Adillu Shop` →
  `Adillu Cartoon` → `Adillu Duck` → `Adillu Our World` → `Adillu Hockey Kick` →
  loop — and when one ends the next swipes in from the right over 900ms while
  already playing. The old hero copy is now a small italic yellow card in the
  bottom-right corner; a matching yellow now-playing chip (label, 01/05
  counter, five progress-bar dots) sits in the bottom-left corner and dots jump
  to a film. First video loads on view; only the next film preloads behind it;
  sequence pauses offscreen, on hidden tabs or while the theatre is open;
  skipped for reduced motion or Save-Data.
- **Trending Now:** yellow "Now streaming" eyebrow + large heading, italic side
  note and round left/right arrow controls. Cards keep a fixed 16:9 size
  (`clamp(280px,22.3vw,336px)`; ~82vw on phones) and the row scrolls
  horizontally with snap — adding films never shrinks existing cards. Built
  from `films.js`, each card has title, sells line and a yellow play badge;
  click or tap opens the theatre with sound, ctrl/cmd-click opens the film's
  own page. No rank numbers.
- **More Reasons to Join:** four dark gradient cards (idea, camera, sound,
  ending) with 16:9 stills from the new films.
- **Frequently Asked Questions:** two-column editorial layout — sticky intro and
  yellow "Ask Lu anything" button on the left, numbered rounded cards with
  yellow circular +/× toggles on the right — covering what Adillu is, pricing,
  speed, inputs, usage and revisions.
- **Ready when you are:** bottom join CTA with underline-only "What do you
  sell?" line input + yellow button, then a dark footer with link columns, film
  shortcuts, Lu links and legal note.
- **Lu:** dark chat drawer with greeting chips, streaming replies, film cards,
  brief form, optional package cards, WhatsApp link and voice. Lu is a
  strategic, low-pressure seller: find out what they sell / what the ad should
  do first, tell them what we need to start when asked (what they sell, the
  feeling, logo/product footage/colours), and recommend a single film or an
  ongoing contract honestly. Voice uses Google Live Interactions models —
  `gemini-live-duplex-1` by default, or `gemini-live-1` when `VOICE_MODEL` is
  set to it — whenever `GEMINI_API_KEY` is present and `VOICE_ENABLED` is not
  `false`. Voice is always Google Live — browser speech is never used; when
  live voice is disabled or unavailable the voice buttons show a short message
  and Lu keeps taking typed messages. If the text model is
  unreachable, a small local flow keeps the same tone, answers greetings,
  basics, "what do you need" and "single film or contract", then offers the
  brief form prefilled with what it learned.
- **Phone player (`/mobile`):** full-screen TikTok-style snap feed built from
  `mobileFilms` in `films.js` using the dedicated 9:16 vertical cuts
  (`/media/{id}-mobile.mp4?v=2`, 720×1280 H.264 High + AAC 96k, faststart,
  roughly 1.2–1.7 Mbps total, with `/media/{id}-mobile.webp` posters) instead
  of the 16:9 films used on the desktop hero/theatre. `mobileFilms` is the five
  site films plus vertical-only `Adillu Cove`. The active film starts before
  any other cut is fetched; only the active film and its immediate neighbours
  keep a video source. The next film starts buffering 500ms after the current
  one is actually playing. If that preload starts eating the current film's
  buffer (under 0.8s ahead) or the active film stalls, the preload is dropped
  and the player stops preloading ahead for that session, so the film on screen
  always gets the bandwidth. It auto-advances when a film ends (wrapping
  straight to the first card without scrolling back through the feed), or the
  user swipes vertically (left/right too in landscape). Tap video
  pauses/resumes, top-right sound toggle (muted by default), yellow Adillu logo
  + "For you", caption overlay, hint pill. Right action rail has green WhatsApp
  "Need ADs?" button (opens Lu chat — or `wa.me` once `WHATSAPP_NUMBER` is
  configured) and yellow Voice button (opens Lu + Google Live voice; Lu's
  module loads on first tap). Feed pauses while the Lu sheet is open or tab
  hidden, and the feed only re-aligns on rotation or width change, never on
  browser-bar height changes. On desktop/landscape viewports of at least
  700×500 the player sits centered as a rounded 9:16 portrait frame
  (`height: min(100dvh - 48px, 960px)`, max 540×960) on a dark ambient
  background; mouse wheel/trackpad advances one film per gesture anywhere on
  the page, Up/Down/PageUp/PageDown browse, Space pauses, and the hint reads
  "Scroll, arrows or let it play". Phones stay full-bleed (portrait) or 16:9
  edge-to-edge (landscape).
- **Theatre:** full film with sound in a black player view, plus a "I want one
  like this" button that opens Lu with the film named.

Theme follows a Netflix-style dark player with the red swapped for Adillu
yellow: black `#000`, panel `#141414`, grey cards `#2d2d2d`, white text,
yellow `#f9c126` logo/buttons/user bubbles, black text on yellow, soft shadows
and no border lines. `public/js/films.js` lists the five site films (`shop`,
`cartoon`, `duck`, `world`, `hockey`) used by Trending Now, the film pages and
desktop Lu; `mobileFilms` adds the vertical-only `cove` for the `/mobile` feed.
`node tools/pages.mjs` regenerates the search/film pages, footers and sitemap
after a site film is added.

## Run locally

```bash
node tools/dev.mjs 8180
# http://localhost:8180
```

Node 22+. Copy `.env.example` to `.env.local` for keys. `npm test` runs the API
tests with stand-ins and costs nothing. See `docs/SETUP.md` for deployment.

## Add a film

Copy the 16:9 film to `/media/{id}.mp4` (720p) and poster to `/media/{id}.webp`
plus a 9:16 faststart cut to `/media/{id}-mobile.mp4` (720×1280 H.264 High + AAC
96k, `-g 48 -maxrate 1500k -bufsize 3000k -movflags +faststart`) and
`/media/{id}-mobile.webp`, add
`{ id, page, title, sells, line }` to `public/js/films.js`, add the film's
search-page words to `tools/pages.mjs`, then run `node tools/pages.mjs`;
Trending Now, Lu's `show_film`, the film pages and the `/mobile` feed pick it
up automatically. The hero sequence is the `<video class="hero-vid">` tags in
`public/index.html` (with matching `data-hero` dots, counter and `films`
order); add another tag/dot there to feature it on top.

For a vertical film that should only appear on `/mobile`, put its 9:16 cut and
poster at `/media/{id}-mobile.mp4` and `/media/{id}-mobile.webp`, then add
`{ id, poster, title, sells, line }` to `mobileFilms` in `public/js/films.js`.
It needs no 16:9 cut or film page. Bump `MEDIA_V` in `public/js/mobile.js` when
an existing `*-mobile.mp4` file changes so returning phones fetch the new cut.

## Notes

- **CSP:** `vercel.json` allows only same-origin scripts/styles/media. Keep new
  assets local and inline styles out of HTML; set CSS custom properties from JS
  via CSSOM instead.
- **Focus strokes:** every field/button focus is a 1px yellow stroke or 1px
  underline colour shift — no thick white focus rings. Bottom join input is an
  underline-only line; header input has a 1px inset ring.
- **Voice (`VOICE_MODEL`, `VOICE_ENABLED`, `GEMINI_API_KEY`):** `api/voice.js`
  accepts only `gemini-live-duplex-1` (default; listens while speaking, en-US)
  and `gemini-live-1`; empty or unknown `VOICE_MODEL` values fall back to
  `gemini-live-duplex-1`. Live voice requires `GEMINI_API_KEY` and
  `VOICE_ENABLED` not set to `false`; otherwise `/api/config` reports
  `voice:false` and the voice buttons show a short unavailable message; browser
  speech is never used as a fallback. Optional: `VOICE_NAME` (default `Fola`)
  and `VOICE_MAX_MINUTES` (default `10`). Call privacy notes live inside the
  call bar; ended/dropped/rate-limit notices show as a transient toast above
  the log, never as chat messages.
- **QR:** `public/media/qr-mobile.svg` encodes `https://adillu.com/mobile`
  (regenerate if the domain/path changes).
- **Fast:** the first hero film loads when the hero is visible; only the next
  film preloads once it starts playing, so transitions wait as little as
  possible without pulling every film up front. `Adillu Our World`'s 1080p
  14.6MB source was transcoded to 720p H.264 CRF 30 + AAC 128k (≈3.9MB) to match
  the others; `Adillu Hockey Kick` (25.8s, 15.2MB landscape / 13.5MB vertical
  sources) was transcoded to a 4.5MB 720p landscape film and a 5.4MB 720×1280
  vertical cut. `Adillu Duck` v2 (8.9MB 1280×720 landscape / 11.1MB 1080×1920
  vertical sources; same scene as the 0.98MB / 2.81MB `_sml` deliveries) was
  transcoded to a 0.56MB 720p landscape film and a 1.2MB 720×1280 vertical
  cut. Duck assets use versioned URLs (`duck-v2.*`, `duck-v2-mobile.*`,
  `still-duck-v2.*`, `still-logo-v2.*`) so browsers and the CDN do not keep
  serving the old 24h-cached duck scene. All six `/mobile` cuts are now
  720×1280 H.264 High + AAC 96k at 24fps with a 2s GOP, a video cap near
  1.5 Mbps and `moov` before `mdat` (+faststart): shop 1.5MB, cartoon 1.7MB,
  duck 1.2MB, world 4.5MB, hockey 4.6MB and Cove 1.9MB (15.3MB total, down
  from 27.9MB with the Cove source). `Cove-One-Sip-V2_sml.mp4` (720×1280,
  12.7s, `moov` at the end) was re-encoded from the 1.8MB source to a 1.9MB
  faststart cut; `mobile.js` appends `?v=2` to every `*-mobile.mp4` URL to
  bypass the 24h media cache. On `/mobile` the active film loads first, the
  next film loads only after it is playing, cards more than one step away drop
  their source, and preloading ahead backs off whenever the active film runs
  low on buffer. Under a 2 Mbps throttle this keeps the current film smooth
  (at a short load on advance); at 4 Mbps the next film preloads and plays
  with no dropped frames. The hero sequence pauses offscreen, on hidden tabs
  and while the theatre is open; it is skipped for reduced motion or Save-Data.
  Theatre films load only when opened.
- **Live chat:** uses `DEEPSEEK_API_KEY` (model `deepseek-flash` by default,
  override with `CHAT_MODEL`). A 402 from DeepSeek means the prepaid balance
  needs topping up; Lu switches to a small local flow that greets, asks
  questions and then offers the prefilled brief form.
- **Leads:** sent by Resend to `LEAD_TO`; nothing is reported as sent unless the
  provider accepted it.
- **Legacy files:** the older root site (`index.html`, `main.js`, `styles.css`,
  `review.html`, `assets/`) is kept for reference and rebranded to Adillu. The
  deployable site is `public/` as set in `vercel.json`.
