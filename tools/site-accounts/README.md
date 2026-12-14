# Site accounts (Cloudflare Worker)

One visitor account (email and password) that works on every site: douggarceau.com, Jamestown Island News,
Rhode Island Hurricane, The Boston Rambler, New York City Scream, The Guitar Doug Report, Amadeus School of Drums,
Island News Media.

- Passwords are stored only as salted PBKDF2-SHA256 hashes (100,000 rounds). Sign-in tokens are stored as SHA-256 hashes, 90 days.
- Each site keeps its own sign-in token in the browser, so a visitor signs in once per site with the same email and password.
- Rate limits: 20 tries per visitor address and 10 per email every ten minutes. Hidden robot field.
- Only requests from the sites listed in `worker.js` are accepted.
- Forgot password: emails a one-hour, single-use reset link (only its hash is stored) through Resend from accounts@islandnewsmedia.com. The answer never says whether an email has an account. Limits: 5 requests per visitor address and 3 per email an hour. Resetting signs the account out everywhere. Needs the RESEND_API_KEY repository secret.
- Posting: forms that send something ask for a sign-in first; the Quartzsite boards worker also checks the sign-in on the server. Reading stays open.

Pages load `https://douggarceau.com/accounts/account.js`. It shows a small "Sign in" link only when this service answers,
so nothing appears until the worker is live. Pages are never locked unless a page sets `data-require-account` on its script tag.

Deploys from `.github/workflows/qz-boards.yml` when the repository has the `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` secrets. Live address: `site-accounts.douggarceau.workers.dev`.
