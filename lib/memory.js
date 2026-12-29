// Short-term memory for WhatsApp only, in Upstash Redis over HTTPS. Everything stored here expires by itself.
import { env } from './http.js';

const url = () => (env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL')).replace(/\/$/, '');
const token = () => env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
export const memoryReady = () => Boolean(url() && token());

// All commands in one call run together or not at all. Returns one result per command.
export async function redis(...commands) {
  const r = await fetch(`${url()}/multi-exec`, {
    method: 'POST', signal: AbortSignal.timeout(5_000),
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(commands.map(c => c.map(String)))
  });
  const rows = await r.json().catch(() => null);
  if (!r.ok || !Array.isArray(rows) || rows.some(x => x.error)) throw new Error(`memory ${r.status}`);
  return rows.map(x => x.result);
}
