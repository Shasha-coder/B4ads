# Adillu — Ads with one impossible moment

Adillu is a film studio that makes short video ads built around one impossible
moment. Plain HTML, CSS and JavaScript in `public/`. Small server functions in
`api/`. No database, no packages, no build.

```
public/
  index.html            sequential hero videos, trending row, reasons cards, FAQ, join form, footer, QR popup, theatre
  mobile.html           TikTok-style full-screen phone player with swipe feed, WhatsApp + voice actions
  css/site.css          dark Netflix-style theme with yellow accent, hero slide transitions, rows, accordion, responsive
  css/mobile.css        full-screen snap feed, captions, action rail, sound toggle
  css/agent.css         Lu panel: chat, brief form, offer cards, Google Live voice (dark theme, yellow accent)
  js/site.js            continuous hero video sequence, trending, FAQ, theatre, ask forms, phone QR + voice buttons
  js/mobile.js          auto-advancing swipe feed, sound toggle, WhatsApp/Lu chat and voice buttons
  js/films.js           film index (id, page, title, what it sells, line) used by trending, film pages, mobile feed and Lu
  js/agent.js           Lu chat, tools, brief form, Google Live voice
  media/                five 16:9 films (720p) + five 9:16 TikTok cuts (1080x1920, *-mobile.mp4), posters, stills, share image, QR code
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
  `films.js` using the dedicated 9:16 vertical TikTok cuts
  (`/media/{id}-mobile.mp4`, 1080×1920 H.264 CRF 28 + AAC, with
  `/media/{id}-mobile.webp` posters) instead of the 16:9 films used on the
  desktop hero/theatre; active film plays immediately, auto-advances to the
  next when it ends and wraps, or user swipes vertically (left/right too in
  landscape); the next card is buffered while the current one plays; tap video
  pauses/resumes, top-right sound toggle (muted by default), yellow Adillu logo
  + "For you", caption overlay, hint pill. Right action rail has green WhatsApp
  "Need ADs?" button (opens Lu chat — or `wa.me` once `WHATSAPP_NUMBER` is
  configured) and yellow Voice button (opens Lu + Google Live voice). Feed
  pauses while the Lu sheet is open or tab hidden.
- **Theatre:** full film with sound in a black player view, plus a "I want one
  like this" button that opens Lu with the film named.

Theme follows a Netflix-style dark player with the red swapped for Adillu
yellow: black `#000`, panel `#141414`, grey cards `#2d2d2d`, white text,
yellow `#f9c126` logo/buttons/user bubbles, black text on yellow, soft shadows
and no border lines. `public/js/films.js` lists the five films (`shop`,
`cartoon`, `duck`, `world`, `hockey`) used by Trending Now, the film pages,
the mobile feed and Lu. `node tools/pages.mjs` regenerates the search/film
pages, footers and sitemap after a film is added.

## Run locally

```bash
node tools/dev.mjs 8180
# http://localhost:8180
```

Node 22+. Copy `.env.example` to `.env.local` for keys. `npm test` runs the API
tests with stand-ins and costs nothing. See `docs/SETUP.md` for deployment.

## Add a film

Copy the 16:9 film to `/media/{id}.mp4` (720p) and poster to `/media/{id}.webp`
plus a 9:16 cut to `/media/{id}-mobile.mp4` and `/media/{id}-mobile.webp`, add
`{ id, page, title, sells, line }` to `public/js/films.js`, add the film's
search-page words to `tools/pages.mjs`, then run `node tools/pages.mjs`;
Trending Now, Lu's `show_film`, the film pages and the `/mobile` feed pick it
up automatically. The hero sequence is the `<video class="hero-vid">` tags in
`public/index.html` (with matching `data-hero` dots, counter and `films`
order); add another tag/dot there to feature it on top.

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
  sources) was transcoded to a 4.5MB 720p landscape film and a 9.4MB 1080×1920
  vertical cut. `Adillu Duck` v2 (8.9MB 1280×720 landscape / 11.1MB 1080×1920
  vertical sources; same scene as the 0.98MB / 2.81MB `_sml` deliveries) was
  transcoded to a 0.56MB 720p landscape film and a 1.8MB 1080×1920 vertical
  cut. Duck assets use versioned URLs (`duck-v2.*`, `duck-v2-mobile.*`,
  `still-duck-v2.*`, `still-logo-v2.*`) so browsers and the CDN do not keep
  serving the old 24h-cached duck scene. Originals would still stream and play,
  but are heavy for mobile
  autoplay. The sequence pauses offscreen, on hidden tabs and while the theatre
  is open; it is skipped for reduced motion or Save-Data. Theatre films load
  only when opened.
- **Live chat:** uses `DEEPSEEK_API_KEY` (model `deepseek-flash` by default,
  override with `CHAT_MODEL`). A 402 from DeepSeek means the prepaid balance
  needs topping up; Lu switches to a small local flow that greets, asks
  questions and then offers the prefilled brief form.
- **Leads:** sent by Resend to `LEAD_TO`; nothing is reported as sent unless the
  provider accepted it.
- **Legacy files:** the older root site (`index.html`, `main.js`, `styles.css`,
  `review.html`, `assets/`) is kept for reference and rebranded to Adillu. The
  deployable site is `public/` as set in `vercel.json`.
