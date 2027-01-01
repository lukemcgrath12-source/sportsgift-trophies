/* Engraving preview on engraving.html: pick an award and plate finish, type the wording, see it engraved.
   A guide only. "Get a quote with this engraving" passes the wording to the quote form (same draft store site.js uses). */
(function () {
  var root = document.querySelector('[data-engrave]'); if (!root) return;
  var svg = root.querySelector('svg'), NS = 'http://www.w3.org/2000/svg';
  /* where the wording sits on each award: centre x, top y, width, height, and the largest type size */
  var AWARDS = {
    trophy: { label: 'Trophy', box: [180, 356, 150, 50], max: 15, product: 'Trophies' },
    plaque: { label: 'Plaque', box: [180, 150, 170, 170], max: 26, product: 'Plaques & Shields' },
    medal: { label: 'Medal', box: [180, 250, 112, 100], max: 17, product: 'Medals' }
  };
  var FINISH = {
    gold: { label: 'Gold', a: '#FBEFA6', b: '#D9AE3A', c: '#9A7416', ink: '#4A3606' },
    silver: { label: 'Silver', a: '#FFFFFF', b: '#BCC4CC', c: '#78828C', ink: '#2B3238' },
    black: { label: 'Black', a: '#4A4D52', b: '#1E2023', c: '#0B0C0E', ink: '#EBD27C' }
  };
  var FONTS = { block: { label: 'Block', css: "Oswald, 'Arial Narrow', sans-serif", weight: 600, caps: true, track: 0.6 }, classic: { label: 'Classic', css: "Georgia, 'Times New Roman', serif", weight: 400, caps: false, track: 0 } };
  var state = { award: 'trophy', finish: 'gold', font: 'block' };
  try { var saved = JSON.parse(sessionStorage.getItem('sg_engrave') || 'null'); if (saved && AWARDS[saved.award] && FINISH[saved.finish] && FONTS[saved.font]) state = saved; } catch (e) {}
  var inputs = [].slice.call(root.querySelectorAll('[data-line]'));
  var textG = svg.querySelector('[data-text]');

  function stops(id, f) { var g = svg.querySelector('#' + id); if (!g) return; var s = g.querySelectorAll('stop'); s[0].setAttribute('stop-color', f.a); s[1].setAttribute('stop-color', f.b); s[2].setAttribute('stop-color', f.c); }
  function lines() { return inputs.map(function (i) { return i.value.trim(); }).filter(Boolean); }

  function draw() {
    var A = AWARDS[state.award], F = FINISH[state.finish], T = FONTS[state.font];
    [].forEach.call(svg.querySelectorAll('[data-award]'), function (g) { g.style.display = g.getAttribute('data-award') === state.award ? '' : 'none'; });
    stops('eg-plate', F);
    while (textG.firstChild) textG.removeChild(textG.firstChild);
    var L = lines(), cx = A.box[0], top = A.box[1], w = A.box[2], h = A.box[3];
    if (!L.length) L = ['Your wording here'];
    /* first line largest, the rest a step smaller; then shrink everything until it fits the plate */
    var sizes = L.map(function (_, i) { return i === 0 ? A.max : A.max * 0.72; });
    var nodes = L.map(function (t, i) {
      var n = document.createElementNS(NS, 'text'); n.textContent = T.caps ? t.toUpperCase() : t;
      n.setAttribute('text-anchor', 'middle'); n.setAttribute('x', cx); n.setAttribute('fill', F.ink);
      n.setAttribute('font-family', T.css); n.setAttribute('font-weight', T.weight); n.setAttribute('letter-spacing', T.track);
      n.setAttribute('font-size', sizes[i]); textG.appendChild(n); return n;
    });
    nodes.forEach(function (n, i) { var len = 0; try { len = n.getComputedTextLength(); } catch (e) {} if (len > w) { sizes[i] = Math.max(5, sizes[i] * w / len); n.setAttribute('font-size', sizes[i]); } });
    var gap = 1.28, total = sizes.reduce(function (a, s) { return a + s * gap; }, 0);
    if (total > h) { var k = h / total; sizes = sizes.map(function (s) { return s * k; }); nodes.forEach(function (n, i) { n.setAttribute('font-size', sizes[i]); }); total = h; }
    var y = top + (h - total) / 2;
    nodes.forEach(function (n, i) { y += sizes[i] * gap; n.setAttribute('y', y - sizes[i] * 0.3); });
    [].forEach.call(root.querySelectorAll('[data-set]'), function (b) { var p = b.getAttribute('data-set').split(':'); b.setAttribute('aria-pressed', state[p[0]] === p[1] ? 'true' : 'false'); });
    svg.setAttribute('aria-label', A.label + ' with a ' + F.label.toLowerCase() + ' plate engraved: ' + L.join(', '));
    try { sessionStorage.setItem('sg_engrave', JSON.stringify(state)); } catch (e) {}
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-set]'); if (!b) return;
    var p = b.getAttribute('data-set').split(':'); state[p[0]] = p[1]; draw();
    if (window.sgTrack) window.sgTrack('engrave_preview', { choice: p[1], page: location.pathname });
  });
  inputs.forEach(function (i) { i.addEventListener('input', draw); });

  var go = root.querySelector('[data-engrave-quote]');
  if (go) go.addEventListener('click', function (e) {
    var d = {}; try { d = JSON.parse(sessionStorage.getItem('sg_quote_draft') || '{}') || {}; } catch (x) {}
    var L = lines(); if (L.length) d.engraving = L.join('\n');
    d.product_interest = AWARDS[state.award].product;
    var note = 'Engraving preview: ' + AWARDS[state.award].label.toLowerCase() + ', ' + FINISH[state.finish].label.toLowerCase() + ' plate, ' + FONTS[state.font].label.toLowerCase() + ' lettering.';
    if (!d.message || d.message.indexOf('Engraving preview:') === -1) d.message = (d.message ? d.message + '\n' : '') + note;
    else d.message = d.message.replace(/Engraving preview:[^\n]*/, note);
    try { sessionStorage.setItem('sg_quote_draft', JSON.stringify(d)); } catch (x) {}
    if (window.sgTrack) window.sgTrack('engrave_preview_quote', { award: state.award, finish: state.finish, page: location.pathname });
  });

  root.hidden = false;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  draw();
})();
