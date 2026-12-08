# Irina web search proxy

A Cloudflare Worker that calls the Brave Search API with a key kept on the server.

1. Create a Brave Search API key and a Cloudflare account.
2. `npx wrangler secret put BRAVE_API_KEY`
3. `npx wrangler deploy search-proxy/worker.js --name irina-search --compatibility-date 2026-12-01`
4. Put the deployed URL into `SEARCH_URL` in `irina/index.html`.
5. In the ElevenLabs agent, add a client tool `web_search` with one string parameter `query`.
