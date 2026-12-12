/* Agnes Brown section navigation, built from /agnes-brown/pages.json.
   Top: section title and one dropdown menu per group. Bottom: previous / next.
   The static "All Agnes Brown pages" link inside the nav works without JavaScript. */
(function () {
  var nav = document.querySelector('[data-agnes-nav]');
  if (!nav) return;
  var css = document.createElement('style');
  css.textContent =
    '.agnes-nav{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem 1.4rem;font:600 14px/1.4 "Libre Franklin",system-ui,sans-serif;border-bottom:1px solid rgba(212,236,245,.16);padding:.9rem 0 .7rem;margin:0 0 .5rem;position:relative;z-index:5}' +
    '.agnes-nav a{color:#F3E9D2}' +
    '.agnes-nav .an-home{font:900 18px/1.3 "Playfair Display",Georgia,serif;margin-right:.6rem;text-decoration:none;color:#F4F6F9}' +
    '.agnes-nav details{position:relative}' +
    '.agnes-nav summary{cursor:pointer;list-style:none;color:#D2D6DB;text-transform:uppercase;letter-spacing:.06em;font-size:13px}.agnes-nav summary:hover{color:#fff}' +
    '.agnes-nav summary::-webkit-details-marker{display:none}' +
    '.agnes-nav summary::after{content:" \\25BE"}' +
    '.agnes-nav details[open] summary{color:#fff;border-bottom:2px solid #B5123A}' +
    '.agnes-nav ul{position:absolute;left:0;top:1.7rem;margin:0;padding:.3rem 0;list-style:none;background:#13294A;border:1px solid rgba(212,236,245,.25);border-radius:10px;min-width:16rem;max-width:80vw;box-shadow:0 18px 40px -18px rgba(0,0,0,.8);font:16px/1.4 "PT Serif",Georgia,serif;letter-spacing:0;text-transform:none}' +
    '.agnes-nav li a{display:block;padding:.35rem .8rem;text-decoration:none}' +
    '.agnes-nav li a{color:#F4F6F9}.agnes-nav li a:hover,.agnes-nav li a:focus{background:#0F4C9A;color:#fff}' +
    '.agnes-nav li a[aria-current]{font-weight:bold;color:#F3E9D2}' +
    '.agnes-pn{display:flex;justify-content:space-between;gap:1rem;border-top:3px solid #B5123A;margin:2.5rem 0 0;padding:.8rem 0;font-size:.95rem}' +
    '.agnes-pn{font-family:"Libre Franklin",system-ui,sans-serif;color:#D2D6DB}.agnes-pn a{color:#F3E9D2}' +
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
