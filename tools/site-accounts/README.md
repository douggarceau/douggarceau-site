# Site accounts (Cloudflare Worker)

One visitor account (email and password) that works on every site: douggarceau.com, Jamestown Island News,
Rhode Island Hurricane, The Boston Rambler, New York City Scream, The Guitar Doug Report, Amadeus School of Drums,
Island News Media.

- Passwords are stored only as salted PBKDF2-SHA256 hashes (100,000 rounds). Sign-in tokens are stored as SHA-256 hashes, 90 days.
- Each site keeps its own sign-in token in the browser, so a visitor signs in once per site with the same email and password.
- Rate limits: 20 tries per visitor address and 10 per email every ten minutes. Hidden robot field.
- Only requests from the sites listed in `worker.js` are accepted.
- Not built yet: email confirmation and password reset by email (need an email sender key).

Pages load `https://douggarceau.com/accounts/account.js`. It shows a small "Sign in" link only when this service answers,
so nothing appears until the worker is live. Pages are never locked unless a page sets `data-require-account` on its script tag.

Deploys from `.github/workflows/site-accounts.yml` when the repository has the `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` secrets. Live address: `site-accounts.douggarceau.workers.dev`.
