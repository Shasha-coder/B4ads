import { randomUUID } from 'node:crypto';
import { canPay, offers } from '../lib/agent.js';
import { env, guard, json, report } from '../lib/http.js';

export async function POST(request) {
  const { body, stop } = await guard(request, 'pay', { each: [[6, 600], [20, 86400]], all: [120, 3600], bytes: 2_000 });
  if (stop) return stop;
  if (!canPay()) return json({ error: 'not_ready' }, 503);
  const offer = offers().find(o => o.id === body.offer_id); // The price always comes from our list, never from the browser.
  if (!offer) return json({ error: 'bad_request' }, 400);
  const home = env('SITE_URL') || request.headers.get('origin');
  const form = new URLSearchParams({
    mode: 'payment', success_url: `${home}/#paid`, cancel_url: `${home}/#talk`,
    'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': offer.currency, 'line_items[0][price_data][unit_amount]': String(offer.amount),
    'line_items[0][price_data][product_data][name]': offer.name, 'metadata[offer_id]': offer.id, 'payment_intent_data[metadata][offer_id]': offer.id
  });
  if (offer.description) form.set('line_items[0][price_data][product_data][description]', offer.description);
  try {
    const r = await fetch(`${env('STRIPE_URL', 'https://api.stripe.com')}/v1/checkout/sessions`, {
      method: 'POST', signal: AbortSignal.timeout(15_000), body: form,
      headers: { Authorization: `Bearer ${env('STRIPE_SECRET_KEY')}`, 'Idempotency-Key': randomUUID() }
    });
    const session = await r.json();
    if (!r.ok || !/^https:\/\//.test(session.url || '')) { report('checkout', r.status); return json({ error: 'unavailable' }, 502); }
    return json({ url: session.url });
  } catch { report('checkout', 'no answer'); return json({ error: 'unavailable' }, 502); }
}
