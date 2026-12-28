// Lu: text chat, live voice, and the things Lu can put on screen. Loaded only when someone reaches for it.
let ctx, box, scrim, log, field, sendBtn, config, busy = false, call = null;
const said = [];                       // What the text model sees, including anything said on a call.
const recent = () => said.filter(m => m.content && m.role !== 'tool').slice(-24).map(({ role, content }) => ({ role, content }));

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const icon = (d, cls) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); p.setAttribute('d', d); s.append(p); return s; };
const attr = (n, k, v) => { n.setAttribute(k, v); return n; };
const post = (path, body, signal) => fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
const down = () => { log.scrollTop = log.scrollHeight; };
const add = n => { log.append(n); down(); return n; };
const bubble = (text, who = '') => add(el('div', { className: `m ${who}`.trim(), textContent: text }));
const sellingFrom = t => String(t || '').replace(/^I sell:\s*/i, '').split(/(?:\.\s+|\?\s+)(?:What|Can|Could|Do|How|Is|Tell)\b/i)[0].replace(/[.?!\s]+$/, '').slice(0, 500);

export async function start(context) {
  ctx = context;
  const css = el('link', { rel: 'stylesheet', href: '/css/agent.css' });
  const styled = new Promise(r => { css.onload = css.onerror = r; });
  document.head.append(css);
  log = el('div', { className: 'log' });
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  field = el('input', { name: 'text', maxLength: 2000, autocomplete: 'off', placeholder: 'Tell Lu what you sell' });
  field.setAttribute('aria-label', 'Message Lu');
  sendBtn = attr(el('button', { className: 'send', type: 'submit' }, icon('M12 19V5M5 12l7-7 7 7')), 'aria-label', 'Send message');
  const form = el('form', { className: 'say-it' }, field, sendBtn);
  const close = attr(el('button', { className: 'x', type: 'button', onclick: hide }, icon('M5 5l14 14M19 5L5 19')), 'aria-label', 'Close Lu');
  const talk = el('button', { className: 'btn call', type: 'button', textContent: 'Talk live', hidden: true, onclick: startCall });
  const live = el('div', { className: 'live' },
    el('div', { className: 'meter' }, el('i'), el('i')),
    el('div', { className: 'live-copy' }, el('p', { textContent: 'Connecting' }), el('time', { textContent: '00:00' })),
    el('button', { className: 'btn', type: 'button', textContent: 'End call', onclick: () => endCall() }));
  const id = el('p', { className: 'id' }, el('strong', { textContent: 'Lu' }), el('span', {}, el('i', { className: 'on' }), 'AI producer · online'));
  const avatar = attr(el('span', { className: 'lu-ava', textContent: 'Lu' }), 'aria-hidden', 'true');
  const header = el('header', {}, avatar, id, talk, close);
  box = el('aside', { className: 'lu', id: 'lu' }, header, log, live, form);
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Talk to Lu');
  scrim = el('div', { className: 'lu-scrim', onclick: hide });
  scrim.setAttribute('aria-hidden', 'true');
  form.onsubmit = e => { e.preventDefault(); const t = field.value.trim(); if (t && !busy) { field.value = ''; send(t); } };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  addEventListener('pagehide', () => endCall(''));
  await styled;
  document.body.append(scrim, box);
  return { open };
}

let from;
async function open(message = '', state = '') {
  from = document.activeElement;
  config ??= await fetch('/api/config').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  box.querySelector('.call').hidden = !config.voice || !window.RTCPeerConnection || !navigator.mediaDevices;
  void box.offsetWidth;
  box.classList.add('in');
  document.documentElement.classList.add('with-lu');
  if (state === 'paid') {
    history.replaceState(null, '', '/');
    bubble('Thank you. Stripe is confirming your payment and will email your receipt. The studio gets a message as soon as it clears.');
  } else if (!log.children.length && !message) {
    bubble("Hi, I'm Lu — Adillu's AI producer. Tell me what you sell and I'll pitch you one impossible moment for it. Free.");
    if (config.chat) {
      const tips = el('div', { className: 'tips' });
      for (const t of ['Pitch me an idea', 'Show me your best film', 'What does it cost?', 'How fast can you make it?'])
        tips.append(el('button', { type: 'button', textContent: t, onclick: () => { tips.remove(); send(t); } }));
      add(tips);
    }
  }
  if (message) send(message); else if (matchMedia('(min-width: 821px)').matches) field.focus();
}
function hide() { endCall(''); box.classList.remove('in'); document.documentElement.classList.remove('with-lu'); from?.focus?.(); }

/* Text chat */
async function send(content) {
  if (busy) return;
  log.querySelector('.tips')?.remove();
  bubble(content, 'me');
  said.push({ role: 'user', content });
  const selling = sellingFrom(content);
  if (!config.chat) {
    bubble("Lu's chat is offline right now, but the studio reads every brief. Leave your details and we'll reply by email.", 'note');
    briefForm({ selling });
    return;
  }
  busy = true;
  box.classList.add('busy');
  sendBtn.disabled = true;
  try {
    for (let round = 0; round < 4; round++) {
      const { text, calls } = await reply();
      if (!text && !calls.length) throw new Error('empty');
      said.push({ role: 'assistant', content: text, ...(calls.length && { tool_calls: calls.map(c => ({ id: c.id, type: 'function', function: { name: c.name, arguments: JSON.stringify(c.args) } })) }) });
      for (const c of calls) said.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(await act(c.name, c.args, 'chat')) });
      if (!calls.length || (text && calls.every(c => c.name !== 'send_brief'))) break;
    }
  } catch (e) {
    log.querySelector('.wait')?.remove();
    if (e.message === 'slow_down') bubble('That was a lot of messages at once. Give me a minute, then try again.', 'note');
    else if (e.message === 'unavailable' || e.message === 'not_ready') {
      bubble("Lu's line is down for a moment. Leave your brief and the studio will write back by email.", 'note');
      briefForm({ selling });
    } else {
      bubble('I lost the connection. Send that again, or leave your details and the studio will write to you.', 'note');
      briefForm({ selling });
    }
  } finally { busy = false; box.classList.remove('busy'); sendBtn.disabled = false; }
}
async function reply() {
  const b = add(el('div', { className: 'm wait' }, el('span', { className: 'typing' }, el('i'), el('i'), el('i'))));
  const calls = [];
  let text = '', ended = false;
  const r = await post('chat', { messages: said.slice(-40) }, AbortSignal.timeout(60_000));
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'failed');
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  for (let buf = ''; ;) {
    const { done, value } = await reader.read();
    if (done) break;
    const rows = (buf + value).split('\n');
    buf = rows.pop();
    for (const row of rows.filter(Boolean)) {
      const x = JSON.parse(row);
      if (x.t) text += x.t;
      if (x.replace) { text = x.replace; calls.length = 0; }
      if (x.call) calls.push(x.call);
      if (x.error) throw new Error(x.error);
      if (x.end) ended = true;
    }
    if (text) { b.classList.remove('wait'); b.textContent = text; down(); }
  }
  if (!ended) throw new Error('cut_off');
  if (!text) b.remove();
  return { text, calls };
}

/* What Lu can do. Chat and voice both come through here. */
async function act(name, args = {}, via) {
  if (name === 'show_film') {
    const f = ctx.films.find(x => x.id === args.film_id);
    if (!f) return { ok: false };
    const img = el('img', { src: `/media/${f.id}.webp`, alt: '', width: 96, height: 171, loading: 'lazy', decoding: 'async' });
    const thumb = el('span', { className: 'thumb' }, img, el('span', { className: 'play-ic' }, icon('M8 5l11 7-11 7z')));
    const copy = el('span', { className: 'film-copy' },
      el('small', { textContent: 'Concept film' }), el('strong', { textContent: f.title }),
      el('span', { className: 'sells', textContent: f.sells }), el('em', { textContent: 'Watch with sound' }));
    add(el('button', { className: 'film', type: 'button', onclick: () => { endCall(); ctx.play(f.id); } }, thumb, copy));
    if (args.sound && via === 'chat') ctx.play(f.id);
    else { scrollTo({ top: 0, behavior: 'smooth' }); ctx.show(f.id); }
    return { ok: true, on_screen: f.title };
  }
  if (name === 'show_brief_form') { briefForm(args, '', via); return { ok: true, note: 'The form is on screen. It is not sent until the client presses Send.' }; }
  if (name === 'send_brief') {
    const sent = await sendLead({ ...args, via });
    if (sent === true) { bubble('Brief sent to the studio.', 'note'); return { ok: true, sent: true }; }
    if (sent !== 'contact' && sent !== 'selling') briefForm({ ...args }, '', via);
    return { ok: false, problem: sent === 'contact' ? 'That contact is not a valid email or phone number. Ask again.' : 'Not sent. The form is on screen so they can try again.' };
  }
  if (name === 'show_offers') {
    const list = (config.offers || []).filter(o => !args.offer_id || o.id === args.offer_id);
    list.forEach(offerCard);
    return list.length ? { ok: true, note: 'Packages are on screen. Nothing is paid yet.' } : { ok: false };
  }
  if (name === 'show_whatsapp' && config.whatsapp) {
    const text = `Hi Adillu. ${String(args.summary || '').slice(0, 300)}`;
    add(el('a', { className: 'btn big', textContent: 'Continue on WhatsApp', target: '_blank', rel: 'noopener', href: `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(text)}` }));
    return { ok: true };
  }
  return { ok: false };
}

async function sendLead(data) {
  try {
    const r = await post('lead', { ...data, recent: recent() }, AbortSignal.timeout(20_000));
    return r.ok || (await r.json()).error || 'failed';
  } catch { return 'failed'; }
}
function briefForm(have = {}, lead = '', via = 'form') {
  log.querySelector('form.card:not(.sent)')?.remove();
  const input = (label, name, value = '', more = {}) => {
    const { rows, ...rest } = more;
    const ctl = el(rows ? 'textarea' : 'input', { name, ...rest });
    if (value) ctl.value = value;
    const lbl = el('span', { className: 'lbl' }, label, more.required ? el('b', { textContent: ' *' }) : null);
    return el('label', { className: 'fld' }, lbl, ctl);
  };
  const bad = el('p', { className: 'bad', hidden: true });
  bad.setAttribute('role', 'alert');
  const go = el('button', { className: 'btn big', type: 'submit', textContent: 'Send to the studio' });
  const trap = attr(el('input', { name: 'website', tabIndex: -1, autocomplete: 'off', className: 'trap' }), 'aria-hidden', 'true');
  const f = el('form', { className: 'card brief' },
    el('div', { className: 'card-head' }, el('h3', { textContent: 'Your brief' }), el('p', { textContent: lead || 'Tell the studio where to reach you. Nothing is sent until you press send.' })),
    input('Your name', 'name', have.name, { autocomplete: 'name', maxLength: 120 }),
    input('Email or phone', 'contact', have.contact, { autocomplete: 'email', required: true, maxLength: 200, placeholder: 'you@business.com' }),
    input('Business', 'business', have.business, { autocomplete: 'organization', maxLength: 200 }),
    input('What you sell', 'selling', have.selling, { required: true, maxLength: 500, placeholder: 'Candles, a dental clinic, an app' }),
    input('The idea', 'idea', have.idea, { rows: 3, maxLength: 1200, placeholder: 'The impossible moment you liked' }),
    trap, bad, go);
  f.onsubmit = async e => {
    e.preventDefault();
    go.disabled = true; go.textContent = 'Sending'; bad.hidden = true;
    const sent = await sendLead({ ...Object.fromEntries(new FormData(f)), via: via === 'voice' ? 'voice' : 'form' });
    if (sent === true) {
      f.classList.add('sent');
      f.replaceChildren(el('div', { className: 'done' },
        el('span', { className: 'tick' }, icon('M5 12l5 5 9-10')),
        el('h3', { textContent: 'Brief is with the studio.' }),
        el('p', { textContent: 'We will reply to the contact you gave.' })));
      said.push({ role: 'user', content: 'I just sent the brief form.' });
      call?.tell('I just sent the brief form.');
    } else {
      bad.textContent = { contact: 'Check the email or phone number.', selling: 'Tell us what you sell.', slow_down: 'Too many tries. Wait a few minutes.' }[sent] || "That didn't send. Nothing was lost, so please try again in a minute.";
      bad.hidden = false; go.disabled = false; go.textContent = 'Send to the studio';
    }
    down();
  };
  add(f);
}
function offerCard(o) {
  const bad = el('p', { className: 'bad', hidden: true, textContent: "Checkout didn't open. You haven't been charged. Please try again." });
  const pay = el('button', { className: 'btn big', type: 'button', textContent: `Pay ${o.price}` });
  pay.onclick = async () => {
    pay.disabled = true; bad.hidden = true;
    try {
      const r = await post('checkout', { offer_id: o.id }, AbortSignal.timeout(20_000)), { url } = await r.json();
      if (!r.ok || !url.startsWith('https://')) throw 0;
      endCall('');
      location.assign(url);
    } catch { bad.hidden = false; pay.disabled = false; }
  };
  add(el('div', { className: 'card offer' },
    el('div', { className: 'offer-top' }, el('h3', { textContent: o.name }), el('span', { className: 'price', textContent: o.price })),
    o.description ? el('p', { className: 'desc', textContent: o.description }) : null,
    bad, pay, el('p', { className: 'fineprint', textContent: 'Secure checkout by Stripe · one-time payment' })));
}

/* Live voice. The two l's move with the voices. */
async function startCall() {
  if (call) return;
  log.querySelector('.tips')?.remove();
  const status = box.querySelector('.live p'), time = box.querySelector('.live time'), bars = box.querySelectorAll('.meter i');
  const me = call = { tell() {}, done: false };
  const gone = () => call !== me;
  box.classList.add('calling');
  status.textContent = 'Allow your microphone to start';
  time.textContent = '00:00';
  bubble('Live calls are transcribed and handled by Google AI. Please keep passwords and card numbers off the call.', 'note');
  const t0 = Date.now();
  me.clock = setInterval(() => {
    const s = Math.floor((Date.now() - t0) / 1000);
    time.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);
  try {
    me.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (gone()) return me.mic.getTracks().forEach(t => t.stop());
    status.textContent = 'Connecting';
    const pc = me.pc = new RTCPeerConnection(), voice = me.voice = new Audio();
    voice.autoplay = true;
    const sound = me.sound = new AudioContext();
    const listen = (stream, bar) => {
      const a = sound.createAnalyser(), data = new Uint8Array(a.fftSize = 256);
      sound.createMediaStreamSource(stream).connect(a);
      return () => { a.getByteTimeDomainData(data); let top = 0; for (const v of data) top = Math.max(top, Math.abs(v - 128)); bar.style.transform = `scaleY(${Math.min(1, .3 + top / 60)})`; };
    };
    const meters = [listen(me.mic, bars[0])];
    for (const t of me.mic.getAudioTracks()) pc.addTrack(t, me.mic);
    pc.addTransceiver('video', { direction: 'recvonly' });
    pc.ontrack = e => { if (e.track.kind !== 'audio') return; const s = new MediaStream([e.track]); voice.srcObject = s; voice.play().catch(() => {}); meters[1] = listen(s, bars[1]); };
    const wire = pc.createDataChannel('events');
    const tell = me.wire = o => wire.readyState === 'open' && wire.send(JSON.stringify(o));
    wire.onmessage = e => { try { hear(JSON.parse(e.data), tell); } catch { /* Not an event we know. */ } };
    wire.onclose = () => { if (!gone()) endCall('The call ended. You can keep typing here.'); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && !gone()) endCall('The call dropped. You can call again or keep typing.'); };
    await pc.setLocalDescription(await pc.createOffer());
    const r = await post('voice', { offer: pc.localDescription.sdp, recent: recent().slice(-12) }, AbortSignal.timeout(45_000));
    const data = await r.json();
    if (gone()) return;
    if (!r.ok) throw new Error(data.error);
    if (data.textTurns) me.tell = content => tell({ event_type: 'input', content: [{ type: 'text', text: content }] });
    wire.onopen = () => {
      status.textContent = 'Lu is listening';
      if (data.textTurns) me.tell('The client just joined the call. Greet them.');
    };
    await pc.setRemoteDescription({ type: 'answer', sdp: data.answer });
    me.wait = setTimeout(() => { if (wire.readyState !== 'open' && !gone()) endCall("The call couldn't connect. You can keep typing here."); }, 20_000);
    me.limit = setTimeout(() => endCall("We've reached the end of this call. You can keep typing here."), data.minutes * 60_000);
    const draw = () => { if (gone()) return; for (const m of meters) m?.(); requestAnimationFrame(draw); };
    draw();
  } catch (e) {
    if (gone()) return;
    endCall(e.name === 'NotAllowedError' ? 'Your microphone is blocked. Allow it in your browser settings, or type here.'
      : e.name === 'NotFoundError' ? "I can't find a microphone. You can type here."
      : e.message === 'slow_down' ? 'That was a few calls in a row. Try again in ten minutes, or type here.'
      : "The call couldn't connect. You can keep typing here.");
  }
}
const lines = new Map();
async function hear(e, tell) {
  if (e.event_type === 'output.transcript.start') lines.set(e.transcript_id, { who: e.source === 'user' ? 'user' : 'assistant', text: '' });
  else if (e.event_type === 'output.transcript.delta' && e.transcription_type !== 'interim' && e.text) {
    const l = lines.get(e.transcript_id);
    if (!l) return;
    l.text += e.text;
    l.node ??= bubble('', l.who === 'user' ? 'me' : '');
    if (!l.entry) said.push(l.entry = { role: l.who, content: '' });
    l.node.textContent = l.entry.content = l.text.trim();
    down();
  } else if (e.event_type === 'output.transcript.stop') lines.delete(e.transcript_id);
  else if (e.event_type === 'function_call') {
    let args = e.arguments || {};
    if (typeof args === 'string') try { args = JSON.parse(args); } catch { args = {}; }
    const result = await act(e.name, args, 'voice').catch(() => ({ ok: false }));
    tell({ event_type: 'function_result', call_id: e.call_id, name: e.name, is_error: !result.ok, result });
  } else if (e.event_type === 'interaction.completed' || e.event_type === 'interaction.cancelled') endCall('The call ended. You can keep typing here.');
  else if (e.event_type === 'interaction.requires_reconnection') endCall('The line needs a refresh. Press Talk live and Lu will pick up where you left off.');
  else if (e.event_type === 'error') endCall('The call dropped. You can call again or keep typing.');
}
function endCall(message = 'Call ended. You can keep typing here.') {
  const c = call;
  if (!c) return;
  call = null;
  clearInterval(c.clock);
  clearTimeout(c.wait); clearTimeout(c.limit);
  c.wire?.({ event_type: 'interaction.complete' }); // Stops the per-minute charge right away.
  c.mic?.getTracks().forEach(t => t.stop());
  c.voice?.pause();
  setTimeout(() => { c.pc?.close(); c.sound?.close(); }, 250);
  lines.clear();
  box.classList.remove('calling');
  if (message) bubble(message, 'note');
}
