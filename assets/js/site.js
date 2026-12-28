/* SportsGift Trophies: all site behaviour in one file. Loaded with defer on every page. */
(function () {
  'use strict';
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- Tracking ---------- */
  // Sends to Vercel Web Analytics custom events (Pro plan) and any dataLayer/gtag added later.
  window.sgTrack = function (name, props) {
    try { if (window.va) window.va('event', { name: name, data: props || {} }); } catch (e) {}
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name }, props || {})); } catch (e) {}
    try { if (window.gtag) window.gtag('event', name, props || {}); } catch (e) {}
    // GA4 standard names so leads and calls line up with other Latitude client properties
    var alias = { call_click: 'click_to_call', email_click: 'click_email', quote_submitted: 'generate_lead' }[name];
    try { if (alias && window.gtag) window.gtag('event', alias, props || {}); } catch (e) {}
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (h.indexOf('tel:') === 0) sgTrack('call_click', { page: location.pathname });
    else if (h.indexOf('mailto:') === 0) sgTrack('email_click', { page: location.pathname });
    else if (/catalogues\/.*\.pdf$/.test(h)) sgTrack('catalogue_open', { file: h.split('/').pop() });
    else if (/facebook\.com|instagram\.com/.test(h)) sgTrack('social_click', { platform: h.indexOf('instagram') > -1 ? 'instagram' : 'facebook', page: location.pathname });
    else if (/google\.com\/maps|search\.google\.com\/local|g\.page|maps\.app\.goo\.gl/.test(h)) sgTrack('gbp_click', { page: location.pathname });
    else if (/quote|custom-orders|contact\.html/i.test(h) || /quote|enquir/i.test(a.textContent)) sgTrack('cta_click', { link_text: (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60), page: location.pathname });
  }, true);

  /* ---------- Header: scrolled state ---------- */
  var header = $('header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 60); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Mobile menu ---------- */
  var toggle = $('#navToggle');
  var nav = $('#mainNav');
  if (toggle && nav) {
    toggle.setAttribute('aria-controls', 'mainNav');
    var setOpen = function (open) {
      nav.classList.toggle('open', open);
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    setOpen(false);
    toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
  }

  /* ---------- Quote modal (homepage only) ---------- */
  var modal = $('#quoteModal');
  if (modal) {
    var lastFocus = null;
    var openModal = function () {
      lastFocus = document.activeElement;
      modal.classList.add('open');
      var first = $('input:not([type=hidden]), select, textarea', modal);
      if (first) setTimeout(function () { first.focus(); }, 50);
    };
    var closeModal = function () {
      modal.classList.remove('open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    // Any "Get a quote" link opens the modal on this page instead of leaving it
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="contact.html#quote"], a[href="contact.html#quote-form"]');
      if (a) { e.preventDefault(); openModal(); }
    });
    $$('[data-modal-close]', modal).forEach(function (b) { b.addEventListener('click', closeModal); });
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
  }

  /* ---------- FAQ accordion ---------- */
  var faqButtons = $$('.faq-question');
  faqButtons.forEach(function (btn, i) {
    var answer = btn.nextElementSibling;
    if (!answer) return;
    answer.id = answer.id || 'faq-answer-' + (i + 1);
    btn.setAttribute('aria-controls', answer.id);
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var wasOpen = answer.classList.contains('open');
      faqButtons.forEach(function (b) {
        b.classList.remove('open');
        b.setAttribute('aria-expanded', 'false');
        if (b.nextElementSibling) b.nextElementSibling.classList.remove('open');
      });
      if (!wasOpen) { answer.classList.add('open'); btn.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- Quote list: pick products, send them with the quote form ---------- */
  var QKEY = 'sg_quote_list';
  var quoteList = [];
  try { quoteList = JSON.parse(localStorage.getItem(QKEY) || '[]'); if (!Array.isArray(quoteList)) quoteList = []; } catch (e) { quoteList = []; }
  var qForms = $$('form[data-quote-form]');
  var qTiles = [];
  var qIndex = function (code) { for (var i = 0; i < quoteList.length; i++) if (quoteList[i].code === code) return i; return -1; };
  var qSave = function () { try { localStorage.setItem(QKEY, JSON.stringify(quoteList)); } catch (e) {} };
  var qSay = function (msg) { $$('[data-ql-status]').forEach(function (n) { n.textContent = msg; }); };
  var el = function (tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  var qLine = function (p) { return p.qty + ' x ' + (p.name ? p.name + (p.note && /\(/.test(p.note) ? '' : ' (' + p.code + ')') : p.code) + (p.note ? ', ' + p.note : p.sizes ? ', size to confirm' : ''); };

  var qDraw = function () {
    qForms.forEach(function (form) {
      var box = $('[data-quote-list]', form);
      if (!box) return;
      box.hidden = false;
      var ul = $('[data-ql-items]', box);
      ul.textContent = '';
      quoteList.forEach(function (p) {
        var li = el('li', 'x-ql__item');
        if (p.img) { var im = el('img'); im.src = p.img; im.alt = ''; im.width = 56; im.height = 56; li.appendChild(im); }
        var t = el('span', 'x-ql__name', p.name || p.code);
        if (p.name) t.appendChild(el('small', '', p.code));
        li.appendChild(t);
        var rm = el('button', 'x-ql__rm', 'Remove'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove ' + (p.name || p.code));
        rm.addEventListener('click', function () { qToggle(p); var c = $('[data-ql-code]', box); if (c) c.focus(); });
        li.appendChild(rm);
        var f = el('span', 'x-ql__fields');
        var q = el('input'); q.type = 'number'; q.min = 1; q.max = 9999; q.value = p.qty; q.inputMode = 'numeric'; q.setAttribute('aria-label', 'Quantity of ' + (p.name || p.code));
        q.addEventListener('change', function () { p.qty = Math.min(9999, Math.max(1, parseInt(q.value, 10) || 1)); q.value = p.qty; qSave(); });
        var n;
        if (p.sizes) {
          n = el('select');
          var medal = p.sizes.indexOf('|Gold|') > -1;
          n.appendChild(new Option(medal ? 'Which medals?' : 'Size: not sure yet', ''));
          p.sizes.split('|').forEach(function (z) { n.appendChild(new Option(z, z)); });
          if (!medal) n.appendChild(new Option('A mix of sizes', 'a mix of sizes'));
          n.value = p.note || '';
          n.addEventListener('change', function () { p.note = n.value; qSave(); });
        } else {
          n = el('input'); n.type = 'text'; n.maxLength = 120; n.value = p.note || ''; n.placeholder = 'Size or colour';
          n.addEventListener('input', function () { p.note = n.value.trim(); qSave(); });
        }
        n.setAttribute('aria-label', 'Size or colour for ' + (p.name || p.code));
        f.appendChild(el('span', 'x-ql__q', 'Qty')); f.appendChild(q); f.appendChild(n);
        li.appendChild(f);
        ul.appendChild(li);
      });
      $$('[data-ql-hide]', form).forEach(function (g) { g.hidden = quoteList.length > 0; var s = $('select', g); if (s) s.disabled = quoteList.length > 0; });
    });
    qTiles.forEach(function (t) {
      var on = qIndex(t.p.code) > -1;
      t.li.classList.toggle('is-picked', on);
      t.b.setAttribute('aria-pressed', on ? 'true' : 'false');
      t.b.textContent = on ? 'Added' : 'Add to quote';
    });
    $$('[data-ql-strip] button').forEach(function (b) { b.setAttribute('aria-pressed', qIndex(b.getAttribute('data-code')) > -1 ? 'true' : 'false'); });
    $$('header .cta-button, .x-mbar__quote').forEach(function (a) { a.textContent = quoteList.length ? 'Your quote (' + quoteList.length + ')' : 'Get a quote'; });
  };
  // Short confirmation with a way straight to the form
  var toast = null, toastT;
  var qToast = function (p) {
    if (!p.fromTile) return;
    if (!toast) { toast = el('div', 'x-toast'); toast.appendChild(el('span')); var a = el('a', '', 'View your quote'); a.href = $('#quote form[data-quote-form]') ? '#quote-form' : 'contact.html#quote-form'; a.addEventListener('click', function () { toast.classList.remove('is-on'); }); toast.appendChild(a); document.body.appendChild(toast); }
    toast.firstChild.textContent = p.name + ' added';
    requestAnimationFrame(function () { toast.classList.add('is-on'); });
    clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 5000);
  };
  var qToggle = function (p) {
    var i = qIndex(p.code);
    if (i > -1) { quoteList.splice(i, 1); qSay((p.name || p.code) + ' removed from your quote.'); }
    else { quoteList.push({ code: p.code, name: p.name || '', img: p.img || '', sizes: p.sizes || '', qty: 1, note: '' }); qSay((p.name || p.code) + ' added to your quote.'); sgTrack('quote_item_added', { item: p.code.slice(0, 60), page: location.pathname }); }
    qSave(); qDraw(); if (i < 0) qToast(p);
  };

  $$('.x-prod').forEach(function (li) {
    var img = $('img', li), name = $('.x-prod__name', li), code = $('.x-prod__code', li);
    if (!name || !code) return;
    var p = { code: code.textContent.trim(), name: /medals/.test(location.pathname) && img ? img.alt : name.textContent.trim(), img: img ? img.getAttribute('src') : '', sizes: li.getAttribute('data-sizes') || '', fromTile: true };
    var b = el('button', 'x-prod__add'); b.type = 'button'; b.setAttribute('aria-label', 'Add ' + p.name + ' to your quote');
    b.addEventListener('click', function () { qToggle(p); });
    li.appendChild(b);
    qTiles.push({ li: li, b: b, p: p });
  });
  // On pages with their own form, "Your quote" goes straight to it
  if ($('#quote form[data-quote-form]')) $$('header .cta-button, .x-mbar__quote').forEach(function (a) { a.setAttribute('href', '#quote-form'); });
  if (qTiles.length) $$('.x-prods__note').forEach(function (n) { n.textContent = "Tap the ones you like, then send them with your quote request. We'll confirm price and availability."; });

  qForms.forEach(function (form) {
    var input = $('[data-ql-code]', form), add = $('[data-ql-add]', form);
    if (input && add) {
      var addCode = function () {
        var c = input.value.trim().replace(/\s+/g, ' ').slice(0, 60).toUpperCase();
        if (c && qIndex(c) < 0) qToggle({ code: c });
        input.value = ''; input.focus();
      };
      add.addEventListener('click', addCode);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addCode(); } });
    }
    var date = $('[name="event_date"]', form), soon = $('[data-soon]', form);
    if (date) {
      var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
      date.min = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      if (soon) date.addEventListener('change', function () { var t = Date.parse(date.value + 'T00:00'); soon.hidden = !(t && t - Date.now() < 14 * 864e5); });
    }
  });
  // Pick products inside the form: the strip follows the sport chosen
  var range = null;
  var getRange = function (cb) {
    if (range) return cb();
    fetch('assets/js/products.json').then(function (r) { return r.json(); }).then(function (j) { range = j; cb(); }).catch(function () {});
  };
  var KIND = { School: ['Medals', 'Swimming', 'Athletics'], Corporate: ['Name badges'], 'Multi-sport': ['Medals'] };
  qForms.forEach(function (form) {
    var strip = $('[data-ql-strip]', form), wrap = $('[data-ql-range]', form), sport = $('[name="sport"]', form);
    if (!strip || !sport || qTiles.length) return;
    var draw = function () {
      var want = KIND[sport.value] || [sport.value];
      if (!sport.value) { wrap.hidden = true; return; }
      getRange(function () {
        strip.textContent = '';
        range.filter(function (p) { return want.indexOf(p.s) > -1; }).forEach(function (p) {
          var li = el('li'), b = el('button', 'x-ql__pick'); b.type = 'button'; b.setAttribute('data-code', p.c); b.setAttribute('aria-pressed', qIndex(p.c) > -1 ? 'true' : 'false');
          var im = el('img'); im.src = p.i; im.alt = ''; im.width = 96; im.height = 96; im.loading = 'lazy';
          b.appendChild(im); b.appendChild(el('span', '', p.n));
          b.addEventListener('click', function () { qToggle({ code: p.c, name: p.n, img: p.i, sizes: p.z }); });
          li.appendChild(b); strip.appendChild(li);
        });
        wrap.hidden = !strip.children.length; strip.scrollLeft = 0;
      });
    };
    sport.addEventListener('change', draw);
    form._range = draw; draw();
  });

  // Keep what's been typed if they leave to look at more products (this tab only)
  var DKEY = 'sg_quote_draft', DF = ['sport', 'quantity', 'product_interest', 'event_date', 'engraving', 'message', 'name', 'email', 'phone', 'organisation'];
  qForms.forEach(function (form) {
    var d = {}; try { d = JSON.parse(sessionStorage.getItem(DKEY) || '{}') || {}; } catch (e) {}
    DF.forEach(function (k) { var n = $('[name="' + k + '"]', form); if (n && d[k] && !(k === 'sport' && n.value)) { n.value = d[k]; } });
    var dt = $('[name="event_date"]', form); if (dt && dt.value) dt.dispatchEvent(new Event('change'));
    if (form._range) form._range();
    form.addEventListener('input', function () { var o = {}; DF.forEach(function (k) { var n = $('[name="' + k + '"]', form); if (n && n.value) o[k] = n.value; }); try { sessionStorage.setItem(DKEY, JSON.stringify(o)); } catch (e) {} });
  });

  // Three short steps. Without JavaScript the whole form shows as one page.
  qForms.forEach(function (form) {
    var steps = $$('[data-step]', form), bar = $('[data-steps]', form), back = $('[data-back]', form), next = $('[type="submit"]', form), say = $('[data-step-status]', form);
    if (steps.length < 2 || !bar) return;
    var at = 0, last = steps.length - 1, sendLabel = next.textContent;
    var show = function (i, move) {
      at = i;
      steps.forEach(function (s, k) { s.hidden = k !== i; });
      $$('li', bar).forEach(function (l, k) { l.classList.toggle('is-done', k < i); if (k === i) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); });
      back.hidden = i === 0; next.textContent = i === last ? sendLabel : 'Next';
      if (move) {
        say.textContent = 'Step ' + (i + 1) + ' of ' + steps.length + ', ' + $$('li', bar)[i].textContent;
        steps[i].focus({ preventScroll: true });
        if (bar.getBoundingClientRect().top < 90 || bar.getBoundingClientRect().top > innerHeight - 200) bar.scrollIntoView({ block: 'start' });
        sgTrack('quote_step', { step: i + 1, page: location.pathname });
      }
    };
    bar.hidden = false; form.noValidate = true;
    back.addEventListener('click', function () { show(at - 1, true); });
    form._advance = function () {
      var code = $('[data-ql-code]', form); if (at === 0 && code && code.value.trim()) $('[data-ql-add]', form).click();
      var bad = $$('input, select, textarea', steps[at]).filter(function (n) { return !n.disabled && !n.checkValidity(); })[0];
      if (bad) { bad.reportValidity(); return true; }
      if (at < last) { show(at + 1, true); return true; }
      return false;
    };
    show(0, false);
  });
  qDraw();
  window.addEventListener('storage', function (e) { if (e.key === QKEY) { try { quoteList = JSON.parse(e.newValue || '[]'); } catch (x) {} qDraw(); } });

  // What the shop receives: products first, blanks left out, and a subject line that says who and when
  var quoteData = function (form) {
    var code = $('[data-ql-code]', form);
    if (code && code.value.trim()) $('[data-ql-add]', form).click();
    var raw = new FormData(form), out = new FormData();
    var get = function (k) { return String(raw.get(k) || '').trim(); };
    var day = '';
    if (get('event_date')) day = new Date(get('event_date') + 'T00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(',', '');
    var page = (get('subject').match(/\(([^)]*)\)\s*$/) || [])[1] || 'Website';
    var bits = [get('organisation') || get('name')];
    if (day) bits.push('needed ' + day);
    if (quoteList.length) bits.push(quoteList.length + (quoteList.length === 1 ? ' product' : ' products'));
    out.append('access_key', get('access_key'));
    out.append('subject', 'New Quote Request: ' + bits.join(', '));
    out.append('from_name', 'SportsGift website');
    var put = function (label, v) { if (v) out.append(label, v); };
    out.append('name', get('name')); out.append('email', get('email'));
    put('Phone', get('phone')); put('Club or organisation', get('organisation')); put('Date needed', day);
    put('Products', quoteList.map(qLine).join('\n'));
    put('Engraving', get('engraving')); put('Sport or category', get('sport')); put('Rough quantity', get('quantity')); put('Interested in', get('product_interest'));
    put('Message', get('message')); put('Email and text offers', get('marketing_opt_in')); put('Sent from', page);
    if (raw.get('botcheck')) out.append('botcheck', 'on');
    return out;
  };

  // Thank-you page: show what was sent
  var sent = $('[data-quote-sent]');
  if (sent) {
    var lines = [];
    try { lines = JSON.parse(sessionStorage.getItem('sg_quote_sent') || '[]'); } catch (e) {}
    if (lines.length) { lines.forEach(function (l) { $('ul', sent).appendChild(el('li', '', l)); }); sent.hidden = false; }
  }

  /* ---------- Quote forms (Web3Forms) ---------- */
  // Every quote form has data-quote-form. Success goes to the thank-you page (counted in analytics).
  $$('form[data-quote-form]').forEach(function (form) {
    var btn = $('[type="submit"]', form);
    var status = $('.form-status', form);
    var label = 'Send quote request';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form._advance && form._advance()) return;
      if (status) { status.hidden = true; status.textContent = ''; }
      if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
      var fail = function () {
        if (status) { status.textContent = 'Something went wrong. Please try again or call (02) 9540 1000.'; status.hidden = false; }
        if (btn) { btn.disabled = false; btn.textContent = label; }
      };
      fetch('https://api.web3forms.com/submit', { method: 'POST', body: quoteData(form) })
        .then(function (res) { return res.json(); })
        .then(function (json) {
          if (!json || !json.success) return fail();
          sgTrack('quote_submitted', { form: form.id, page: location.pathname, items: quoteList.length });
          try { sessionStorage.setItem('sg_quote_sent', JSON.stringify(quoteList.map(qLine))); localStorage.removeItem(QKEY); sessionStorage.removeItem('sg_quote_draft'); } catch (e) {}
          var from = location.pathname.replace(/^\//, '') || 'index.html';
          window.location.href = 'thank-you.html?from=' + encodeURIComponent(from);
        })
        .catch(fail);
    });
  });

  /* ---------- Email list sign-up (footer, Web3Forms) ---------- */
  $$('form[data-signup-form]').forEach(function (form) {
    var btn = $('[type="submit"]', form);
    var status = $('.x-signup__status', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (btn) { btn.disabled = true; btn.textContent = 'Signing up…'; }
      var done = function (ok) {
        if (status) { status.hidden = false; status.textContent = ok ? "You're on the list. We'll email you before each season." : 'Something went wrong. Please try again or call (02) 9540 1000.'; }
        if (btn) { btn.disabled = false; btn.textContent = 'Sign up'; }
        if (ok) { form.reset(); sgTrack('email_signup', { page: location.pathname }); }
      };
      fetch('https://api.web3forms.com/submit', { method: 'POST', body: new FormData(form) })
        .then(function (res) { return res.json(); })
        .then(function (json) { done(!!(json && json.success)); })
        .catch(function () { done(false); });
    });
  });

  /* ---------- Products: filter catalogues by sport (deep links like #netball work) ---------- */
  var grid = $('#catGrid');
  if (grid) {
    var buttons = $$('.x-filter');
    var cards = $$('.x-cat', grid);
    var count = $('#catCount');
    var apply = function (key, scroll) {
      var n = 0;
      cards.forEach(function (c) {
        var s = c.getAttribute('data-sport');
        var show = key === 'all' || s === key || s === 'all';
        c.hidden = !show;
        if (show && s !== 'all') n++;
      });
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === key ? 'true' : 'false'); });
      if (count) count.textContent = n;
      if (scroll) { var f = $('.x-filters'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-filter');
        apply(k, false);
        if (history.replaceState) history.replaceState(null, '', k === 'all' ? location.pathname : '#' + k);
      });
    });
    var fromHash = function () {
      var hash = (location.hash || '').slice(1);
      if (buttons.some(function (b) { return b.getAttribute('data-filter') === hash; })) apply(hash, true);
    };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  /* ---------- Gallery lightbox (native dialog) ---------- */
  var dlg = $('#lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    var big = document.createElement('img');
    dlg.appendChild(big);
    $$('.x-g').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = $('img', b);
        big.src = b.getAttribute('data-full');
        big.alt = t ? t.alt : '';
        dlg.showModal();
      });
    });
    $('.x-lightbox__close', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$('.x-reveal');
  if (reveals.length) {
    if (!('IntersectionObserver' in window)) {
      reveals.forEach(function (e) { e.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      reveals.forEach(function (e) { io.observe(e); });
    }
  }
})();
