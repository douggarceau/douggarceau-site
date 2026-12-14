/* Visitor accounts for all sites. Shows a small "Sign in" link only when the account service answers.
   Place the link with an empty <span data-account-link></span>; otherwise it goes at the end of the page footer.
   Pages stay open to everyone unless the script tag carries data-require-account. */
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
    '.acct-err{color:#ffb4a8;font-size:13px;min-height:1em;margin-top:8px}.acct-hp{position:absolute;left:-9999px}';
  var dlg, mode = 'login', link;
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    dlg = document.createElement('dialog'); dlg.className = 'acct-box';
    dlg.innerHTML = '<button type="button" class="acct-x" aria-label="Close">&times;</button><h2></h2><form>' +
      '<label for="acct-email">Email</label><input id="acct-email" type="email" autocomplete="email" required>' +
      '<label for="acct-pw">Password</label><input id="acct-pw" type="password" minlength="8" required>' +
      '<input class="acct-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="acct-err" role="alert"></div><button class="acct-go" type="submit"></button></form><button type="button" class="acct-alt"></button>';
    document.body.appendChild(dlg);
    dlg.querySelector('.acct-x').onclick = function () { if (!REQUIRE || store.token) dlg.close(); };
    dlg.addEventListener('cancel', function (e) { if (REQUIRE && !store.token) e.preventDefault(); });
    dlg.querySelector('.acct-alt').onclick = function () { setMode(mode === 'login' ? 'register' : 'login'); };
    dlg.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var err = dlg.querySelector('.acct-err'), go = dlg.querySelector('.acct-go'); err.textContent = ''; go.disabled = true;
      call(mode === 'login' ? '/login' : '/register', { email: dlg.querySelector('#acct-email').value, password: dlg.querySelector('#acct-pw').value, website: dlg.querySelector('.acct-hp').value })
        .then(function (d) { save({ token: d.token, email: d.user.email }); dlg.close(); show(); })
        .catch(function (x) { err.textContent = x.message; }).then(function () { go.disabled = false; });
    };
  }
  function setMode(m) {
    mode = m;
    dlg.querySelector('h2').textContent = m === 'login' ? 'Sign in' : 'Create an account';
    dlg.querySelector('.acct-go').textContent = m === 'login' ? 'Sign in' : 'Create account';
    dlg.querySelector('.acct-alt').textContent = m === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in';
    dlg.querySelector('#acct-pw').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  }
  function open(m) { setMode(m); dlg.showModal(); dlg.querySelector('#acct-email').focus(); }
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
    fetch(API + '/health').then(function (r) { if (!r.ok) throw 0; }).then(function () {
      build();
      (store.token ? call('/me').then(function (d) { if (!d.user) save(null); }).catch(function () {}) : Promise.resolve()).then(function () {
        show(); if (REQUIRE && !store.token) open('register');
      });
    }).catch(function () {}); // service not live yet: show nothing
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
