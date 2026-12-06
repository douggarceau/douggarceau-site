# Working endpoints and known access conditions (as of 2026-12-06)

| Source | Endpoint / method | Notes |
|---|---|---|
| Internet Archive | `https://archive.org/advancedsearch.php?q=...&fl[]=identifier,title,date,mediatype&output=json` | Mostly Massachusetts material; check RI signals. Embed: `https://archive.org/embed/<id>` |
| Brown Digital Repository | `https://repository.library.brown.edu/api/search/?q=...` (Solr; `mods_dateIssued`, `mods_constituent_display_ssim` for article titles) | Studio item pages show a bot check; the API works |
| Digital Commonwealth | `https://www.digitalcommonwealth.org/search.json?q=...` | Massachusetts; regional context |
| Open Library | `https://openlibrary.org/search.json?q=...` | Books, hearings |
| OpenFEMA | `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$filter=state eq 'RI'` | |
| NOAA NCEI | `https://www.ncei.noaa.gov/access/services/data/v1?dataset=global-hourly|daily-summaries` ; NERMS documents `https://www.ncei.noaa.gov/nerms/api/document/<id>/download` | Public domain |
| NOAA CO-OPS | `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter` | |
| Library of Congress | `https://www.loc.gov/item/fr043NNN/?fo=json` ; PDFs on tile.loc.gov | Federal Register 1978 = volume 43 |
| NARA catalog | `https://catalog.archives.gov/id/<naid>` ; media under `/medialz/...` | Public domain federal records |
| American Presidency Project | `https://www.presidency.ucsb.edu/documents/...` | |
| RI State Archives | `https://sosri.access.preservica.com/?s=<query>` ; downloads `/download/file/IO_...` | State records; rights "not stated"; link, do not copy |
| RI Historical Society | `https://www.rihs.org/?s=...` | navigator.rihs.org refused by proxy |
| Peabody Awards (UGA) | `https://sclfind.libs.uga.edu/...` direct record URLs | Search pages show a bot check |
| YouTube | `https://www.youtube.com/oembed?url=...&format=json` to confirm title/channel | Watch pages often show a sign-in check |
| World Radio History | `https://www.worldradiohistory.com/Archive-BC/BC-1978/...` | Broadcasting magazine |
| Wikimedia Commons | API from GitHub Actions only (rate-limited from the research container) | Harvested daily by the workflow |

Blocked or bot-checked (record as leads; do not circumvent): Newport Historical Society collections,
URI DigitalCommons, Providence College PDFs, NewsBank (Providence Journal archive), quahog.org, web.archive.org from the container,
Vanderbilt TV News Archive.
