import { instructions, offers, tools } from '../lib/agent.js';
import { env, guard, json, report, text } from '../lib/http.js';

const flat = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
const WINDOW = 90;

// Browsers send the conversation, so rebuild it from known-good parts. A "system" message can't get in.
function clean(input) {
  if (!Array.isArray(input) || !input.length) return null;
  const names = new Set(tools().map(t => t.name)), out = [];
  let open = new Set();
  const closeOpen = () => { for (const id of open) out.push({ role: 'tool', tool_call_id: id, content: '{"ok":false}' }); open = new Set(); };
  for (const m of input.slice(-40)) {
    if (m?.role === 'tool') {
      const id = text(m.tool_call_id, 80);
      if (open.delete(id)) out.push({ role: 'tool', tool_call_id: id, content: text(m.content, 1500) || '{}' });
      continue;
    }
    closeOpen();
    if (m?.role === 'user') { const c = text(m.content, 2000); if (c) out.push({ role: 'user', content: c }); }
    if (m?.role === 'assistant') {
      const calls = (Array.isArray(m.tool_calls) ? m.tool_calls : []).slice(0, 4)
        .filter(c => names.has(c?.function?.name) && text(c.id, 80))
        .map(c => ({ id: text(c.id, 80), type: 'function', function: { name: c.function.name, arguments: text(c.function.arguments, 3000) || '{}' } }));
      const c = text(m.content, 3000);
      if (!c && !calls.length) continue;
      out.push({ role: 'assistant', content: c, ...(calls.length && { tool_calls: calls }) });
      open = new Set(calls.map(c => c.id));
    }
  }
  closeOpen();
  while (out.length && out[0].role !== 'user') out.shift();
  return out.length ? out : null;
}

export async function POST(request) {
  const { body, stop } = await guard(request, 'chat', { each: [[20, 60], [200, 86400]], all: [600, 60], bytes: 120_000 });
  if (stop) return stop;
  if (!env('DEEPSEEK_API_KEY')) return json({ error: 'not_ready' }, 503);
  const messages = clean(body.messages);
  if (!messages) return json({ error: 'bad_request' }, 400);
  const system = instructions('chat');

  let up;
  try {
    up = await fetch(env('DEEPSEEK_URL', 'https://api.deepseek.com/chat/completions'), {
      method: 'POST',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(50_000)]),
      headers: { Authorization: `Bearer ${env('DEEPSEEK_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env('CHAT_MODEL', 'deepseek-flash'), stream: true, max_tokens: 700,
        thinking: { type: 'disabled' },
        messages: [{ role: 'system', content: system }, ...messages],
        tools: tools().map(t => ({ type: 'function', function: t }))
      })
    });
  } catch { report('chat', 'no answer'); return json({ error: 'unavailable' }, 502); }
  if (!up.ok || !up.body) { report('chat', up.status); up.body?.cancel(); return json({ error: 'unavailable' }, 502); }

  // Our own small format goes out: {t:"words"}, {call:{...}}, {end:true}. Nothing else from the model is forwarded.
  // Package details are public, so Lu may repeat those.
  const secret = flat(offers().reduce((s, o) => (o.description ? s.replace(o.description, '|') : s), system)), calls = [], enc = new TextEncoder(), dec = new TextDecoder();
  const line = o => enc.encode(JSON.stringify(o) + '\n');
  let buffer = '', said = '', halted = false, finished = false;
  const read = (raw, out) => {
    if (halted || !raw.startsWith('data:')) return;
    const data = raw.slice(5).trim();
    if (data === '[DONE]') { finished = true; return; }
    let choice; try { choice = JSON.parse(data).choices?.[0]; } catch { return; }
    if (choice?.finish_reason) finished = true;
    const d = choice?.delta;
    if (d?.content) {
      said += d.content;
      const tail = flat(said.slice(-2 * WINDOW - d.content.length));
      for (let i = 0; i + WINDOW <= tail.length; i += 5) if (secret.includes(tail.slice(i, i + WINDOW))) { halted = true; break; }
      if (halted) { calls.length = 0; out.enqueue(line({ replace: "I can't share that, but I can help with your ad. What do you sell?" })); return; }
      out.enqueue(line({ t: d.content }));
    }
    for (const c of d?.tool_calls || []) {
      const slot = (calls[c.index ?? 0] ??= { id: '', name: '', args: '' });
      if (c.id) slot.id = c.id;
      if (c.function?.name) slot.name += c.function.name;
      if (c.function?.arguments) slot.args += c.function.arguments;
    }
  };
  const names = new Set(tools().map(t => t.name));
  const stream = up.body.pipeThrough(new TransformStream({
    transform(chunk, out) {
      buffer += dec.decode(chunk, { stream: true });
      const rows = buffer.split('\n');
      buffer = rows.pop();
      for (const r of rows) read(r.trim(), out);
    },
    flush(out) {
      read(buffer.trim(), out);
      if (!halted) for (const c of calls) {
        if (!c || !c.id || !names.has(c.name)) continue;
        try { out.enqueue(line({ call: { id: c.id, name: c.name, args: JSON.parse(c.args || '{}') } })); } catch { report('chat tool call was cut off', 0); }
      }
      out.enqueue(line(finished || halted ? { end: true } : { error: 'cut_off' }));
    }
  }));
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
}
