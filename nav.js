/* Site-wide "Home" and "DougGarceau.com" links at the top of every page (owner's rule, Dec 8, 2026). */
(function(){
  if (window.__dgNav) return; window.__dgNav = 1;
  var p = location.pathname, seg = p.split('/').filter(Boolean)[0] || '';
  var secHome = seg && !/\.html?$/.test(seg) ? '/' + seg + '/' : '/';
  var atSecHome = p === secHome || p === secHome + 'index.html';
  var css = '#dgNav{display:flex;gap:8px;align-items:center;padding:6px 12px;background:#0a1428;border-bottom:1px solid rgba(243,233,210,.25);font:700 12px/1.2 "Libre Franklin",system-ui,-apple-system,sans-serif;position:relative;z-index:2147483000}' +
    '#dgNav.fx{position:fixed;top:8px;left:8px;border:1px solid rgba(243,233,210,.35);border-radius:999px;padding:4px 6px}' +
    '#dgNav a{display:inline-block;padding:4px 12px;border:1px solid rgba(243,233,210,.75);border-radius:999px;color:#F3E9D2;text-decoration:none;letter-spacing:.04em;white-space:nowrap}' +
    '#dgNav a:hover{background:#F3E9D2;color:#0a1428}@media print{#dgNav{display:none}}';
  function run(){
    if (document.getElementById('dgNav')) return;
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    var n = document.createElement('nav'); n.id = 'dgNav'; n.setAttribute('aria-label', 'Site');
    var h = '';
    if (secHome !== '/' && !atSecHome) h += '<a href="' + secHome + '">← Home</a>';
    h += '<a href="https://douggarceau.com/">DougGarceau.com</a>';
    n.innerHTML = h;
    var b = document.body, cs = getComputedStyle(b), hs = getComputedStyle(document.documentElement);
    if (cs.overflow === 'hidden' || hs.overflow === 'hidden' || cs.position === 'fixed') n.className = 'fx';
    var projectBar=document.querySelector('nav.site a.home[href="/"]');
    if (projectBar && seg==='case-studies') {
      var site=projectBar.closest('nav'), first=site.querySelector('span');
      if(first && site.querySelector('a[href$="index.html#cases"]') && first.contains(projectBar)) first.replaceChildren(projectBar);
      site.querySelectorAll('a').forEach(function(a){a.style.whiteSpace='nowrap'});
      site.querySelectorAll('span').forEach(function(x){x.style.display='flex';x.style.flexWrap='wrap';x.style.gap='8px 14px'});
      site.style.flexWrap='wrap';
      return;
    }
    if(seg==='davinci' && document.querySelector('.top a[href="/"]'))return;
    if(seg==='ai-sentry'&&!atSecHome){
      var homeLink=n.querySelector('a');if(homeLink){homeLink.href='https://douggarceau.github.io/ai-sentry/';homeLink.textContent='AI Sentry';}
    }
    b.insertBefore(n,b.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* Project controls are only loaded for the four AI Divide pages. */
(function () {
  var base = '/theory/species-split-2127/';
  var routes = ['', 'timeline/', 'research/', 'book/'];
  var route = location.pathname.slice(base.length).replace(/index\.html$/, '');
  if (!location.pathname.startsWith(base) || routes.indexOf(route) < 0) return;
  var script = document.createElement('script');
  script.src = base + 'project-tools.js';
  document.head.appendChild(script);
})();

/* Small support lines on the research pages (never inside a book); the file decides which pages. */
(function () {
  if (!/^\/(the-names-he-carried|constance|agnes-brown|david-and-mary-robb|jane-robb-henderson|davinci|blizzard1978)\//.test(location.pathname)) return;
  var s = document.createElement('script'); s.src = '/research-support.js?v=5'; s.defer = true; document.head.appendChild(s);
})();

(function(){if(!location.pathname.startsWith('/the-names-he-carried/research/nans-data/'))return;
 var sheet=document.createElement('link');
 sheet.rel='stylesheet';sheet.href='/reading.css?v=1';document.head.appendChild(sheet);
})();
