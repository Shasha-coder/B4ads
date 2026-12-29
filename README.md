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
  css/agent.css         Lu panel: chat, brief form, offer cards, browser voice (dark theme, yellow accent)
  js/site.js            continuous hero video sequence, trending, FAQ, theatre, ask forms, phone QR + voice buttons
  js/mobile.js          auto-advancing swipe feed, sound toggle, WhatsApp/Lu chat and voice buttons
  js/films.js           film index (id, title, what it sells, line) used by trending, mobile feed and Lu
  js/agent.js           Lu chat, tools, brief form, live voice + browser voice fallback
  media/                three Adillu films, posters, stills, share image, QR code for /mobile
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
  three Adillu films play back to back without stopping — `Adillu Shop` →
  `Adillu Pixar` → `Adillu Duck` → loop — and when one ends the next swipes in
  from the right over 900ms while already playing. The old hero copy is now a
  small italic yellow card in the bottom-right corner; a matching yellow
  now-playing chip (label, 01/03 counter, three progress-bar dots) sits in the
  bottom-left corner and dots jump to a film. First video loads on view; the
  other two preload behind it; sequence pauses offscreen, on hidden tabs or
  while the theatre is open; skipped for reduced motion or Save-Data.
- **Trending Now:** yellow "Now streaming" eyebrow + large heading with an
  italic side note; three equal 16:9 film cards in a row on desktop (swipeable
  cards on phones) built from `films.js`, each with title, sells line and a
  yellow play badge; click or tap to open the theatre with sound. No rank
  numbers.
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
  `false`. Only when live voice is disabled or unavailable does Lu fall back to
  browser speech synthesis + speech recognition for the intro and listening,
  with the composer still available. If the text model is
  unreachable, a small local flow keeps the same tone, answers greetings,
  basics, "what do you need" and "single film or contract", then offers the
  brief form prefilled with what it learned.
- **Phone player (`/mobile`):** full-screen TikTok-style snap feed built from
  `films.js`; active film plays immediately, auto-advances to the next when it
  ends and wraps, or user swipes vertically; tap video pauses/resumes, top-right
  sound toggle (muted by default), yellow Adillu logo + "For you", caption
  overlay, hint pill. Right action rail has green WhatsApp "Need ADs?" button
  (opens Lu chat — or `wa.me` once `WHATSAPP_NUMBER` is configured) and yellow
  Voice button (opens Lu + browser voice). Feed pauses while the Lu sheet is
  open or tab hidden.
- **Theatre:** full film with sound in a black player view, plus a "I want one
  like this" button that opens Lu with the film named.

Theme follows a Netflix-style dark player with the red swapped for Adillu
yellow: black `#000`, panel `#141414`, grey cards `#2d2d2d`, white text,
yellow `#f9c126` logo/buttons/user bubbles, black text on yellow, soft shadows
and no border lines. `public/js/films.js` lists the three films (`shop`,
`pixar`, `duck`) used by Trending Now and Lu.

## Run locally

```bash
node tools/dev.mjs 8180
# http://localhost:8180
```

Node 22+. Copy `.env.example` to `.env.local` for keys. `npm test` runs the API
tests with stand-ins and costs nothing. See `docs/SETUP.md` for deployment.

## Add a film

Copy the film to `/media/{id}.mp4` and a 16:9 poster to `/media/{id}.webp`, then
append `{ id, title, sells, line }` to `public/js/films.js`; Trending Now, Lu's
`show_film` and the `/mobile` feed pick it up automatically. The hero sequence is the three
`<video class="hero-vid">` tags in `public/index.html` (with matching
`data-hero` dots and `films` order); add a fourth tag/dot there to feature it on
top. `tools/add_film.py` still cuts loops and posters from a new film.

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
  `voice:false` and Lu uses the browser speech fallback (`speechSynthesis` +
  `SpeechRecognition`/`webkitSpeechRecognition`). Optional:
  `VOICE_NAME` (default `Fola`) and `VOICE_MAX_MINUTES` (default `10`).
  Call privacy notes live inside the call bar; ended/dropped/rate-limit notices
  show as a transient toast above the log, never as chat messages. Dropped,
  rate-limited or unavailable live calls fall back to browser voice.
- **QR + browser voice fallback:** `public/media/qr-mobile.svg` encodes
  `https://adillu.com/mobile` (regenerate if the domain/path changes). The Lu
  composer stays visible during browser voice so typing works if the mic is
  blocked or unsupported.
- **Fast:** the first hero film loads when the hero is visible; the other two
  preload once it starts playing, so the swipe transition never waits on the
  network. The sequence pauses offscreen, on hidden tabs and while the theatre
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
