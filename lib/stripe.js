import { createHmac, timingSafeEqual } from 'node:crypto';

export function signed(payload, header, secret, now = Date.now()) {
  const parts = String(header || '').split(',').map(p => p.trim().split('='));
  const t = parts.find(([k]) => k === 't')?.[1];
  if (!secret || !/^\d+$/.test(t || '') || Math.abs(now / 1000 - t) > 300) return false;
  const want = createHmac('sha256', secret).update(`${t}.${payload}`).digest();
  return parts.some(([k, v]) => { if (k !== 'v1' || !/^[0-9a-f]{64}$/.test(v || '')) return false; return timingSafeEqual(Buffer.from(v, 'hex'), want); });
}
