/* Agnes Brown section navigation. Reads /agnes-brown/pages.json and fills
   <nav data-agnes-nav> with: All pages · previous · next · jump list.
   The static link to /agnes-brown/ inside the nav works without JavaScript. */
(function () {
  var nav = document.querySelector('[data-agnes-nav]');
  if (!nav) return;
  var css = document.createElement('style');
  css.textContent =
    '.agnes-nav{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1.2rem;font:600 .86rem/1.3 Inter,system-ui,sans-serif;border-bottom:1px solid #aaa;padding:1rem 0 .8rem;margin:0 0 .5rem}' +
    '.agnes-nav a{color:#000;text-decoration:underline;text-underline-offset:.15em}' +
    '.agnes-nav .an-pn{display:flex;gap:1.2rem;flex:1 1 auto}' +
    '.agnes-nav select{font:inherit;font-weight:500;max-width:100%;padding:.25rem .3rem;border:1px solid #000;background:#fff;color:#000}' +
    '@media print{.agnes-nav{display:none}}';
  document.head.appendChild(css);
  nav.classList.add('agnes-nav');
  function norm(p) { return p.replace(/index\.html$/, '').replace(/\/?$/, '/'); }
  var here = norm(location.pathname);
  fetch('/agnes-brown/pages.json').then(function (r) { return r.json(); }).then(function (data) {
    var pages = data.pages || [];
    var i = -1;
    pages.forEach(function (p, n) { if (norm(p.url) === here) i = n; });
    var pn = document.createElement('span');
    pn.className = 'an-pn';
    function link(p, label) { var a = document.createElement('a'); a.href = p.url; a.textContent = label + p.title; return a; }
    if (i > 0) pn.appendChild(link(pages[i - 1], '← '));
    if (i >= 0 && i < pages.length - 1) pn.appendChild(link(pages[i + 1], '→ '));
    nav.appendChild(pn);
    var sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Go to an Agnes Brown page');
    var o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'Go to page (' + pages.length + ')…'; sel.appendChild(o0);
    var groups = {};
    pages.forEach(function (p, n) {
      var g = groups[p.group];
      if (!g) { g = groups[p.group] = document.createElement('optgroup'); g.label = p.group || 'Pages'; sel.appendChild(g); }
      var o = document.createElement('option'); o.value = p.url; o.textContent = p.title; if (n === i) o.selected = true; g.appendChild(o);
    });
    sel.addEventListener('change', function () { if (sel.value) location.href = sel.value; });
    nav.appendChild(sel);
  }).catch(function () {});
})();
