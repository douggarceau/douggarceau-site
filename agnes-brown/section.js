/* Agnes Brown section navigation, built from /agnes-brown/pages.json.
   Top: section title and one dropdown menu per group. Bottom: previous / next.
   The static "All Agnes Brown pages" link inside the nav works without JavaScript. */
(function () {
  var nav = document.querySelector('[data-agnes-nav]');
  if (!nav) return;
  var css = document.createElement('style');
  css.textContent =
    '.agnes-nav{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem 1.4rem;font:600 15px/1.4 "Libre Franklin",system-ui,sans-serif;letter-spacing:.03em;border-bottom:2px solid rgba(212,236,245,.22);padding:.9rem 0 .7rem;margin:0 0 .5rem;position:relative;z-index:5}' +
    '.agnes-nav a,.agnes-nav summary{color:#D2D6DB}.agnes-nav a:hover,.agnes-nav summary:hover{color:#fff}' +
    '.agnes-nav .an-home{font-weight:800;color:#F4F6F9;margin-right:.6rem}' +
    '.agnes-nav details{position:relative}' +
    '.agnes-nav summary{cursor:pointer;list-style:none;text-decoration:underline;text-underline-offset:.15em}' +
    '.agnes-nav summary::-webkit-details-marker{display:none}' +
    '.agnes-nav summary::after{content:" \\25BE"}' +
    '.agnes-nav details[open] summary{font-weight:bold}' +
    '.agnes-nav ul{position:absolute;left:0;top:1.7rem;margin:0;padding:.3rem 0;list-style:none;background:#0F1F36;border:1px solid rgba(212,236,245,.22);border-radius:10px;min-width:16rem;max-width:80vw;box-shadow:0 18px 40px -12px rgba(0,0,0,.8)}' +
    '.agnes-nav li a{display:block;padding:.35rem .8rem;text-decoration:none}' +
    '.agnes-nav li a:hover,.agnes-nav li a:focus{background:#13294A;color:#fff}' +
    '.agnes-nav li a[aria-current]{font-weight:800;color:#F3E9D2}' +
    '.agnes-pn{display:flex;justify-content:space-between;gap:1rem;border-top:2px solid rgba(212,236,245,.22);margin:2.5rem 0 0;padding:.8rem 0;font-size:.95rem}' +
    '.agnes-pn a{color:#F3E9D2}' +
    '@media print{.agnes-nav,.agnes-pn{display:none}}';
  document.head.appendChild(css);
  nav.classList.add('agnes-nav');
  var home = nav.querySelector('a');
  if (home) { home.className = 'an-home'; home.textContent = 'Agnes McGarth Brown (1885–1927): all pages'; }
  function norm(p) { return p.replace(/index\.html$/, '').replace(/\/?$/, '/'); }
  var here = norm(location.pathname);
  fetch('/agnes-brown/pages.json').then(function (r) { return r.json(); }).then(function (data) {
    var pages = data.pages || [], i = -1, groups = {}, order = [];
    pages.forEach(function (p, n) {
      if (norm(p.url) === here) i = n;
      var g = p.group || 'Pages';
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push(p);
    });
    var menus = [];
    order.forEach(function (g) {
      var d = document.createElement('details');
      var s = document.createElement('summary'); s.textContent = g; d.appendChild(s);
      var ul = document.createElement('ul');
      groups[g].forEach(function (p) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = p.url; a.textContent = p.title;
        if (norm(p.url) === here) a.setAttribute('aria-current', 'page');
        li.appendChild(a); ul.appendChild(li);
      });
      d.appendChild(ul); nav.appendChild(d); menus.push(d);
      d.addEventListener('toggle', function () { if (d.open) menus.forEach(function (m) { if (m !== d) m.open = false; }); });
    });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) menus.forEach(function (m) { m.open = false; }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menus.forEach(function (m) { m.open = false; }); });
    if (i >= 0) {
      var pn = document.createElement('nav'); pn.className = 'agnes-pn'; pn.setAttribute('aria-label', 'Previous and next page');
      var prev = document.createElement('span'), next = document.createElement('span');
      if (i > 0) prev.innerHTML = 'Previous: <a href="' + pages[i - 1].url + '"></a>', prev.querySelector('a').textContent = pages[i - 1].title;
      if (i < pages.length - 1) next.innerHTML = 'Next: <a href="' + pages[i + 1].url + '"></a>', next.querySelector('a').textContent = pages[i + 1].title;
      pn.appendChild(prev); pn.appendChild(next);
      var main = document.querySelector('main'); (main || document.body).appendChild(pn);
    }
  }).catch(function () {});
})();

/* Small support line at the bottom of the page (shared with the other research pages). */
(function () { var s = document.createElement('script'); s.src = '/research-support.js?v=1'; s.defer = true; document.head.appendChild(s); })();
