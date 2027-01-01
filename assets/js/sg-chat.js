/* SportsGift website assistant: chat button, panel, scripted backup and the details card.
   Same build as the LPS assistant. Quotes go by email through the same Web3Forms account as the quote form.
   Only sportsgift.com.au sends real quotes. Previews show the card but send nothing.
   Loaded on every page from _partials/head.html. It uses the access key of the quote form on the page
   (or data-key on the script tag). With no key it hands the details to the quote form on contact.html. */
(function () {
  if (window.sgChat || /review|thank-you/.test(location.pathname)) return; window.sgChat = 1;
  var me = document.currentScript, KEY = (me && me.getAttribute('data-key')) || '';
  var LIVE = /(^|\.)sportsgift\.com\.au$/.test(location.hostname), TEL = '0295401000', TELS = '(02) 9540 1000', SK = 'sg_chat2', QK = 'sg_quote_list';
  var REOPEN = new Date('2027-01-13T00:00:00+11:00'), SHUT = Date.now() < REOPEN.getTime();
  var HI = "Hi, I'm the SportsGift assistant. Tell me what you're organising and I'll get a quote request to the team.";
  var CHIPS = ['I need a quote', 'Not sure what to order', 'Presentation night', 'Corporate awards'];
  var PRODUCTS = ['Trophies', 'Medals', 'Plaques & Shields', 'Perpetual Awards', 'Drinkware', 'Name Badges', 'Not sure yet'], QTY = ['1-10', '11-25', '26-50', '51-100', '100+'];
  var blank = function () { return { msgs: [{ r: 'a', t: HI }], lead: { sport: '', product: '', quantity: '', date: '', club: '', engraving: '', name: '', email: '', phone: '', notes: '', optin: false }, ready: false, sent: false, script: false, ask: '' }; };
  var S; try { S = JSON.parse(sessionStorage.getItem(SK)); } catch (e) {} if (!S || !S.msgs) S = blank();
  var busy = false, PR = null;
  /* the page's own sport (netball page = Netball), so we don't ask again */
  var PSPORT = (function () { var f = document.querySelector('form[data-quote-form] [name="sport"]'); return (f && f.value) || ''; })();
  if (S.msgs.length === 1 && PSPORT) S.lead.sport = PSPORT;
  /* the visitor's quote list from the product pages (same store site.js uses) */
  function qlist() { try { var a = JSON.parse(localStorage.getItem(QK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function qline(p) { return p.qty + ' x ' + (p.name ? p.name + (p.note && /\(/.test(p.note) ? '' : ' (' + p.code + ')') : p.code) + (p.note ? ', ' + p.note : p.sizes ? ', size to confirm' : ''); }
  function qset(a) { var j = JSON.stringify(a); try { localStorage.setItem(QK, j); window.dispatchEvent(new StorageEvent('storage', { key: QK, newValue: j })); } catch (e) {} }
  function range() { return PR ? Promise.resolve(PR) : fetch('/assets/js/products.json').then(function (r) { return r.json(); }).then(function (j) { return (PR = Array.isArray(j) ? j : []); }).catch(function () { return (PR = []); }); }
  /* is the date they typed inside two weeks? Same rule as the quote form. */
  var MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function soon(t) {
    t = String(t || '').toLowerCase(); if (!t) return false;
    if (/\b(today|tonight|tomorrow|asap|urgent|this week|this weekend|next week|few days|couple of days)\b/.test(t)) return true;
    var d = null, now = new Date(), m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/) , n = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})\b/), x = t.match(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/);
    if (m) d = [+m[1], MON.indexOf(m[2])]; else if (n) d = [+n[2], MON.indexOf(n[1])]; else if (x && +x[2] >= 1 && +x[2] <= 12) d = [+x[1], +x[2] - 1, x[3] ? (+x[3] < 100 ? 2000 + +x[3] : +x[3]) : 0];
    if (!d || d[0] < 1 || d[0] > 31) return false;
    var y = d[2] || now.getFullYear(), when = new Date(y, d[1], d[0]);
    if (!d[2] && when.getTime() < now.getTime() - 864e5) when = new Date(y + 1, d[1], d[0]);
    var gap = when.getTime() - now.getTime(); return gap > -864e5 && gap < 14 * 864e5;
  }
  var CLOSE = "That's close. " + (SHUT ? 'The showroom reopens Wed 13 January, so send this now and call ' + TELS + ' from then.' : 'Please call ' + TELS + ' as well so we can check what\'s possible.');
  function save() { try { sessionStorage.setItem(SK, JSON.stringify(S)); } catch (e) {} }
  function ev(n, p) { p = Object.assign({ page: location.pathname }, p); if (typeof window.sgTrack === 'function') return window.sgTrack(n, p); if (typeof gtag === 'function') gtag('event', n, p); }

  var css = document.createElement('style');
  css.textContent = `.sc-b,.sc,.sc *{box-sizing:border-box;font-family:'Source Sans 3',system-ui,-apple-system,'Segoe UI',sans-serif}
.sc-b[hidden],.sc[hidden],.sc-bd[hidden],.sc [hidden]{display:none!important}
.sc-b{position:fixed;right:16px;bottom:16px;z-index:1250;display:flex;align-items:center;gap:11px;padding:6px 20px 6px 6px;border:0;border-radius:32px;background:#0D4E7A;color:#fff;font-size:15px;font-weight:600;cursor:pointer;box-shadow:0 0 0 1px rgba(255,255,255,.16),0 16px 36px -12px rgba(13,78,122,.7);transition:bottom .4s,transform .25s}
.sc-b:hover{transform:translateY(-2px)}
.sc-b i{position:relative;flex:none;width:46px;height:46px}.sc-b img,.sc-who img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover}
@media(max-width:1100px){.sc-b{bottom:88px}.sc-b.bar{display:none}}
.sc-bd{position:fixed;inset:0;z-index:2100;background:rgba(10,61,97,.5)}
@media(min-width:561px){.sc-bd{display:none}}
.sc{position:fixed;right:20px;bottom:20px;z-index:2101;width:min(400px,calc(100vw - 32px));height:min(660px,calc(100dvh - 40px));display:flex;flex-direction:column;background:#fff;color:#1B2B36;border-radius:28px;overflow:hidden;box-shadow:0 40px 90px -24px rgba(13,78,122,.6),0 0 0 1px rgba(13,78,122,.06);font-size:15px;line-height:1.5;animation:scIn .45s cubic-bezier(.22,1,.36,1)}
@media(max-width:560px){.sc{right:0;left:0;bottom:0;width:auto;height:min(90dvh,760px);border-radius:28px 28px 0 0}}
@keyframes scIn{from{transform:translateY(28px);opacity:0}}@keyframes scUp{from{transform:translateY(8px);opacity:0}}
.sc-h{position:relative;flex:none;background:#0D4E7A;color:#fff;padding:14px 12px 14px 18px}
.sc-t{display:flex;align-items:center;gap:8px}.sc-t>img{height:30px;width:auto;margin-right:auto}
.sc-t a,.sc-x{display:grid;place-items:center;height:44px;border:0;border-radius:14px;color:#fff;cursor:pointer;text-decoration:none}
.sc-t a{grid-auto-flow:column;gap:8px;padding:0 15px;background:rgba(255,255,255,.12);font-size:14px;font-weight:600}.sc-x{width:44px;background:none}
.sc svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sc-hi{padding:26px 6px 62px 2px}.sc-hi b{display:block;font-size:30px;line-height:1.1;font-weight:700;letter-spacing:-.03em}.sc-hi b em{color:#7DD9EC;font-style:normal}
.sc-hi span{display:block;margin-top:10px;color:#D4F1F8}
.sc-p{display:flex;gap:5px;padding:12px 8px 0 0}.sc-p span{flex:1;padding-top:7px;border-top:3px solid rgba(255,255,255,.2);font-size:12.5px;font-weight:600;color:#B5CFDD;transition:.4s}.sc-p span.ok{border-color:#7DD9EC;color:#fff}
.sc-l{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px 16px;display:flex;flex-direction:column;gap:8px;background:#fff}
.sc-l.home{padding-top:4px;margin-top:-50px;position:relative;background:none}
.sc-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sc-g button{display:flex;flex-direction:column;justify-content:space-between;gap:20px;min-height:116px;padding:15px;border:0;border-radius:20px;background:#EDF4F8;color:#0D4E7A;text-align:left;font-size:15px;line-height:1.25;font-weight:600;cursor:pointer;box-shadow:0 0 0 3px #fff;transition:transform .25s,background .25s}
.sc-g button:hover{transform:translateY(-2px);background:#DFEBF2}.sc-g button svg{width:26px;height:26px;color:#1874AA}
.sc-g button:first-child{background:#D4F1F8}.sc-g button:first-child svg{color:#0D4E7A}
.sc-who{display:flex;align-items:center;gap:13px;margin-top:10px;padding:4px 2px;color:#55646C;font-size:14px;line-height:1.4}.sc-who i{flex:none;width:56px;height:56px}.sc-who b{display:block;color:#1B2B36;font-size:15px}
.sc-m{display:flex;align-items:flex-end;gap:8px;max-width:88%}.sc-m>img{flex:none;width:28px;height:28px;border-radius:9px}.sc-m.g{padding-left:36px}
.sc-m p,.sc-u{margin:0;padding:11px 15px;overflow-wrap:anywhere;font-size:15px;color:#1B2B36;background:#EDF4F8;border-radius:18px 18px 18px 5px}
.sc-u{align-self:flex-end;max-width:82%;background:#0D4E7A;color:#fff;border-radius:18px 18px 5px 18px;margin-block:6px}
.sc-l>:last-child{animation:scUp .35s ease-out}
.sc-q{display:flex;flex-wrap:wrap;gap:8px;padding:4px 0 4px 36px}.sc-q button{min-height:44px;padding:0 16px;border:1.5px solid #1874AA;border-radius:22px;background:#fff;color:#0D4E7A;font-size:14px;font-weight:600;cursor:pointer}.sc-q button:hover{background:#E6F6FA}
.sc-w{border-radius:20px;padding:16px;background:#FBE9E7;color:#7C1B24;font-weight:600}.sc-w a{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:13px;min-height:50px;border-radius:14px;background:#b02a37;color:#fff;text-decoration:none;font-size:16px}
.sc-d{display:flex;gap:5px;padding:4px 0}.sc-d u{width:7px;height:7px;border-radius:50%;background:#1874AA;animation:scD 1.1s infinite}.sc-d u:nth-child(2){animation-delay:.15s}.sc-d u:nth-child(3){animation-delay:.3s}@keyframes scD{0%,60%,100%{opacity:.25}30%{opacity:1;transform:translateY(-3px)}}
.sc-k{margin-top:8px;border-radius:22px;background:#EDF4F8;padding:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px}.sc-k>*{grid-column:1/-1}.sc-k .hf{grid-column:auto}
.sc-k .sc-who{margin:0 0 2px;padding:0}.sc-k .sc-who b{font-size:17px}
.sc-k label{font-size:13px;color:#55646C;font-weight:600}.sc-k input,.sc-k textarea{display:block;width:100%;margin-top:4px;padding:11px 13px;border:1px solid transparent;border-radius:13px;background:#fff;color:#1B2B36;font-size:16px;font-weight:500;resize:none}
.sc-k button{min-height:52px;border:0;border-radius:16px;background:#1874AA;color:#fff;font-size:16px;font-weight:600;cursor:pointer}.sc-k small{color:#55646C;font-size:13px;text-align:center}.sc-k .er{color:#b02a37;font-weight:600}.sc-k .er:empty{display:none}
.sc-ok{margin-top:8px;border-radius:22px;padding:24px 20px;background:#0D4E7A;color:#fff;text-align:center}.sc-ok svg{width:52px;height:52px;padding:13px;border-radius:50%;background:#D4F1F8;color:#0D4E7A;stroke-width:2.6;margin:0 auto 12px;display:block}.sc-ok b{display:block;font-size:20px;letter-spacing:-.02em;margin-bottom:4px}.sc-ok span{color:#D4F1F8}
.sc-f{flex:none;display:flex;gap:6px;margin:0 12px;padding:5px;border-radius:20px;background:#EDF4F8;border:1px solid #D5E2EA}.sc-f:focus-within{border-color:#1874AA;box-shadow:0 0 0 3px rgba(24,116,170,.2)}
.sc-f input{flex:1;min-width:0;min-height:44px;padding:0 13px;border:0;background:none;font-size:16px;color:#1B2B36;outline:0}.sc-f input::placeholder{color:#5d6d75}.sc-f button{display:grid;place-items:center;width:46px;height:44px;border:0;border-radius:15px;background:#0D4E7A;color:#fff;cursor:pointer}
.sc-n{flex:none;padding:8px 16px calc(12px + env(safe-area-inset-bottom,0px));color:#55646C;font-size:12.5px;text-align:center}.sc-n a{color:inherit;text-decoration:underline}
.sc :focus-visible,.sc-b:focus-visible{outline:3px solid #1874AA;outline-offset:2px}.sc-h :focus-visible{outline-color:#D4F1F8}.sc-f input:focus-visible{outline:0}.sc button:disabled{opacity:.5}
@media(max-height:680px){.sc-hi{padding:12px 6px 56px 2px}.sc-hi b{font-size:25px}.sc-g button{min-height:92px;gap:10px}}
@media(prefers-reduced-motion:reduce){.sc,.sc *,.sc-b{animation:none!important;transition:none!important}}
.sc-b,.sc-hi b,.sc-g button,.sc-who b,.sc-k button,.sc-ok b,.sc-t a{font-family:Oswald,system-ui,sans-serif}
.sc-k button{background:#2BBCD6;color:#0A3D61}
.sc-t>img{height:40px;border-radius:6px}
.sc-k select{display:block;width:100%;margin-top:4px;padding:11px 13px;border:1px solid transparent;border-radius:13px;background:#fff;color:#1B2B36;font-size:16px;font-weight:500}
.sc-q button{border-color:#1874AA}
section.sc{padding:0;margin:0}
.x-mbar .x-mbar__chat{background:#fff;color:#0D4E7A;border:1.5px solid #0D4E7A;cursor:pointer}
.x-mbar.x-mbar--3 a,.x-mbar.x-mbar--3 button{flex:1 1 0;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:50px;padding:0 6px;border-radius:9999px;font-family:Oswald,sans-serif;font-weight:600;font-size:14.5px;white-space:nowrap}
.x-mbar.x-mbar--3 .x-mbar__quote{flex:1.35 1 0}
.x-mbar .x-mbar__chat svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.sc-ask{display:inline-block;margin-top:6px;padding:0;border:0;background:none;color:#0D4E7A;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}
.sc-pk{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:2px 0 4px 36px}
.sc-pk button{display:flex;flex-direction:column;gap:6px;padding:8px;border:1.5px solid #D5E2EA;border-radius:16px;background:#fff;color:#1B2B36;text-align:left;font-size:13px;line-height:1.3;font-weight:600;cursor:pointer}
.sc-pk button img{width:100%;height:92px;object-fit:contain;border-radius:10px;background:#F4F8FA}
.sc-pk button small{display:block;color:#55646C;font-weight:500}
.sc-pk button[aria-pressed=true]{border-color:#2BBCD6;background:#E6F6FA}
.sc-pk button[aria-pressed=true] small::before{content:'Added. '}
.sc-k label.sc-opt{display:flex;align-items:flex-start;gap:10px;font-weight:500;line-height:1.4}
.sc-k label.sc-opt input{display:inline-block;flex:none;width:20px;height:20px;margin:1px 0 0;padding:0}
.sc-k .sc-inc{font-size:13px;color:#0D4E7A;font-weight:600}
.sc-b i,.sc-who i{border-radius:50%;background:#fff;box-shadow:0 0 0 2px #fff}
.sc-b img,.sc-who img{object-fit:contain;border-radius:0;padding:4px}
.sc-m>img{background:none;border-radius:0;object-fit:contain}
.sc-t>img{height:44px;width:auto;padding:4px 6px;background:#fff;border-radius:10px}`;
  document.head.appendChild(css);

  var IC = { chat: '<path d="M21 12a8 8 0 0 1-11.800 7L4 20l1.100-4.400A8 8 0 1 1 21 12z"/>', quote: '<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 1-1 1.700M12 17h.010"/>', cup: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6M10 17h4"/>', star: '<path d="M12 3.500l2.600 5.300 5.900.900-4.300 4.100 1 5.800L12 16.900 6.800 19.600l1-5.800L3.500 9.700l5.900-.900z"/>', call: '<path d="M22 16.920v3a2 2 0 0 1-2.180 2 19.800 19.800 0 0 1-8.630-3.070 19.500 19.500 0 0 1-6-6A19.800 19.800 0 0 1 2.120 4.180 2 2 0 0 1 4.110 2h3a2 2 0 0 1 2 1.720c.13.960.36 1.900.7 2.810a2 2 0 0 1-.45 2.110L8.090 9.910a16 16 0 0 0 6 6l1.270-1.270a2 2 0 0 1 2.110-.45c.91.340 1.850.570 2.810.700A2 2 0 0 1 22 16.920z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', send: '<path d="M12 19V5M6 11l6-6 6 6"/>', tick: '<path d="M5 12.500l4.500 4.500L19 7.500"/>' };
  function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  var FACE = '<img src="/apple-touch-icon.png" alt="" width="96" height="96">', TILES = ['quote', 'help', 'cup', 'star'];

  var btn = el('button', 'sc-b', '<i>' + FACE + '</i>Chat to SportsGift'); btn.type = 'button';
  var bd = el('div', 'sc-bd'); bd.hidden = true;
  var box = el('section', 'sc', '<div class="sc-h"><div class="sc-t"><img src="/BRAND_ASSETS/sportsgift-logo-240.webp" alt="SportsGift Trophies" width="30" height="40"><a href="tel:' + TEL + '">' + ic('call') + 'Call</a><button type="button" class="sc-x" aria-label="Close chat">' + ic('x') + '</button></div>' +
    '<div class="sc-hi"><b>What are you organising<em>?</em></b><span>Tell our automated assistant and the team will come back with a quote.</span></div><div class="sc-p" aria-label="Details collected"><span>Awards</span><span>How many</span><span>Name</span><span>Email</span></div></div>' +
    '<div class="sc-l" aria-live="polite"></div><form class="sc-f"><input aria-label="Your message" placeholder="Or type it here" maxlength="500" autocomplete="off"><button aria-label="Send">' + ic('send') + '</button></form>' +
    '<div class="sc-n">Automated, so it can get things wrong. <a href="/privacy">Privacy</a></div>');
  box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'SportsGift assistant');
  document.body.appendChild(btn); document.body.appendChild(bd); document.body.appendChild(box);
  var log = box.querySelector('.sc-l'), form = box.querySelector('.sc-f'), inp = form.querySelector('input'), go = form.querySelector('button');
  var small = function () { return window.innerWidth <= 560; };
  /* phones: one Chat button in the bottom bar instead of a floating one */
  var bar = document.querySelector('.x-mbar'), quoteLink = bar && bar.querySelector('.x-mbar__quote');
  if (quoteLink) { var cb = el('button', 'x-mbar__chat', ic('chat') + 'Chat'); cb.type = 'button'; cb.onclick = function () { open(); }; bar.insertBefore(cb, quoteLink); bar.classList.add('x-mbar--3'); btn.classList.add('bar'); }
  [].forEach.call(document.querySelectorAll('form[data-quote-form] .x-nopay'), function (n) { var a = el('button', 'sc-ask'); a.type = 'button'; a.textContent = 'Not sure what to order? Ask our assistant'; a.onclick = function () { open(); }; n.appendChild(document.createElement('br')); n.appendChild(a); });

  function open() { box.hidden = bd.hidden = false; btn.hidden = true; if (small()) document.documentElement.style.overflow = 'hidden'; draw(); fit(); if (!small()) inp.focus(); ev('chat_open'); range(); }
  function shut() { box.hidden = bd.hidden = true; btn.hidden = false; document.documentElement.style.overflow = ''; if (getComputedStyle(btn).display !== 'none') btn.focus(); }
  btn.onclick = open; bd.onclick = shut; box.querySelector('.sc-x').onclick = shut;
  box.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  /* keep the typing box above the phone keyboard */
  function fit() {
    var v = window.visualViewport; if (!v) return;
    var up = small() && window.innerHeight - v.height > 120;
    box.style.bottom = up ? Math.max(0, window.innerHeight - v.height - v.offsetTop) + 'px' : ''; box.style.height = up ? v.height - 12 + 'px' : '';
    if (!box.hidden) log.scrollTop = S.msgs.length === 1 ? 0 : log.scrollHeight;
  }
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);

  function draw() {
    var home = S.msgs.length === 1, L = S.lead; log.textContent = ''; log.className = 'sc-l' + (home ? ' home' : '');
    box.querySelector('.sc-hi').hidden = !home; box.querySelector('.sc-p').hidden = home;
    inp.placeholder = home ? 'Or type it here' : 'Type a message';
    [L.sport || L.product, L.quantity, L.name, L.email].forEach(function (v, i) { box.querySelectorAll('.sc-p span')[i].className = v ? 'ok' : ''; });
    if (home) {
      var g = el('div', 'sc-g');
      CHIPS.forEach(function (t, i) { var b = el('button', '', ic(TILES[i])); b.type = 'button'; b.appendChild(document.createTextNode(t)); b.onclick = function () { say(t); }; g.appendChild(b); });
      log.appendChild(g); log.appendChild(el('div', 'sc-who', '<i>' + FACE + '</i><div><b>No payment now</b>' + (SHUT ? 'Showroom reopens Wed 13 January. Quotes are answered from then.' : 'The team confirms price and timing first.') + '</div>'));
      log.scrollTop = 0; return save();
    }
    S.msgs.slice(1).forEach(function (m) {
      if (m.ok) { var o = el('div', 'sc-ok', ic('tick') + '<b></b><span></span>'); o.querySelector('b').textContent = m.h; o.querySelector('span').textContent = m.t; return log.appendChild(o); }
      if (m.r === 'u') { var u = el('div', 'sc-u'); u.textContent = m.t; return log.appendChild(u); }
      log.appendChild(bubble()).querySelector('p').textContent = m.t;
      if (m.pk) log.appendChild(picks(m.pk));
    });
    if (busy) log.appendChild(bubble()).querySelector('p').innerHTML = '<span class="sc-d" role="status" aria-label="Typing"><u></u><u></u><u></u></span>';
    if (S.chips && !busy && !S.ready) { var q = el('div', 'sc-q'); S.chips.forEach(function (t) { var b = el('button'); b.type = 'button'; b.textContent = t; b.onclick = function () { say(t); }; q.appendChild(b); }); log.appendChild(q); }
    if (S.ready && !S.sent && !busy) log.appendChild(card());
    go.disabled = busy; log.scrollTop = log.scrollHeight; save();
  }
  function picks(cat) {
    var g = el('div', 'sc-pk');
    range().then(function (P) {
      P.filter(function (p) { return p.s === cat; }).slice(0, 4).forEach(function (p) {
        var code = p.c, b = el('button'), im = el('img'); b.type = 'button'; im.src = '/' + String(p.i || '').replace(/^\//, ''); im.alt = ''; im.loading = 'lazy';
        b.appendChild(im); var n = el('span'); n.textContent = p.n; var c = el('small'); c.textContent = code; n.appendChild(c); b.appendChild(n);
        var on = function () { return qlist().some(function (q) { return q.code === code; }); };
        b.setAttribute('aria-pressed', on() ? 'true' : 'false');
        b.onclick = function () { var a = qlist(); if (on()) a = a.filter(function (q) { return q.code !== code; }); else a.push({ code: code, name: p.n || '', img: p.i || '', sizes: p.z || '', qty: 1, note: '' }); qset(a); b.setAttribute('aria-pressed', on() ? 'true' : 'false'); ev('quote_item_added', { item: code.slice(0, 60), from: 'chat' }); };
        g.appendChild(b);
      });
    });
    return g;
  }
  /* show a few real products once we know the sport (or that they want medals or badges) */
  function offer() {
    var L = S.lead; if (S.pk || !PR || S.ready) return;
    var cat = L.product === 'Medals' ? 'Medals' : L.product === 'Name Badges' ? 'Name badges' : L.sport;
    if (!cat || !PR.some(function (p) { return p.s === cat; })) return;
    S.pk = 1; S.msgs.push({ r: 'a', t: 'A few from the ' + (cat === 'Medals' || cat === 'Name badges' ? cat.toLowerCase() : cat) + ' range. Tap any to add them to your quote.', pk: cat });
  }
  function bubble() { return el('div', 'sc-m', '<img src="/apple-touch-icon.png" alt="" width="28" height="28"><p></p>'); }
  function opts(list, cur) { return '<option value="">Select</option>' + list.map(function (o) { return '<option' + (o === cur ? ' selected' : '') + '>' + o.replace('&', '&amp;') + '</option>'; }).join(''); }

  function card() {
    var L = S.lead;
    var k = el('form', 'sc-k', '<div class="sc-who"><i>' + FACE + '</i><div><b>Send this to SportsGift?</b>Check it over first.</div></div><label>Sport or occasion<input id="sc-sport" maxlength="80"></label><label class="hf">Looking for<select id="sc-product">' + opts(PRODUCTS, L.product) + '</select></label><label class="hf">How many<select id="sc-quantity">' + opts(QTY, L.quantity) + '</select></label><label>Date needed<input id="sc-date" maxlength="80"></label><label>Club, school or business<input id="sc-club" maxlength="80" autocomplete="organization"></label><label>Engraving text<textarea id="sc-engraving" rows="2" maxlength="400" placeholder="Club name, award titles, year"></textarea></label><label class="hf">Name<input id="sc-name" maxlength="80" autocomplete="name"></label><label class="hf">Phone<input id="sc-phone" type="tel" maxlength="20" autocomplete="tel"></label><label>Email<input id="sc-email" type="email" maxlength="120" autocomplete="email"></label><label>Anything else<textarea id="sc-notes" rows="2" maxlength="400"></textarea></label><div class="sc-inc"></div><label class="sc-opt"><input id="sc-optin" type="checkbox"><span>Send me order-by dates and club offers by email or text. Opt out any time.</span></label><div class="er" role="alert"></div><button>Send to SportsGift</button><small>No payment now. We send these details and this chat.</small>');
    k.noValidate = true;
    ['sport', 'product', 'quantity', 'date', 'club', 'engraving', 'name', 'phone', 'email', 'notes'].forEach(function (f) { var i = k.querySelector('#sc-' + f); if (i.tagName !== 'SELECT') i.value = L[f] || ''; i.oninput = i.onchange = function () { L[f] = i.value; save(); }; });
    var oi = k.querySelector('#sc-optin'); oi.checked = !!L.optin; oi.onchange = function () { L.optin = oi.checked; save(); };
    var ql = qlist(), inc = k.querySelector('.sc-inc'); if (ql.length) inc.textContent = 'Includes the ' + ql.length + (ql.length === 1 ? ' product' : ' products') + ' on your quote list.'; else inc.hidden = true;
    k.onsubmit = function (e) { e.preventDefault(); submit(k); };
    return k;
  }

  function email(t) { var m = String(t || '').match(/[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[a-z]{2,}/i); return m ? m[0].replace(/[.]+$/, '') : ''; }
  function phone(t) { var m = String(t || '').replace(/[\s().-]/g, '').match(/(?:\+?61|0)[23478]\d{8}(?!\d)/); return m ? m[0].replace(/^\+?61/, '0') : ''; }

  function submit(k) {
    var er = k.querySelector('.er'), b = k.querySelector('button'), L = S.lead;
    if (!L.name.trim()) { er.textContent = 'Add your name.'; k.querySelector('#sc-name').focus(); return; }
    if (!email(L.email)) { er.textContent = 'Check the email so we can send your quote.'; k.querySelector('#sc-email').focus(); return; }
    b.disabled = true; b.textContent = 'Sending'; er.textContent = '';
    var ql = qlist(), hot = soon(L.date);
    var done = function (t, h) { S.sent = true; S.msgs.push({ r: 'a', t: t, ok: 1, h: h }); draw(); };
    var after = SHUT ? 'The showroom reopens Wed 13 January and the team will reply from then.' : 'The team will confirm price and timing. No payment until you say go.';
    if (!LIVE) return done('Preview only, so nothing was sent. On the live site this goes to SportsGift by email.', 'That works');
    if (!KEY) { var kf = document.querySelector('form[data-quote-form] [name="access_key"]'); if (kf && kf.value) KEY = kf.value; }
    if (!KEY) { /* no key on the script tag: pass the details to the site's own quote form */
      var d = { name: L.name, email: email(L.email), phone: L.phone, organisation: L.club, engraving: L.engraving, message: [L.date && 'Date needed: ' + L.date, L.notes].filter(Boolean).join('\n') };
      if (L.sport) d.sport = L.sport; if (PRODUCTS.indexOf(L.product) > -1) d.product_interest = L.product; if (QTY.indexOf(L.quantity) > -1) d.quantity = L.quantity;
      try { sessionStorage.setItem('sg_quote_draft', JSON.stringify(d)); } catch (e) {}
      ev('chat_handoff'); S.sent = true; save(); location.href = '/contact#quote'; return;
    }
    var f = new FormData(), put = function (a, v) { if (v) f.append(a, v); };
    f.append('access_key', KEY); f.append('from_name', 'SportsGift website');
    f.append('subject', (hot ? 'URGENT ' : '') + 'New Quote Request (chat): ' + [L.club || L.name, L.date && 'needed ' + L.date, ql.length && ql.length + (ql.length === 1 ? ' product' : ' products')].filter(Boolean).join(', '));
    f.append('name', L.name); f.append('email', email(L.email));
    put('Phone', L.phone); put('Club or organisation', L.club); put('Date needed', L.date); put('Products', ql.map(qline).join('\n')); put('Engraving', L.engraving); put('Sport or category', L.sport); put('Rough quantity', L.quantity); put('Interested in', L.product); put('Message', L.notes); put('Email and text offers', L.optin ? 'Yes' : '');
    f.append('Sent from', 'Website chat, ' + location.pathname);
    f.append('Chat', S.msgs.map(function (m) { return (m.r === 'u' ? 'Customer: ' : 'SportsGift: ') + m.t; }).join('\n').slice(-3500));
    fetch('https://api.web3forms.com/submit', { method: 'POST', body: f, headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.success) throw 0;
      if (typeof window.sgTrack === 'function') window.sgTrack('quote_submitted', { form: 'website_chat', page: location.pathname, items: ql.length }); else ev('generate_lead', { form_name: 'website_chat' });
      try { localStorage.removeItem(QK); window.dispatchEvent(new StorageEvent('storage', { key: QK, newValue: '[]' })); } catch (e) {}
      done((hot ? CLOSE + ' ' : '') + after + ' Got a logo? Email it to sales@sportsgift.com.au.', "Thanks, we've got it");
    }).catch(function () { b.disabled = false; b.textContent = 'Try again'; er.textContent = "That didn't send. Try again, or call " + TELS + '.'; });
  }

  function add(t) { S.msgs.push({ r: 'a', t: t }); }

  function say(t) {
    t = t.trim(); if (!t || busy) return;
    if (S.msgs.length === 1) ev('chat_start');
    S.chips = null; S.msgs.push({ r: 'u', t: t });
    busy = true; draw();
    var end = function () { busy = false; draw(); };
    if (S.script || S.msgs.length > 38) return setTimeout(function () { range().then(function () { scripted(t); end(); }); }, 350);
    fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: S.msgs.filter(function (m) { return !m.ok; }).map(function (m) { return { r: m.r, t: m.t }; }), lead: S.lead, list: qlist().length }) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        if (!d || !d.reply) throw 0;
        for (var f in d.lead) if (d.lead[f] && f in S.lead) S.lead[f] = String(d.lead[f]);
        var hot = !S.hot && soon(S.lead.date); if (hot) S.hot = 1;
        S.ready = S.ready || !!d.ready; add((hot ? CLOSE + ' ' : '') + d.reply); offer(); end();
      })
      .catch(function () { S.script = true; range().then(function () { scripted(t); end(); }); });
  }

  /* Scripted backup: no AI needed. Answers all come from the SportsGift website. */
  var SPORTS = [[/aussie rules|\bafl\b/i, 'Aussie Rules'], [/basketball/i, 'Basketball'], [/cricket/i, 'Cricket'], [/danc/i, 'Dance'], [/netball/i, 'Netball'], [/oz ?tag/i, 'Oztag'], [/rugby|league|\bnrl\b|union/i, 'Rugby'], [/swim/i, 'Swimming'], [/athletic|little aths|track/i, 'Athletics'], [/tennis/i, 'Tennis'], [/golf/i, 'Golf'], [/football|soccer|footy/i, 'Football'], [/school|teacher|principal/i, 'School'], [/corporate|staff|employee|work awards|business|company/i, 'Corporate'], [/multi/i, 'Multi-sport']];
  var KINDS = [[/perpetual|honou?r board/i, 'Perpetual Awards'], [/plaque|shield/i, 'Plaques & Shields'], [/medal/i, 'Medals'], [/troph|\bcups?\b/i, 'Trophies'], [/glass|mug|drinkware|stubby|tumbler|bottle/i, 'Drinkware'], [/badge/i, 'Name Badges'], [/not sure|unsure|don'?t know|no idea/i, 'Not sure yet']];
  var FAQ = [
    [/\b(real person|human|(ro)?bot|is this ai|are you ai)\b/i, "I'm the automated assistant for SportsGift. A real person sends your quote."],
    [/price|pricing|\bcost|how much|\brates?\b|cheap|budget|discount/i, "Prices depend on the awards and how many, so the team confirms price with your quote. There's no payment now."],
    [/how (soon|quick|fast|long)|turn ?around|in time|by when|rush|urgent/i, 'The team confirms timing with your quote. If your date is close, call ' + TELS + ' as well.'],
    [/\b(hours|open|closed)\b/i, (SHUT ? 'The showroom is closed for the break and reopens Wed 13 January. ' : '') + 'Hours are Monday to Friday 9am to 5pm and Saturday 9am to 3pm.'],
    [/where|address|located|showroom|pick ?up/i, 'The showroom is at 79 Gymea Bay Rd, Gymea.'],
    [/\bpay|deposit|invoice/i, "No payment is taken here. The team confirms price and timing first."],
    [/logo|artwork|design file/i, 'Yes. You can email logos and artwork to sales@sportsgift.com.au.'],
    [/engrav/i, 'Yes, engraving is done in house. Player names can come later.'],
    [/catalogue|range|what do you (sell|have|do)/i, 'We do trophies, medals, plaques and shields, perpetual awards, drinkware and name badges. The catalogues are on the Products page.']
  ];
  var ADVICE = 'A common mix for a club is medals so every player takes one home, trophies for the team awards, and a perpetual shield that stays at the club.';

  function scripted(t) {
    var L = S.lead, out = [], asked = S.ask, chips = null, did = S.did || (S.did = {});
    var tile = CHIPS.indexOf(t) > -1, chat = /^\s*(hi|hey|hello|yes|yep|yeah|no|nah|nope|ok|okay|thanks|thank you|cheers)\W*$/i.test(t);
    var question = /\?\s*$/.test(t) || /^\s*(do|can|how|what|are|is|when|where|who|will|could|does)\b/i.test(t);
    var em = email(t), ph = phone(t);
    if (em) L.email = em; if (ph) L.phone = ph;
    if (t === CHIPS[1]) { out.push(ADVICE); if (!L.product) L.product = 'Not sure yet'; }
    if (t === CHIPS[2]) L.notes = L.notes || 'Presentation night';
    if (t === CHIPS[3]) L.sport = 'Corporate';
    if (!L.sport) SPORTS.some(function (s) { return s[0].test(t) ? (L.sport = s[1]) : false; });
    if (!L.product || L.product === 'Not sure yet') KINDS.some(function (s) { return s[0].test(t) ? (L.product = s[1]) : false; });
    var num = !L.quantity && !ph && asked !== 'quantity' && asked !== 'date' && t.match(/\b(\d{1,4})\s*(kids|players|girls|boys|people|staff|students|children|members|medals|trophies|plaques|shields|badges|awards)\b/i);
    if (num) { var nv = +num[1]; L.quantity = nv <= 10 ? '1-10' : nv <= 25 ? '11-25' : nv <= 50 ? '26-50' : nv <= 100 ? '51-100' : '100+'; L.notes = (L.notes ? L.notes + '. ' : '') + t.slice(0, 120); }
    var faq = false;
    if (!tile) FAQ.some(function (f) { if (f[0].test(t)) { out.push(f[1]); return (faq = true); } });
    if (!faq && question && !tile && !em && !ph) { faq = true; out.push("I'm not sure on that one, but the team can answer it with your quote."); }
    var plain = !tile && !chat && !faq;
    if (asked === 'sport' && plain && !L.sport) L.sport = t.slice(0, 80);
    else if (asked === 'quantity' && (plain || chat)) {
      var n = QTY.indexOf(t) > -1 ? t : '', m = t.match(/\d+/);
      if (!n && m) { var v = +m[0]; n = v <= 10 ? '1-10' : v <= 25 ? '11-25' : v <= 50 ? '26-50' : v <= 100 ? '51-100' : '100+'; if (!/^\s*\d+\s*$/.test(t)) L.notes = (L.notes ? L.notes + '. ' : '') + t.slice(0, 120); }
      if (n) L.quantity = n; else if (plain) { L.notes = (L.notes ? L.notes + '. ' : '') + 'Quantity: ' + t.slice(0, 80); did.quantity = 1; }
    }
    else if (asked === 'date' && (plain || chat)) { if (plain && !/^no date/i.test(t)) { L.date = t.slice(0, 80); if (!S.hot && soon(L.date)) { S.hot = 1; out.push(CLOSE); } } did.date = 1; }
    else if (asked === 'club' && (plain || chat)) { if (plain && !/^(just me|no club|none)/i.test(t)) L.club = t.slice(0, 80); did.club = 1; }
    else if (asked === 'engraving' && (plain || chat)) { if (plain && !/^sort it later/i.test(t)) L.engraving = t.slice(0, 400); did.engraving = 1; }
    else if (asked === 'name' && plain && !em && !ph) L.name = t.replace(/^(i'm|im|my name is|it's|its|this is|name is)\s+/i, '').slice(0, 80);
    if ((em || ph) && !L.name && asked !== 'sport') { var nm = t.replace(em, '').replace(/[+(\d][\d\s().-]{7,}/, '').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').replace(/^(i'm|im|my name is|it's|its|this is|name is)\s+/i, ''); if (/^[a-z'-]+( [a-z'-]+){0,2}$/i.test(nm) && !/^(my|email|phone|on|yes|ok|sure|the|it|and)\b/i.test(nm)) L.name = nm; }
    if (L.quantity) did.quantity = 1;

    var next = !L.sport ? 'sport' : !L.product ? 'product' : !did.quantity ? 'quantity' : !did.date ? 'date' : !did.club ? 'club' : !did.engraving ? 'engraving' : !L.name ? 'name' : !L.email ? 'email' : '';
    var q = '';
    if (S.sent) { next = ''; q = 'We have your details. For anything else, call ' + TELS + '.'; }
    else if (next === 'sport') { q = 'What sport or occasion is it for?'; chips = ['Football', 'Netball', 'Cricket', 'Rugby', 'School', 'Corporate']; }
    else if (next === 'product') { q = 'What are you after?'; chips = ['Trophies', 'Medals', 'Plaques & Shields', 'Perpetual Awards', 'Not sure yet']; }
    else if (next === 'quantity') { q = 'Roughly how many do you need?'; chips = QTY; }
    else if (next === 'date') { q = 'When do you need them by?'; chips = ['No date yet']; }
    else if (next === 'club') { q = "What's the club, school or business called?"; chips = ['Just me']; }
    else if (next === 'engraving') { q = 'What should the engraving say? Club name, award titles and year is enough. Player names can come later.'; chips = ['Sort it later']; }
    else if (next === 'name') q = "What's your name?";
    else if (next === 'email') { if (asked === 'email' && !chat && !faq) out.push("That email doesn't look right."); q = "What's the best email for the quote? Add a phone number if you like."; }
    else q = 'Check the details below and tap send.';
    S.ask = next; S.chips = chips; if (!next && !S.sent) S.ready = true;
    if (out.length) add(out.join(' '));
    offer();
    add(q);
  }

  form.onsubmit = function (e) { e.preventDefault(); if (busy) return; var t = inp.value; inp.value = ''; say(t); };
  function hash() { if (location.hash === '#chat') open(); }
  window.addEventListener('hashchange', hash); hash();
})();
