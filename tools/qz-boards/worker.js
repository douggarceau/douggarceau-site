// Quartzsite, Arizona community boards and chat rooms.
// No registration. Each post carries a display name. Rate limited by a hashed address.
// Readers can report a post; a post with 3 reports is hidden until the webmaster reviews it.
// The webmaster removes or restores posts with the ADMIN_KEY secret.
const ORIGINS = ['https://douggarceau.com', 'https://www.douggarceau.com'];
const BOARDS = ['announcements','classifieds','volunteer','activities','musicians','jams','chat','photos','hometowns','lostfound','rides','pets-board','checkin','swap','critters','cleanup','hippies','hippies-chat','personals','lost-pets','roommates','groups','group-names','finds'];
const LIMITS = { text: 2000, field: 300, photo: 600000 };

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key, Authorization',
    'Vary': 'Origin',
  };
}
const json = (req, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    const url = new URL(req.url);
    if (url.pathname === '/health') return json(req, { ok: true });
    if (req.method === 'POST' && url.pathname === '/posts' && !(await signedIn(req))) return json(req, { error: 'Please sign in or create an account to post.' }, 401);
    const id = env.BOARDS.idFromName('quartzsite');
    const stub = env.BOARDS.get(id);
    const ip = req.headers.get('CF-Connecting-IP') || '';
    const h = new Headers(req.headers);
    h.set('X-Who', await hash(ip + (env.ADMIN_KEY || '')));
    h.set('X-Admin-OK', env.ADMIN_KEY && req.headers.get('X-Admin-Key') === env.ADMIN_KEY ? '1' : '0');
    const res = await stub.fetch(new Request(req.url, { method: req.method, headers: h, body: req.method === 'POST' ? await req.text() : undefined }));
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors(req))) out.headers.set(k, v);
    return out;
  },
};

// Posting needs a sign-in with the news sites' shared reader accounts (Supabase). If Supabase cannot be reached, posting stays open as before.
const SB_URL = 'https://zldqymhtmhqyypzolxwq.supabase.co', SB_KEY = 'sb_publishable_rve_mz40jFF8Af0DJQZL3g_2u994LyG';
async function signedIn(req) {
  const auth = req.headers.get('Authorization') || '';
  if (!/^Bearer \S+/.test(auth)) return false;
  try {
    const r = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: auth } });
    if (r.status === 401 || r.status === 403) return false;
    if (!r.ok) return true;
    return !!(await r.json()).id;
  } catch { return true; }
}

async function hash(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

export class Boards {
  constructor(state, env) {
    this.env = env || {};
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT, board TEXT, post INTEGER, at INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, board TEXT, kind TEXT, sex TEXT, name TEXT, fields TEXT, photo TEXT, who TEXT, at INTEGER, reports INTEGER DEFAULT 0, removed INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS pb ON posts(board, at)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reports (post INTEGER, who TEXT, PRIMARY KEY(post, who))`);
  }
  async fetch(req) {
    const url = new URL(req.url);
    const who = req.headers.get('X-Who');
    const admin = req.headers.get('X-Admin-OK') === '1';
    const j = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
    const board = url.searchParams.get('board') || '';
    if (req.method === 'GET' && url.pathname === '/posts') {
      if (!BOARDS.includes(board)) return j({ error: 'Unknown board' }, 400);
      const since = +url.searchParams.get('since') || 0;
      const rows = this.sql.exec(`SELECT id, kind, sex, name, fields, photo, at, reports, removed FROM posts WHERE board = ? AND at > ? ${admin ? '' : 'AND removed = 0 AND reports < 3'} ORDER BY at DESC LIMIT 200`, board, since).toArray();
      return j({ posts: rows.map(r => ({ ...r, fields: JSON.parse(r.fields || '[]') })) });
    }
    if (req.method === 'POST' && url.pathname === '/posts') {
      let b; try { b = await req.json(); } catch { return j({ error: 'Bad request' }, 400); }
      if (!BOARDS.includes(b.board)) return j({ error: 'Unknown board' }, 400);
      if (b.website) return j({ ok: true }); // hidden field filled in by spam robots
      const now = Date.now();
      const isChat = /chat$|group-names/.test(b.board);
      const last = this.sql.exec(`SELECT at FROM posts WHERE who = ? ORDER BY at DESC LIMIT 1`, who).toArray()[0];
      if (last && now - last.at < (isChat ? 4000 : 60000)) return j({ error: 'Please wait a minute before posting again.' }, 429);
      const day = this.sql.exec(`SELECT COUNT(*) AS n FROM posts WHERE who = ? AND at > ?`, who, now - 864e5).toArray()[0].n;
      if (day >= (isChat ? 300 : 20)) return j({ error: 'Daily posting limit reached. Please try again tomorrow.' }, 429);
      const fields = (Array.isArray(b.fields) ? b.fields : []).slice(0, 6).map(x => clip(x, LIMITS.text));
      if (!fields.join('').trim()) return j({ error: 'Please write something first.' }, 400);
      let photo = '';
      if (b.photo) { photo = String(b.photo); if (!/^data:image\/(jpeg|png|webp);base64,/.test(photo) || photo.length > LIMITS.photo) return j({ error: 'That photo could not be used. Please try a smaller JPEG.' }, 400); }
      this.sql.exec(`INSERT INTO posts (board, kind, sex, name, fields, photo, who, at) VALUES (?,?,?,?,?,?,?,?)`, b.board, clip(b.kind, 60), clip(b.sex, 10), clip(b.name, 40) || 'Anonymous', JSON.stringify(fields), photo, who, now);
      const pid = this.sql.exec(`SELECT last_insert_rowid() AS id`).toArray()[0].id;
      this.logActivity('New post', b.board, pid, now);
      return j({ ok: true });
    }
    if (req.method === 'POST' && url.pathname === '/report') {
      const b = await req.json().catch(() => ({}));
      this.sql.exec(`INSERT OR IGNORE INTO reports (post, who) VALUES (?, ?)`, +b.id, who);
      this.sql.exec(`UPDATE posts SET reports = (SELECT COUNT(*) FROM reports WHERE post = ?) WHERE id = ?`, +b.id, +b.id);
      const rp = this.sql.exec(`SELECT board FROM posts WHERE id = ?`, +b.id).toArray()[0];
      if (rp) this.logActivity('Report', rp.board, +b.id, Date.now());
      return j({ ok: true });
    }
    if (req.method === 'POST' && url.pathname === '/admin') {
      if (!admin) return j({ error: 'Not allowed' }, 403);
      const b = await req.json().catch(() => ({}));
      if (b.action === 'remove') this.sql.exec(`UPDATE posts SET removed = 1 WHERE id = ?`, +b.id);
      if (b.action === 'restore') { this.sql.exec(`UPDATE posts SET removed = 0, reports = 0 WHERE id = ?`, +b.id); this.sql.exec(`DELETE FROM reports WHERE post = ?`, +b.id); }
      if (b.action === 'activity') return j({ items: this.sql.exec(`SELECT a.type, a.board, a.post, a.at, p.name, p.fields FROM activity a LEFT JOIN posts p ON p.id = a.post ORDER BY a.at DESC LIMIT 200`).toArray() });
      if (b.action === 'reported') return j({ posts: this.sql.exec(`SELECT id, board, name, fields, at, reports, removed FROM posts WHERE reports > 0 ORDER BY at DESC LIMIT 200`).toArray() });
      return j({ ok: true });
    }
    return j({ error: 'Not found' }, 404);
  }
  // Every new post (board posts, chat, classifieds, photos, groups, personals) and every
  // report lands here, so the webmaster sees all site activity at /quartzsite/#admin.
  logActivity(type, board, post, at) {
    this.sql.exec(`INSERT INTO activity (type, board, post, at) VALUES (?,?,?,?)`, type, board, post, at);
    this.sql.exec(`DELETE FROM activity WHERE at < ?`, at - 30 * 864e5);
    this.alert({ type, board, post, at });
  }
  // Alert delivery to the webmaster (email or phone app) is added here once he picks one.
  // Until then nothing leaves the Worker.
  alert(evt) { return evt; }
}
