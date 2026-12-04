# Theme system

Each edition is one block in `css/themes.css`, keyed by `data-edition` on the `<html>` element, plus one entry in `js/themes.js` (name, ornament style, avatar colours).

Custom properties every edition sets: `--background`, `--background-2`, `--surface`, `--surface-2`, `--primary`, `--on-primary`, `--primary-text` (primary colour that passes contrast as text on the card stock), `--secondary`, `--on-secondary`, `--accent`, `--text`, `--text-muted`, `--border`, `--scoreboard-frame`, `--scoreboard-frame-2`, `--stripe-a`, `--stripe-b`. Fonts (`--heading-font`, `--body-font`) are shared.

The Play Now and Compete With Your Friends buttons stay blue in every edition, as the spec asks. Gains and losses always carry a sign and an arrow as well as colour.

## Colours used and where they came from
| Edition | Colours | Source |
|---|---|---|
| Original Nautical | navy #13294B, ivory #F2EAD7, gold #A8823A, signal red #A8202E | house palette |
| Princeton-inspired | orange #E77500, black #121212 | Princeton's published orange (PMS 158) |
| Brown-inspired | brown #4E3629, red #C00404 | Brown's published palette |
| RIC-inspired | maroon #8E0A26, dark gold #BF9206 | third-party colour listing; confirm against RIC's own brand guide |
| CCRI-inspired | green #006B3F | CCRI marketing page (PMS 349) |
| URI-inspired | navy #041E42, Keaney blue #68ABE8 | third-party listing citing URI's 2022 guide; confirm |
| MIT-inspired | cardinal #A31F34, silver gray #8A8B8C | MIT's published palette |

No logos, seals, mascots or licensed typefaces are used. Avatars and the crest are an original shield with letters.

## Per-player themes
In the prototype the chosen edition is kept only in the visitor's own browser (`localStorage`), so it can never change another person's view. In Phase Two it moves to `user_preferences` in the player's account and follows them across devices.

## Adding an edition
1. Add a `:root[data-edition="id"]` block to `css/themes.css`.
2. Add an entry to `window.GW_EDITIONS` in `js/themes.js`.
