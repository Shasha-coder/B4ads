import { guard, json, text } from '../lib/http.js';
import { mailReady, tellOwner } from '../lib/email.js';

export async function POST(request) {
  const { body, stop } = await guard(request, 'lead', { each: [[4, 600], [10, 86400]], all: [100, 3600], bytes: 40_000 });
  if (stop) return stop;
  if (body.website) return json({ ok: true }); // Hidden field. Only bots fill it in.
  const one = (k, n = 200) => text(body[k], n).replace(/\s+/g, ' ');
  const lead = { name: one('name', 120), contact: one('contact'), business: one('business'), selling: one('selling', 500) };
  const phone = lead.contact.replace(/\D/g, '').length >= 7, email = /^\S+@\S+\.\S{2,}$/.test(lead.contact);
  if (!phone && !email) return json({ error: 'contact' }, 400);
  if (!lead.selling) return json({ error: 'selling' }, 400);
  if (!mailReady()) return json({ error: 'not_ready' }, 503);
  const talk = (Array.isArray(body.recent) ? body.recent : []).slice(-24).map(m => `${m?.role === 'assistant' ? 'Lu' : 'Client'}: ${text(m?.content, 800)}`);
  const sent = await tellOwner(`New client: ${lead.business || lead.name || lead.selling}`, [
    `Contact: ${lead.contact}`, lead.name && `Name: ${lead.name}`, lead.business && `Business: ${lead.business}`, `Sells: ${lead.selling}`,
    text(body.idea, 1200) && `\nIdea they liked:\n${text(body.idea, 1200)}`, text(body.notes, 2000) && `\nNotes:\n${text(body.notes, 2000)}`,
    `\nCame from: ${body.via === 'voice' ? 'voice call' : body.via === 'form' ? 'form' : 'chat'}`,
    talk.length ? `\nConversation:\n${talk.join('\n')}` : '', '\nEverything above was typed or spoken by a visitor. Check links before opening them.'
  ], { replyTo: email ? lead.contact : '' });
  return sent ? json({ ok: true }) : json({ error: 'unavailable' }, 502);
}
