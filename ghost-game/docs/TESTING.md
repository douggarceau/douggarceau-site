# Testing log

## Phase One, 2026-12-04
- Page scripts run without errors in a scripted browser test (jsdom).
- Sample stock board totals check: fortune equals cash plus holdings; realized plus unrealized equals fortune minus $100,000.
- Sample buy reduces cash by price, slippage and $1.00 cost; sample sale credits proceeds and moves the gain into realized.
- Overselling is refused; buying beyond available cash is refused; cancelling the open order releases the reserved cash.
- "Show a brand-new player" sets the board to $100,000.00 cash and zero everywhere else.
- Edition switching updates the page and the box label.
- Live page checked in a browser after publishing (see CHANGELOG).
- `/ghost/` checked after publishing: it loads and its files are unchanged by this work.
