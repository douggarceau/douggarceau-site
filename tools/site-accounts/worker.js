// Shared visitor accounts for all of the publisher's sites.
// One account (email and password) signs in on every site.
// Passwords are kept only as salted PBKDF2-SHA256 hashes. Sessions are random tokens kept as SHA-256 hashes.
// Sites are on different domains, so each site keeps its own sign-in token in the browser (no third-party cookies).
const HOSTS = ['douggarceau.com','jamestownislandnews.com','rhodeislandhurricane.com','thebostonrambler.com','newyorkcityscream.com','seattlesinner.com','theguitardougreport.com','amadeusschoolofdrums.com','islandnewsmedia.com'];
const ORIGINS = HOSTS.flatMap(h => ['https://' + h, 'https://www.' + h]);
const ITER = 100000; // highest PBKDF2 count Workers allows
const SESSION_DAYS = 90;
const RESET_MINUTES = 60;
const MAIL_FROM_DEFAULT = 'Island News Media <accounts@islandnewsmedia.com>';

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Vary': 'Origin' };
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    const url = new URL(req.url);
    let res;
    if (url.pathname === '/health') res = Response.json({ ok: true, reset: !!env.RESEND_API_KEY });
    else {
      const o = req.headers.get('Origin') || '';
      if (req.method === 'POST' && !ORIGINS.includes(o)) res = Response.json({ error: 'Not allowed' }, { status: 403 });
      else {
        const stub = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('accounts'));
        const h = new Headers(req.headers);
        h.set('X-Who', await sha(req.headers.get('CF-Connecting-IP') || '', 12));
        h.set('X-Site', o.replace(/^https:\/\/(www\.)?/, ''));
        h.set('X-Mail', env.RESEND_API_KEY ? '1' : '0');
        res = await stub.fetch(new Request(req.url, { method: req.method, headers: h, body: req.method === 'POST' ? await req.text() : undefined }));
        if (url.pathname === '/forgot') {
          // The mail goes out after the answer, so the answer looks and times the same whether or not the email has an account.
          const d = await res.json().catch(() => ({}));
          if (d.mail) ctx.waitUntil(sendReset(env, d.mail.to, d.mail.link, d.mail.site));
          res = Response.json({ ok: true, message: 'If that email has an account, a reset link is on its way. It works for one hour.' }, { status: d.error ? res.status : 200 });
          if (d.error) res = Response.json({ error: d.error }, { status: 429 });
        }
      }
    }
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors(req))) out.headers.set(k, v);
    out.headers.set('Cache-Control', 'no-store');
    return out;
  },
};

async function sendReset(env, to, link, site) {
  const text = `Someone asked to reset the password for this email address on ${site}.\n\nTo choose a new password, open this link within one hour:\n${link}\n\nIf you did not ask for this, you can ignore this email. Your password stays the same.`;
  await fetch('https://api.resend.com/emails', { method: 'POST', headers: { 'Authorization': 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || MAIL_FROM_DEFAULT, to: [to], subject: 'Reset your password', text }) }).catch(() => {});
}

const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function sha(s, n) { const h = hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); return n ? h.slice(0, n * 2) : h; }
async function pbkdf2(pw, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map(x => parseInt(x, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256));
}
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export class Accounts {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, salt TEXT, hash TEXT, site TEXT, at INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user INTEGER, site TEXT, at INTEGER, expires INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS tries (k TEXT, at INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, user INTEGER, expires INTEGER, used INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS tk ON tries(k, at)`);
  }
  limited(keys, max, ms) {
    const now = Date.now();
    this.sql.exec(`DELETE FROM tries WHERE at < ?`, now - 36e5);
    for (const k of keys) if (this.sql.exec(`SELECT COUNT(*) AS n FROM tries WHERE k = ? AND at > ?`, k, now - ms).one().n >= max) return true;
    for (const k of keys) this.sql.exec(`INSERT INTO tries VALUES (?, ?)`, k, now);
    return false;
  }
  session(user, site) {
    const token = rand(32), now = Date.now();
    return sha(token).then(h => { this.sql.exec(`INSERT INTO sessions VALUES (?,?,?,?,?)`, h, user, site, now, now + SESSION_DAYS * 864e5); return token; });
  }
  async fetch(req) {
    const url = new URL(req.url), who = req.headers.get('X-Who') || '', site = req.headers.get('X-Site') || '';
    const j = (b, s = 200) => Response.json(b, { status: s });
    const auth = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, '');
    if (req.method === 'GET' && url.pathname === '/me') {
      if (!auth) return j({ user: null });
      const r = this.sql.exec(`SELECT u.email FROM sessions s JOIN users u ON u.id = s.user WHERE s.token = ? AND s.expires > ?`, await sha(auth), Date.now()).toArray()[0];
      return j({ user: r ? { email: r.email } : null });
    }
    if (req.method !== 'POST') return j({ error: 'Not found' }, 404);
    let b; try { b = await req.json(); } catch { return j({ error: 'Bad request' }, 400); }
    if (url.pathname === '/logout') { if (auth) this.sql.exec(`DELETE FROM sessions WHERE token = ?`, await sha(auth)); return j({ ok: true }); }
    if (b.website) return j({ error: 'Please try again.' }, 400); // hidden field that only robots fill in
    if (url.pathname === '/reset') {
      const pw = String(b.password || '');
      if (pw.length < 8 || pw.length > 200) return j({ error: 'Passwords need at least 8 characters.' }, 400);
      if (this.limited(['rs:' + who], 20, 6e5)) return j({ error: 'Too many tries. Please wait ten minutes.' }, 429);
      const t = await sha(String(b.token || ''));
      const r = this.sql.exec(`SELECT user FROM resets WHERE token = ? AND used = 0 AND expires > ?`, t, Date.now()).toArray()[0];
      if (!r) return j({ error: 'This reset link has expired or was already used. Please ask for a new one.' }, 400);
      const salt = rand(16), hash = await pbkdf2(pw, salt);
      this.sql.exec(`UPDATE users SET salt = ?, hash = ? WHERE id = ?`, salt, hash, r.user);
      this.sql.exec(`DELETE FROM resets WHERE user = ?`, r.user);
      this.sql.exec(`DELETE FROM sessions WHERE user = ?`, r.user); // signs out everywhere
      const email = this.sql.exec(`SELECT email FROM users WHERE id = ?`, r.user).one().email;
      return j({ token: await this.session(r.user, site), user: { email } });
    }
    if (url.pathname === '/forgot') {
      if (req.headers.get('X-Mail') !== '1') return j({ ok: true });
      const email = String(b.email || '').trim().toLowerCase();
      if (!EMAIL.test(email)) return j({ ok: true });
      if (this.limited(['fg:' + who], 5, 36e5) || this.limited(['fe:' + await sha(email, 8)], 3, 36e5)) return j({ error: 'Too many requests. Please try again in an hour.' }, 429);
      const u = this.sql.exec(`SELECT id FROM users WHERE email = ?`, email).toArray()[0];
      if (!u) return j({ ok: true });
      const token = rand(32);
      this.sql.exec(`DELETE FROM resets WHERE expires < ?`, Date.now());
      this.sql.exec(`INSERT INTO resets (token, user, expires) VALUES (?,?,?)`, await sha(token), u.id, Date.now() + RESET_MINUTES * 6e4);
      return j({ ok: true, mail: { to: email, site, link: 'https://' + (site || 'douggarceau.com') + '/?account-reset=' + token } });
    }
    const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
    if (!EMAIL.test(email) || email.length > 254) return j({ error: 'Please enter a valid email address.' }, 400);
    if (pw.length < 8 || pw.length > 200) return j({ error: 'Passwords need at least 8 characters.' }, 400);
    if (this.limited(['ip:' + who], 20, 6e5) || this.limited(['em:' + await sha(email, 8)], 10, 6e5)) return j({ error: 'Too many tries. Please wait ten minutes.' }, 429);
    if (url.pathname === '/register') {
      if (this.sql.exec(`SELECT id FROM users WHERE email = ?`, email).toArray()[0]) return j({ error: 'That email already has an account. Please sign in.' }, 409);
      const salt = rand(16), hash = await pbkdf2(pw, salt);
      this.sql.exec(`INSERT INTO users (email, salt, hash, site, at) VALUES (?,?,?,?,?)`, email, salt, hash, site, Date.now());
      const id = this.sql.exec(`SELECT id FROM users WHERE email = ?`, email).one().id;
      return j({ token: await this.session(id, site), user: { email } });
    }
    if (url.pathname === '/login') {
      const u = this.sql.exec(`SELECT id, salt, hash FROM users WHERE email = ?`, email).toArray()[0];
      const h = await pbkdf2(pw, u ? u.salt : '00'.repeat(16));
      if (!u || !same(h, u.hash)) return j({ error: 'That email and password do not match.' }, 401);
      this.sql.exec(`DELETE FROM sessions WHERE expires < ?`, Date.now());
      return j({ token: await this.session(u.id, site), user: { email } });
    }
    return j({ error: 'Not found' }, 404);
  }
}
