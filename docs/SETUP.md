# Adillu setup

Plain HTML, CSS and JavaScript in `public/`. Small server functions in `api/`. No packages, no build. The website uses no database. WhatsApp uses a small store that empties itself.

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
6. Vercel Firewall: add a rate limit on paths starting with `/api/`, by IP address, but leave out `/api/whatsapp` because all of Meta's calls come from Meta. The limits in the code are per server, so this is the one that holds under attack.
7. Set a monthly spending cap at Google and DeepSeek. This is the backstop for call costs.
8. Point adillu.com at the project.

## Switch the voice model

Change `VOICE_MODEL` in Vercel and redeploy.

| Model | Best at | Price listed on 28 December 2026 |
|---|---|---|
| `gemini-live-duplex-1` | Listens while speaking, feels most human. Tuned for English. | $0.09 a minute, plus thinking |
| `gemini-live-1` | More than 70 languages. | About $0.005 a minute listening and $0.018 a minute speaking, plus text |

## Lu on WhatsApp

Build and test on Meta's free test number first. Don't add your real number in Meta's developer page: without a partner that supports sharing a number with the app ("coexistence"), it can disconnect the number from the WhatsApp Business app on your phone.

1. **Memory.** In Vercel, open the project, then Storage, and add Upstash for Redis. It adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` itself.
2. **Meta app.** At developers.facebook.com create an app, add WhatsApp and choose Start using the API. Meta gives you a test number. Add your own phone as a recipient.
3. **Variables** in Vercel, for Production, marked Sensitive:
   - `WHATSAPP_PHONE_ID`: the phone number ID on the API Setup page.
   - `WHATSAPP_APP_SECRET`: App settings, Basic, App secret.
   - `WHATSAPP_TOKEN`: Business settings, System users, Add, assign the app and the WhatsApp account, Generate token, with `whatsapp_business_messaging` and `whatsapp_business_management`. Note its expiry date. When it expires, Lu goes silent and you get an email.
   - `WHATSAPP_VERIFY_TOKEN`: a long random password you make up.
   - `WHATSAPP_OWNER`: your own WhatsApp number, digits only.
4. **Redeploy** in Vercel, or the variables do nothing.
5. **Connect.** In the Meta app, WhatsApp, Configuration, set the callback URL to `https://adillu.com/api/whatsapp` (no `www`), enter the same verify token, save, then subscribe to `messages`.
6. Send "Hi" from your phone to the test number.

With a coexistence partner later, also subscribe to `smb_message_echoes`. That is how Lu knows you typed a reply. Turn off greeting and away messages in the WhatsApp Business app, or Lu may take them for you and go quiet.

### Running it

- **Taking over:** reply in the WhatsApp Business app and Lu goes quiet in that chat for 24 hours after your last message. On the test number, which has no app, use the commands.
- **Commands,** from the `WHATSAPP_OWNER` number: `/status`, `/pause all`, `/resume all`, `/pause 17805551234`, `/resume 17805551234`, `/forget 17805551234`. Anything else you send is treated as a client's message, so you can try Lu yourself.
- **Emails to `LEAD_TO`:** new brief, price question, complaint, payment question, request for a person, Lu unable to answer, replies failing, daily limit reached. Each client email includes the recent chat.
- **Money:** Lu gives no prices and takes no payments on WhatsApp, even when `OFFERS_JSON` is set.
- **Your instructions** go in `AGENT_BRIEF`, shared with the website. Up to 8,000 characters.
- **Photos and voice messages:** Lu can't open them yet and asks the client to type.

## How Lu stays safe

- Keys stay on the server. The browser never receives a key or a Google token.
- Lu doesn't know the owner's email, so it can't reveal it. Briefs always go to `LEAD_TO`.
- Prices come from `OFFERS_JSON`. A visitor can't change an amount.
- Every visitor is treated as a client, whoever they claim to be. Text chat also stops if Lu starts reciting its instructions.
- No prompt is perfect. Never put a secret in `AGENT_BRIEF`.

## Search pages

The film, service and guide pages and `sitemap.xml` are written by `tools/pages.mjs`. To change words, edit that file, update the page's `updated` date, run `node tools/pages.mjs`, then commit.

For a new film: run `tools/add_film.py`, add `"page": "/films/your-words-here"` to it in `public/js/films.js`, save a 1280x720 `public/media/<id>.jpg`, and add its entry in `tools/pages.mjs`. `npm test` tells you if anything is missing.
