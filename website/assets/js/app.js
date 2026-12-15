/* Nepthread Sportswear — concept prototype interactions (front-end only, no backend) */
(function () {
  'use strict';
  var J = window.NTJersey;
  var WA = '9779702671264';
  var MAIL = 'nepthreadsportswear@gmail.com';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- demo catalogue (concept examples, no prices) ---------- */
  var PRODUCTS = [
    { id: 'summit', name: 'Summit Contour', sport: 'football', tint: '#E9D9BE', feature: true, cfg: { primary: '#111214', secondary: '#FF9F1C', pattern: 'contour', team: 'NEPTHREAD', number: '10', seed: 7 }, desc: 'Himalayan contour lines in an all-over print.' },
    { id: 'dhaka', name: 'Dhaka Weave', sport: 'football', tint: '#E8D7D2', cfg: { primary: '#F1EDE4', secondary: '#C8102E', trim: '#111214', pattern: 'dhaka', team: 'KATHMANDU', number: '7' }, desc: 'Geometric bands inspired by traditional Dhaka textiles.' },
    { id: 'strike', name: 'Kalanki Strike', sport: 'football', tint: '#D6DBE8', cfg: { primary: '#F3F0E9', secondary: '#1D4ED8', trim: '#0D0E10', pattern: 'sash', team: 'UNITED', number: '11' }, desc: 'A bold diagonal sash for a classic club look.' },
    { id: 'crease', name: 'Crease Line', sport: 'cricket', tint: '#D3DEE3', cfg: { primary: '#0F2A4A', secondary: '#2BB3A3', pattern: 'fade', team: 'STRIKERS', number: '18' }, desc: 'Halftone fade from shoulder to hem.' },
    { id: 'monsoon', name: 'Monsoon Stripe', sport: 'cricket', tint: '#E6E0CC', cfg: { primary: '#F3F0E9', secondary: '#0F5132', trim: '#C9A227', pattern: 'stripes', team: 'CC', number: '45' }, desc: 'Fine pinstripes on a light base.' },
    { id: 'rim', name: 'Rim Runner', sport: 'basketball', tint: '#E8D2D2', cfg: { primary: '#B5122B', secondary: '#111214', pattern: 'stripes', team: 'HOOPS', number: '23' }, desc: 'Vertical speed stripes for the court.' },
    { id: 'peaks', name: 'Court Peaks', sport: 'basketball', tint: '#D9E2D5', cfg: { primary: '#1F4D3A', secondary: '#E9C46A', pattern: 'peaks', team: 'PEAKS', number: '8' }, desc: 'A mountain skyline across the lower body.' },
    { id: 'rally', name: 'Rally Raglan', sport: 'other', tint: '#DDD6E8', cfg: { primary: '#3B2A6B', secondary: '#FF9F1C', pattern: 'raglan', team: 'RALLY', number: '4' }, desc: 'Contrast raglan sleeves for volleyball, events and more.' }
  ];
  var SPORT_LABEL = { football: 'Football', cricket: 'Cricket', basketball: 'Basketball', other: 'Other sports' };
  var PATTERNS = [
    { v: 'contour', l: 'Summit contour', s: 'Mountain topo lines' },
    { v: 'dhaka', l: 'Dhaka bands', s: 'Geometric weave' },
    { v: 'stripes', l: 'Stripes', s: 'Vertical speed lines' },
    { v: 'fade', l: 'Halftone fade', s: 'Gradient dots' },
    { v: 'sash', l: 'Diagonal sash', s: 'Classic club' },
    { v: 'peaks', l: 'Peaks', s: 'Skyline hem' },
    { v: 'raglan', l: 'Plain + contrast', s: 'Solid base' }
  ];
  var COLORS = [
    ['#111214', 'Black'], ['#F1EDE4', 'Off-white'], ['#B5122B', 'Crimson'], ['#1D4ED8', 'Royal blue'],
    ['#0F2A4A', 'Navy'], ['#1F4D3A', 'Forest green'], ['#3B2A6B', 'Purple'], ['#FF9F1C', 'Marigold'],
    ['#2BB3A3', 'Teal'], ['#E9C46A', 'Gold'], ['#7A7F87', 'Slate'], ['#E4572E', 'Flame']
  ];
  function colorName(hex) { for (var i = 0; i < COLORS.length; i++) if (COLORS[i][0].toLowerCase() === hex.toLowerCase()) return COLORS[i][1]; return hex; }

  /* ---------- generic jersey slots ---------- */
  $$('[data-jersey]').forEach(function (el) {
    try { el.innerHTML = J.render(JSON.parse(el.getAttribute('data-jersey'))); } catch (e) { /* ignore */ }
    el.setAttribute('aria-hidden', 'true');
  });

  /* ---------- hero ---------- */
  var heroFront = $('#hero-j-front'), heroBack = $('#hero-j-back');
  if (heroFront) heroFront.innerHTML = J.render({ sport: 'football', primary: '#111214', secondary: '#FF9F1C', pattern: 'contour', team: 'NEPTHREAD', number: '10', label: 'Concept football jersey, black with marigold contour print, front view' });
  if (heroBack) heroBack.innerHTML = J.render({ sport: 'football', view: 'back', primary: '#F1EDE4', secondary: '#C8102E', trim: '#111214', pattern: 'dhaka', name: 'YOUR NAME', number: '07', label: 'Concept football jersey, off-white with crimson Dhaka bands, back view with name and number' });

  function contourSVG(el, opts) {
    if (!el) return;
    var w = opts.w, h = opts.h, n = opts.n, out = '';
    for (var i = 0; i < n; i++) {
      var pts = [], base = opts.y0 + i * opts.gap;
      for (var x = -40; x <= w + 40; x += 40) {
        var y = base - Math.max(0, 180 * (1 - Math.abs(x - w * 0.62) / (w * 0.42))) * (1 - i / n) - Math.max(0, 90 * (1 - Math.abs(x - w * 0.2) / (w * 0.24))) * (1 - i / n) + Math.sin(x / 70 + i) * 6;
        pts.push(x.toFixed(0) + ',' + y.toFixed(1));
      }
      out += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + opts.stroke + '" stroke-opacity="' + (i % 5 === 0 ? opts.o * 2 : opts.o) + '" stroke-width="1"/>';
    }
    el.innerHTML = out;
  }
  contourSVG($('#hero-contours'), { w: 900, h: 800, n: 26, y0: 260, gap: 22, stroke: '#F3F0E9', o: 0.09 });
  contourSVG($('#visit-topo'), { w: 600, h: 200, n: 12, y0: 90, gap: 12, stroke: '#FF9F1C', o: 0.18 });

  function tilt(area, rig, varX, varY, base) {
    if (!area || !rig || reduce) return;
    var raf = 0;
    function apply(px, py) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        rig.style.setProperty(varY, (base.y + px * base.k) + 'deg');
        rig.style.setProperty(varX, (base.x - py * base.k * 0.6) + 'deg');
      });
    }
    area.addEventListener('pointermove', function (e) {
      var r = area.getBoundingClientRect();
      apply((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    });
    area.addEventListener('pointerleave', function () { apply(0, 0); });
  }
  tilt($('.hero'), $('#hero-rig'), '--rx', '--ry', { x: 4, y: -10, k: 22 });

  /* ---------- sublimation macro illustration ---------- */
  (function macro() {
    var el = $('#macro'), lens = $('#macro-lens');
    if (!el) return;
    function weave(W, H, step, thick) {
      var s = '<defs><linearGradient id="dye" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF9F1C"/><stop offset=".45" stop-color="#C8102E"/><stop offset=".75" stop-color="#3B1020"/><stop offset="1" stop-color="#0D0E10"/></linearGradient>' +
        '<linearGradient id="th" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>' +
        '<linearGradient id="tv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>';
      s += '<rect width="' + W + '" height="' + H + '" fill="url(#dye)"/>';
      for (var y = 0; y < H; y += step) {
        for (var x = 0; x < W; x += step) {
          var over = ((x / step) + (y / step)) % 2 === 0;
          if (over) s += '<rect x="' + (x + 1) + '" y="' + (y + (step - thick) / 2) + '" width="' + (step - 2) + '" height="' + thick + '" rx="' + thick / 2 + '" fill="url(#th)"/>';
          else s += '<rect x="' + (x + (step - thick) / 2) + '" y="' + (y + 1) + '" width="' + thick + '" height="' + (step - 2) + '" rx="' + thick / 2 + '" fill="url(#tv)"/>';
        }
      }
      return s;
    }
    var big = weave(600, 650, 26, 18);
    // printed contour design on top, partially absorbed
    var c = '';
    for (var i = 0; i < 14; i++) {
      var pts = [];
      for (var x = -20; x <= 620; x += 40) {
        var y = 120 + i * 38 - Math.max(0, 140 * (1 - Math.abs(x - 380) / 260)) * (1 - i / 16) + Math.sin(x / 50 + i) * 5;
        pts.push(x + ',' + y.toFixed(1));
      }
      c += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#F3F0E9" stroke-opacity="' + (i % 3 === 0 ? 0.55 : 0.25) + '" stroke-width="' + (i % 3 === 0 ? 5 : 2.5) + '"/>';
    }
    el.innerHTML = big + c + '<rect width="600" height="650" fill="url(#th)" opacity=".15"/>';
    if (lens) lens.innerHTML = weave(200, 200, 40, 30).replace(/id="(dye|th|tv)"/g, 'id="L$1"').replace(/url\(#(dye|th|tv)\)/g, 'url(#L$1)');
  })();

  /* ---------- collection ---------- */
  var grid = $('#products');
  function productHTML(p) {
    var base = Object.assign({ sport: p.sport }, p.cfg);
    return '<article class="product' + (p.feature ? ' product--feature' : '') + ' reveal" data-sport="' + p.sport + '" id="p-' + p.id + '" style="--tint:' + p.tint + '">' +
      '<div class="product__stage">' +
        '<div class="product__tags"><span class="tag">Concept example</span><span class="tag tag--dark">Customizable</span></div>' +
        '<div class="product__flip"><div class="product__face">' + J.render(Object.assign({}, base, { label: p.name + ' concept ' + SPORT_LABEL[p.sport].toLowerCase() + ' jersey, front' })) + '</div>' +
        '<div class="product__face product__face--back" aria-hidden="true">' + J.render(Object.assign({}, base, { view: 'back', name: 'YOUR NAME', label: p.name + ' back view' })) + '</div></div>' +
      '</div>' +
      '<div class="product__info"><h3>' + J.esc(p.name) + '</h3><span class="product__price">Price on enquiry</span>' +
        '<span class="product__sport">' + SPORT_LABEL[p.sport] + ' jersey · ' + J.esc(p.desc) + '</span>' +
        '<ul class="product__custom" aria-label="Customization options"><li>Team name</li><li>Player name</li><li>Number</li><li>Crest</li></ul>' +
      '</div>' +
      '<div class="product__actions"><button class="btn btn--dark" type="button" data-customize="' + p.id + '">Customize</button>' +
      '<button class="btn btn--ghost" type="button" data-add="' + p.id + '" aria-label="Add ' + J.esc(p.name) + ' to enquiry list"><svg class="arr" aria-hidden="true"><use href="#i-plus"/></svg> Enquire</button></div>' +
    '</article>';
  }
  var CTA = '<aside class="product--cta" id="p-cta" aria-label="Build your own kit"><svg class="cta-topo" id="cta-topo" viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>' +
    '<div class="cta-jersey" aria-hidden="true">' + J.render({ sport: 'football', primary: '#2A2D33', secondary: '#FF9F1C', pattern: 'none', team: 'YOUR TEAM', number: '00', crest: true }) + '</div>' +
    '<div><p class="eyebrow" style="color:var(--accent)">Your design</p><h3 class="display h-m">Not seeing<br>your kit?</h3><p>Start from scratch in the kit builder or send us your own artwork, crest and colours.</p></div>' +
    '<a class="btn" href="#customize">Build your own kit <svg class="arr" aria-hidden="true"><use href="#i-arrow"/></svg></a></aside>';
  if (grid) grid.innerHTML = PRODUCTS.map(productHTML).join('') + CTA;
  contourSVG($('#cta-topo'), { w: 900, h: 300, n: 14, y0: 120, gap: 16, stroke: '#FF9F1C', o: 0.16 });

  function setFilter(f) {
    var n = 0;
    $$('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.f === f)); });
    $$('.product').forEach(function (el) {
      var show = f === 'all' || el.dataset.sport === f;
      el.hidden = !show; if (show) { n++; el.classList.add('in'); }
      el.classList.toggle('product--feature', f === 'all' && el.id === 'p-summit');
    });
    var cta = $('#p-cta'); if (cta) cta.classList.toggle('solo', f !== 'all');
    var c = $('#col-count'); if (c) c.textContent = 'Showing ' + n + ' concept design' + (n === 1 ? '' : 's') + (f === 'all' ? '' : ' · ' + SPORT_LABEL[f]);
  }
  $$('.chip').forEach(function (c) { c.addEventListener('click', function () { setFilter(c.dataset.f); }); });
  $$('[data-filter]').forEach(function (a) { a.addEventListener('click', function () { setFilter(a.dataset.filter); }); });

  /* ---------- enquiry list (front-end demo, localStorage) ---------- */
  var BAG_KEY = 'nepthread-enquiry-demo';
  var bag = [];
  try { bag = JSON.parse(localStorage.getItem(BAG_KEY) || '[]') || []; } catch (e) { bag = []; }
  function saveBag() { try { localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch (e) { /* private mode */ } }
  function addToBag(item) {
    var ex = bag.filter(function (b) { return b.key === item.key; })[0];
    if (ex) ex.qty += item.qty || 1; else bag.push(item);
    saveBag(); renderBag(); toast(item.title + ' added to your enquiry list');
  }
  function bagText() {
    if (!bag.length) return 'Hello Nepthread Sportswear, I would like to enquire about custom jerseys.';
    var lines = ['Hello Nepthread Sportswear, I would like to enquire about these designs (from your website concept):', ''];
    bag.forEach(function (b, i) { lines.push((i + 1) + '. ' + b.title + ' — ' + b.detail + ' — approx. qty ' + b.qty); });
    lines.push('', 'Please let me know the next steps.');
    return lines.join('\n');
  }
  function renderBag() {
    var count = bag.reduce(function (a, b) { return a + 1; }, 0);
    var badge = $('#bag-count'); badge.textContent = count; badge.dataset.count = count;
    $('#bag-btn').setAttribute('aria-label', 'Enquiry list, ' + count + ' item' + (count === 1 ? '' : 's'));
    var box = $('#bag-items');
    if (!bag.length) { box.innerHTML = '<div class="bag-empty"><p>Your enquiry list is empty.</p><p>Add a concept design or build your own kit.</p></div>'; }
    else box.innerHTML = bag.map(function (b, i) {
      return '<div class="bag-item"><div class="bag-item__img" aria-hidden="true">' + J.render(Object.assign({ shadow: false }, b.cfg)) + '</div>' +
        '<div><h3>' + J.esc(b.title) + '</h3><p>' + J.esc(b.detail) + '</p>' +
        '<div class="qty" role="group" aria-label="Approximate quantity for ' + J.esc(b.title) + '"><button type="button" data-q="-1" data-i="' + i + '" aria-label="Decrease quantity">−</button><output aria-live="polite">' + b.qty + '</output><button type="button" data-q="1" data-i="' + i + '" aria-label="Increase quantity">+</button></div></div>' +
        '<button class="remove" type="button" data-rm="' + i + '">Remove</button></div>';
    }).join('');
    var t = bagText();
    $('#bag-wa').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
    $('#bag-mail').href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Jersey enquiry') + '&body=' + encodeURIComponent(t);
  }
  $('#bag-items').addEventListener('click', function (e) {
    var q = e.target.closest('[data-q]'), rm = e.target.closest('[data-rm]');
    if (q) { var it = bag[+q.dataset.i]; it.qty = Math.max(1, Math.min(9999, it.qty + (+q.dataset.q))); saveBag(); renderBag(); var b = $('[data-i="' + q.dataset.i + '"][data-q="' + q.dataset.q + '"]'); if (b) b.focus(); }
    if (rm) { bag.splice(+rm.dataset.rm, 1); saveBag(); renderBag(); }
  });
  renderBag();

  var toastTimer;
  function toast(msg) {
    var t = $('#toast'); $('#toast-msg').textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3600);
  }

  if (grid) grid.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]'), cz = e.target.closest('[data-customize]');
    var id = (add || cz || {}).dataset; if (!id) return;
    var p = PRODUCTS.filter(function (x) { return x.id === (id.add || id.customize); })[0];
    if (add) addToBag({ key: p.id, title: p.name, detail: SPORT_LABEL[p.sport] + ' · concept design', qty: 1, cfg: Object.assign({ sport: p.sport }, p.cfg) });
    if (cz) { loadPreset(p); document.getElementById('customize').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
  });

  /* ---------- kit builder ---------- */
  var state = { sport: 'football', primary: '#111214', secondary: '#FF9F1C', trim: '#F3F0E9', pattern: 'contour', team: 'NEPTHREAD', name: 'YOUR NAME', number: '10', crest: true, side: 'front', preset: 'Summit Contour' };
  var SPORT_OPTS = [['football', 'Football', 'Short sleeve, V-neck'], ['cricket', 'Cricket', 'Long sleeve polo'], ['basketball', 'Basketball', 'Sleeveless vest'], ['other', 'Other sports', 'Raglan crew neck']];

  function radio(name, v, label, sub, checked, extra) {
    var id = name + '-' + v;
    return '<div class="opt"><input type="radio" name="' + name + '" id="' + id + '" value="' + v + '"' + (checked ? ' checked' : '') + '><label for="' + id + '">' + (extra || '') + '<span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span></label></div>';
  }
  function swatch(name, hex, label, checked) {
    var id = name + '-' + hex.slice(1);
    return '<div class="sw"><input type="radio" name="' + name + '" id="' + id + '" value="' + hex + '"' + (checked ? ' checked' : '') + ' aria-label="' + label + '"><label for="' + id + '" style="--c:' + hex + '" title="' + label + '"></label></div>';
  }
  function buildOptions() {
    $('#opt-sport').innerHTML = SPORT_OPTS.map(function (s) {
      return radio('sport', s[0], s[1], s[2], state.sport === s[0], '<span class="mini" aria-hidden="true">' + J.render({ sport: s[0], primary: '#3A3D44', secondary: '#FF9F1C', pattern: 'none', team: '', number: '', crest: false, shadow: false }) + '</span>');
    }).join('');
    $('#sw-primary').innerHTML = COLORS.map(function (c) { return swatch('primary', c[0], c[1], c[0] === state.primary); }).join('');
    $('#sw-secondary').innerHTML = COLORS.map(function (c) { return swatch('secondary', c[0], c[1], c[0] === state.secondary); }).join('');
    $('#opt-pattern').innerHTML = PATTERNS.map(function (p) { return radio('pattern', p.v, p.l, p.s, state.pattern === p.v); }).join('');
  }
  function syncInputs() {
    var set = function (name, v) { var el = document.getElementById(name + '-' + String(v).replace('#', '')); if (el) el.checked = true; };
    set('sport', state.sport); set('primary', state.primary); set('secondary', state.secondary); set('pattern', state.pattern);
    $('#f-team').value = state.team; $('#f-name').value = state.name; $('#f-num').value = state.number; $('#f-crest').checked = state.crest;
  }
  function cfg(view) {
    return { sport: state.sport, view: view, primary: state.primary, secondary: state.secondary, trim: state.trim, pattern: state.pattern, team: state.team, name: state.name, number: state.number, crest: state.crest,
      label: 'Your kit preview: ' + SPORT_LABEL[state.sport] + ' jersey, ' + colorName(state.primary) + ' with ' + colorName(state.secondary) + ' ' + view + ' view' };
  }
  function describe() {
    var pat = PATTERNS.filter(function (p) { return p.v === state.pattern; })[0];
    return [
      ['Sport', SPORT_LABEL[state.sport]],
      ['Base colour', colorName(state.primary), state.primary],
      ['Accent colour', colorName(state.secondary), state.secondary],
      ['Print', pat ? pat.l : state.pattern],
      ['Team name', state.team || '—'],
      ['Player name', state.name || '—'],
      ['Number', state.number || '—'],
      ['Crest', state.crest ? 'Yes' : 'No']
    ];
  }
  function enquiryText() {
    var q = ($('#f-qty').value || '').replace(/[^0-9]/g, '');
    var lines = ['Hello Nepthread Sportswear, I designed a kit idea on your website concept:', ''];
    if (state.preset) lines.push('Starting design: ' + state.preset);
    describe().forEach(function (d) { lines.push(d[0] + ': ' + d[1]); });
    if (q) lines.push('Approximate quantity: ' + q);
    lines.push('', 'Could we discuss the design and next steps?');
    return lines.join('\n');
  }
  var vFront = $('#vz-front'), vBack = $('#vz-back');
  function renderViewer() {
    vFront.innerHTML = J.render(cfg('front'));
    vBack.innerHTML = J.render(cfg('back'));
    vFront.setAttribute('aria-hidden', String(state.side !== 'front'));
    vBack.setAttribute('aria-hidden', String(state.side !== 'back'));
    $('#viewer-rig').style.setProperty('--flip', state.side === 'back' ? '180deg' : '0deg');
    var pat = PATTERNS.filter(function (p) { return p.v === state.pattern; })[0];
    $('#vz-title').textContent = SPORT_LABEL[state.sport] + ' · ' + (pat ? pat.l : '');
    $('#summary').innerHTML = describe().map(function (d) {
      return '<dt>' + d[0] + '</dt><dd>' + (d[2] ? '<span class="dot" style="background:' + d[2] + '"></span>' : '') + J.esc(d[1]) + '</dd>';
    }).join('');
    var t = enquiryText();
    $('#cz-wa').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
    $('#cz-mail').href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Custom kit enquiry — ' + SPORT_LABEL[state.sport]) + '&body=' + encodeURIComponent(t);
  }
  function loadPreset(p) {
    state.sport = p.sport; state.primary = p.cfg.primary; state.secondary = p.cfg.secondary; state.trim = p.cfg.trim || '#F3F0E9';
    state.pattern = p.cfg.pattern; state.team = p.cfg.team; state.number = p.cfg.number; state.preset = p.name;
    syncInputs(); renderViewer(); selectTab(0, false);
  }
  buildOptions();
  $('#builder').addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'sport') state.sport = t.value;
    if (t.name === 'primary') state.primary = t.value;
    if (t.name === 'secondary') state.secondary = t.value;
    if (t.name === 'pattern') state.pattern = t.value;
    if (t.id === 'f-crest') state.crest = t.checked;
    if (t.name === 'primary' || t.name === 'secondary') state.trim = J.contrastInk(state.primary) === '#101114' ? '#111214' : '#F3F0E9';
    if (/^(sport|pattern|primary|secondary)$/.test(t.name)) state.preset = null;
    renderViewer();
  });
  $('#builder').addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'f-team') state.team = t.value.replace(/[<>]/g, '');
    if (t.id === 'f-name') state.name = t.value.replace(/[<>]/g, '');
    if (t.id === 'f-num') { t.value = t.value.replace(/[^0-9]/g, '').slice(0, 2); state.number = t.value; }
    if (t.id === 'f-qty') t.value = t.value.replace(/[^0-9]/g, '').slice(0, 4);
    renderViewer();
  });
  $('#builder').addEventListener('submit', function (e) { e.preventDefault(); });
  $$('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.side = b.dataset.side;
      $$('.seg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderViewer();
    });
  });
  $('#cz-add').addEventListener('click', function () {
    var q = parseInt(($('#f-qty').value || '1'), 10) || 1;
    addToBag({ key: 'custom-' + Date.now(), title: 'Custom ' + SPORT_LABEL[state.sport] + ' kit', detail: colorName(state.primary) + ' / ' + colorName(state.secondary) + ' · ' + (state.team || 'no team name') + ' · #' + (state.number || '—'), qty: q, cfg: cfg('front') });
  });

  // tabs
  var tabs = $$('[role="tab"]'), panels = $$('[role="tabpanel"]');
  function selectTab(i, focus) {
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach(function (p, k) { p.hidden = k !== i; });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(i, false); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = tabs.length;
      if (k === 'ArrowRight') { e.preventDefault(); selectTab((i + 1) % n, true); }
      if (k === 'ArrowLeft') { e.preventDefault(); selectTab((i - 1 + n) % n, true); }
      if (k === 'Home') { e.preventDefault(); selectTab(0, true); }
      if (k === 'End') { e.preventDefault(); selectTab(n - 1, true); }
    });
  });
  $$('[data-next]').forEach(function (b) { b.addEventListener('click', function () { selectTab(+b.dataset.next - 1, true); }); });
  renderViewer();

  // viewer tilt (pointer + drag)
  (function () {
    var v = $('#viewer'), rig = $('#viewer-rig');
    if (!v || reduce) return;
    tilt(v, rig, '--vrx', '--vry', { x: 0, y: 0, k: 40 });
  })();

  /* ---------- bulk form ---------- */
  var form = $('#bulk-form'), via = 'wa';
  $$('[data-via]', form).forEach(function (b) { b.addEventListener('click', function () { via = b.dataset.via; }); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, first = null;
    ['b-org', 'b-type', 'b-sport', 'b-qty', 'b-name'].forEach(function (id) {
      var el = document.getElementById(id), f = el.closest('.field');
      var valid = el.value.trim() !== '' && (id !== 'b-qty' || /^[0-9]{1,5}$/.test(el.value.trim()));
      f.classList.toggle('invalid', !valid); el.setAttribute('aria-invalid', String(!valid));
      var err = f.querySelector('.err'); if (err) { err.id = err.id || id + '-err'; el.setAttribute('aria-describedby', err.id); }
      if (!valid) { ok = false; if (!first) first = el; }
    });
    if (!ok) { first.focus(); $('#bulk-status').textContent = 'Please complete the highlighted fields.'; return; }
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var lines = ['Hello Nepthread Sportswear, bulk order enquiry:', '',
      'Team / organisation: ' + v('b-org'), 'Type: ' + v('b-type'), 'Sport: ' + v('b-sport'), 'Approximate quantity: ' + v('b-qty')];
    if (v('b-when')) lines.push('Needed by: ' + v('b-when'));
    lines.push('Contact name: ' + v('b-name'));
    if (v('b-phone')) lines.push('Phone: ' + v('b-phone'));
    if (v('b-msg')) lines.push('', 'Notes: ' + v('b-msg'));
    var text = lines.join('\n');
    if (via === 'mail') window.location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Bulk order enquiry — ' + v('b-org')) + '&body=' + encodeURIComponent(text);
    else window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    $('#bulk-status').textContent = 'Opening ' + (via === 'mail' ? 'your email app' : 'WhatsApp') + ' with your enquiry pre-filled. Nothing is stored on this website.';
  });
  $$('input, select', form).forEach(function (el) {
    el.addEventListener('input', function () { var f = el.closest('.field'); if (f && f.classList.contains('invalid') && el.value.trim()) { f.classList.remove('invalid'); el.setAttribute('aria-invalid', 'false'); } });
  });

  /* ---------- dialogs ---------- */
  var lastFocus = null;
  function openDlg(id) {
    var d = document.getElementById(id); if (!d) return;
    $$('dialog[open]').forEach(function (x) { if (x !== d) x.close(); });
    lastFocus = document.activeElement;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    if (id === 'search-dlg') { var i = $('#search-input'); i.value = ''; runSearch(''); i.focus(); }
  }
  $$('[data-open]').forEach(function (b) { b.addEventListener('click', function () { openDlg(b.dataset.open); }); });
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (e.target === d) d.close();
      var c = e.target.closest('[data-close]'); if (c) d.close();
    });
    d.addEventListener('close', function () { if (lastFocus && document.contains(lastFocus) && !/^#/.test(lastFocus.getAttribute && lastFocus.getAttribute('href') || '')) lastFocus.focus(); });
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); openDlg('search-dlg'); }
  });

  /* ---------- search (client-side over demo data) ---------- */
  var INDEX = PRODUCTS.map(function (p) { return { kind: 'Concept design', title: p.name, sub: SPORT_LABEL[p.sport] + ' · ' + p.desc, href: '#p-' + p.id, terms: (p.name + ' ' + p.sport + ' ' + p.desc + ' jersey kit').toLowerCase(), p: p }; }).concat([
    { kind: 'Category', title: 'Football jerseys', sub: 'Shop by sport', href: '#collection', filter: 'football', terms: 'football soccer futsal jersey kit' },
    { kind: 'Category', title: 'Cricket jerseys', sub: 'Shop by sport', href: '#collection', filter: 'cricket', terms: 'cricket polo jersey kit' },
    { kind: 'Category', title: 'Basketball jerseys', sub: 'Shop by sport', href: '#collection', filter: 'basketball', terms: 'basketball vest jersey kit' },
    { kind: 'Category', title: 'Other sports', sub: 'Shop by sport', href: '#collection', filter: 'other', terms: 'other volleyball events running jersey' },
    { kind: 'Service', title: 'Kit builder', sub: 'Customize colours, names and numbers', href: '#customize', terms: 'customize custom design builder name number logo crest colour color' },
    { kind: 'Service', title: 'Team & bulk orders', sub: 'Clubs, schools, colleges, events', href: '#team-orders', terms: 'team bulk order school college club event organisation organization wholesale' },
    { kind: 'Service', title: 'Sublimation printing', sub: 'How full-colour printing works', href: '#sublimation', terms: 'sublimation printing print fabric' },
    { kind: 'Info', title: 'Contact & location', sub: 'Kalanki Chowk, Kathmandu · WhatsApp · Email', href: '#contact', terms: 'contact whatsapp phone email location kalanki kathmandu address' }
  ]);
  var results = $('#search-res');
  function runSearch(q) {
    q = q.trim().toLowerCase();
    var words = q.split(/\s+/).filter(Boolean);
    var hits = INDEX.filter(function (it) { return words.every(function (w) { return it.terms.indexOf(w) > -1 || it.title.toLowerCase().indexOf(w) > -1; }); });
    if (!q) hits = INDEX.slice(0, 6);
    results.innerHTML = hits.length ? hits.map(function (h, i) {
      var thumb = h.p ? '<span class="thumb" aria-hidden="true">' + J.render(Object.assign({ sport: h.p.sport, shadow: false }, h.p.cfg)) + '</span>' : '';
      return '<li><a href="' + h.href + '" data-i="' + i + '"' + (h.filter ? ' data-sf="' + h.filter + '"' : '') + (h.p ? ' data-pid="' + h.p.id + '"' : '') + '>' + thumb + '<span><b>' + J.esc(h.title) + '</b><small>' + J.esc(h.sub) + '</small></span><span class="kind">' + h.kind + '</span></a></li>';
    }).join('') : '<li style="padding:18px 12px;color:var(--muted-d)">No matches in the concept catalogue. Try “football”, “school” or “sublimation”.</li>';
  }
  $('#search-input').addEventListener('input', function (e) { runSearch(e.target.value); });
  $('#search-input').addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); $('#search-dlg').close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); var a = $('#search-res a'); if (a) a.focus(); }
    if (e.key === 'Enter') { var f = $('#search-res a'); if (f) { e.preventDefault(); f.click(); } }
  });
  results.addEventListener('keydown', function (e) {
    var links = $$('#search-res a'), i = links.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && i > -1) { e.preventDefault(); (links[i + 1] || links[i]).focus(); }
    if (e.key === 'ArrowUp' && i > -1) { e.preventDefault(); (links[i - 1] || $('#search-input')).focus(); }
  });
  results.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    $('#search-dlg').close();
    if (a.dataset.sf) setFilter(a.dataset.sf);
    if (a.dataset.pid) {
      setFilter('all');
      var el = document.getElementById('p-' + a.dataset.pid);
      if (el) { el.classList.add('is-hit'); setTimeout(function () { el.classList.remove('is-hit'); }, 2400); }
    }
  });

  /* ---------- nav highlight + reveal ---------- */
  var navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + en.target.id)); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['shop', 'customize', 'team-orders', 'sublimation', 'contact'].forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  }
})();
