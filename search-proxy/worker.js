// Cloudflare Worker: web search proxy for Irina's page.
// Keeps the Brave Search API key on the server. Set it with:
//   npx wrangler secret put BRAVE_API_KEY
// Deploy with: npx wrangler deploy search-proxy/worker.js --name irina-search --compatibility-date 2026-12-01
const ALLOWED = ['https://douggarceau.com', 'https://www.douggarceau.com'];

function cors(origin) {
  const ok = ALLOWED.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : ALLOWED[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = { ...cors(origin), 'Content-Type': 'application/json' };
    if (request.method === 'OPTIONS') return new Response(null, { headers });
    if (request.method !== 'GET') return new Response('{"error":"method"}', { status: 405, headers });
    if (!ALLOWED.includes(origin)) return new Response('{"error":"origin"}', { status: 403, headers });

    const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 200);
    if (!q) return new Response('{"error":"no query"}', { status: 400, headers });

    const api = 'https://api.search.brave.com/res/v1/web/search?count=5&q=' + encodeURIComponent(q);
    const r = await fetch(api, { headers: { 'Accept': 'application/json', 'X-Subscription-Token': env.BRAVE_API_KEY } });
    if (!r.ok) return new Response('{"error":"upstream ' + r.status + '"}', { status: 502, headers });
    const data = await r.json();
    const results = ((data.web && data.web.results) || []).slice(0, 5).map(x => ({
      title: x.title, url: x.url, description: (x.description || '').replace(/<[^>]+>/g, ''),
    }));
    return new Response(JSON.stringify({ query: q, results }), { headers });
  },
};
