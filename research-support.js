/* Small support line at the bottom of the research pages (owner's request, Dec 14, 2026).
   "Click here" opens the same Stripe donate page used on his other sites.
   Not shown on the Laurence book's home page (/the-names-he-carried/), which changes only with his express permission. */
(function(){
  if (window.__dgSupport) return; window.__dgSupport = 1;
  var p = location.pathname;
  if (p === '/the-names-he-carried/' || p === '/the-names-he-carried/index.html' || p === '/the-names-he-carried') return;
  var fam = /^\/(the-names-he-carried|constance|agnes-brown|david-and-mary-robb|jane-robb-henderson)\//.test(p);
  var other = /^\/(davinci|blizzard1978)\//.test(p);
  if (!fam && !other) return;
  var PAY = 'https://donate.stripe.com/eVq28s4nr6fn32K0i42cg00';
  var css = '#dgSupport{max-width:760px;margin:28px auto 22px;padding:0 16px;text-align:center;font:500 13px/1.5 "Libre Franklin",system-ui,-apple-system,sans-serif;letter-spacing:.02em;color:inherit;opacity:.85;clear:both}' +
    '#dgSupport a{color:inherit;text-decoration:underline;text-underline-offset:2px;font-weight:700}#dgSupport a:hover{opacity:1}' +
    '#dgSupport.fx{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);margin:0;padding:4px 12px;max-width:calc(100% - 24px);background:#0a1428;color:#F3E9D2;border:1px solid rgba(243,233,210,.35);border-radius:999px;opacity:.92;z-index:2147482000;font-size:12px;white-space:nowrap}' +
    '@media print{#dgSupport{display:none}}';
  function run(){
    if (document.getElementById('dgSupport')) return;
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    var n = document.createElement('p'); n.id = 'dgSupport';
    n.innerHTML = (fam ? 'Help the research continue for all of the families. ' : 'Help the research continue. ') +
      '<a href="' + PAY + '" target="_blank" rel="noopener">Click here</a>';
    var b = document.body, cs = getComputedStyle(b), hs = getComputedStyle(document.documentElement);
    if (cs.overflow === 'hidden' || cs.overflowY === 'hidden' || hs.overflow === 'hidden' || hs.overflowY === 'hidden') n.className = 'fx';
    b.appendChild(n);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
