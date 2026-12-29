// Lu on WhatsApp: remembers each chat for a while, answers, and steps aside when a person takes over.
import { films } from '../public/js/films.js';
import { instructions, recites, tools } from './agent.js';
import { tellOwner } from './email.js';
import { env, report, text } from './http.js';
import { memoryReady, redis } from './memory.js';
import { sendText, showTyping } from './meta.js';

const DAY = 86_400, KEEP = 40, PER_CHAT = 60; // Replies one client can get in a day.
const number = (name, fallback, max) => Math.min(max, Math.max(1, Number(env(name)) || fallback));
const keepFor = () => number('WHATSAPP_MEMORY_DAYS', 30, 90) * DAY;
const pauseFor = () => number('WHATSAPP_PAUSE_HOURS', 24, 720) * 3600;
const dailyMax = () => number('WHATSAPP_DAILY_MAX', 300, 100_000);
const site = () => env('SITE_URL', 'https://adillu.com').replace(/\/$/, '');
const today = () => new Date().toISOString().slice(0, 10);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const digits = v => String(v || '').replace(/\D/g, '');
const label = chat => [chat.phone ? `+${chat.phone}` : chat.user, chat.name && `(${chat.name})`].filter(Boolean).join(' ');

export const ready = () => memoryReady() && ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_ID', 'WHATSAPP_APP_SECRET', 'DEEPSEEK_API_KEY'].every(k => env(k));

// ---- Reading what arrived
const KINDS = { image: 'a photo', video: 'a video', audio: 'a voice message', document: 'a file', sticker: 'a sticker', location: 'a location', contacts: 'a contact card' };
function words(m) {
  if (m.type === 'text') return text(m.text?.body, 2000);
  if (m.type === 'button') return text(m.button?.text, 300);
  if (m.type === 'interactive') return text(m.interactive?.button_reply?.title || m.interactive?.list_reply?.title, 300);
  if (!KINDS[m.type]) return ''; // Reactions, system notices and anything new need no answer.
  const caption = text(m[m.type]?.caption, 1000);
  return `[Sent ${KINDS[m.type]}]${caption ? ` ${caption}` : ''}`;
}

const seenBefore = async id => (await redis(['SET', `wa:seen:${id}`, 1, 'NX', 'EX', 8 * DAY]))[0] !== 'OK';
const remember = (key, rows) => redis(['RPUSH', `wa:chat:${key}`, ...rows.map(r => JSON.stringify(r))], ['LTRIM', `wa:chat:${key}`, -KEEP, -1], ['EXPIRE', `wa:chat:${key}`, keepFor()]);

// A client's own "Studio:" is changed, so nobody can pretend to be a person from the studio.
// Saves a client's message before we tell Meta we have it. Returns the chat to answer, or null.
export async function take(m, value) {
  const user = text(m.from_user_id, 160), phone = digits(m.from), key = user || phone, said = words(m).replace(/^(\W*studio)\s*[:：]/gim, '$1 -'), id = text(m.id, 300);
  if (!key || !said || !id || Date.now() / 1000 - Number(m.timestamp) > 23 * 3600) return null; // Past a day we may not reply freely.
  if (await seenBefore(id)) return null;
  const who = (value.contacts || []).find(c => (user && c.user_id === user) || (phone && c.wa_id === phone));
  const chat = { key, user, phone, name: text(who?.profile?.name, 80), lastId: id };
  try {
    if (phone && phone === digits(env('WHATSAPP_OWNER')) && said.startsWith('/')) return { ...chat, order: said };
    const ad = text(m.referral?.headline || m.referral?.body, 200);
    await redis(['RPUSH', `wa:in:${key}`, (ad ? `[Came from our ad: ${ad}] ` : '') + said], ['EXPIRE', `wa:in:${key}`, DAY],
      ...(phone && user ? [['SET', `wa:alias:${phone}`, user, 'EX', keepFor()]] : []));
  } catch (e) { await redis(['DEL', `wa:seen:${id}`]).catch(() => {}); throw e; } // Let Meta send it again.
  return chat;
}

// A person typed in the WhatsApp Business app, so Lu goes quiet in that chat.
export async function personWrote(m) {
  const id = text(m.id, 300), phone = digits(m.to), user = text(m.to_user_id, 160);
  if (!id || !(phone || user) || await seenBefore(id)) return;
  try {
    const key = user || await keyFor(phone), left = pauseFor() - (Date.now() / 1000 - Number(m.timestamp));
    await remember(key, [{ role: 'assistant', content: `Studio: ${words(m) || '[Sent something]'}` }]);
    if (left > 0) await hold({ key, user, phone }, Math.ceil(left));
  } catch (e) { await redis(['DEL', `wa:seen:${id}`]).catch(() => {}); throw e; }
}

// ---- Who is talking: Lu or a person
const keyFor = async phone => (await redis(['GET', `wa:alias:${phone}`]))[0] || phone;
const pauseKeys = chat => [...new Set([chat.key, chat.phone].filter(Boolean))].map(k => `wa:pause:${k}`);
const hold = (chat, seconds = pauseFor()) => redis(...pauseKeys(chat).map(k => ['SET', k, label(chat), 'EX', seconds]), ['SADD', 'wa:held', chat.key], ['EXPIRE', 'wa:held', 31 * DAY]);
const quiet = async chat => (await redis(['EXISTS', 'wa:off', ...pauseKeys(chat)]))[0] > 0;

// ---- Commands from the owner's own WhatsApp. Meta signs the sender's number, so a client can't pretend.
const HELP = 'Commands:\n/status\n/pause all\n/resume all\n/pause 17805551234\n/resume 17805551234\n/forget 17805551234';
export async function obey(chat) {
  const [, verb, rest] = /^\/(\w+)\s*(.*)$/s.exec(chat.order) || [], everyone = /^all$/i.test(rest || ''), who = /^[A-Z]{2}\./.test(rest || '') ? rest.trim() : digits(rest);
  const target = who && !everyone ? { key: /^\d+$/.test(who) ? await keyFor(who) : who, phone: /^\d+$/.test(who) ? who : '', user: '' } : null;
  let say = HELP;
  if (verb === 'status') {
    const [off, used, held] = await redis(['GET', 'wa:off'], ['GET', `wa:day:${today()}`], ['SMEMBERS', 'wa:held']);
    const names = held.length ? (await redis(...held.map(k => ['GET', `wa:pause:${k}`]))).filter(Boolean) : [];
    say = `Lu is ${off ? 'paused everywhere' : 'on'}.\nReplies today: ${used || 0} of ${dailyMax()}.\n${names.length ? `Chats waiting for you:\n${names.join('\n')}` : 'No chats are waiting for you.'}`;
  } else if (verb === 'pause' && everyone) { await redis(['SET', 'wa:off', 1]); say = 'Lu is paused everywhere. Send /resume all to turn it back on.'; }
  else if (verb === 'resume' && everyone) { await redis(['DEL', 'wa:off']); say = 'Lu is on again. Chats you took over stay with you until you resume them.'; }
  else if (verb === 'pause' && target) { await hold(target); say = `Lu is quiet with ${who}.`; }
  else if (verb === 'resume' && target) { await redis(['DEL', ...pauseKeys(target)], ['SREM', 'wa:held', target.key]); say = `Lu answers ${who} again from their next message.`; }
  else if (verb === 'forget' && target) { await redis(['DEL', `wa:chat:${target.key}`, `wa:in:${target.key}`, `wa:alias:${target.phone || target.key}`]); say = `The saved chat with ${who} is deleted from Lu's memory.`; }
  await sendText(chat, say);
}

// ---- Telling the owner
const WHY = { price: 'Price question', person: 'Wants a person', complaint: 'Complaint', payment: 'Payment question', other: 'Needs you', brief: 'New brief', stuck: 'Lu could not answer', busy: 'Very long chat' };
async function alertOwner(chat, why, lines) {
  const count = `wa:alerts:${chat.key}:${today()}`;
  const [n] = await redis(['INCR', count], ['EXPIRE', count, 2 * DAY]);
  if (n > 8) return false; // One client can't flood the inbox.
  const [past] = await redis(['LRANGE', `wa:chat:${chat.key}`, -24, -1]);
  const talk = past.map(r => JSON.parse(r)).filter(r => r.role !== 'note').map(r => (r.role === 'user' ? `Client: ${r.content}` : r.content.startsWith('Studio: ') ? r.content : `Lu: ${r.content}`));
  return tellOwner(`WhatsApp, ${WHY[why].toLowerCase()}: ${chat.name || label(chat)}`, [
    `Client: ${label(chat)}`, chat.phone && `Open the chat: https://wa.me/${chat.phone}`, ...lines, `\nConversation:\n${talk.join('\n')}`,
    `\nTo give a chat back to Lu, send this from your own WhatsApp: /resume ${chat.phone || chat.user}`, 'Everything the client wrote is above. Check links before opening them.'
  ]);
}

// ---- Thinking
async function ask(messages, until) {
  const r = await fetch(env('DEEPSEEK_URL', 'https://api.deepseek.com/chat/completions'), {
    method: 'POST', signal: AbortSignal.timeout(Math.max(1_000, Math.min(20_000, until - Date.now()))),
    headers: { Authorization: `Bearer ${env('DEEPSEEK_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: env('CHAT_MODEL', 'deepseek-flash'), stream: false, max_tokens: 500, thinking: { type: 'disabled' }, messages, tools: tools('whatsapp').map(t => ({ type: 'function', function: t })) })
  });
  if (!r.ok) { report('whatsapp chat', r.status); r.body?.cancel(); throw new Error('chat'); }
  const m = (await r.json()).choices?.[0]?.message;
  if (!m) throw new Error('chat');
  return m;
}

async function use(name, args, chat, plan) {
  if (name === 'send_film') {
    const film = films.find(f => f.id === args.film_id);
    if (!film) return { ok: false };
    plan.link = `${site()}${film.page || '/films'}`;
    return { ok: true, note: `The link to "${film.title}" is added under your next message. Do not write the address yourself.` };
  }
  if (name === 'send_brief') {
    const one = (k, n) => text(args[k], n), selling = one('selling', 500);
    if (!selling) return { ok: false, note: 'Ask what they sell first.' };
    const ok = await alertOwner(chat, 'brief', [one('name', 120) && `Name: ${one('name', 120)}`, one('contact', 200) && `Other contact: ${one('contact', 200)}`, one('business', 200) && `Business: ${one('business', 200)}`, `Sells: ${selling}`,
      one('idea', 1200) && `\nIdea they liked:\n${one('idea', 1200)}`, one('notes', 2000) && `\nNotes:\n${one('notes', 2000)}`]);
    if (ok) plan.notes.push('The brief was sent to the studio.');
    return ok ? { ok: true } : { ok: false, note: 'It did not send. Say so honestly and offer to try again later.' };
  }
  if (name === 'ask_person') {
    const why = Object.hasOwn(WHY, args.reason) && !['brief', 'stuck', 'busy'].includes(args.reason) ? args.reason : 'other';
    const ok = plan.told || await alertOwner(chat, why, [`Reason: ${WHY[why]}`, text(args.summary, 600) && `Summary: ${text(args.summary, 600)}`]);
    if (!ok) return { ok: false, note: 'The studio could not be reached. Do not promise a reply. Suggest they try again later.' };
    plan.told = true;
    if (why !== 'price') plan.handOver = true;
    plan.notes.push(why === 'price' ? 'The studio was told about the price question.' : 'A person from the studio was asked to take over.');
    return { ok: true, note: why === 'price' ? 'The studio knows and will send a quote here. Keep helping with their idea.' : 'A person from the studio will reply in this chat. Say so in one sentence.' };
  }
  return { ok: false };
}

async function think(chat, until) {
  const [past] = await redis(['LRANGE', `wa:chat:${chat.key}`, 0, -1]);
  const history = past.map(r => JSON.parse(r)).map(r => (r.role === 'note' ? { role: 'system', content: `Record: ${r.content}` } : r));
  while (history.length && history[0].role !== 'user') history.shift();
  const system = instructions('whatsapp'), messages = [{ role: 'system', content: system }, ...history], plan = { notes: [], link: '', handOver: false, told: false };
  let said = '';
  for (let round = 0; round < 3; round++) {
    const m = await ask(messages, until), calls = (m.tool_calls || []).slice(0, 3);
    if (text(m.content, 3000)) said = text(m.content, 3000);
    if (!calls.length) break;
    messages.push({ role: 'assistant', content: m.content || '', tool_calls: calls });
    for (const c of calls) {
      let args = {}; try { args = JSON.parse(c.function?.arguments || '{}') || {}; } catch { /* The model sees that it failed. */ }
      messages.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(await use(c.function?.name, args, chat, plan)) });
    }
  }
  if (recites(said, system)) said = "I can't share that, but I can help with your ad. What do you sell?";
  said = said.replace(/^Studio:\s*/i, '') || (plan.handOver ? 'A person from the studio will reply to you here.' : plan.link ? 'Here is one of our films.' : '');
  if (!said) throw new Error('empty');
  return { ...plan, said: plan.link ? `${said}\n\n${plan.link}` : said };
}

// ---- Answering
async function deliver(chat, said, notes = []) {
  if (await sendText(chat, said)) { await remember(chat.key, [{ role: 'assistant', content: said }, ...notes.map(content => ({ role: 'note', content }))]); return true; }
  // Usually an expired token. Without this the owner would never know Lu has gone silent.
  if ((await redis(['SET', 'wa:broken', 1, 'NX', 'EX', DAY / 4]))[0] === 'OK') await tellOwner('WhatsApp replies are not going out', ['Lu wrote a reply, but Meta did not accept it.', 'Check that WHATSAPP_TOKEN has not expired and that the Meta account has a payment method.', `Client waiting: ${label(chat)}`], { once: `broken-${Date.now()}` });
  return false;
}

async function turn(chat, until) {
  const [pending] = await redis(['LRANGE', `wa:in:${chat.key}`, 0, -1], ['DEL', `wa:in:${chat.key}`]);
  if (!pending.length) return false;
  await remember(chat.key, [{ role: 'user', content: pending.join('\n').slice(0, 6000) }]);
  if (await quiet(chat)) return true;
  const mine = `wa:n:${chat.key}:${today()}`, all = `wa:day:${today()}`;
  const [n, , total] = await redis(['INCR', mine], ['EXPIRE', mine, 2 * DAY], ['INCR', all], ['EXPIRE', all, 2 * DAY]);
  if (total > dailyMax()) {
    if (total === dailyMax() + 1) await tellOwner('Lu reached the WhatsApp limit for today', [`Lu has sent ${dailyMax()} replies today and is now quiet until tomorrow (UTC).`, 'Raise WHATSAPP_DAILY_MAX in Vercel if this is real demand.', `Client waiting: ${label(chat)}`], { once: `limit-${today()}` });
    return true;
  }
  if (n > PER_CHAT) {
    if (await alertOwner(chat, 'busy', ['This client has sent far more messages than usual today.'])) await deliver(chat, 'Thanks for all of this. A person from the studio will read it and reply to you here.');
    await hold(chat);
    return true;
  }
  const typing = showTyping(chat.lastId);
  let out;
  try { out = await think(chat, until); }
  catch {
    await typing;
    if (await quiet(chat)) return true;
    // Say this once an hour, and only promise a person if the studio was really told.
    if ((await redis(['SET', `wa:stuck:${chat.key}`, 1, 'NX', 'EX', 3600]))[0] !== 'OK') return true;
    const told = await alertOwner(chat, 'stuck', ['Lu could not write an answer. Check the DeepSeek balance.']);
    await deliver(chat, told ? 'Thanks for your message. I have passed it to the studio, and a person will reply to you here.' : "Sorry, I'm having trouble right now. Please try again a little later.");
    return true;
  }
  await typing;
  if (!(await quiet(chat))) await deliver(chat, out.said, out.notes); // Someone may have stepped in while Lu was writing.
  if (out.handOver) await hold(chat);
  return true;
}

export async function answer(chat) {
  const until = Date.now() + 50_000, lock = `wa:lock:${chat.key}`, wait = Number(env('WHATSAPP_WAIT_MS', '2500'));
  await sleep(wait); // People often send three short messages in a row. Answer them together.
  while ((await redis(['SET', lock, 1, 'NX', 'EX', 70]))[0] !== 'OK') {
    if (Date.now() + 28_000 > until) return;
    await sleep(wait);
  }
  try { while (Date.now() + 25_000 < until && await turn(chat, until)); }
  finally { await redis(['DEL', lock]); }
}
