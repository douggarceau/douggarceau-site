/* Agnes Brown subject file: interactive engine. No framework; Leaflet is the only library. */
(function () {
  'use strict';
  var A = window.AGNES, $ = function (s, r) { return (r || document).querySelector(s); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GL = {verified: 'Original record', index: 'Index or transcript', inferred: 'Inferred', lead: 'Family or tree lead', open: 'Open or conflicting'};
  var GRANK = {verified: 5, index: 4, inferred: 3, lead: 2, open: 1};
  var WHO = {A: 'Agnes', L: 'Laurence', F: 'McKenzie family', K: 'Her kin', X: 'Father inquiry'};
  var CC = '/the-names-he-carried/cold-case-file/';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function yearOf(d) { var m = String(d || '').match(/(1[6-9]\d\d|20\d\d)/); return m ? +m[1] : null; }
  function miles(a, b) {
    var R = 3958.8, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r;
    var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) * Math.sin(dn / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function fmtMi(m) { return m < 0.1 ? 'same place' : m < 10 ? m.toFixed(1) + ' mi' : Math.round(m).toLocaleString() + ' mi'; }

  /* where Laurence can be placed on a given date (null = unknown) */
  function laurenceAt(d) {
    if (d < '1907-06-14') return null;
    if (d <= '1907-07-04') return 'maternity';
    if (d < '1911-04-02') return null;
    if (d < '1912-08-20') return 'lochrin';
    if (d < '1916-01-01') return 'victoria';
    if (d < '1922-01-01') return 'foundry';
    if (d < '1929-01-01') return null;
    if (d < '1929-09-20') return 'grieve';
    if (d < '1931-01-01') return 'chicago';
    if (d < '1937-01-01') return null;
    if (d <= '1961-03-09') return 'providence';
    return null;
  }
  A.events.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  A.events.forEach(function (e, i) {
    e.i = i; e.y = +e.d.slice(0, 4);
    if (e.place && e.who !== 'L' && e.who !== 'X') {
      var lp = laurenceAt(e.d);
      if (lp && lp !== e.place && A.places[lp] && A.places[e.place]) e.dist = {mi: miles(A.places[e.place].ll, A.places[lp].ll), to: lp};
      else if (lp && lp === e.place) e.dist = {mi: 0, to: lp};
    }
  });

  /* ---------- boot ---------- */
  (function boot() {
    var el = $('#boot'), pre = $('#bootTxt');
    function done() { el.classList.add('done'); setTimeout(function () { el.remove(); }, 600); }
    $('#bootSkip').onclick = done;
    if (still || sessionStorage.getItem('agnesBoot')) { el.remove(); return; }
    sessionStorage.setItem('agnesBoot', '1');
    var lines = ['> mount /the-names-he-carried/cold-case-file ...', '> open subject AGNES_McGARTH_BROWN  [b. 1885-12-18 · Edston, Lyne]',
      '> index ' + A.events.length + ' events · ' + A.people.length + ' persons · ' + A.orgs.length + ' organizations · ' + Object.keys(A.places).length + ' places',
      '> cross-reference: LAURENCE_BROWN_DOUGLAS (1907–1961)', '> father field ....................... <span class="w">BLANK</span>',
      '> date of death ...................... <span class="ok">20 MAY 1927 · BURNTISLAND</span>', '> <span class="ok">subject file ready</span>'];
    var i = 0, out = '';
    (function next() {
      if (i >= lines.length) { setTimeout(done, 450); return; }
      out += lines[i++] + '\n'; pre.innerHTML = out; setTimeout(next, 170);
    })();
  })();

  /* ---------- clock + nav highlight ---------- */
  (function () {
    var c = $('#clock');
    function t() { var d = new Date(); c.textContent = 'SYS ' + d.toISOString().slice(0, 19).replace('T', ' ') + 'Z'; }
    t(); setInterval(t, 1000);
    var links = [].slice.call(document.querySelectorAll('.hud nav a'));
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); }); });
      }, {rootMargin: '-40% 0px -55% 0px'});
      links.forEach(function (a) { var s = $(a.getAttribute('href')); if (s) io.observe(s); });
    }
  })();

  /* ---------- background ---------- */
  (function () {
    var cv = $('#bgfx'), ctx = cv.getContext('2d'), W, H, dpr = Math.min(devicePixelRatio || 1, 2), pts = [];
    function size() {
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = []; var n = Math.min(70, Math.round(W * H / 24000));
      for (var i = 0; i < n; i++) pts.push({x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .16, vy: (Math.random() - .5) * .16});
    }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(94,230,255,.045)'; ctx.lineWidth = 1; ctx.beginPath();
      for (var gx = 0; gx < W; gx += 48) { ctx.moveTo(gx, 0); ctx.lineTo(gx, H); }
      for (var gy = 0; gy < H; gy += 48) { ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
      ctx.stroke();
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i]; p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
          if (d < 15000) { ctx.strokeStyle = 'rgba(94,230,255,' + (.13 * (1 - d / 15000)) + ')'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        ctx.fillStyle = 'rgba(94,230,255,.45)'; ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
      if (!still && !document.hidden) requestAnimationFrame(frame);
    }
    size(); frame();
    addEventListener('resize', function () { size(); if (still) frame(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !still) frame(); });
  })();

  /* ---------- coverage ---------- */
  var yearInfo = {};
  (function () {
    var c = A.coverage, box = $('#years'), known = 0, total = c.to - c.from + 1;
    for (var y = c.from; y <= c.to; y++) yearInfo[y] = {g: 'none', ev: []};
    A.events.forEach(function (e) {
      var span = [e.y];
      if (/missing years/i.test(e.t)) span = [1907, 1908, 1909, 1910, 1911];
      if (/goes dark|six years with few/i.test(e.t)) { span = []; }
      span.forEach(function (y) { if (yearInfo[y]) yearInfo[y].ev.push(e); });
      if (e.who === 'A' && yearInfo[e.y] && !/goes dark|six years with few|missing years/i.test(e.t)) {
        var cur = yearInfo[e.y].g; if (cur === 'none' || GRANK[e.g] > GRANK[cur]) yearInfo[e.y].g = e.g;
      }
    });
    /* years she is placed by a record of her household, not by an event about her */
    [[1912, 'verified', 'Mary’s birth entry names Agnes as mother, at 9 Stewart Terrace'], [1914, 'verified', 'Army record: Jean born to Agnes, 14 Aug 1914, Edinburgh'],
     [1916, 'inferred', 'Son Thomas born in Edinburgh (from the 1921 census age)'], [1920, 'inferred', 'Son Donald born in Kinghorn (from the 1921 census age)']].forEach(function (x) {
      if (yearInfo[x[0]].g === 'none' || GRANK[x[1]] > GRANK[yearInfo[x[0]].g]) yearInfo[x[0]].g = x[1];
      yearInfo[x[0]].note = x[2];
    });
    var html = '<span></span>';
    for (var k = 0; k < 10; k++) html += '<span class="ch">' + k + '</span>';
    for (var dec = Math.floor(c.from / 10) * 10; dec <= c.to; dec += 10) {
      html += '<span class="dl">' + dec + 's</span>';
      for (y = dec; y < dec + 10; y++) {
        if (y < c.from || y > c.to) { html += '<span class="yr pad"></span>'; continue; }
        var info = yearInfo[y]; if (info.g !== 'none') known++;
        html += '<button type="button" class="yr g-' + info.g + (y === 1961 ? ' mark' : '') + '" data-y="' + y + '" aria-label="' + y + ': ' + (info.g === 'none' ? 'no record' : GL[info.g]) + '"><span class="a">' + String(y).slice(2) + '</span></button>';
      }
    }
    box.innerHTML = html;
    var pct = Math.round(known / total * 100), last = 1921;
    $('#covPct').innerHTML = known + '<small>/ ' + total + ' years</small>';
    $('#covTxt').innerHTML = 'Records place Agnes in <b style="color:var(--ink)">' + known + '</b> of the ' + total + ' years of her life (' + pct + '%), from her birth at Edston in December 1885 to her death at Burntisland on 20 May 1927. The open years are mostly between 1922 and 1926.';
    function show(y) {
      var info = yearInfo[y], age = y - 1885, s = '<b>' + y + '</b> · age ' + (age < 0 ? '—' : age) + ' · <span style="color:var(--k)" class="g-' + info.g + '">' + (info.g === 'none' ? 'NO RECORD OF AGNES' : GL[info.g].toUpperCase()) + '</span>';
      if (info.note) s += '<br>› ' + esc(info.note);
      info.ev.forEach(function (e) { s += '<br>› <a href="#ev-' + e.i + '" data-jump="' + e.i + '">' + esc(e.when + ': ' + e.t) + '</a>'; });
      if (!info.ev.length && !info.note) s += '<br>› ' + (y > 1921 ? 'After the last sighting. ' : '') + (y === 1961 ? 'Laurence dies in Providence on 9 March. ' : '') + 'Nothing yet found.';
      $('#covTip').innerHTML = s;
    }
    box.addEventListener('mouseover', function (e) { var b = e.target.closest('button.yr'); if (b) show(+b.dataset.y); });
    box.addEventListener('focusin', function (e) { var b = e.target.closest('button.yr'); if (b) show(+b.dataset.y); });
    box.addEventListener('click', function (e) { var b = e.target.closest('button.yr'); if (b) { show(+b.dataset.y); var ev = yearInfo[+b.dataset.y].ev[0]; if (ev) jumpTo(ev.i); } });
    $('#covTip').addEventListener('click', function (e) { var a = e.target.closest('[data-jump]'); if (a) { e.preventDefault(); jumpTo(+a.dataset.jump); } });
    show(1907);
  })();

  /* ---------- stats ---------- */
  (function () {
    var nv = A.events.filter(function (e) { return e.g === 'verified'; }).length;
    var addr = {}; A.events.forEach(function (e) { if (e.place && (e.who === 'A' || e.who === 'F')) addr[e.place] = 1; });
    var s = [[A.events.length, 'Timeline events', 'var(--cyan)'], [nv, 'Original records', 'var(--green)'], [Object.keys(addr).length, 'Family addresses', 'var(--violet)'],
      [A.people.length, 'Persons indexed', 'var(--cyan)'], ['<span id="statRec">…</span>', 'Records searchable', 'var(--amber)'], ['1927', 'Year of death', 'var(--green)']];
    $('#stats').innerHTML = s.map(function (x) { return '<div class="stat" role="listitem" style="--c:' + x[2] + '"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
  })();

  /* ---------- timeline ---------- */
  var fP = $('#fPhase'), fC = $('#fCat'), fW = $('#fWho'), fG = $('#fGrade'), fT = $('#fText');
  Object.keys(A.phases).forEach(function (k) { fP.insertAdjacentHTML('beforeend', '<option value="' + k + '">' + esc(A.phases[k]) + '</option>'); });
  Array.from(new Set(A.events.map(function (e) { return e.cat; }))).sort().forEach(function (c) { fC.insertAdjacentHTML('beforeend', '<option>' + esc(c) + '</option>'); });
  function card(e) {
    var lp = e.dist ? A.places[e.dist.to] : null;
    return '<article class="card g-' + e.g + '" id="ev-' + e.i + '" tabindex="-1">' +
      (e.img ? '<img class="th" src="' + esc(e.img) + '" alt="" loading="lazy" data-full="' + esc(e.img) + '">' : '') +
      '<div class="meta"><span class="tag">' + GL[e.g] + '</span><span class="tag c">' + esc(e.cat) + '</span><span class="who">' + WHO[e.who] + '</span></div>' +
      '<h3><span class="when">' + esc(e.when) + '</span>' + esc(e.t) + '</h3><p>' + esc(e.x) + '</p>' +
      (e.dist ? '<div class="dist">⟷ ' + (e.dist.mi < 0.1 ? 'With Laurence: same place' : 'Laurence ' + fmtMi(e.dist.mi) + ' away, at ' + esc(lp.name)) + '</div>' : '') +
      (e.place && A.places[e.place] ? '<div class="dist" style="color:var(--soft)">⌖ ' + esc(A.places[e.place].name) + '</div>' : '') +
      '<div class="src">' + esc(e.src) + '</div><div class="acts">' +
      (e.link ? '<a class="mini" href="' + esc(e.link) + '">Open record ↗</a>' : '') +
      (e.place && A.places[e.place] ? '<button class="mini" type="button" data-map="' + e.i + '">⌖ Show on map</button>' : '') +
      '</div></article>';
  }
  function renderTL() {
    var p = fP.value, c = fC.value, w = fW.value, g = fG.value, t = fT.value.trim().toLowerCase(), last = '', html = '', n = 0;
    A.events.forEach(function (e) {
      if ((p && e.phase !== p) || (c && e.cat !== c) || (w && e.who !== w) || (g && e.g !== g)) return;
      if (t && (e.t + ' ' + e.x + ' ' + e.when + ' ' + e.src + ' ' + (e.place && A.places[e.place] ? A.places[e.place].name : '')).toLowerCase().indexOf(t) < 0) return;
      if (e.phase !== last) { html += '<div class="phase">' + esc(A.phases[e.phase]) + '</div>'; last = e.phase; }
      html += '<div class="ev side-' + (e.who === 'L' ? 'L' : 'A') + '"><div class="yrc"><span>' + e.y + '</span></div>' + card(e) + '</div>'; n++;
    });
    $('#tl').innerHTML = html || '<p class="tlempty">No events match these filters.</p>';
    $('#tlCount').textContent = n + ' / ' + A.events.length + ' events';
  }
  [fP, fC, fW, fG].forEach(function (s) { s.addEventListener('change', renderTL); });
  fT.addEventListener('input', renderTL);
  $('#resetBtn').onclick = function () { fP.value = fC.value = fW.value = fG.value = fT.value = ''; renderTL(); };
  renderTL();
  function jumpTo(i) {
    var el = document.getElementById('ev-' + i);
    if (!el) { fP.value = fC.value = fW.value = fG.value = fT.value = ''; renderTL(); el = document.getElementById('ev-' + i); }
    el.scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'center'});
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); el.focus({preventScroll: true});
  }
  $('#tl').addEventListener('click', function (ev) {
    var m = ev.target.closest('[data-map]'); if (m) { focusMap(A.events[+m.dataset.map]); return; }
    var im = ev.target.closest('img.th'); if (im) openDrawer('Record image', '<img src="' + esc(im.dataset.full) + '" alt="Record image">');
  });

  /* play */
  var playing = null;
  $('#playBtn').onclick = function () {
    if (playing) { clearInterval(playing); playing = null; this.textContent = '▶ Play her life'; return; }
    var seq = A.events.filter(function (e) { return e.place && A.places[e.place] && !A.places[e.place].far; }), k = 0, btn = this;
    btn.textContent = '❚❚ Pause';
    $('#map-s').scrollIntoView({behavior: still ? 'auto' : 'smooth'});
    function step() {
      if (k >= seq.length) { clearInterval(playing); playing = null; btn.textContent = '▶ Play her life'; return; }
      focusMap(seq[k], true); $('#progBar').style.width = ((k + 1) / seq.length * 100) + '%'; k++;
    }
    step(); playing = setInterval(step, 2600);
  };

  /* ---------- map ---------- */
  var map = null, mk = {};
  function colorFor(e) { return e.who === 'L' ? '#ffc46b' : e.who === 'F' ? '#b49bff' : e.phase === 'childhood' ? '#6dffb0' : '#5ee6ff'; }
  (function () {
    var el = $('#map');
    if (!window.L) { el.innerHTML = '<p class="mono" style="padding:1rem;color:var(--dim)">Map unavailable.</p>'; return; }
    map = L.map(el, {scrollWheelZoom: false, zoomControl: true, attributionControl: true}).setView([55.93, -3.3], 9);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {subdomains: 'abcd', maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'}).addTo(map);
    el.addEventListener('click', function () { map.scrollWheelZoom.enable(); });
    var byPlace = {};
    A.events.forEach(function (e) { if (e.place && A.places[e.place] && !A.places[e.place].far) (byPlace[e.place] = byPlace[e.place] || []).push(e); });
    /* Jean's later voter-roll addresses */
    ['dublin', 'bonaly', 'merchiston', 'colinton'].forEach(function (k) { byPlace[k] = byPlace[k] || []; });
    Object.keys(byPlace).forEach(function (k) {
      var pl = A.places[k], evs = byPlace[k], col = evs.length ? colorFor(evs[0]) : '#b49bff';
      var m = L.circleMarker(pl.ll, {radius: 7, color: col, weight: 2, fillColor: col, fillOpacity: .55}).addTo(map);
      var pop = '<b>' + esc(pl.name) + '</b>' + (evs.length ? evs.map(function (e) { return '<br>' + esc(e.when) + ' · ' + esc(e.t); }).join('') : '<br>Jean H. Carabine, Edinburgh voter rolls 1938–1964');
      m.bindPopup(pop); mk[k] = m;
    });
    var path = A.events.filter(function (e) { return e.who === 'A' && e.place && A.places[e.place]; }).map(function (e) { return A.places[e.place].ll; });
    L.polyline(path, {color: '#5ee6ff', weight: 2, opacity: .6, dashArray: '6 6'}).addTo(map);
    var lpath = ['maternity', 'lochrin', 'victoria', 'foundry', 'grieve'].map(function (k) { return A.places[k].ll; });
    L.polyline(lpath, {color: '#ffc46b', weight: 2, opacity: .6, dashArray: '2 6'}).addTo(map);
    map.fitBounds(L.latLngBounds(Object.keys(byPlace).map(function (k) { return A.places[k].ll; })).pad(0.08));
  })();
  var pulse = null;
  function focusMap(e, fromPlay) {
    if (!map || !e.place) return;
    var pl = A.places[e.place];
    if (!fromPlay) $('#map-s').scrollIntoView({behavior: still ? 'auto' : 'smooth'});
    map.flyTo(pl.ll, pl.far ? 5 : 12, {duration: still ? 0 : 1.2});
    if (pulse) map.removeLayer(pulse);
    pulse = L.circleMarker(pl.ll, {radius: 18, color: '#fff', weight: 1, fill: false, className: 'pulse'}).addTo(map);
    var html = '<b>' + esc(e.when) + '</b><br>' + esc(e.t) + '<br><span style="color:#a3b5cc">' + esc(pl.name) + '</span>' + (e.dist ? '<br><span style="color:#6dffb0">Laurence: ' + fmtMi(e.dist.mi) + '</span>' : '');
    L.popup({closeButton: false, autoPan: false}).setLatLng(pl.ll).setContent(html).openOn(map);
  }

  /* proximity */
  (function () {
    var rows = [
      {y: '14 Jun 1907', a: 'maternity', l: 'maternity', w: 'Birth, Royal Maternity Hospital', i: 'born there'},
      {y: '4 Jul 1907', a: 'registrar', l: null, w: 'Agnes registers him at 24 Forrest Road', i: 'not recorded (Robert Douglas listed at 18 Lochrin Place, about a quarter-mile from the hospital)'},
      {y: '1907–1911', a: null, l: null, w: 'Agnes not found', i: 'not found'},
      {y: 'Apr–Aug 1911', a: 'asylum', l: 'lochrin', w: 'West House, Royal Asylum', i: '16 Lochrin Place, as Laurence B. Douglas'},
      {y: 'May 1912', a: 'stewart', l: 'lochrin', w: '9 Stewart Terrace (Mary born)', i: '16 Lochrin Place'},
      {y: 'Aug 1912–1915', a: 'balcarres', l: 'victoria', w: '62 Balcarres Street', i: '36 Victoria Terrace, Dunfermline, across the Forth'},
      {y: '1916–1919', a: 'bonnyrigg', l: 'foundry', w: 'Sherwood, Bonnyrigg', i: '5 Foundry Street, Dunfermline'},
      {y: 'Jun 1921', a: 'kinghorn', l: 'foundry', w: 'Kinghorn, Fife', i: '5 Foundry Street, Dunfermline, in the same county'},
      {y: 'May 1927', a: 'burntisland', l: null, w: '49 High Binn, Burntisland, where she died on 20 May', i: 'not recorded'},
      {y: 'Sep 1929', a: null, l: 'chicago', w: 'Agnes had died in 1927', i: 'emigrates to Chicago as Lawrence Brown'},
      {y: '9 Mar 1961', a: null, l: 'providence', w: 'Agnes had died in 1927', i: 'dies in Providence'}
    ];
    var h = '<h3>// Mother–son distance</h3>';
    rows.forEach(function (r, i) {
      var d = (r.a && r.l) ? miles(A.places[r.a].ll, A.places[r.l].ll) : null;
      h += '<div class="pr" tabindex="0" role="button" data-r="' + i + '"><div class="y">' + r.y + '</div><div class="d' + (d === null ? ' far' : '') + '">' + (d === null ? 'UNKNOWN' : fmtMi(d)) + '</div>' +
        '<div class="w"><b>Agnes ›</b> ' + esc(r.w) + '<br><i>Laurence ›</i> ' + esc(r.i) + '</div></div>';
    });
    h += '<p class="mono" style="font-size:.68rem;color:var(--dim);margin:.2rem 0 0">Straight-line miles between approximate coordinates, measured on this page. The project’s own measurement for 1911–15 is about 1.1 to 1.2 miles.</p>';
    var box = $('#prox'); box.innerHTML = h;
    function go(el) {
      var r = rows[+el.dataset.r]; if (!map) return;
      var pts = [r.a, r.l].filter(Boolean).map(function (k) { return A.places[k].ll; });
      if (!pts.length) return;
      if (pulse) map.removeLayer(pulse);
      if (pts.length === 2) { pulse = L.polyline(pts, {color: '#6dffb0', weight: 3}).addTo(map); map.flyToBounds(L.latLngBounds(pts).pad(.4), {duration: still ? 0 : 1.1}); }
      else { pulse = L.circleMarker(pts[0], {radius: 18, color: '#fff', weight: 1, fill: false}).addTo(map); map.flyTo(pts[0], A.places[r.l] && A.places[r.l].far ? 4 : 12, {duration: still ? 0 : 1.1}); }
    }
    box.addEventListener('click', function (e) { var el = e.target.closest('.pr'); if (el) go(el); });
    box.addEventListener('keydown', function (e) { var el = e.target.closest('.pr'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(el); } });
  })();

  /* ---------- suspects ---------- */
  $('#sus').innerHTML = A.suspects.map(function (s) {
    return '<article class="panel su"><div class="tg">' + esc(s.tag) + '</div><h3>' + esc(s.n) + '</h3><div class="bar"><i style="width:' + (s.score / 3 * 100) + '%"></i></div><div class="bl">Documented connection to Shieldhill, 1906–07</div><ul>' +
      s.for_.map(function (x) { return '<li class="f">' + esc(x) + '</li>'; }).join('') + s.against.map(function (x) { return '<li class="a">' + esc(x) + '</li>'; }).join('') +
      '</ul><p style="margin:.8rem 0 0"><a class="mini" href="' + esc(s.link) + '">Evidence file ↗</a></p></article>';
  }).join('');

  /* ---------- network ---------- */
  var NODE = {};
  A.people.forEach(function (p) { NODE[p.id] = {id: p.id, label: p.n, kind: p.g, data: p}; });
  A.orgs.forEach(function (o) { NODE['o:' + o.id] = {id: 'o:' + o.id, label: o.n.split(/[,(]/)[0].trim(), kind: 'org', data: o}; });
  var KC = {core: '#ffffff', son: '#ffc46b', family: '#b49bff', kin: '#6dffb0', poi: '#ff7a8a', douglas: '#ffc46b', org: '#5ee6ff'};
  function showInfo(id) {
    var n = NODE[id]; if (!n) return; var d = n.data, h;
    if (n.kind === 'org') {
      h = '<div class="r">Organization · ' + esc(d.y) + '</div><h3>' + esc(d.n) + '</h3><p>' + esc(d.role) + '</p><div class="ask"><b>RECORDS TO REQUEST ›</b> ' + esc(d.ask) + '</div>';
      $('#orgSel').value = d.id; $('#perSel').value = '';
    } else {
      var ev = A.events.filter(function (e) { return (e.t + ' ' + e.x).toLowerCase().indexOf(d.n.split(' ')[0].toLowerCase()) >= 0 && d.id !== 'agnes'; }).slice(0, 6);
      h = '<div class="r">' + esc(d.r) + ' · ' + esc(d.y) + '</div><h3>' + esc(d.n) + '</h3><p>' + esc(d.d) + '</p>' +
        (ev.length ? '<ul>' + ev.map(function (e) { return '<li><a href="#ev-' + e.i + '" data-jump="' + e.i + '">' + esc(e.when + ': ' + e.t) + '</a></li>'; }).join('') + '</ul>' : '');
      $('#perSel').value = d.id; $('#orgSel').value = '';
    }
    var links = A.edges.filter(function (e) { return e[0] === id || e[1] === id; }).map(function (e) { var o = e[0] === id ? e[1] : e[0]; return esc(NODE[o].label) + ' <span style="color:var(--dim)">(' + esc(e[2]) + (e[3] ? ', unproven' : '') + ')</span>'; });
    if (links.length) h += '<div class="ask"><b>CONNECTIONS ›</b> ' + links.join(' · ') + '</div>';
    $('#netInfo').innerHTML = h; net.sel = id;
  }
  $('#netInfo').addEventListener('click', function (e) { var a = e.target.closest('[data-jump]'); if (a) { e.preventDefault(); jumpTo(+a.dataset.jump); } });
  A.orgs.forEach(function (o) { $('#orgSel').insertAdjacentHTML('beforeend', '<option value="' + o.id + '">' + esc(o.n) + '</option>'); });
  A.people.forEach(function (p) { $('#perSel').insertAdjacentHTML('beforeend', '<option value="' + p.id + '">' + esc(p.n + ' · ' + p.r) + '</option>'); });
  $('#orgSel').onchange = function () { if (this.value) showInfo('o:' + this.value); };
  $('#perSel').onchange = function () { if (this.value) showInfo(this.value); };
  var net = (function () {
    var cv = $('#net'), ctx = cv.getContext('2d'), W, H, dpr = Math.min(devicePixelRatio || 1, 2), ns = Object.keys(NODE).map(function (k) { return NODE[k]; }), es = [], z = 1, ox = 0, oy = 0, drag = null, pan = null, st = {sel: null}, hover = null, alpha = 1;
    ns.forEach(function (n, i) { var a = i / ns.length * Math.PI * 2, r = n.id === 'agnes' ? 0 : 160 + (i % 3) * 60; n.x = Math.cos(a) * r; n.y = Math.sin(a) * r; n.vx = n.vy = 0; n.r = n.id === 'agnes' ? 13 : n.kind === 'org' ? 8 : 7; });
    A.edges.forEach(function (e) { if (NODE[e[0]] && NODE[e[1]]) es.push({a: NODE[e[0]], b: NODE[e[1]], l: e[2], dash: !!e[3]}); });
    function size() { var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; }
    function tick() {
      for (var i = 0; i < ns.length; i++) for (var j = i + 1; j < ns.length; j++) {
        var a = ns[i], b = ns[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy + .01, f = 7000 / d2, d = Math.sqrt(d2);
        a.vx -= f * dx / d; a.vy -= f * dy / d; b.vx += f * dx / d; b.vy += f * dy / d;
      }
      es.forEach(function (e) { var dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, f = (d - (e.dash ? 210 : 135)) * .01; e.a.vx += f * dx / d; e.a.vy += f * dy / d; e.b.vx -= f * dx / d; e.b.vy -= f * dy / d; });
      ns.forEach(function (n) { if (n === drag) return; n.vx -= n.x * .0025; n.vy -= n.y * .0025; n.x += n.vx * alpha; n.y += n.vy * alpha; n.vx *= .82; n.vy *= .82; });
      var ag = NODE.agnes; if (ag !== drag) { ag.x *= .9; ag.y *= .9; }
      alpha = Math.max(.02, alpha * .995);
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.save(); ctx.translate(W / 2 + ox, H / 2 + oy); ctx.scale(z, z);
      var sel = st.sel, nb = {};
      if (sel) es.forEach(function (e) { if (e.a.id === sel) nb[e.b.id] = 1; if (e.b.id === sel) nb[e.a.id] = 1; });
      es.forEach(function (e) {
        var on = sel && (e.a.id === sel || e.b.id === sel);
        ctx.strokeStyle = on ? 'rgba(94,230,255,.9)' : e.dash ? 'rgba(255,122,138,.35)' : 'rgba(120,200,255,.18)'; ctx.lineWidth = on ? 1.6 / z : 1 / z;
        ctx.setLineDash(e.dash ? [5 / z, 5 / z] : []); ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke();
        if (on && es.filter(function (x) { return x.a.id === sel || x.b.id === sel; }).length < 9) { ctx.setLineDash([]); ctx.fillStyle = '#a3b5cc'; ctx.font = (10 / z) + 'px JetBrains Mono, monospace'; ctx.textAlign = 'center'; ctx.fillText(e.l, (e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2 - 3 / z); }
      });
      ctx.setLineDash([]);
      ns.forEach(function (n) {
        var c = KC[n.kind], dim = sel && n.id !== sel && !nb[n.id];
        ctx.globalAlpha = dim ? .25 : 1;
        if (n.kind === 'org') { ctx.fillStyle = 'rgba(94,230,255,.15)'; ctx.strokeStyle = c; ctx.lineWidth = 1.5 / z; ctx.beginPath(); var r = n.r; ctx.rect(n.x - r, n.y - r, r * 2, r * 2); ctx.fill(); ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 7); ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = n.id === sel || n === hover ? 18 : 6; ctx.fill(); ctx.shadowBlur = 0; }
        if (n.id === 'agnes') { ctx.strokeStyle = '#5ee6ff'; ctx.lineWidth = 2 / z; ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 6 + Math.sin(Date.now() / 400) * 2, 0, 7); ctx.stroke(); }
        ctx.fillStyle = n.kind === 'org' ? '#9fe9ff' : '#e9f0f8'; ctx.font = (n.id === 'agnes' ? 'bold 13px' : '11px') + ' JetBrains Mono, monospace'; ctx.textAlign = 'center';
        var lab = n.label.length > 26 ? n.label.slice(0, 25) + '…' : n.label; ctx.fillText(lab, n.x, n.y + n.r + 13);
        ctx.globalAlpha = 1;
      });
      ctx.restore();
    }
    function loop() { tick(); draw(); requestAnimationFrame(loop); }
    function pt(e) { var r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left - W / 2 - ox) / z, y: (e.clientY - r.top - H / 2 - oy) / z}; }
    function hit(p) { for (var i = ns.length - 1; i >= 0; i--) { var n = ns[i], dx = n.x - p.x, dy = n.y - p.y; if (dx * dx + dy * dy < (n.r + 6) * (n.r + 6)) return n; } return null; }
    var moved = 0;
    cv.addEventListener('pointerdown', function (e) { var p = pt(e), n = hit(p); moved = 0; cv.setPointerCapture(e.pointerId); if (n) { drag = n; alpha = .6; } else pan = {x: e.clientX - ox, y: e.clientY - oy}; });
    cv.addEventListener('pointermove', function (e) { var p = pt(e); moved++; if (drag) { drag.x = p.x; drag.y = p.y; drag.vx = drag.vy = 0; } else if (pan) { ox = e.clientX - pan.x; oy = e.clientY - pan.y; } else { hover = hit(p); cv.style.cursor = hover ? 'pointer' : 'grab'; } });
    cv.addEventListener('pointerup', function () { if (drag && moved < 4) showInfo(drag.id); drag = null; pan = null; });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); z = Math.max(.35, Math.min(3, z * (e.deltaY < 0 ? 1.1 : .9))); }, {passive: false});
    size(); addEventListener('resize', size);
    z = Math.min(.85, W / 900);
    for (var i = 0; i < 300; i++) tick();
    if (still) { draw(); setInterval(draw, 500); } else loop();
    return st;
  })();
  showInfo('agnes'); net.sel = null;

  /* ---------- descendants tree ---------- */
  (function () {
    function node(g, name, info, tagTxt) { return '<span class="node g-' + g + '"><b>' + esc(name) + '</b><span>' + esc(info) + '</span>' + (tagTxt ? '<em>' + esc(tagTxt) + '</em>' : '') + '</span>'; }
    var h = '<ul><li>' + node('verified', 'Agnes McGarth Brown', 'b. 18 Dec 1885, Edston · d. 20 May 1927, Burntisland', 'subject') +
      '<ul>' +
      '<li>' + node('verified', 'Laurence Brown Douglas', 'b. 14 Jun 1907, Edinburgh · d. 9 Mar 1961, Providence · father not recorded', 'son, raised by the Douglases') +
        '<ul><li>' + node('verified', 'm. Constance Eugenie Darcy (1912–1994)', '9 Oct 1939, Birmingham, Alabama', '') +
          '<ul><li>' + node('verified', 'Eugenie, Constance and Norma Douglas', 'three daughters; Eugenie the eldest, Norma the youngest', 'granddaughters') +
            '<ul><li>' + node('verified', 'Doug Garceau', 'Laurence’s grandson, son of Constance Anderson Douglas; author of the book', 'Agnes’s great-grandson') + '</li></ul></li></ul></li></ul></li>' +
      '<li>' + node('verified', 'm. Thomas McKay McKenzie', '28 Aug 1911, Edinburgh · b. about 1890 · son of John Alexander McKenzie, coastguardsman', 'husband') +
        '<ul>' +
        '<li>' + node('verified', 'Mary Christina McKenzie', 'b. 6 May 1912, 9 Stewart Terrace · d. 13 Jul 1974, Kirkcaldy (reported)', 'daughter') +
          '<ul><li>' + node('open', 'Husband and children', 'married name unknown: the next search', 'to find') + '</li></ul></li>' +
        '<li>' + node('verified', 'Jean Henderson McKenzie', 'b. 14 Aug 1914, Edinburgh · Edinburgh rolls 1938–66 · Burntisland 2003–08 · d. 2007, Kirkcaldy (reported)', 'daughter') +
          '<ul><li>' + node('lead', 'm. Dennis Patrick Carabine', '2 Jul 1937, St Mark’s Unitarian Church, Edinburgh', 'son-in-law') +
            '<ul><li>' + node('open', 'Carabine children', 'none yet traced', 'to find') + '</li></ul></li></ul></li>' +
        '<li>' + node('inferred', 'Thomas McKenzie', 'b. about Nov 1916, Edinburgh · later life not traced', 'son') + '<ul><li>' + node('open', 'Family', 'not yet traced', 'to find') + '</li></ul></li>' +
        '<li>' + node('inferred', 'Donald McKenzie', 'b. about May 1920, Kinghorn · later life not traced', 'son') + '<ul><li>' + node('open', 'Family', 'not yet traced', 'to find') + '</li></ul></li>' +
        '</ul></li>' +
      '</ul></li></ul>' +
      '<div class="legend" style="margin-top:1rem"><span class="g-verified"><i></i>Record</span><span class="g-inferred"><i></i>Inferred</span><span class="g-lead"><i></i>Lead</span><span class="g-open"><i></i>To find</span></div>';
    $('#tree').innerHTML = h;
  })();

  /* ---------- research queue ---------- */
  $('#qgrid').innerHTML = A.queue.map(function (q) {
    var c = q.p === 1 ? 'var(--red)' : q.p === 2 ? 'var(--amber)' : 'var(--cyan)';
    return '<article class="panel qi"><span class="p" style="--c:' + c + '">P' + q.p + '</span><h3>' + esc(q.q) + '</h3><p>' + esc(q.how) + '</p><div class="cl">' + esc(q.closes) + '</div></article>';
  }).join('');

  /* ---------- drawer ---------- */
  function openDrawer(kind, html) {
    $('#drK').textContent = kind; $('#drB').innerHTML = html;
    $('#drawer').classList.add('on'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('on'); $('#drX').focus();
  }
  function closeDrawer() { $('#drawer').classList.remove('on'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#scrim').classList.remove('on'); }
  $('#drX').onclick = closeDrawer; $('#scrim').onclick = closeDrawer;

  /* ---------- data center ---------- */
  var REC = [], AGRX = /agnes|mckenzie|carabine|gean|balcarres|kinghorn|bonnyrigg|asylum|stewart terrace|lime tree|edston|henderson|archibald|shieldhill|lawrence brown|forrest road|maternity/i;
  var DSC = {'Subject file': 'var(--cyan)', 'Cold Case exhibit': 'var(--green)', 'Source register': 'var(--amber)', 'People file': 'var(--violet)', 'Organization': 'var(--pink)'};
  function add(r) { r.text = (r.title + ' ' + r.sub + ' ' + r.body + ' ' + (r.date || '')).toLowerCase(); r.ag = AGRX.test(r.title + ' ' + r.sub + ' ' + r.body); REC.push(r); }
  A.events.forEach(function (e) { add({ds: 'Subject file', date: e.when, y: e.y, title: e.t, sub: e.src, body: e.x, href: '#ev-' + e.i, ev: e.i}); });
  A.orgs.forEach(function (o) { add({ds: 'Organization', date: o.y, y: yearOf(o.y), title: o.n, sub: o.role, body: o.ask, org: o.id}); });
  function loadJSON(u) { return fetch(u).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); }
  Promise.all([loadJSON(CC + 'items.json'), loadJSON(CC + 'register.json'), loadJSON('/the-names-he-carried/people.json')]).then(function (res) {
    (res[0] || []).forEach(function (it) {
      var href = it.html_path ? '/' + it.html_path.replace(/^\//, '') : CC + it.slug + '.html';
      var img = (it.images || [])[0]; img = img ? (typeof img === 'string' ? CC + 'img/' + img : (img.path || img.src || '')) : '';
      add({ds: 'Cold Case exhibit', date: it.date, y: yearOf(it.sort_date || it.date), title: 'Item ' + it.item + ' · ' + it.title, sub: it.source || '', body: (it.transcription_extent || '') + ' ' + (it.information || ''), href: href, img: img});
    });
    (res[1] || []).forEach(function (it) { add({ds: 'Source register', date: it.date, y: yearOf(it.sort_date || it.date), title: it.title, sub: (it.kind || '') + ' · ' + (it.topic || '') + ' · ' + (it.source || ''), body: it.shows || '', href: it.url}); });
    (res[2] || []).forEach(function (p) { add({ds: 'People file', date: p.dates, y: yearOf(p.dates), title: p.name, sub: (p.role || '') + ' · ' + (p.group || ''), body: (p.story || []).join(' '), person: p}); });
    Array.from(new Set(REC.map(function (r) { return r.ds; }))).forEach(function (d) { $('#dset').insertAdjacentHTML('beforeend', '<option>' + d + '</option>'); });
    var decs = Array.from(new Set(REC.map(function (r) { return r.y ? Math.floor(r.y / 10) * 10 : null; }).filter(Boolean))).sort();
    decs.forEach(function (d) { $('#ddec').insertAdjacentHTML('beforeend', '<option value="' + d + '">' + d + 's</option>'); });
    $('#statRec').textContent = REC.length;
    search();
  });
  var lastRes = [];
  function hl(s, terms) {
    s = esc(s); terms.forEach(function (t) { if (t.length > 1) s = s.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); }); return s;
  }
  function snippet(r, terms) {
    var b = r.body || r.sub || ''; if (!terms.length) return b.slice(0, 180);
    var i = b.toLowerCase().indexOf(terms[0]); if (i < 0) return (r.sub || b).slice(0, 180);
    return (i > 60 ? '…' : '') + b.slice(Math.max(0, i - 60), i + 140) + '…';
  }
  function search() {
    var q = $('#dq').value.trim().toLowerCase(), terms = q.split(/\s+/).filter(Boolean), ds = $('#dset').value, dec = $('#ddec').value, ag = $('#dlink').value, t0 = performance.now();
    var out = REC.filter(function (r) {
      if (ds && r.ds !== ds) return false; if (dec && !(r.y && Math.floor(r.y / 10) * 10 === +dec)) return false; if (ag && !r.ag) return false;
      return terms.every(function (t) { return r.text.indexOf(t) >= 0; });
    }).map(function (r) {
      var s = 0; terms.forEach(function (t) { if (r.title.toLowerCase().indexOf(t) >= 0) s += 5; s += Math.min(5, r.text.split(t).length - 1); });
      if (r.ag) s += 2; if (r.ds === 'Subject file') s += 1; return {r: r, s: s};
    }).sort(function (a, b) { return terms.length ? b.s - a.s : ((a.r.y || 9999) - (b.r.y || 9999)); });
    lastRes = out.map(function (o) { return o.r; });
    var ms = (performance.now() - t0).toFixed(1), shown = out.slice(0, 150);
    $('#dstat').innerHTML = '<span><b>' + out.length + '</b> matches</span><span>' + REC.length + ' records indexed</span><span><b>' + out.filter(function (o) { return o.r.ag; }).length + '</b> Agnes-linked</span><span>' + ms + ' ms</span>' + (out.length > 150 ? '<span>showing first 150</span>' : '');
    $('#dres').innerHTML = shown.map(function (o, i) {
      var r = o.r;
      return '<button type="button" class="ri' + (r.ag ? ' ag' : '') + '" data-i="' + i + '"><span class="dt">' + esc(r.date || '—') + '</span><span><span class="ti">' + hl(r.title, terms) + '</span><div class="sn">' + hl(snippet(r, terms), terms) + '</div></span><span class="ds" style="--c:' + DSC[r.ds] + '">' + r.ds + '</span></button>';
    }).join('') || '<p class="tlempty">No records match. Try fewer words.</p>';
  }
  var deb; $('#dq').addEventListener('input', function () { clearTimeout(deb); deb = setTimeout(search, 80); });
  ['#dset', '#ddec', '#dlink'].forEach(function (s) { $(s).addEventListener('change', search); });
  function openRecord(r) {
    if (r.ev != null) { jumpTo(r.ev); return; }
    if (r.org) { showInfo('o:' + r.org); $('#network').scrollIntoView({behavior: still ? 'auto' : 'smooth'}); return; }
    var h = '<div class="r mono" style="font-size:.7rem;color:var(--cyan);letter-spacing:.14em;text-transform:uppercase">' + esc(r.ds) + ' · ' + esc(r.date || '') + '</div><h3>' + esc(r.title) + '</h3>';
    if (r.img) h += '<img src="' + esc(r.img) + '" alt="Record image" loading="lazy">';
    if (r.person) h += (r.person.story || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    else if (r.body.trim()) h += '<p>' + esc(r.body) + '</p>';
    h += '<div class="kv">' + esc(r.sub) + '</div>';
    if (r.href) h += '<p><a class="btn" href="' + esc(r.href) + '"' + (/^https?:/.test(r.href) ? ' target="_blank" rel="noopener"' : '') + '>Open full record ↗</a></p>';
    openDrawer('Data center record', h);
  }
  $('#dres').addEventListener('click', function (e) { var b = e.target.closest('.ri'); if (b) openRecord(lastRes[+b.dataset.i]); });
  $('#dcsv').onclick = function () {
    var rows = [['dataset', 'date', 'title', 'source', 'link']].concat(lastRes.map(function (r) { return [r.ds, r.date || '', r.title, r.sub, r.href ? (r.href.charAt(0) === '#' ? location.origin + location.pathname + r.href : new URL(r.href, location.href).href) : '']; }));
    var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'})); a.download = 'agnes-brown-records.csv'; a.click();
  };

  /* ---------- command palette ---------- */
  var pal = $('#pal'), palQ = $('#palQ'), palL = $('#palL'), palItems = [], palSel = 0;
  function palBuild() {
    var q = palQ.value.trim().toLowerCase(), items = [];
    var sec = [['coverage', 'Life coverage'], ['timeline', 'Dual-track timeline'], ['map-s', 'Address tracker and map'], ['father', 'Who was the father?'], ['network', 'Network and organizations'], ['family', 'Descendants'], ['data', 'Data center'], ['queue', 'Records that would close the gaps']];
    sec.forEach(function (s) { items.push({k: 'Section', t: s[1], go: function () { $('#' + s[0]).scrollIntoView({behavior: still ? 'auto' : 'smooth'}); }}); });
    A.people.forEach(function (p) { items.push({k: 'Person', t: p.n + ' · ' + p.r, go: function () { showInfo(p.id); $('#network').scrollIntoView({behavior: still ? 'auto' : 'smooth'}); }}); });
    A.orgs.forEach(function (o) { items.push({k: 'Org', t: o.n, go: function () { showInfo('o:' + o.id); $('#network').scrollIntoView({behavior: still ? 'auto' : 'smooth'}); }}); });
    Object.keys(A.places).forEach(function (k) { var e = A.events.filter(function (x) { return x.place === k; })[0]; if (e) items.push({k: 'Place', t: A.places[k].name, go: function () { focusMap(e); }}); });
    REC.forEach(function (r) { items.push({k: r.ds === 'Subject file' ? 'Event' : r.ds === 'Cold Case exhibit' ? 'Exhibit' : r.ds === 'Source register' ? 'Source' : r.ds === 'People file' ? 'Person' : 'Org', t: (r.date ? r.date + ' · ' : '') + r.title, s: r.text, go: function () { openRecord(r); }}); });
    var terms = q.split(/\s+/).filter(Boolean);
    palItems = (terms.length ? items.filter(function (it) { var s = (it.t + ' ' + (it.s || '')).toLowerCase(); return terms.every(function (t) { return s.indexOf(t) >= 0; }); }) : items.slice(0, 8 + A.people.length)).slice(0, 40);
    palSel = 0; palDraw();
  }
  function palDraw() { palL.innerHTML = palItems.map(function (it, i) { return '<li role="option" data-i="' + i + '"' + (i === palSel ? ' class="on" aria-selected="true"' : '') + '><small>' + esc(it.k) + '</small><span>' + esc(it.t) + '</span></li>'; }).join('') || '<li><span style="color:var(--dim)">No matches</span></li>'; var on = palL.querySelector('.on'); if (on) on.scrollIntoView({block: 'nearest'}); }
  function palOpen() { pal.classList.add('on'); palQ.value = ''; palBuild(); palQ.focus(); }
  function palClose() { pal.classList.remove('on'); }
  function palGo(i) { var it = palItems[i]; palClose(); if (it) it.go(); }
  $('#palBtn').onclick = palOpen;
  palQ.addEventListener('input', palBuild);
  palQ.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { palSel = Math.min(palItems.length - 1, palSel + 1); palDraw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { palSel = Math.max(0, palSel - 1); palDraw(); e.preventDefault(); }
    else if (e.key === 'Enter') { palGo(palSel); e.preventDefault(); }
  });
  palL.addEventListener('click', function (e) { var li = e.target.closest('li[data-i]'); if (li) palGo(+li.dataset.i); });
  pal.addEventListener('click', function (e) { if (e.target === pal) palClose(); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.classList.contains('on') ? palClose() : palOpen(); }
    else if (e.key === 'Escape') { palClose(); closeDrawer(); }
    else if (e.key === '/' && !/input|select|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); $('#data').scrollIntoView({behavior: still ? 'auto' : 'smooth'}); $('#dq').focus({preventScroll: true}); }
  });
})();
