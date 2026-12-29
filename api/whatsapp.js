// Meta calls this address for every WhatsApp message. Nothing here trusts a request without Meta's signature.
import { env, json, report } from '../lib/http.js';
import { sameSecret, signedByMeta } from '../lib/meta.js';
import { answer, obey, personWrote, ready, take } from '../lib/whatsapp.js';

// Meta checks the address once, when it is saved in the developer page.
export function GET(request) {
  const q = new URL(request.url).searchParams, challenge = q.get('hub.challenge') || '';
  if (q.get('hub.mode') !== 'subscribe' || !sameSecret(q.get('hub.verify_token'), env('WHATSAPP_VERIFY_TOKEN')) || !/^[\w-]{1,200}$/.test(challenge)) return json({ error: 'forbidden' }, 403);
  return new Response(challenge, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// Vercel keeps the function alive for this work after we reply to Meta. Elsewhere we simply wait for it.
async function afterReply(work) {
  const safe = work.catch(e => report('whatsapp', e?.message?.startsWith('memory') ? e.message : 'failed'));
  const context = globalThis[Symbol.for('@vercel/request-context')]?.get?.();
  if (context?.waitUntil) context.waitUntil(safe); else await safe;
}

export async function POST(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503);
  if (Number(request.headers.get('content-length')) > 3_500_000) return json({ error: 'too_large' }, 413);
  const raw = Buffer.from(await request.arrayBuffer());
  if (!signedByMeta(raw, request.headers.get('x-hub-signature-256'), env('WHATSAPP_APP_SECRET'))) return json({ error: 'forbidden' }, 403);
  let event; try { event = JSON.parse(raw.toString('utf8')); } catch { return json({ error: 'bad_request' }, 400); }

  const chats = new Map(), orders = [];
  let failed = false;
  try {
    for (const entry of event?.entry || []) for (const { field, value } of entry?.changes || []) {
      if (value?.metadata?.phone_number_id !== env('WHATSAPP_PHONE_ID')) continue;
      if (field === 'smb_message_echoes') for (const m of value.message_echoes || []) await personWrote(m);
      if (field !== 'messages') continue;
      for (const s of value.statuses || []) if (s.status === 'failed') report('whatsapp delivery', Number(s.errors?.[0]?.code) || 0);
      for (const m of value.messages || []) {
        const chat = await take(m, value);
        if (chat?.order) orders.push(chat); else if (chat) chats.set(chat.key, chat);
      }
    }
  } catch { report('whatsapp memory', 0); failed = true; }
  if (chats.size || orders.length) await afterReply(Promise.all([...orders.map(obey), ...[...chats.values()].map(answer)]));
  return failed ? json({ error: 'retry' }, 500) : json({ ok: true }); // After a 500 Meta sends it again. Anything already saved is not repeated.
}
