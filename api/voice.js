import { instructions, tools } from '../lib/agent.js';
import { env, guard, json, report, text } from '../lib/http.js';

// Switch models with VOICE_MODEL in Vercel. Both use Google's Live Interactions API.
const MODELS = { 'gemini-live-duplex-1': { language: 'en-US', textTurns: false }, 'gemini-live-1': { language: '', textTurns: true } };
// Google asks for these exact words to get a warm, active listener who doesn't cut in.
const LISTEN = `Model backchannel frequency: HIGH.
- Actively emit ultra-brief (1-3 words, <= 800ms), context-relevant verbal backchannels (e.g., "mm-hmm", "yeah", "got it", "oh nice") at natural clause boundaries while the user is speaking without spilling over into multi-word sentences or hijacking the floor.

Model interruption frequency: LOW.
- Never interrupt the user mid-turn, finish their sentences, or chime in during pauses or stalls—even if they state a factual error, planning contradiction, or safety hazard. Always wait until the user completely finishes their turn before responding (unless the user explicitly instructs you to interrupt or count down together).`;

async function google(path, body, key, query = '') {
  const r = await fetch(`${env('GEMINI_URL', 'https://generativelanguage.googleapis.com')}/v1beta/interactions${path}${query}`, {
    method: 'POST', signal: AbortSignal.timeout(15_000),
    headers: { 'Content-Type': 'application/json', ...(key && { 'x-goog-api-key': key }) }, body: JSON.stringify(body)
  });
  if (!r.ok) { r.body?.cancel(); throw Object.assign(new Error('google'), { status: r.status }); }
  return r.json();
}

export async function POST(request) {
  const { body, stop } = await guard(request, 'voice', { each: [[4, 600], [12, 86400]], all: [60, 3600], bytes: 80_000 });
  if (stop) return stop;
  const key = env('GEMINI_API_KEY');
  if (!key || env('VOICE_ENABLED', 'true') === 'false') return json({ error: 'not_ready' }, 503);
  if (typeof body.offer !== 'string' || !body.offer.startsWith('v=0') || body.offer.length > 40_000) return json({ error: 'bad_request' }, 400);
  const model = MODELS[env('VOICE_MODEL')] ? env('VOICE_MODEL') : 'gemini-live-duplex-1', { language, textTurns } = MODELS[model];
  const soFar = (Array.isArray(body.recent) ? body.recent : []).slice(-12)
    .map(m => `${m?.role === 'assistant' ? 'Lu' : 'Client'}: ${text(m?.content, 500).replace(/\s+/g, ' ')}`).join('\n');
  try {
    const { id } = await google('', {
      model, store: false,
      system_instruction: instructions('voice', soFar) + (model === 'gemini-live-duplex-1' ? `\n\n${LISTEN}` : ''),
      tools: tools().map(t => ({ type: 'function', ...t })),
      generation_config: { thinking_level: 'low', speech_config: [{ voice: env('VOICE_NAME', 'Fola'), ...(language && { language }) }] }
    }, key);
    if (!/^[\w.-]{1,200}$/.test(id)) throw new Error('bad id');
    const at = `/${encodeURIComponent(id)}`;
    // Connect with a two minute token, not the key: Google then refuses any attempt from the browser to rewrite Lu's rules.
    const { auth_token } = await google(`${at}/auth_tokens`, { expire_time: new Date(Date.now() + 120_000).toISOString() }, key);
    const { answer_sdp } = await google(`${at}:webrtc`, { offer_sdp: body.offer }, '', `?auth_token=${encodeURIComponent(auth_token)}`);
    if (!answer_sdp) throw new Error('no answer');
    return json({ answer: answer_sdp, textTurns, minutes: Math.min(Math.max(Number(env('VOICE_MAX_MINUTES')) || 10, 1), 30) });
  } catch (e) { report('voice', e.status || e.name); return json({ error: 'unavailable' }, 502); }
}
