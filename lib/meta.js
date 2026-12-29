// The parts that speak Meta's WhatsApp Cloud API.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { env, report } from './http.js';

export function signedByMeta(raw, header, secret) {
  const got = /^sha256=([0-9a-f]{64})$/i.exec(header || '')?.[1];
  if (!secret || !got) return false;
  return timingSafeEqual(Buffer.from(got, 'hex'), createHmac('sha256', secret).update(raw).digest());
}
const hash = v => createHash('sha256').update(String(v)).digest();
export const sameSecret = (a, b) => Boolean(a && b) && timingSafeEqual(hash(a), hash(b));

async function post(body) {
  try {
    const r = await fetch(`${env('WHATSAPP_URL', 'https://graph.facebook.com')}/${env('WHATSAPP_API_VERSION', 'v27.0')}/${env('WHATSAPP_PHONE_ID')}/messages`, {
      method: 'POST', signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${env('WHATSAPP_TOKEN')}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', ...body })
    });
    if (r.ok) return true;
    const code = (await r.json().catch(() => null))?.error?.code; // The number only. Meta's text can contain a phone number.
    report('whatsapp send', `${r.status}/${Number(code) || 0}`);
  } catch { report('whatsapp send', 'no answer'); }
  return false;
}
// People who use a WhatsApp username may have no visible phone number. Meta's own ID for them works instead.
export const sendText = (chat, body) => post({ recipient_type: 'individual', ...(chat.phone ? { to: chat.phone } : { recipient: chat.user }), type: 'text', text: { preview_url: true, body: body.slice(0, 4000) } });
export const showTyping = messageId => post({ status: 'read', message_id: messageId, typing_indicator: { type: 'text' } });
