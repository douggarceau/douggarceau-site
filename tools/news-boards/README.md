# News site chat rooms and bulletin boards (Cloudflare Worker)

The template for every news site's Reader Chat Room and Bulletin Board, built from the Quartzsite boards (tools/qz-boards, quartzsite/qzb.js).

Sites now: Jamestown Island News (`jamestown`), Rhode Island Hurricane (`hurricane`), The Boston Rambler (`boston`),
New York City Scream (`nyc`), The Guitar Doug Report (`seattle`).

## How it works
- Every page of a news site shows the section above its footer: a Chat Room tab (refreshes every 6 seconds while on screen)
  and a Bulletin Board tab (sections, headline, notice, optional contact line and photo). A notice posted while reading a
  story can link back to that story.
- Reading is open. Posting needs a site account (tools/site-accounts); the worker checks the sign-in too.
- Same rules as Quartzsite: hidden robot field; chat every 4 seconds and 300 a day; board posts one a minute and 20 a day per visitor;
  a post with 3 reader reports is hidden until the webmaster reviews it.
- A site can only post to its own boards.
- Webmaster page: https://douggarceau.com/community/admin.html (same ADMIN_KEY as Quartzsite). Shows reported posts and all activity, with Remove and Restore.

## Files
- `tools/news-boards/worker.js`: the worker. The `SITES` list is the only per-site setting.
- `community/community.js`: the master copy of the page script. Each news site keeps a copy at `/community/community.js`.
- `community/admin.html`: the webmaster page.

## Add a new news site
1. Add it to `SITES` in `tools/news-boards/worker.js` and its domain to `HOSTS` in `tools/site-accounts/worker.js`.
2. Copy `community/community.js` into the site's repo at `/community/community.js`.
3. Paste above `<footer class="site-footer">` in its index.html:
   `<section id="community" data-site="KEY" data-name="Site Name" data-tz="America/New_York" aria-label="Reader chat room and bulletin board"></section><script src="/community/community.js?v=1" defer></script>`
   Optional `data-kinds="Announcements,For Sale,..."` changes the bulletin board sections.
4. Add the site to `SITES` in `community/admin.html`.

When the master script changes, copy it into every site again and raise the `?v=` number.

Deploys from `.github/workflows/qz-boards.yml` with the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.
Live address: `news-boards.douggarceau.workers.dev`. Until it answers, the sites show "The chat room and bulletin board open soon."
