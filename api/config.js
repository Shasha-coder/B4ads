import { canPay, offers, whatsapp } from '../lib/agent.js';
import { env, json } from '../lib/http.js';

export function GET() {
  return json({
    chat: Boolean(env('DEEPSEEK_API_KEY')),
    voice: Boolean(env('GEMINI_API_KEY')) && env('VOICE_ENABLED', 'true') !== 'false',
    offers: canPay() ? offers().map(({ id, name, description, price }) => ({ id, name, description, price })) : [],
    whatsapp: whatsapp()
  }, 200, { 'Cache-Control': 'public, max-age=60' });
}
