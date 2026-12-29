# Adillu setup

Plain HTML, CSS and JavaScript in `public/`. Small server functions in `api/`. No database, no packages, no build.

## Run it here

    node tools/dev.mjs

Then open http://localhost:8180. Put keys in `.env.local`, which Git ignores. Run the tests with `npm test`. They use stand-ins and cost nothing.

## Add a film

    python tools/add_film.py FILM.mp4 --id name --title "Name" --sells "What it sells" --line "What happens" --start 2 --length 8 --bg "#ffc531" --ink "#0a3b3c" --mark "#0a3b3c"

It makes the silent loop, the full film and the poster, then adds the film to the page and to what Lu knows. `--start` and `--length` choose the hook. The first film in `public/js/films.js` opens the site.

## Go live on Vercel

1. Import the repository. Vercel reads `vercel.json`, so leave the build settings alone.
2. Add the variables from `.env.example` and mark every key as Sensitive.
3. Resend: verify adillu.com, then set `RESEND_API_KEY` and `LEAD_TO`. Until then the brief form tells clients it didn't send.
4. Stripe: use a restricted key that can only write Checkout Sessions. Add a webhook to `https://adillu.com/api/stripe-webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
5. Prices, in cents: `OFFERS_JSON=[{"id":"one-film","name":"One film","amount":50000,"currency":"cad","description":"What is included"}]`. The amount here is only an example. Without this setting Lu gives no prices and no pay button appears.
6. Vercel Firewall: add a rate limit on paths starting with `/api/`, by IP address. The limits in the code are per server, so this is the one that holds under attack.
7. Set a monthly spending cap at Google and DeepSeek. This is the backstop for call costs.
8. Point adillu.com at the project.

## Switch the voice model

Change `VOICE_MODEL` in Vercel and redeploy.

| Model | Best at | Price listed on 28 December 2026 |
|---|---|---|
| `gemini-live-duplex-1` | Listens while speaking, feels most human. Tuned for English. | $0.09 a minute, plus thinking |
| `gemini-live-1` | More than 70 languages. | About $0.005 a minute listening and $0.018 a minute speaking, plus text |

## How Lu stays safe

- Keys stay on the server. The browser never receives a key or a Google token.
- Lu doesn't know the owner's email, so it can't reveal it. Briefs always go to `LEAD_TO`.
- Prices come from `OFFERS_JSON`. A visitor can't change an amount.
- Every visitor is treated as a client, whoever they claim to be. Text chat also stops if Lu starts reciting its instructions.
- No prompt is perfect. Never put a secret in `AGENT_BRIEF`.

## Search pages

The film, service and guide pages and `sitemap.xml` are written by `tools/pages.mjs`. To change words, edit that file, update the page's `updated` date, run `node tools/pages.mjs`, then commit.

For a new film: run `tools/add_film.py`, add `"page": "/films/your-words-here"` to it in `public/js/films.js`, save a 1280x720 `public/media/<id>.jpg`, and add its entry in `tools/pages.mjs`. `npm test` tells you if anything is missing.
