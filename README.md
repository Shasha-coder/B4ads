# Adillu — Ads with one impossible moment

Adillu is a film studio that makes short video ads built around one impossible
moment. Plain HTML, CSS and JavaScript in `public/`. Small server functions in
`api/`. No database, no packages, no build.

```
public/
  index.html            opening doors, before/after slider, film wall, brief form, theatre
  css/site.css          palette, hero door animation, lower sections, motion
  css/agent.css         Lu panel: chat, brief form, offer cards, live call
  js/site.js            opening reel, colour changes, slider, film wall, form chips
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

- **Stage:** the `adi || u` logo is two doors framing the opening film. On end
  the doors shut, the page colour changes and the next film opens. Pause,
  next-film, film counter and a thin play-progress bar sit beside it. "Get your
  ad" opens Lu; "Play with sound" opens the theatre.
- **Proof:** cream section with the Hush before/after slider. Drag the pole
  between the noisy train and the quiet forest.
- **Films:** forest-green film wall. Doors open wide on hover/focus and play a
  muted loop; tap opens the full film with sound in the theatre.
- **What goes into yours:** sky-blue section with a full-width headline, a dark
  teal ask card and four numbered cards (idea, camera, sound, ending) in a 2×2
  grid. Example chips submit instantly; Lu asks what you sell first and pitches
  one impossible moment back.
- **Lu:** chat drawer with greeting chips, streaming replies, film cards, brief
  form, optional package cards, WhatsApp link and live voice call (when keys
  are set). Lu greets, asks what you sell and learns what the ad should make
  people feel before showing a form. If the text model is unreachable, a small
  local flow keeps the same tone, answers greetings and basics, then offers the
  brief form prefilled with what it learned so the studio still gets the request.
- **Theatre:** full film with sound, plus a "I want one like this" button that
  opens Lu with the film named.

Palette follows the reference colour-blocking: sun `#ffc531`, deep teal ink
`#0b3b3c`, cream `#fff6e6`, cherry `#ee4b2b`, sea `#5cc4cc`, forest `#0f3d2e`.
Each film also carries its own `bg` / `ink` / `mark` in `public/js/films.js`.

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
`public/js/films.js`. The first film opens the site. `--start` and `--length`
choose the hook.

## Notes

- **CSP:** `vercel.json` allows only same-origin scripts/styles/media. Keep new
  assets local and inline styles out of HTML; set CSS custom properties from JS
  via CSSOM instead.
- **Fast:** videos use `preload="none"` and load only the active film/loop;
  offscreen loops are paused; loops are skipped for reduced motion or Save-Data.
- **Live chat:** uses `DEEPSEEK_API_KEY` (model `deepseek-flash` by default,
  override with `CHAT_MODEL`). A 402 from DeepSeek means the prepaid balance
  needs topping up; Lu switches to a small local flow that greets, asks
  questions and then offers the prefilled brief form.
- **Leads:** sent by Resend to `LEAD_TO`; nothing is reported as sent unless the
  provider accepted it.
- **Legacy files:** the older root site (`index.html`, `main.js`, `styles.css`,
  `review.html`, `assets/`) is kept for reference and rebranded to Adillu. The
  deployable site is `public/` as set in `vercel.json`.
