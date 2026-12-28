import { createHash } from 'node:crypto';
import { env, report } from './http.js';

const isEmail = v => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(v);
export const mailReady = () => Boolean(env('RESEND_API_KEY') && isEmail(env('LEAD_TO')));

// Plain text only, always to the address in LEAD_TO. Nothing a visitor types can change who receives it.
export async function tellOwner(subject, lines, { replyTo, once } = {}) {
  if (!mailReady()) { report('email is not set up', 0); return false; }
  const body = { from: env('LEAD_FROM', 'Lu at Adillu <lu@adillu.com>'), to: [env('LEAD_TO')], subject: subject.replace(/\s+/g, ' ').slice(0, 140), text: lines.filter(Boolean).join('\n') };
  if (replyTo && isEmail(replyTo)) body.reply_to = replyTo;
  try {
    const r = await fetch(env('RESEND_URL', 'https://api.resend.com/emails'), {
      method: 'POST', signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': createHash('sha256').update(once || JSON.stringify(body)).digest('hex') },
      body: JSON.stringify(body)
    });
    if (!r.ok) report('email', r.status);
    return r.ok;
  } catch { report('email', 'no answer'); return false; }
}
