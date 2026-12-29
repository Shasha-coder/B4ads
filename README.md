# Adillu — Ads with one impossible moment

Adillu is a film studio that makes short video ads built around one impossible
moment. Plain HTML, CSS and JavaScript in `public/`. Small server functions in
`api/`. No database, no packages, no build.

```
public/
  index.html            hero video wall, trending row, reasons cards, FAQ, join form, footer, theatre
  css/site.css          dark Netflix-style theme, hero wall motion, rows, accordion, responsive
  css/agent.css         Lu panel: chat, brief form, offer cards, live call (dark theme)
  js/site.js            hero video tiles, trending carousel, FAQ, theatre, form forms
  js/films.js           film index (title, what it sells, line, colours)
  js/agent.js           Lu chat, tools, brief form, live voice
  media/                silent loops, full films, posters, stills, share image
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

- **Header:** fixed black gradient bar (solid `#141414` after scroll) with the
  red Adillu wordmark, anchor links and "Get your ad".
- **Hero:** full-screen dark hero with a tilted wall of film posters and four
  looping video tiles drifting slowly behind a dark vignette. Centered
  headline, subline and a Netflix-style ask form ("What do you sell?" + red
  "Get my idea"). Videos load and play only while the hero is visible; skipped
  for reduced motion or Save-Data.
- **Trending Now:** horizontally scrolling numbered poster cards (1–4, big
  outlined ranks) built from `films.js`; swipe/scroll the row on small screens,
  click or tap a card to open the theatre.
- **More Reasons to Join:** four dark gradient cards (idea, camera, sound,
  ending) with small stills.
- **Frequently Asked Questions:** accordion of grey rows with +/× toggle for
  what Adillu is, pricing, speed, inputs, usage and revisions.
- **Ready when you are:** bottom join CTA repeating the ask form, then a dark
  footer with link columns, film shortcuts, Lu links and legal note.
- **Lu:** dark chat drawer with greeting chips, streaming replies, film cards,
  brief form, optional package cards, WhatsApp link and live voice call (when
  keys are set). Lu greets, asks what you sell and learns what the ad should
  make people feel before showing a form. If the text model is unreachable, a
  small local flow keeps the same tone, answers greetings and basics, then
  offers the brief form prefilled with what it learned so the studio still gets
  the request.
- **Theatre:** full film with sound in a black player view, plus a "I want one
  like this" button that opens Lu with the film named.

Theme follows a Netflix-style dark player: black `#000`, panel `#141414`, grey
cards `#2d2d2d`, white text, red `#e50914` actions, soft shadows and no border
lines. Each film keeps its `bg` / `ink` / `mark` fields in
`public/js/films.js`.

## Run locally

```bash
node tools/dev.mjs 8180
# http://localhost:8180
```

Node 22+. Copy `.env.example` to `.env.local` for keys. `npm test` runs the API
tests with stand-ins and costs nothing. See `docs/SETUP.md` for deployment.

## Add a film

```bash
python tools/add_film.py FILM.mp4 --id name --title "Name" --sells "What it sells" \
  --line "What happens" --start 2 --length 8 \
  --bg "#ffc531" --ink "#0b3b3c" --mark "#0b3b3c"
```

It writes the silent loop, the full film and the poster, then adds the film to
`public/js/films.js`. The first four films fill the hero wall and the numbered
Trending Now row. `--start` and `--length` choose the hook.

## Notes

- **CSP:** `vercel.json` allows only same-origin scripts/styles/media. Keep new
  assets local and inline styles out of HTML; set CSS custom properties from JS
  via CSSOM instead.
- **Fast:** hero video tiles use `preload="none"` and only load/play while the
  hero is visible and the tile is on screen (outer columns are hidden and
  skipped on mobile); they pause offscreen or on hidden tabs and are skipped
  for reduced motion or Save-Data. Full films load only when the theatre opens.
- **Live chat:** uses `DEEPSEEK_API_KEY` (model `deepseek-flash` by default,
  override with `CHAT_MODEL`). A 402 from DeepSeek means the prepaid balance
  needs topping up; Lu switches to a small local flow that greets, asks
  questions and then offers the prefilled brief form.
- **Leads:** sent by Resend to `LEAD_TO`; nothing is reported as sent unless the
  provider accepted it.
- **Legacy files:** the older root site (`index.html`, `main.js`, `styles.css`,
  `review.html`, `assets/`) is kept for reference and rebranded to Adillu. The
  deployable site is `public/` as set in `vercel.json`.
