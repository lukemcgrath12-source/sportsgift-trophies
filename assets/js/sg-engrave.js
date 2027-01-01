/* Engraving preview on engraving.html: pick a real trophy from the range, type the wording, see it on the plate.
   A guide only. "Get a quote with this engraving" adds the trophy to the quote list and carries the wording
   into the quote form (same stores site.js uses). Plate positions are in the 600 x 600 product photos. */
(function () {
  var root = document.querySelector('[data-engrave]'); if (!root) return;
  var NS = 'http://www.w3.org/2000/svg', XL = 'http://www.w3.org/1999/xlink';
  var TROPHIES = {
    stockade: { name: 'Stockade', sport: 'Football', code: 'A4080, 120 to 160mm', img: 'assets/images/opt/p-football-a4080.webp', sizes: '120mm (A4080A)|140mm (A4080B)|160mm (A4080C)', box: [300, 462, 250, 72] },
    warrior: { name: 'Warrior', sport: 'Netball', code: 'A3191, 6 sizes', img: 'assets/images/opt/p-nb-warrior.webp', sizes: '135mm (A3191A)|155mm (A3191B)|195mm (A3191C)|235mm (A3191D)|280mm (A3191E)|330mm (A3191F)', box: [298, 483, 152, 40] },
    ultra: { name: 'Ultra Black', sport: 'Football', code: '35004, 125 to 150mm', img: 'assets/images/opt/p-football-35004.webp', sizes: '125mm (35004A)|150mm (35004B)', box: [297, 491, 130, 56] },
    classic: { name: 'Netball Classic', sport: 'Netball', code: '12637, 150mm', img: 'assets/images/opt/p-nb-classic.webp', sizes: '', box: [311, 457, 232, 64] }
  };
  var FONTS = { block: { label: 'Block', css: "Oswald, 'Arial Narrow', sans-serif", weight: 500, caps: true, track: 0.4 }, classic: { label: 'Classic', css: "Georgia, 'Times New Roman', serif", weight: 400, caps: false, track: 0 } };
  var state = { trophy: 'stockade', font: 'block' };
  try { var saved = JSON.parse(sessionStorage.getItem('sg_engrave2') || 'null'); if (saved && TROPHIES[saved.trophy] && FONTS[saved.font]) state = saved; } catch (e) {}
  var inputs = [].slice.call(root.querySelectorAll('[data-line]'));
  var views = [].slice.call(root.querySelectorAll('svg[data-view]'));
  function lines() { return inputs.map(function (i) { return i.value.trim(); }).filter(Boolean); }

  function paint(svg, T, F, L) {
    var img = svg.querySelector('image'), g = svg.querySelector('[data-text]');
    img.setAttribute('href', T.img); img.setAttributeNS(XL, 'href', T.img);
    var cx = T.box[0], top = T.box[1], w = T.box[2], h = T.box[3];
    if (svg.getAttribute('data-view') === 'zoom') svg.setAttribute('viewBox', [cx - w / 2 - 26, top - 18, w + 52, h + 36].join(' '));
    while (g.firstChild) g.removeChild(g.firstChild);
    var max = Math.min(h * 0.42, 26), sizes = L.map(function (_, i) { return i === 0 ? max : max * 0.7; });
    var make = function (t, i, fill, dy) {
      var n = document.createElementNS(NS, 'text'); n.textContent = F.caps ? t.toUpperCase() : t;
      n.setAttribute('text-anchor', 'middle'); n.setAttribute('x', cx); n.setAttribute('fill', fill); n.setAttribute('data-dy', dy);
      n.setAttribute('font-family', F.css); n.setAttribute('font-weight', F.weight); n.setAttribute('letter-spacing', F.track); n.setAttribute('font-size', sizes[i]);
      g.appendChild(n); return n;
    };
    /* a light edge under dark lettering reads as cut into the plate */
    var lite = L.map(function (t, i) { return make(t, i, 'rgba(255,236,178,.55)', 0.7); }), dark = L.map(function (t, i) { return make(t, i, 'rgba(46,30,6,.88)', 0); });
    dark.forEach(function (n, i) { var len = 0; try { len = n.getComputedTextLength(); } catch (e) {} if (len > w) sizes[i] = Math.max(4, sizes[i] * w / len); });
    var gap = 1.24, total = sizes.reduce(function (a, s) { return a + s * gap; }, 0);
    if (total > h) { var k = h / total; sizes = sizes.map(function (s) { return s * k; }); total = h; }
    var y = top + (h - total) / 2;
    sizes.forEach(function (s, i) { y += s * gap; [lite[i], dark[i]].forEach(function (n) { n.setAttribute('font-size', s); n.setAttribute('y', y - s * 0.28 + +n.getAttribute('data-dy')); }); });
  }

  function draw() {
    var T = TROPHIES[state.trophy], F = FONTS[state.font], L = lines(); if (!L.length) L = ['Your wording here'];
    views.forEach(function (v) { paint(v, T, F, L); });
    views[0].setAttribute('aria-label', T.name + ' trophy with the plate engraved: ' + L.join(', '));
    var nm = root.querySelector('[data-engrave-name]'); if (nm) nm.textContent = T.name + ' (' + T.code + ')';
    [].forEach.call(root.querySelectorAll('[data-set]'), function (b) { var p = b.getAttribute('data-set').split(':'); b.setAttribute('aria-pressed', state[p[0]] === p[1] ? 'true' : 'false'); });
    try { sessionStorage.setItem('sg_engrave2', JSON.stringify(state)); } catch (e) {}
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-set]'); if (!b) return;
    var p = b.getAttribute('data-set').split(':'); state[p[0]] = p[1]; draw();
    if (window.sgTrack) window.sgTrack('engrave_preview', { choice: p[1], page: location.pathname });
  });
  inputs.forEach(function (i) { i.addEventListener('input', draw); });

  var go = root.querySelector('[data-engrave-quote]');
  if (go) go.addEventListener('click', function () {
    var T = TROPHIES[state.trophy], L = lines(), d = {}, q = [];
    try { d = JSON.parse(sessionStorage.getItem('sg_quote_draft') || '{}') || {}; } catch (x) {}
    try { q = JSON.parse(localStorage.getItem('sg_quote_list') || '[]'); if (!Array.isArray(q)) q = []; } catch (x) { q = []; }
    if (L.length) d.engraving = L.join('\n');
    if (!d.sport) d.sport = T.sport;
    if (!q.some(function (p) { return p.code === T.code; })) q.push({ code: T.code, name: T.name, img: T.img, sizes: T.sizes, qty: 1, note: '' });
    try { sessionStorage.setItem('sg_quote_draft', JSON.stringify(d)); localStorage.setItem('sg_quote_list', JSON.stringify(q)); } catch (x) {}
    if (window.sgTrack) window.sgTrack('engrave_preview_quote', { trophy: T.name, page: location.pathname });
  });

  root.hidden = false;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  draw();
})();
