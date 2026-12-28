import { env, json, report } from '../lib/http.js';
import { tellOwner } from '../lib/email.js';
import { signed } from '../lib/stripe.js';

export async function POST(request) {
  const secret = env('STRIPE_WEBHOOK_SECRET');
  if (!secret) return json({ error: 'not_ready' }, 503);
  const payload = await request.text();
  if (!signed(payload, request.headers.get('stripe-signature'), secret)) return json({ error: 'forbidden' }, 400);
  const event = JSON.parse(payload), s = event.data?.object || {};
  const paid = (event.type === 'checkout.session.completed' && s.payment_status === 'paid') || event.type === 'checkout.session.async_payment_succeeded';
  if (!paid) return json({ ok: true });
  const amount = `${(s.amount_total / 100).toFixed(2)} ${String(s.currency).toUpperCase()}`;
  const sent = await tellOwner(`Paid: ${amount}`, [`Amount: ${amount}`, `Package: ${s.metadata?.offer_id || 'unknown'}`, `Name: ${s.customer_details?.name || 'not given'}`, `Email: ${s.customer_details?.email || 'not given'}`, `Stripe checkout: ${s.id}`], { replyTo: s.customer_details?.email, once: event.id });
  if (!sent) { report('payment email', 0); return json({ error: 'retry' }, 500); } // Stripe tries again later.
  return json({ ok: true });
}
