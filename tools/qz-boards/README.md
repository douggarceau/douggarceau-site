# Quartzsite community boards (Cloudflare Worker)

Serves posting for every board and chat room on douggarceau.com/quartzsite/.
No registration. Rate limits: one board post a minute and 20 a day per visitor; chat every 4 seconds.
A post with 3 reader reports is hidden until reviewed. The webmaster removes or restores posts at
douggarceau.com/quartzsite/#admin with the ADMIN_KEY.

Deploys from .github/workflows/qz-boards.yml when the repository has a CLOUDFLARE_API_TOKEN secret
(Workers edit permission) and a CLOUDFLARE_ACCOUNT_ID secret. Live address: quartzsite-boards.<account subdomain>.workers.dev
