# Doug Garceau's Ghost Wealth: The Investing Game

Live address: https://douggarceau.com/ghost-game/
Status: **Phase One, visual prototype.** Every player, price, company, club and AI result on the page is sample data.

This folder is a separate product from the Ghost Wealth Systems news site at `/ghost/`. Nothing in this folder reads from or writes to `/ghost/`, and nothing outside `/ghost-game/` was changed to build it.

## What is built (Phase One)
- Vintage board-game box lid, drawn in HTML and CSS with real type (no generated pictures).
- Approved instructions panel, Play Now, Create Player, Returning Player, How to Play, Compete With Your Friends, edition chooser.
- Player tokens (Player One to Four plus Additional Players).
- Seven collegiate editions switched through CSS custom properties (see THEME-SYSTEM.md).
- Mechanical split-flap balance boards for Ghost Stock Trader and Crypto-opoly, with a motion switch and screen-reader text.
- Holdings quotation boards with sorting, Buy, Sell and Research controls, open orders with reserved cash, and a passed-ideas list.
- Sample catalyst dossier (who, what, where, when, why, how, finances, risks) with Where to Investigate Next and copy buttons.
- Order ticket with estimated execution price, cost, totals and checks for negative cash and overselling. Sample trades change only the page in front of you and vanish on reload.
- My Real Portfolio entrance with its privacy rules and a disabled lot form.
- Sample private club: standings with comparable-period column, sharing consent, threaded discussion with sentiment labels and a clearly marked AI comment.
- Sample AI research record including losing picks, AI portfolio vs players vs S&P 500 benchmark.
- Share section: 1200 x 630 share picture, Facebook share link, device share, copy link, copy promotional message, full Open Graph and Twitter tags.

## What is not built yet
Player accounts, saved balances, live prices, real trading simulation, the AI research pipeline, clubs, comments, the private tracker and the admin panel. See KNOWN-LIMITATIONS.md and COST-ANALYSIS.md.

## Files
- `index.html` the page
- `css/themes.css` edition colours, `css/game.css` everything else
- `js/themes.js` edition list, `js/game.js` sample data and page behaviour
- `img/og-card.png` share picture, `img/favicon*.png|svg`, `img/apple-touch-icon.png`

## Deployment
GitHub Pages publishes the `main` branch of `douggarceau/douggarceau-site` as is. Work happens on a branch and is merged into `main` to go live.

## Rollback
Before this work began, `main` was at commit `d9932b9`. A copy is kept on the branch `backup/pre-ghost-game-2026-12-04`.
To take the game down without touching anything else, delete the `ghost-game/` folder on `main` and push. Because the game lives only in this folder, nothing else needs undoing.
