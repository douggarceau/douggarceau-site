# Rules for this repository

## The Names He Carried: chapters are locked
- Do not change any chapter text of The Names He Carried (the-names-he-carried/book.json chapters, manuscripts, audiobook chapter text) unless Doug Garceau explicitly orders that specific change.
- New research goes in the-names-he-carried/research/ (the Research File) and the Cold Case File, never into the chapters.

## Agnes Brown section (/agnes-brown/)
- /agnes-brown/index.html is the hub that lists every Agnes page. Never replace it with a single article; put each new article in its own folder (e.g. /agnes-brown/<topic>/index.html).
- Register every new page in agnes-brown/pages.json, then run `python3 agnes-brown/build.py` to rebuild the hub list.
- Each Agnes page carries `<nav data-agnes-nav aria-label="Agnes Brown pages"><a href="/agnes-brown/">All Agnes Brown pages</a></nav>` and `<script src="/agnes-brown/section.js" defer></script>`.
- Agnes pages are respectful research pages: never name or speculate about Laurence's father, and keep Cold Case File material off them.

## Genealogy Matrix (/the-names-he-carried/web/)
- The matrix draws live from the-names-he-carried/people.json, so it updates itself whenever that file changes.
- Whenever new verified Laurence information comes in (a new person, a new link, corrected dates or roles), add it to people.json in the same change: the person entry, their `group`, and `lineage` entries ({slug, rel}) linking them to people already in the file. Records-proven facts only; no unproven links.
- Keep the matrix in the douggarceau.com navy and fonts (Playfair Display, PT Serif, Libre Franklin). No green.


## Five-edition editorial source discovery — permanent owner directive, 2026-12-16
For the `quartzsite/` site only, read `quartzsite/research/local-source-discovery.json` and the current canonical matrix `douggarceau/islandnewsmedia:research/local-source-discovery.json` (version 2026-12-16.5; 68 categories / 572 shared keywords) before discovery. Seattle, Boston, New York City, Quartzsite, and Rhode Island Hurricane all use this system with distinct local profiles and independent 500-person/artist roster goals. Shared template does not imply public cross-promotion: ONLY Seattle, Boston and New York City are the cross-promotion group. Quartzsite and Rhode Island Hurricane are separate. Do NOT apply this cultural discovery matrix to Jamestown Island News, which stays a standalone town paper. Use official public source evidence, supplement with reliable local outlets and public professional profiles; check daily through existing editorial workflows. Do not count bands, stations, businesses, event records or aliases as multiple individuals. No new paid scraping; optional existing Apify at most once every three days under the prior budget rule. Preserve each edition's existing local editorial rules and content. For Rhode Island Hurricane specifically: cover statewide Rhode Island (no sports); always prioritize 94 HJY rock radio official calendar and station events, then WHJJ and WPRO; monitor rock, college and community radio broadcasters, local concert coverage, public interviews and station appearances. Monitor The Providence Journal as a supplementary press source. Keep station-provided logo and official listening links; no unauthorized stream proxy. Apply this priority every daily research run.
