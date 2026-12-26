/* B4ADS — film carousel, how-it-works motion graphic, chat popup, lead form. Vanilla JS. */
(function () {
  'use strict';

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var chatOpen = false, openChat = null, closeChat = function () {};
  var leadOpen = false, openLead = null, closeLead = function () {};
  var searchOpen = false, openSearch = null, closeSearch = function () {};
  var activateFilm = null, playFeatured = null;

  var setPageInert = function (on) {
    var mainEl = $('#main');
    var footEl = $('.foot');
    if (mainEl && 'inert' in mainEl) mainEl.inert = on;
    if (footEl && 'inert' in footEl) footEl.inert = on;
  };

  /* ---------- scroll reveal ---------- */
  var reveals = $$('[data-reveal]');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealIO.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    reveals.forEach(function (el, i) {
      el.style.setProperty('--reveal-delay', Math.min(i, 3) * 80 + 'ms');
      revealIO.observe(el);
    });
  }

  /* ============================================================
     FILM CAROUSEL
     The big middle card plays its film; when the film ends the row
     scrolls one card over and the next film plays — endlessly.
     ============================================================ */
  var reel = $('#reel');
  if (reel) {
    var cards = $$('.reel-card', reel);
    var total = cards.length;
    var active = 0;
    var userPaused = reduceMotion; // reduced motion: poster only until Play is pressed
    var onScreen = true;
    var fallbackTimer = null;
    var pauseButtons = $$('.reel-pause', reel);
    var nextButtons = $$('.reel-next', reel);

    var cardVideo = function (card) { return $('.reel-video', card); };
    var cardSound = function (card) { return $('.reel-sound', card); };
    var cardBar = function (card) { return $('.reel-progress i', card); };

    var setSoundUI = function (card, on) {
      var btn = cardSound(card);
      if (!btn) return;
      var title = card.getAttribute('data-title') || 'this film';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', (on ? 'Turn sound off for ' : 'Turn sound on for ') + title);
    };

    var setPauseUI = function (paused) {
      pauseButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', paused ? 'true' : 'false');
        b.setAttribute('aria-label', paused ? 'Play the reel' : 'Pause the reel');
      });
    };

    var playVideo = function (video) {
      var p = video.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    };

    var disarm = function () {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    };

    var arm = function (card) {
      disarm();
      if (userPaused || !onScreen) return;
      var v = cardVideo(card);
      var dur = v && isFinite(v.duration) && v.duration > 0 ? v.duration : 6;
      fallbackTimer = setTimeout(function () {
        fallbackTimer = null;
        if (!userPaused && onScreen) next();
      }, dur * 1000 + 800);
    };

    var startBar = function (card) {
      var bar = cardBar(card);
      if (!bar) return;
      var v = cardVideo(card);
      var dur = v && isFinite(v.duration) && v.duration > 0 ? v.duration : 6;
      bar.classList.remove('run', 'is-paused');
      bar.style.setProperty('--dur', dur + 's');
      void bar.offsetWidth; // restart the CSS animation
      bar.classList.add('run');
      if (userPaused || !onScreen) bar.classList.add('is-paused');
    };

    var layoutReel = function () {
      cards.forEach(function (card, i) {
        var rel = ((i - active + 2 + total) % total) - 2;
        var old = parseInt(card.getAttribute('data-pos'), 10);
        var wrap = Math.abs(old - rel) > 2; // jumps behind the row: no fly-across
        if (wrap) card.classList.add('no-anim');
        card.setAttribute('data-pos', String(rel));
        card.classList.toggle('is-active', i === active);
        card.setAttribute('aria-hidden', i === active ? 'false' : 'true');
        if ('inert' in card) card.inert = i !== active;
        if (wrap) {
          void card.offsetWidth;
          card.classList.remove('no-anim');
        }
      });
    };

    var resumeCurrent = function () {
      var card = cards[active];
      var v = cardVideo(card);
      if (!v) return;
      if (v.ended) {
        try { v.currentTime = 0; } catch (e) {}
        startBar(card);
      }
      if (v.paused) playVideo(v);
      var bar = cardBar(card);
      if (bar) bar.classList.remove('is-paused');
      arm(card);
    };

    var activate = function (i) {
      active = (i + total) % total;
      disarm();
      cards.forEach(function (card, n) {
        var v = cardVideo(card);
        if (!v || n === active) return;
        if (!v.paused) v.pause();
        v.muted = true;
        setSoundUI(card, false);
      });
      layoutReel();
      var card = cards[active];
      var v = cardVideo(card);
      if (!v) return;
      if (v.readyState > 0) {
        try { v.currentTime = 0; } catch (e) {}
      }
      v.muted = true;
      setSoundUI(card, false);
      startBar(card);
      if (!userPaused && onScreen) {
        playVideo(v);
        arm(card);
      }
    };

    var next = function () { activate(active + 1); };

    var setPaused = function (paused, fromUser) {
      userPaused = paused;
      setPauseUI(paused);
      var card = cards[active];
      var v = cardVideo(card);
      if (paused) {
        disarm();
        if (v && !v.paused) v.pause();
      } else if (fromUser) {
        if (v) {
          try { v.currentTime = 0; } catch (e) {}
        }
        startBar(card);
        resumeCurrent();
      } else {
        resumeCurrent();
      }
    };

    cards.forEach(function (card, i) {
      var v = cardVideo(card);
      var btn = cardSound(card);
      if (!v) return;
      v.muted = true;
      v.loop = false;
      setSoundUI(card, false);

      // film stops (or fails to report an end) → the next card comes forward
      v.addEventListener('ended', function () {
        if (i === active && !userPaused) next();
      });
      v.addEventListener('play', function () {
        var bar = cardBar(card);
        if (i === active && bar) bar.classList.remove('is-paused');
      });
      v.addEventListener('pause', function () {
        var bar = cardBar(card);
        if (i === active && bar && !bar.classList.contains('is-paused')) bar.classList.add('is-paused');
      });
      // real duration replaces the 6s guess for the bar and the fallback timer
      v.addEventListener('loadedmetadata', function () {
        if (i !== active || userPaused || !onScreen) return;
        startBar(card);
        arm(card);
      });

      if (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (i !== active) return;
          var on = btn.getAttribute('aria-pressed') !== 'true';
          v.muted = !on;
          setSoundUI(card, on);
          if (on) {
            v.volume = 1;
            if (v.paused && onScreen) {
              if (userPaused) {
                setPaused(false, true);
              } else {
                if (v.ended) {
                  try { v.currentTime = 0; } catch (er) {}
                  startBar(card);
                }
                playVideo(v);
                var bar = cardBar(card);
                if (bar) bar.classList.remove('is-paused');
                if (!fallbackTimer) arm(card);
              }
            }
          }
        });
      }
    });

    pauseButtons.forEach(function (b) {
      b.addEventListener('click', function () { setPaused(!userPaused, true); });
    });

    nextButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        if (userPaused) {
          // an explicit click means "show me the next film" — start it
          userPaused = false;
          setPauseUI(false);
        }
        next();
      });
    });

    // pause when the carousel scrolls out of view; pick up where it stopped
    if ('IntersectionObserver' in window) {
      var reelIO = new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        var card = cards[active];
        var v = cardVideo(card);
        if (!v) return;
        if (onScreen) {
          if (!userPaused) {
            if (v.ended) next();
            else resumeCurrent();
          }
        } else {
          disarm();
          if (!v.paused) v.pause();
        }
      }, { threshold: 0.2 });
      reelIO.observe(reel);
    }

    layoutReel();
    setPauseUI(userPaused);
    if (reduceMotion) {
      var firstV = cardVideo(cards[active]);
      if (firstV) firstV.pause();
    } else {
      activate(0);
    }

    // let the search results pull a film into the big middle card
    activateFilm = function (idx) {
      if (idx < 0 || idx >= cards.length) return;
      if (userPaused) {
        userPaused = false;
        setPauseUI(false);
      }
      activate(idx);
    };
  }

  /* ============================================================
     FEATURED FILM — ETS square ad (autoplay muted when in view)
     ============================================================ */
  var feat = $('#featured-video');
  if (feat) {
    var featBtn = $('.feat-sound');
    var featVisible = true;
    playFeatured = function () {
      if (feat.paused) {
        var fp = feat.play();
        if (fp && typeof fp.catch === 'function') fp.catch(function () {});
      }
    };
    if ('IntersectionObserver' in window) {
      var featIO = new IntersectionObserver(function (entries) {
        featVisible = entries[0].isIntersecting;
        if (featVisible) {
          if (!reduceMotion || (featBtn && featBtn.getAttribute('aria-pressed') === 'true')) playFeatured();
        } else if (!feat.paused) {
          feat.pause();
        }
      }, { threshold: 0.3 });
      featIO.observe(feat);
    } else if (!reduceMotion) {
      playFeatured();
    }
    if (featBtn) {
      featBtn.addEventListener('click', function () {
        var on = featBtn.getAttribute('aria-pressed') !== 'true';
        feat.muted = !on;
        featBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        featBtn.setAttribute('aria-label', (on ? 'Turn sound off for ' : 'Turn sound on for ') + 'ETS — The Comfort You Need');
        if (on) {
          feat.volume = 1;
          if (feat.paused && featVisible) playFeatured();
        }
      });
    }
  }

  /* ============================================================
     CHAT POPUP — opens from Talk to us, draggable
     ============================================================ */
  var chatPop = $('#chat-pop');
  var chatLog = $('#chat-log');

  if (chatLog && chatPop) {
    var chipsEl = $('#chat-chips');
    var formEl = $('#chat-form');
    var inputEl = $('#chat-input');
    var dragHandle = $('#chat-drag');
    var launchers = $$('[data-open-chat]');

    var INITIAL_CHIPS = ['How does it work?', 'What do I send?', 'How fast is it?', 'Start my ad →'];
    // the brief mailto target is kept out of the visible page copy
    var MAIL_TO = ['shashashabani', 'gmail.com'].join('@');

    var state = 'idle'; // idle | business | problem | solution
    var brief = { business: '', problem: '', solution: '' };
    var queue = Promise.resolve();
    var introStarted = false;
    var introResolve;
    var introPromise = new Promise(function (res) { introResolve = res; });

    var esc = function (s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    var md = function (s) {
      return esc(s)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
    };
    var wait = function (ms) { return new Promise(function (res) { setTimeout(res, ms); }); };

    var scrollLog = function () {
      requestAnimationFrame(function () { chatLog.scrollTop = chatLog.scrollHeight; });
    };

    var appendMsg = function (role, html, opts) {
      opts = opts || {};
      var msg = document.createElement('div');
      msg.className = 'msg ' + role + (opts.typing ? ' typing' : '');
      if (role === 'bot') {
        var av = document.createElement('span');
        av.className = 'msg-avatar';
        av.setAttribute('aria-hidden', 'true');
        av.textContent = 'B4';
        msg.appendChild(av);
      }
      var body = document.createElement('div');
      body.className = 'msg-body';
      var bubble = document.createElement('div');
      bubble.className = 'bubble';
      if (opts.typing) bubble.innerHTML = '<span class="dots" role="status" aria-label="Agent is typing"><i></i><i></i><i></i></span>';
      else bubble.innerHTML = html;
      body.appendChild(bubble);
      if (opts.extraHtml) {
        var holder = document.createElement('div');
        holder.innerHTML = opts.extraHtml;
        while (holder.firstChild) body.appendChild(holder.firstChild);
      }
      msg.appendChild(body);
      chatLog.appendChild(msg);
      scrollLog();
      return msg;
    };

    var removeNode = function (node) {
      if (node && node.parentNode) node.parentNode.removeChild(node);
    };

    var setChips = function (list) {
      chipsEl.innerHTML = '';
      (list || []).forEach(function (item) {
        var label = typeof item === 'string' ? item : item.label;
        var href = typeof item === 'string' ? null : item.href;
        var node = document.createElement(href ? 'a' : 'button');
        if (href) {
          node.href = href;
          node.className = 'chip chip-primary';
        } else {
          node.type = 'button';
          node.className = 'chip';
          node.addEventListener('click', function () { sendUser(label); });
        }
        node.textContent = label;
        chipsEl.appendChild(node);
      });
    };

    // Bot replies are queued so a fast typist still gets answers in order.
    var botReply = function (reply) {
      queue = queue.then(function () {
        if (reduceMotion) {
          appendMsg('bot', md(reply.text), reply.extraHtml ? { extraHtml: reply.extraHtml } : undefined);
          setChips(reply.chips);
          scrollLog();
          return wait(40);
        }
        var typing = appendMsg('bot', '', { typing: true });
        return wait(reply.delay || 540).then(function () {
          removeNode(typing);
          appendMsg('bot', md(reply.text), reply.extraHtml ? { extraHtml: reply.extraHtml } : undefined);
          setChips(reply.chips);
          scrollLog();
          return wait(70);
        });
      });
      return queue;
    };

    /* ---------- the film-drafting flow (Before = problem, After = solution) ---------- */
    var startBrief = function () {
      state = 'business';
      brief = { business: '', problem: '', solution: '' };
      return botReply({
        text: "Let's draft it. First — what's the business?",
        chips: ['Dental clinic', 'Auto body shop', 'Salon', 'Roofing company', 'Med spa', 'Restaurant']
      });
    };

    var conceptMailto = function () {
      var subject = 'B4ADS brief — ' + brief.business;
      var body = 'Business: ' + brief.business +
        '\nProblem (Before): ' + brief.problem +
        '\nSolution (After): ' + brief.solution +
        '\n\nCut my Before / After film.';
      return 'mailto:' + MAIL_TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    };

    var finishBrief = function () {
      state = 'idle';
      var card =
        '<div class="concept">' +
          '<div class="concept-head"><span>Your film concept</span><b>B4ADS</b></div>' +
          '<div class="concept-row before"><span>Before — the problem</span><strong>' + esc(brief.problem) + '</strong></div>' +
          '<div class="concept-row after"><span>After — the solution</span><strong>' + esc(brief.solution) + '</strong></div>' +
          '<div class="concept-foot">' + esc(brief.business) + ' · 12 seconds · 9:16 + 16:9 · 48-hour turnaround</div>' +
        '</div>';
      return botReply({
        text: "That's a film. **Before** is the problem, **After** is the solution — same frame, and the change does the selling.",
        extraHtml: card,
        chips: [{ label: 'Send this brief ↗', href: conceptMailto() }, 'Draft another', 'How does it work?']
      });
    };

    /* ---------- what B4 knows ---------- */
    var RULES = [
      ['how', /\b(how (does|do|would|can)|how it works|process|steps?|work)\b/i],
      ['fast', /\b(fast|quick|quickly|long|turnaround|time|deadline|when|hours?|days?|deliver|delivered|delivery)\b/i],
      ['price', /\b(price|pricing|cost|costs|much|budget|money|rate|rates|quote|charge|charges|pay|fee|fees)\b/i],
      ['send', /\b(send|need|needs|provide|supply|give|upload|footage|photos?|pictures?|clips?|brief|what do i)\b/i],
      ['meaning', /\b(before|after|problem|solution|proof|mean|means|meaning|explain|explains)\b/i],
      ['example', /\b(example|examples|sample|samples|show|see|reel|films?|videos?|demo|work)\b/i],
      ['who', /\b(who|about|what do you|what is this|what is b4ads|company|studio|service)\b/i],
      ['greet', /^(hi|hey|hello|yo|sup|hiya)\b/i],
      ['thanks', /\b(thanks|thank you|cheers|great|cool|nice|love it|perfect|awesome)\b/i],
      ['start', /\b(start|begin|build|draft|create|launch|ready|go|yes|yeah|yep|sure|ok|okay|make (me|my)|get started|brief me)\b/i]
    ];

    var REPLIES = {
      how: {
        text: "Three steps, all done for you:\n1. **You brief** — the ad you want, the problem you fix, the solution you sell.\n2. **We build** — we write and cut the Before / After film.\n3. **You post** — review it, we polish, it ships.\nNo shoot, no crew, no editing on your side.",
        chips: ['What do I send?', 'How fast is it?', 'Start my ad →']
      },
      send: {
        text: "Just the brief: who it's for, the **problem** you fix and the **solution** you offer. Real before/after photos or phone clips help if you have them — if not, we build the frames ourselves.",
        chips: ['How does it work?', 'How much is it?', 'Start my ad →']
      },
      fast: {
        text: "First cut lands **48 hours** after the brief. Every film is 12 seconds, delivered in **9:16 + 16:9** with captions and a sound sketch.",
        chips: ['What do I send?', 'How much is it?', 'Start my ad →']
      },
      price: {
        text: "Every film is quoted **per brief** — no packages to decode. The fastest way to a number is to draft your ad right here and we'll scope it with you.",
        chips: ['How does it work?', 'Start my ad →']
      },
      meaning: {
        text: "**Before** is the problem — the scratch, the leak, the tired kitchen. **After** is your solution, shown in the same frame. That one change is the whole ad: proof, not promises.",
        chips: ['How does it work?', 'Show me an example', 'Start my ad →']
      },
      example: {
        text: "The reel at the top is cycling five sample Before / After studies right now — each one plays once, then passes. Your brief gets the same treatment.",
        chips: ['Start my ad →', 'How does it work?']
      },
      who: {
        text: "B4ADS is a **done-for-you** ad studio for businesses with a clear fix. You brief us once; we cut the Before / After film for you. No shoot days, no software to learn.",
        chips: ['How does it work?', 'What do I send?', 'Start my ad →']
      },
      greet: {
        text: "Hey! Ask me anything about the service — or say **start my ad** and we'll draft one together.",
        chips: ['How does it work?', 'What do I send?', 'Start my ad →']
      },
      thanks: {
        text: "Anytime. When you're ready, say **start my ad** and we'll cut the first draft.",
        chips: ['Start my ad →']
      },
      fallback: {
        text: "I can explain how it works, what you send, the turnaround, or the price — or we can just draft your film. What's useful?",
        chips: ['How does it work?', 'What do I send?', 'How fast is it?', 'Start my ad →']
      }
    };

    var matchRule = function (text) {
      var t = text.toLowerCase();
      for (var i = 0; i < RULES.length; i++) {
        if (RULES[i][1].test(t)) return RULES[i][0];
      }
      return 'fallback';
    };

    var cleanAnswer = function (text) {
      return text.replace(/\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
    };

    function sendUser(raw) {
      var text = String(raw || '').replace(/\s+/g, ' ').trim();
      if (!text) return;
      text = text.slice(0, 400);

      setChips([]);
      appendMsg('user', esc(text));
      scrollLog();

      if (state !== 'idle') {
        if (/\b(cancel|stop|restart|reset|never ?mind|start over)\b/i.test(text)) {
          state = 'idle';
          brief = { business: '', problem: '', solution: '' };
          botReply({ text: "No problem — we can start again whenever you're ready.", chips: ['How does it work?', 'Start my ad →'] });
          return;
        }
        if (state === 'business') {
          brief.business = cleanAnswer(text);
          state = 'problem';
          botReply({
            text: 'Got it — **' + brief.business + '**. What\'s the one problem you fix? That becomes your **Before**.',
            chips: ['Scratched bumper', 'Stained teeth', 'Tired kitchen', 'Dull, tired skin', 'Leaky roof']
          });
          return;
        }
        if (state === 'problem') {
          brief.problem = cleanAnswer(text);
          state = 'solution';
          botReply({
            text: "Perfect. And the solution you offer? That becomes your **After**.",
            chips: ['Same-day fix', 'Done in one visit', 'Full transformation', 'Back to brand new']
          });
          return;
        }
        if (state === 'solution') {
          brief.solution = cleanAnswer(text);
          finishBrief();
          return;
        }
      }

      var key = matchRule(text);
      if (key === 'start') { startBrief(); return; }
      var reply = REPLIES[key] || REPLIES.fallback;
      botReply({ text: reply.text, chips: reply.chips });
    }

    var INTRO = [
      "Hey — I'm right here! How can I help?",
      "B4ADS is a **done-for-you** ad studio: you tell us the ad you want, we send back a finished **Before / After** film. **Before** is the problem, **After** is the solution — same frame, the change is the proof.",
      "Ask me how it works, what you send, how fast it is, or what it costs. Or hit **Start my ad** and I'll draft your first one right here."
    ];

    var runIntro = function () {
      if (reduceMotion) {
        INTRO.forEach(function (t) { appendMsg('bot', md(t)); });
        setChips(INITIAL_CHIPS);
        scrollLog();
        introResolve();
        return;
      }
      var delays = [460, 660, 600];
      INTRO.forEach(function (t, i) {
        queue = queue.then(function () {
          var typing = appendMsg('bot', '', { typing: true });
          return wait(delays[i]).then(function () {
            removeNode(typing);
            appendMsg('bot', md(t));
            if (i === INTRO.length - 1) {
              setChips(INITIAL_CHIPS);
              introResolve();
            }
            scrollLog();
            return wait(80);
          });
        });
      });
    };

    openChat = function () {
      if (leadOpen || searchOpen || chatOpen) return;
      chatOpen = true;
      chatPop.classList.add('is-open');
      chatPop.setAttribute('aria-hidden', 'false');
      launchers.forEach(function (a) { a.setAttribute('aria-expanded', 'true'); });
      if (!introStarted) {
        introStarted = true;
        runIntro();
      }
      if (!reduceMotion && window.matchMedia('(min-width: 821px)').matches) {
        setTimeout(function () {
          if (chatOpen) { try { inputEl.focus({ preventScroll: true }); } catch (e) { /* older */ } }
        }, 440);
      }
    };

    closeChat = function () {
      if (!chatOpen) return;
      chatOpen = false;
      chatPop.classList.remove('is-open');
      chatPop.setAttribute('aria-hidden', 'true');
      launchers.forEach(function (a) { a.setAttribute('aria-expanded', 'false'); });
    };

    launchers.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (chatOpen) closeChat();
        else openChat();
      });
    });

    $$('[data-close-chat]', chatPop).forEach(function (b) {
      b.addEventListener('click', function () { closeChat(); });
    });

    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = inputEl.value;
      if (!val.trim()) return;
      inputEl.value = '';
      sendUser(val);
      inputEl.focus();
    });

    /* drag the popup by its header */
    (function makeDraggable() {
      var drag = null;
      dragHandle.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || e.target.closest('button, a, input')) return;
        if (window.matchMedia('(max-width: 820px)').matches) return; // fixed sheet on small screens
        var r = chatPop.getBoundingClientRect();
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, w: r.width, h: r.height };
        try { dragHandle.setPointerCapture(e.pointerId); } catch (er) {}
        chatPop.classList.add('is-dragging');
        e.preventDefault();
      });
      dragHandle.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var maxL = Math.max(8, window.innerWidth - drag.w - 8);
        var maxT = Math.max(8, window.innerHeight - drag.h - 8);
        var l = Math.min(Math.max(8, drag.left + (e.clientX - drag.x)), maxL);
        var t = Math.min(Math.max(8, drag.top + (e.clientY - drag.y)), maxT);
        chatPop.style.left = l + 'px';
        chatPop.style.top = t + 'px';
        chatPop.style.right = 'auto';
        chatPop.style.bottom = 'auto';
      });
      var endDrag = function () {
        if (!drag) return;
        drag = null;
        chatPop.classList.remove('is-dragging');
      };
      dragHandle.addEventListener('pointerup', endDrag);
      dragHandle.addEventListener('pointercancel', endDrag);
      window.addEventListener('resize', function () {
        if (window.matchMedia('(max-width: 820px)').matches) {
          chatPop.style.left = chatPop.style.top = chatPop.style.right = chatPop.style.bottom = '';
          return;
        }
        if (chatPop.style.left) {
          var r = chatPop.getBoundingClientRect();
          var l = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - r.width - 8));
          var t = Math.min(Math.max(8, r.top), Math.max(8, window.innerHeight - r.height - 8));
          chatPop.style.left = l + 'px';
          chatPop.style.top = t + 'px';
        }
      });
    })();
  }

  /* ============================================================
     SEARCH — fast looping films, filtered by name
     ============================================================ */
  var searchEl = $('#search');
  if (searchEl) {
    var sInput = $('#search-input');
    var sClear = $('#search-clear');
    var sTrack = $('#mq-track');
    var sViewport = $('#mq-viewport');
    var sStatus = $('#search-status');
    var sEmpty = $('#search-empty');
    var sEmptyQ = $('#search-empty-q');
    var sChips = $$('.schip', searchEl);
    var sBtns = $$('[data-open-search]');
    var lastSearchFocus = null;
    var mqIO = null;

    var escHtml = function (s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };

    // every film is named + tagged here, so search finds it when the real videos go in
    var FILMS = [
      { name: 'Kitchen renovation', meta: 'House renovation · Before → after · 0:06', tags: 'house renovation kitchen home interior before after sample film deck', src: 'assets/videos/deck-kitchen.mp4', poster: 'assets/posters/deck-kitchen.jpg', carousel: 0 },
      { name: 'Kitchen walkthrough', meta: 'House renovation · Construction → finished · 0:06', tags: 'house renovation kitchen home construction walkthrough interior before after sample film deck', src: 'assets/videos/deck-morph.mp4', poster: 'assets/posters/deck-morph.jpg', carousel: 1 },
      { name: 'Same corner', meta: 'House renovation · Split compare · 0:07', tags: 'house renovation kitchen home split compare same corner before after sample film deck', src: 'assets/videos/deck-split.mp4', poster: 'assets/posters/deck-split.jpg', carousel: 2 },
      { name: 'Wipe compare', meta: 'House renovation · Still frame wipe · 0:06', tags: 'house renovation kitchen home wipe still compare before after sample film deck', src: 'assets/videos/deck-wipe.mp4', poster: 'assets/posters/deck-wipe.jpg', carousel: 3 },
      { name: 'Drag the line', meta: 'House renovation · Compare demo · 0:06', tags: 'house renovation kitchen home drag line split compare before after sample film deck', src: 'assets/videos/deck-drag.mp4', poster: 'assets/posters/deck-drag.jpg', carousel: 4 },
      { name: 'ETS — The Comfort You Need', meta: 'Bus · Rogers Place · 0:09 · 1:1', tags: 'ets bus edmonton transit system rogers place comfort strong ad film square featured', src: 'assets/videos/ets-bus-comfort.mp4', poster: 'assets/posters/ets-bus-comfort.jpg', carousel: -1, square: true }
    ];

    var matchFilms = function (raw) {
      var lq = String(raw || '').trim().toLowerCase();
      if (!lq) return FILMS.slice();
      var tokens = lq.split(/\s+/).filter(Boolean);
      return FILMS.filter(function (f) {
        var hay = (f.name + ' ' + f.tags + ' ' + f.meta).toLowerCase();
        return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
      });
    };

    var disconnectMq = function () {
      if (mqIO) {
        mqIO.disconnect();
        mqIO = null;
      }
    };

    var observeMq = function () {
      disconnectMq();
      if (!searchOpen || !('IntersectionObserver' in window)) return;
      mqIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var v = entry.target;
          if (entry.isIntersecting && searchOpen) {
            v.muted = true;
            if (v.paused) {
              var p = v.play();
              if (p && typeof p.catch === 'function') p.catch(function () {});
            }
          } else if (!v.paused) {
            v.pause();
          }
        });
      }, { threshold: 0.3 });
      $$('.mq-card video', sTrack).forEach(function (v) { mqIO.observe(v); });
    };

    var openFilm = function (f) {
      closeSearch();
      if (f.carousel >= 0 && activateFilm) {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        activateFilm(f.carousel);
      } else {
        var target = $('#featured');
        if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        setTimeout(function () { if (playFeatured) playFeatured(); }, reduceMotion ? 80 : 520);
      }
    };

    var buildCard = function (f, clone) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'mq-card' + (f.square ? ' is-square' : '');
      card.setAttribute('aria-label', 'Open film: ' + f.name);
      if (clone) {
        card.tabIndex = -1;
        card.setAttribute('aria-hidden', 'true');
      }
      var v = document.createElement('video');
      v.src = f.src;
      v.poster = f.poster;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = 'none';
      v.setAttribute('muted', '');
      v.setAttribute('loop', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('aria-hidden', 'true');
      v.tabIndex = -1;
      card.appendChild(v);
      var label = document.createElement('span');
      label.className = 'mq-label';
      var st = document.createElement('strong');
      st.textContent = f.name;
      var sp = document.createElement('span');
      sp.textContent = f.meta;
      label.appendChild(st);
      label.appendChild(sp);
      card.appendChild(label);
      card.addEventListener('click', function () { openFilm(f); });
      return card;
    };

    var renderSearch = function (raw) {
      var q = String(raw || '').trim();
      var lq = q.toLowerCase();
      var matches = matchFilms(q);
      var filtered = lq.length > 0;
      sChips.forEach(function (c) {
        c.classList.toggle('is-active', (c.getAttribute('data-q') || '').toLowerCase() === lq);
      });
      if (sClear) sClear.hidden = !q;
      sStatus.innerHTML = filtered
        ? '<b>' + matches.length + '</b> film' + (matches.length === 1 ? '' : 's') + ' for \u201c' + escHtml(q) + '\u201d'
        : 'All films <b>' + FILMS.length + '</b>';
      sTrack.innerHTML = '';
      if (!matches.length) {
        sEmpty.hidden = false;
        if (sEmptyQ) sEmptyQ.textContent = q;
        sViewport.style.display = 'none';
        disconnectMq();
        return;
      }
      sEmpty.hidden = true;
      sViewport.style.display = '';
      var staticMode = matches.length <= 2; // one or two hits sit still in the middle
      sViewport.classList.toggle('is-static', staticMode);
      var set1 = document.createElement('div');
      set1.className = 'mq-set';
      matches.forEach(function (f) { set1.appendChild(buildCard(f, false)); });
      sTrack.appendChild(set1);
      if (!staticMode) {
        var set2 = document.createElement('div');
        set2.className = 'mq-set';
        set2.setAttribute('aria-hidden', 'true');
        matches.forEach(function (f) { set2.appendChild(buildCard(f, true)); });
        sTrack.appendChild(set2);
      }
      sTrack.style.setProperty('--mq-dur', staticMode ? '0s' : (filtered ? '11s' : '16s'));
      observeMq();
    };

    openSearch = function () {
      if (searchOpen || leadOpen) return;
      closeChat();
      lastSearchFocus = document.activeElement;
      searchOpen = true;
      searchEl.classList.add('is-open');
      searchEl.setAttribute('aria-hidden', 'false');
      sBtns.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
      document.body.classList.add('is-locked');
      setPageInert(true);
      if (!sTrack.children.length) renderSearch(sInput ? sInput.value : '');
      else observeMq();
      setTimeout(function () {
        if (searchOpen && sInput) {
          try { sInput.focus({ preventScroll: true }); } catch (e) { sInput.focus(); }
        }
      }, reduceMotion ? 0 : 90);
    };

    closeSearch = function () {
      if (!searchOpen) return;
      searchOpen = false;
      searchEl.classList.remove('is-open');
      searchEl.setAttribute('aria-hidden', 'true');
      sBtns.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
      document.body.classList.remove('is-locked');
      setPageInert(false);
      disconnectMq();
      $$('.mq-card video', sTrack).forEach(function (v) { if (!v.paused) v.pause(); });
      if (lastSearchFocus && lastSearchFocus.focus) {
        try { lastSearchFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    };

    sBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (searchOpen) closeSearch();
        else openSearch();
      });
    });
    $$('[data-close-search]', searchEl).forEach(function (b) {
      b.addEventListener('click', function () { closeSearch(); });
    });
    if (sInput) {
      sInput.addEventListener('input', function () { renderSearch(sInput.value); });
      sInput.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var m = matchFilms(sInput.value);
        if (m.length === 1) {
          e.preventDefault();
          openFilm(m[0]);
        }
      });
    }
    if (sClear) {
      sClear.addEventListener('click', function () {
        if (sInput) {
          sInput.value = '';
          sInput.focus();
        }
        renderSearch('');
      });
    }
    sChips.forEach(function (c) {
      c.addEventListener('click', function () {
        var q = c.getAttribute('data-q') || '';
        if (sInput) sInput.value = q;
        renderSearch(q);
        if (sInput) { try { sInput.focus({ preventScroll: true }); } catch (e) {} }
      });
    });
    $$('[data-q-suggest]', searchEl).forEach(function (c) {
      c.addEventListener('click', function () {
        var q = c.getAttribute('data-q-suggest') || '';
        if (sInput) sInput.value = q;
        renderSearch(q);
        if (sInput) { try { sInput.focus({ preventScroll: true }); } catch (e) {} }
      });
    });
    searchEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !searchOpen) return;
      var f = $$('a[href], button:not([disabled]), input:not([disabled])', searchEl).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0];
      var last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ============================================================
     GET ADS VIDEOS — full page swipe-in form
     Submits to the studio inbox via FormSubmit (address never
     rendered in the page; kept out of visible copy).
     ============================================================ */
  var lead = $('#lead');
  if (lead) {
    var leadForm = $('#lead-form');
    var leadDone = $('#lead-done');
    var leadDoneText = $('#lead-done-text');
    var leadStatus = $('#lead-status');
    var leadSubmit = $('#lead-submit');
    var formOpeners = $$('[data-form]');
    var lastFocus = null;

    var LEAD_TO = ['shashashabani', 'gmail.com'].join('@');
    var LEAD_ENDPOINT = 'https://formsubmit.co/ajax/' + LEAD_TO;

    var focusables = function (root) {
      return $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])', root)
        .filter(function (el) { return el.offsetParent !== null; });
    };

    var resetLead = function () {
      lead.classList.remove('is-sent');
      leadDone.hidden = true;
      leadForm.hidden = false;
      leadForm.reset();
      leadStatus.textContent = '';
      leadStatus.classList.remove('is-error');
      leadSubmit.disabled = false;
      leadSubmit.textContent = 'Submit';
    };

    openLead = function () {
      if (leadOpen) return;
      closeChat();
      lastFocus = document.activeElement;
      leadOpen = true;
      lead.classList.add('is-open');
      lead.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-locked');
      setPageInert(true);
      lead.scrollTop = 0;
      setTimeout(function () {
        if (!leadOpen || lead.classList.contains('is-sent')) return;
        var first = lead.querySelector('input[name="first_name"]');
        if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
      }, reduceMotion ? 0 : 420);
    };

    closeLead = function () {
      if (!leadOpen) return;
      leadOpen = false;
      lead.classList.remove('is-open');
      lead.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-locked');
      setPageInert(false);
      if (lastFocus && lastFocus.focus) {
        try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
      }
      if (lead.classList.contains('is-sent')) resetLead();
    };

    formOpeners.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        openLead();
      });
    });

    $$('[data-close-form]', lead).forEach(function (b) {
      b.addEventListener('click', function () { closeLead(); });
    });

    // keep keyboard focus inside the open lead page
    lead.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !leadOpen) return;
      var f = focusables(lead);
      if (!f.length) return;
      var first = f[0];
      var last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    leadForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (leadSubmit.disabled) return;
      var data = new FormData(leadForm);
      var first = String(data.get('first_name') || '').trim();
      var last = String(data.get('last_name') || '').trim();
      var email = String(data.get('email') || '').trim();
      var ads = String(data.get('ads') || '');
      var lang = String(data.get('language') || 'English');
      var details = String(data.get('details') || '').trim();

      leadStatus.classList.remove('is-error');
      leadStatus.textContent = '';
      leadSubmit.disabled = true;
      leadSubmit.textContent = 'Sending…';

      fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: 'New B4ADS ad request — ' + first + ' ' + last,
          _template: 'table',
          _captcha: 'false',
          'First name': first,
          'Last name': last,
          'Email': email,
          'Ads needed': ads,
          'Language': lang,
          'Details': details || '—'
        })
      }).then(function (res) {
        if (!res.ok) throw new Error('bad status ' + res.status);
        return res.json().catch(function () { return {}; });
      }).then(function () {
        lead.classList.add('is-sent');
        leadForm.hidden = true;
        leadDone.hidden = false;
        if (leadDoneText) {
          leadDoneText.textContent = 'Thanks ' + first + ' — we\'ll get back to you within 24 hours.';
        }
        var back = leadDone.querySelector('button');
        if (back) { try { back.focus({ preventScroll: true }); } catch (er) {} }
      }).catch(function () {
        leadSubmit.disabled = false;
        leadSubmit.textContent = 'Submit';
        leadStatus.textContent = 'Couldn\'t send that — check your connection and try again.';
        leadStatus.classList.add('is-error');
      });
    });
  }

  /* ---------- Escape closes the topmost layer ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (leadOpen) closeLead();
    else if (searchOpen) closeSearch();
    else if (chatOpen) closeChat();
  });
})();
