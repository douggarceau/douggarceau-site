/* Visitor accounts for all sites. Shows a small "Sign in" link only when the account service answers.
   Place the link with an empty <span data-account-link></span>; otherwise it goes at the end of the page footer.
   Reading stays open to everyone. Posting needs a sign-in: any form that sends something (method post, a text box,
   or data-needs-account) asks the visitor to sign in first, then sends. Search forms are left alone; data-no-account skips a form.
   Scripts can call SiteAccount.need(fn) before posting and send SiteAccount.header() with the request.
   Whole pages are locked only if the script tag carries data-require-account. */
(function () {
  var API = 'https://site-accounts.douggarceau.workers.dev';
  var me = document.currentScript, REQUIRE = me && me.hasAttribute('data-require-account');
  var KEY = 'site-account', store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  function save(s) { store = s || {}; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) {} }
  function call(path, body) {
    var h = { 'Content-Type': 'application/json' }; if (store.token) h.Authorization = 'Bearer ' + store.token;
    return fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Please try again.'); return d; }); });
  }
  var css = '.acct-link{font:inherit;font-size:12px;background:none;border:0;padding:0;color:inherit;opacity:.8;text-decoration:underline;cursor:pointer}' +
    '.acct-box{border:1px solid #2a4468;background:#0b1a2e;color:#f3ead7;padding:22px;max-width:320px;width:90%;font:inherit}.acct-box::backdrop{background:rgba(0,0,0,.6)}' +
    '.acct-box h2{font-size:18px;margin:0 0 12px}.acct-box label{display:block;font-size:13px;margin:10px 0 4px}' +
    '.acct-box input[type=email],.acct-box input[type=password]{width:100%;box-sizing:border-box;padding:8px;background:#fff;color:#111;border:1px solid #2a4468;font-size:15px}' +
    '.acct-box button{font:inherit;font-size:14px;cursor:pointer}.acct-go{margin-top:14px;width:100%;padding:9px;background:#1d3d6b;color:#f3ead7;border:1px solid #f3ead7}' +
    '.acct-alt,.acct-x{background:none;border:0;color:#f3ead7;text-decoration:underline;padding:0;margin-top:12px}.acct-x{float:right;margin:0;text-decoration:none;font-size:18px}' +
    '.acct-note{font-size:13px;margin:0 0 6px}.acct-err{color:#ffb4a8;font-size:13px;min-height:1em;margin-top:8px}.acct-hp{position:absolute;left:-9999px}';
  var dlg, mode = 'login', link, live = false, canReset = false, after = null, resetToken = '';
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    dlg = document.createElement('dialog'); dlg.className = 'acct-box';
    dlg.innerHTML = '<button type="button" class="acct-x" aria-label="Close">&times;</button><h2></h2><p class="acct-note"></p><form>' +
      '<label for="acct-email">Email</label><input id="acct-email" type="email" autocomplete="email" required>' +
      '<label for="acct-pw">Password</label><input id="acct-pw" type="password" minlength="8" required>' +
      '<input class="acct-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="acct-err" role="alert"></div><button class="acct-go" type="submit"></button></form><button type="button" class="acct-alt"></button><br><button type="button" class="acct-alt acct-fg">Forgot your password?</button>';
    document.body.appendChild(dlg);
    dlg.querySelector('.acct-x').onclick = function () { if (!REQUIRE || store.token) { after = null; dlg.close(); } };
    dlg.querySelector('.acct-fg').onclick = function () { setMode('forgot'); };
    dlg.addEventListener('cancel', function (e) { if (REQUIRE && !store.token) e.preventDefault(); });
    dlg.querySelector('.acct-alt').onclick = function () { setMode(mode === 'login' ? 'register' : 'login'); };
    dlg.addEventListener('close', function () { after = null; });
    dlg.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var err = dlg.querySelector('.acct-err'), go = dlg.querySelector('.acct-go'); err.textContent = ''; go.disabled = true;
      var em = dlg.querySelector('#acct-email').value, pw = dlg.querySelector('#acct-pw').value, hp = dlg.querySelector('.acct-hp').value;
      if (mode === 'forgot') {
        call('/forgot', { email: em, website: hp }).then(function (d) { dlg.querySelector('.acct-note').textContent = d.message || 'If that email has an account, a reset link is on its way.'; })
          .catch(function (x) { err.textContent = x.message; }).then(function () { go.disabled = false; });
        return;
      }
      var req = mode === 'reset' ? call('/reset', { token: resetToken, password: pw, website: hp }) : call(mode === 'login' ? '/login' : '/register', { email: em, password: pw, website: hp });
      req.then(function (d) { save({ token: d.token, email: d.user.email }); var fn = after; after = null; dlg.close(); show(); if (fn) fn(); })
        .catch(function (x) { err.textContent = x.message; }).then(function () { go.disabled = false; });
    };
  }
  function setMode(m) {
    mode = m;
    var q = function (s) { return dlg.querySelector(s); }, emailRow = m !== 'reset', pwRow = m !== 'forgot';
    q('h2').textContent = { login: 'Sign in', register: 'Create an account', forgot: 'Reset your password', reset: 'Choose a new password' }[m];
    q('.acct-go').textContent = { login: 'Sign in', register: 'Create account', forgot: 'Email me a reset link', reset: 'Save new password' }[m];
    q('.acct-alt').textContent = m === 'register' ? 'Already have an account? Sign in' : m === 'login' ? 'New here? Create an account' : 'Back to sign in';
    if (m === 'forgot' || m === 'reset') q('.acct-alt').onclick = function () { q('.acct-alt').onclick = function () { setMode(mode === 'login' ? 'register' : 'login'); }; setMode('login'); };
    q('.acct-fg').hidden = !(canReset && m === 'login');
    q('label[for=acct-email]').hidden = q('#acct-email').hidden = !emailRow; q('#acct-email').required = emailRow;
    q('label[for=acct-pw]').hidden = q('#acct-pw').hidden = !pwRow; q('#acct-pw').required = pwRow;
    q('label[for=acct-pw]').textContent = m === 'reset' ? 'New password' : 'Password';
    q('#acct-pw').autocomplete = m === 'login' ? 'current-password' : 'new-password';
    q('.acct-err').textContent = '';
    if (m !== 'login' || !after) q('.acct-note').textContent = m === 'forgot' ? 'Enter the email you signed up with.' : '';
  }
  function open(m, note) { setMode(m); dlg.querySelector('.acct-note').textContent = note || dlg.querySelector('.acct-note').textContent; if (!dlg.open) dlg.showModal(); var f = dlg.querySelector(m === 'reset' ? '#acct-pw' : '#acct-email'); f.focus(); }
  // Ask for a sign-in before an action. When the service is not running yet, the action goes ahead as before.
  function need(fn) { if (!live || store.token) return fn(); after = fn; open('login', 'Please sign in or create an account to post. Reading stays open to everyone.'); }
  window.SiteAccount = { need: need, header: function () { return store.token ? { Authorization: 'Bearer ' + store.token } : {}; }, user: function () { return store.token ? store.email : null; } };
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!live || store.token || !f || !f.tagName || f.closest('.acct-box') || f.hasAttribute('data-no-account')) return;
    var sends = f.hasAttribute('data-needs-account') || (f.method || '').toLowerCase() === 'post' || f.querySelector('textarea');
    if (!sends || f.getAttribute('role') === 'search') return;
    e.preventDefault(); e.stopImmediatePropagation();
    need(function () { if (f.requestSubmit) f.requestSubmit(); else f.submit(); });
  }, true);
  function show() {
    if (!link) {
      link = document.createElement('button'); link.type = 'button'; link.className = 'acct-link';
      var spot = document.querySelector('[data-account-link]'), foot = document.querySelector('footer');
      if (spot) spot.appendChild(link); else { var p = document.createElement('p'); p.style.cssText = 'text-align:center;margin:10px 0'; p.appendChild(link); (foot || document.body).appendChild(p); }
    }
    if (store.token) { link.textContent = 'Signed in as ' + store.email + ' · Sign out'; link.onclick = function () { call('/logout', {}).catch(function () {}); save(null); show(); if (REQUIRE) open('login'); }; }
    else { link.textContent = 'Sign in'; link.onclick = function () { open('login'); }; }
  }
  function start() {
    fetch(API + '/health').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (h) {
      live = true; canReset = !!h.reset; build();
      var m = /[?&]account-reset=([0-9a-f]{64})/.exec(location.search);
      if (m) { resetToken = m[1]; history.replaceState(null, '', location.pathname + location.search.replace(/[?&]account-reset=[0-9a-f]{64}/, '').replace(/^&/, '?') + location.hash); }
      (store.token ? call('/me').then(function (d) { if (!d.user) save(null); }).catch(function () {}) : Promise.resolve()).then(function () {
        show();
        if (resetToken) open('reset'); else if (REQUIRE && !store.token) open('register');
      });
    }).catch(function () {}); // service not live yet: show nothing
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
