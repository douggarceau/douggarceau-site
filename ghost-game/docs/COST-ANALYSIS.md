# Accounts, keys and costs for Phases Two to Seven

Nothing below has been signed up for or bought. Each item needs Doug's yes before an account is opened. Prices change, so each one is to be confirmed on the provider's own pricing page at the time of signup; no cost figures are predicted here.

| Need | Phase | Likely choice | Keys it creates | Cost notes |
|---|---|---|---|---|
| Player accounts, database, row-level security, live club chat | 2 | Supabase | project URL and public anon key (safe in the page); service-role key (server only, never in the repo) | Has a no-cost starter tier; daily backups and point-in-time recovery need a paid plan |
| Verification and password-reset email | 2 | Supabase's built-in mail to start, then a sending service (e.g. Postmark or Resend) | SMTP or API key, server only | Built-in mail has low hourly limits; a sending service is usage-priced |
| Server code that holds API keys, caches quotes and runs schedules | 2 to 4 | Cloudflare Workers with cron triggers, or Supabase Edge Functions | provider tokens stored as secrets | Both have no-cost tiers with request limits |
| US stock quotes, history, exchange calendar, corporate actions | 2 | A provider whose licence allows display on a public website (candidates: Polygon.io, Alpaca, Finnhub, Twelve Data, Tiingo) | one API key, server only | Personal-use tiers usually forbid public display; a display licence is normally a paid plan. Must check before choosing |
| Crypto prices and rankings | 3 | CoinGecko or CoinMarketCap | one API key, server only | Commercial or public display generally needs a paid plan |
| AI research writing and checking | 4 | Anthropic API (Claude) | one API key, server only | Billed per use. One shared report per catalyst for all players keeps it low |
| Primary sources | 4 | SEC EDGAR, ClinicalTrials.gov, Federal Register, USAspending, openFDA, PubMed, SAM.gov | EDGAR needs a contact name in the request header; SAM.gov and openFDA give keys; PubMed key optional | Government sources carry no charge; rate limits apply |
| Share preview check | 7 | Facebook Sharing Debugger | Doug's own Facebook login | None |
| Hosting of the page | all | GitHub Pages (already in use) | none | No change |

## Ways to keep costs down
- One research report per catalyst, shared by every player.
- Cache quotes and refresh on a schedule rather than per visitor.
- Run research in scheduled batches before the open and after the close.
- Keep the static page on GitHub Pages; only accounts and prices need a backend.
