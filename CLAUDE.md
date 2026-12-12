# Rules for this repository

## The Names He Carried: chapters are locked
- Do not change any chapter text of The Names He Carried (the-names-he-carried/book.json chapters, manuscripts, audiobook chapter text) unless Doug Garceau explicitly orders that specific change.
- New research goes in the-names-he-carried/research/ (the Research File) and the Cold Case File, never into the chapters.

## Agnes Brown section (/agnes-brown/)
- /agnes-brown/index.html is the hub that lists every Agnes page. Never replace it with a single article; put each new article in its own folder (e.g. /agnes-brown/<topic>/index.html).
- Register every new page in agnes-brown/pages.json, then run `python3 agnes-brown/build.py` to rebuild the hub list.
- Each Agnes page carries `<nav data-agnes-nav aria-label="Agnes Brown pages"><a href="/agnes-brown/">All Agnes Brown pages</a></nav>` and `<script src="/agnes-brown/section.js" defer></script>`.
- Agnes pages are respectful research pages: never name or speculate about Laurence's father, and keep Cold Case File material off them.
