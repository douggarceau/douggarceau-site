/* Small support lines on the research pages: a line at the bottom, and on the family pages a line at the top too (owner's request, Dec 14, 2026).
   Links go through /help-the-research/, which opens the same Stripe page used on his other sites. It is a surprise: no "donate" wording in any link or label. */
(function(){
  if (window.__dgSupport) return; window.__dgSupport = 1;
  var p = location.pathname;
  /* Inside the Laurence book site: only a small "Contact the author" link at the top of each page (owner's request, Dec 14, 2026). */
  if (/^\/the-names-he-carried(\/|$)/.test(p)) {
    var addAuthor = function(){
      if (document.getElementById('dgAuthor')) return;
      var st = document.createElement('style');
      st.textContent = '#dgAuthor{margin:6px auto;padding:0 12px;max-width:1100px;text-align:center;font:500 12px/1.45 "Libre Franklin",system-ui,-apple-system,sans-serif;letter-spacing:.02em;color:inherit;opacity:.8}#dgAuthor a{color:inherit;text-decoration:underline;text-underline-offset:2px}#dgAuthor a:hover{opacity:1}' +
        '#dgAuthor.fx{position:fixed;top:8px;right:10px;margin:0;padding:4px 10px;background:#0a1428;color:#F3E9D2;border:1px solid rgba(243,233,210,.35);border-radius:999px;opacity:.92;z-index:2147482000}@media print{#dgAuthor{display:none}}';
      document.head.appendChild(st);
      var a = document.createElement('p'); a.id = 'dgAuthor';
      a.innerHTML = '<a href="mailto:publisher@islandnewsmedia.com?subject=The%20Names%20He%20Carried">Contact the author</a>';
      var b = document.body, cs = getComputedStyle(b), hs = getComputedStyle(document.documentElement);
      if (cs.overflow === 'hidden' || cs.overflowY === 'hidden' || hs.overflow === 'hidden' || hs.overflowY === 'hidden') { a.className = 'fx'; b.appendChild(a); return; }
      var nav = document.getElementById('dgNav');
      if (nav && nav.parentNode === b) b.insertBefore(a, nav.nextSibling); else b.insertBefore(a, b.firstChild);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addAuthor); else addAuthor();
    return;
  }
  /* No support lines inside a book: the Laurence book site, the Constance book reader, the Blizzard book. */
  if (/^\/the-names-he-carried(\/|$)/.test(p) || /^\/constance\/(index\.html)?$/.test(p) || /^\/blizzard1978\/book\//.test(p)) return;
  /* Family research pages carry no support lines (owner's order, Dec 14, 2026). */
  var fam = false;
  var other = /^\/(davinci|blizzard1978)\//.test(p);
  if (!fam && !other) return;
  var PAY = '/help-the-research/';
  var css = '#dgSupport{max-width:760px;margin:28px auto 22px;padding:0 16px;text-align:center;font:500 13px/1.5 "Libre Franklin",system-ui,-apple-system,sans-serif;letter-spacing:.02em;color:inherit;opacity:.85;clear:both}' +
    '#dgSupport a,#dgSupportTop a{color:inherit;text-decoration:underline;text-underline-offset:2px;font-weight:700}#dgSupport a:hover{opacity:1}' +
    '#dgSupport.fx{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);margin:0;padding:4px 12px;max-width:calc(100% - 24px);background:#0a1428;color:#F3E9D2;border:1px solid rgba(243,233,210,.35);border-radius:999px;opacity:.92;z-index:2147482000;font-size:12px;white-space:nowrap}' +
    '#dgSupportTop{margin:6px auto;padding:0 12px;max-width:1100px;text-align:center;font:500 12px/1.45 "Libre Franklin",system-ui,-apple-system,sans-serif;letter-spacing:.02em;color:inherit;opacity:.8}#dgSupportTop a{color:inherit;text-decoration:underline;text-underline-offset:2px}#dgSupportTop a:hover{opacity:1}' +
    '@media print{#dgSupport,#dgSupportTop{display:none}}';
  function run(){
    if (document.getElementById('dgSupport')) return;
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    var n = document.createElement('p'); n.id = 'dgSupport';
    n.innerHTML = (fam ? 'Help the research continue for all of the families. ' : 'Help the research continue. ') +
      '<a href="' + PAY + '" target="_blank" rel="noopener">Click here</a>';
    if (!document.getElementById('dgSupportTop')) {
      var t = document.createElement('p'); t.id = 'dgSupportTop';
      var contact = '<a href="mailto:publisher@islandnewsmedia.com?subject=Research">Contact the research</a>';
      t.innerHTML = fam ? 'Help yourself to your family members\u2019 documents, but also <a href="' + PAY + '" target="_blank" rel="noopener">help with the research expenses</a>. <span aria-hidden="true">\u00b7</span> ' + contact : contact;
      var nav = document.getElementById('dgNav'), b0 = document.body;
      if (nav && nav.parentNode === b0) b0.insertBefore(t, nav.nextSibling); else b0.insertBefore(t, b0.firstChild);
    }
    var b = document.body, cs = getComputedStyle(b), hs = getComputedStyle(document.documentElement);
    if (cs.overflow === 'hidden' || cs.overflowY === 'hidden' || hs.overflow === 'hidden' || hs.overflowY === 'hidden') n.className = 'fx';
    b.appendChild(n);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
