// Shared request checks. Every public endpoint goes through guard().
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
export const json = (data, status = 200, extra) => new Response(JSON.stringify(data), { status, headers: { ...HEADERS, ...extra } });
export const env = (name, fallback = '') => (process.env[name] ?? '').trim() || fallback;

const ownHost = r => r.headers.get('x-forwarded-host') || r.headers.get('host') || new URL(r.url).host;
export function sameSite(request) {
  try {
    const origin = new URL(request.headers.get('origin'));
    return /^https?:$/.test(origin.protocol) && origin.host === ownHost(request);
  } catch { return false; }
}

// Per-instance limits stop casual abuse. The Vercel Firewall rule in docs/SETUP.md is the shared limit.
const hits = new Map();
export function allowed(key, max, seconds) {
  const t = Date.now(), since = t - seconds * 1000;
  if (hits.size > 5000) for (const [k, v] of hits) if (v.at(-1) < t - 864e5) hits.delete(k);
  const list = (hits.get(key) || []).filter(x => x > since);
  if (list.length >= max) { hits.set(key, list); return false; }
  list.push(t);
  hits.set(key, list);
  return true;
}

export async function guard(request, name, { each, all, bytes = 20_000 }) {
  if (!sameSite(request)) return { stop: json({ error: 'forbidden' }, 403) };
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return { stop: json({ error: 'bad_request' }, 415) };
  const ip = request.headers.get('x-real-ip') || 'unknown';
  if (each.some(([max, s]) => !allowed(`${name}:${s}:${ip}`, max, s)) || !allowed(`${name}:all`, ...all))
    return { stop: json({ error: 'slow_down' }, 429, { 'Retry-After': '60' }) };
  try {
    const reader = request.body?.getReader(), parts = [];
    let size = 0;
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((size += value.length) > bytes) { await reader.cancel(); return { stop: json({ error: 'too_large' }, 413) }; }
      parts.push(value);
    }
    const body = JSON.parse(Buffer.concat(parts).toString('utf8'));
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw 0;
    return { body };
  } catch { return { stop: json({ error: 'bad_request' }, 400) }; }
}

// Logs say what failed, never what the visitor wrote and never a key.
export const report = (where, status) => console.error(JSON.stringify({ where, status }));
export const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
