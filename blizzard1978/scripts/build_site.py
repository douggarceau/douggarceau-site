"""Generate the static page shells for /blizzard1978/ (one per section, one per municipality, item viewer).

Each shell carries the shared masthead and navigation in plain HTML, the section's introduction
(with evidence links resolved to item pages), and a <main> that assets/app.js fills from data/*.json.
Run after build_catalog.py. Writes data/sections.json for the front end.
"""
import html, json, re
from common import *

BASE = "/blizzard1978/"
SECTIONS = [
    # slug, key, nav title, kicker, intro (HTML; {{BLZ-000000|text}} links to an item), page type, filter regex for related items
    ("the-blizzard", "blizzard", "The Blizzard", "Overview",
     "Snow began at T.F. Green Airport in Warwick at about 11 a.m. on Monday, February 6, 1978. The official NOAA summary says it fell over a 30-hour period. The National Weather Service's monthly record for Providence gives a storm total of 28.6 inches and a 24-hour fall of 27.6 inches ({{BLZ-000573|Local Climatological Data, February 1978}}). The official NOAA summary for Rhode Island records two to three feet of heavy, wet snow, a state of emergency, a driving ban lasting several days, hundreds of vehicles abandoned on Interstate 95, National Guard and Army airlifts of men and equipment, three deaths from carbon monoxide poisoning, roof collapses in Bristol and Woonsocket, and beach erosion and pier damage along the entire shoreline ({{BLZ-000572|Storm Data, February 1978}}). Everything on this page links to the original record it comes from.",
     "collection", r"."),
    ("timeline", "timeline", "Hour-by-Hour Timeline", "Chronology", "Every entry is tied to its source. Times are Eastern Standard Time. <b>Exact</b> means the source or an instrument gives the time; <b>approximate</b> means the source gives an approximate time; <b>date only</b> means no hour is known. Entries marked <b>computed</b> were derived by this archive directly from the NOAA observation files.", "timeline", None),
    ("photographs", "photos", "Photograph Archive", "Pictures", "Original photographs only, never illustrations or AI-generated images. Every photograph documents Rhode Island. Click any photograph for its full catalog record.", "photos", None),
    ("television", "television", "Television Archive", "Film and video", "Contemporary 1978 film and video, later documentaries and anniversary programs. WJAR-TV's own 1978 documentary, {{BLZ-000605|Six Snowbound Days: A Television Chronicle}}, plays here from the station's channel. Recordings posted by their rights holders or hosted by the Internet Archive play in the page; others link to where they are held. Most 1978 Rhode Island station film is held by the Rhode Island Historical Society and has not been put online; those holdings are listed below with how to reach them.", "media", r"television|film|video|broadcast|WJAR|WPRI|WTEV"),
    ("radio", "radio", "Radio and Audio Archive", "Sound", "Off-air radio recordings, emergency communications and recorded recollections. Transcripts are added when the rights holder permits; none of the recordings below has a published transcript yet.", "media", r"radio|audio|WPRO|WEAN|ham|amateur"),
    ("book", "book", "The Blizzard of ’78", "The storm, hour by hour", "A narrative account of the blizzard in Rhode Island, from Sunday’s first storm watch to the last snowfall at T.F. Green Airport late Tuesday. Each page links to the records it draws on; the Source directory at the end lists them all.", "book", None),
    ("documents", "documents", "Primary Documents", "Original records", "Every original document preserved in this archive: government reports, weather records, proclamations, resolutions and publications from 1978. Each one opens as a full copy kept here, with a link to the institution that holds the original.", "documents", None),
    ("newspapers", "newspapers", "Newspaper Archive", "The press", "Contemporary newspapers from February and March 1978, issue by issue and article by article. The Brown Daily Herald, printed on College Hill in Providence, is fully digitized by Brown University Library. The Providence Journal and Evening Bulletin, Newport Daily News, Westerly Sun and other dailies are on microfilm and in licensed databases; how to reach them is listed below.", "newspapers", None),
    ("weather", "weather", "Weather Laboratory", "Meteorology", "Original observations from NOAA: hourly airport reports, daily cooperative-observer records and tide gauges. Values are shown in US customary units; the source values and units are preserved in the downloadable data files.", "weather", None),
    ("government-records", "government", "Government Records", "Official record", "Federal declarations, Federal Register notices, White House documents, Congressional hearings and state records.", "collection", r"federal|declaration|government|white house|president|carter|senate|congress|fema|fdaa|SBA|Small Business"),
    ("governor-garrahy", "garrahy", "Governor Garrahy", "The governor", "Governor J. Joseph Garrahy led the state's response from Civil Defense headquarters. WJAR-TV's own account of its coverage, published in Broadcasting magazine in March 1978, says its reporter worked alongside the governor all week and that Garrahy reported on the air on the evening of February 8 just after an aerial survey ({{BLZ-000583|Broadcasting, March 6, 1978}}). On February 17 President Carter praised his leadership at a reception at the Cranston Hilton ({{BLZ-000567|Remarks, February 17, 1978}}). His proclamation of a statewide state of emergency, signed on February 6, is preserved by the Rhode Island State Archives ({{BLZ-000587|Winter Blizzard proclamation}}), and in January 1979 he told the General Assembly what the storm had cost the state ({{BLZ-000596|Message of the Governor, January 1979}}). The rest of his administration's blizzard files are described in the State Archives catalog but not digitized; see the records still to be obtained below.", "collection", r"garrahy|governor"),
    ("national-guard", "guard", "National Guard", "Military", "The Rhode Island National Guard, the Army and the Air Force moved troops and equipment into the state. An Army Corps of Engineers pamphlet published on February 18, 1978 reports that by February 12 the Corps had 389 contracts and more than 900 pieces of equipment at work in 33 Rhode Island communities ({{BLZ-000578|Coming Through}}). Afterward the General Assembly passed a resolution thanking each Army, Navy, Reserve and Guard unit by name ({{BLZ-000588|Resolution 78-H 7379}}).", "collection", r"national guard|army|air force|corps of engineers|military|troops"),
    ("police-fire-rescue", "police-fire", "Police, Fire and Rescue", "Emergency services", "Police, fire, rescue, Civil Defense and volunteer emergency communications. Departmental records for February 1978 have not yet been located online; known holdings are listed below.", "collection", r"police|fire|rescue|civil defense|ambulance|amateur radio|emergency communications"),
    ("interstate-95", "i95", "Interstate 95", "Stranded", "Hundreds of vehicles were abandoned on Interstate 95 ({{BLZ-000572|Storm Data}}). NOAA's own survey, published in September 1978, counts about 1,700 cars abandoned on the state's interstate highways and reports that I-95 was not cleared and reopened until February 13 ({{BLZ-000632|Natural Disaster Survey Report 78-1}}); the survey reproduces a Providence Journal-Bulletin aerial photograph of the jammed highway on February 7 ({{BLZ-000633|Figure 2}}). A later National Weather Service presentation gives about 1,950 cars on Routes 95, 195 and 146 in greater Providence ({{BLZ-000575|NWS presentation}}). The sources' figures differ and are shown as they give them.", "collection", r"\b95\b|interstate|highway|route 1?46|route 195|motorist|stranded|abandoned"),
    ("coastal-flooding", "coastal", "Coastal Flooding", "The shore", "Tide gauges at Newport and Providence recorded water about three to four feet above the predicted tide on the evening of February 6 (see the Weather Laboratory). The official NOAA summary reports significant beach erosion and pier damage along the entire Rhode Island shoreline ({{BLZ-000572|Storm Data}}).", "collection", r"coast|tide|flood|surge|beach|erosion|shore|seawall|harbor|refuge"),
    ("cities-and-towns", "towns", "All 39 Cities and Towns", "Geography", "Every Rhode Island municipality has a page, whether or not the archive yet holds material from it. Search by town, village, neighborhood or landmark.", "towns", None),
    ("personal-stories", "stories", "Personal Stories", "Recollections", "Oral histories, interviews, diaries and letters. Accounts recorded in 1978 are marked contemporary; later recollections are marked retrospective.", "collection", r"oral history|interview|diary|letter|memories|recollection|remember"),
    ("in-memoriam", "memoriam", "In Memoriam", "Remembrance", "", "memoriam", None),
    ("economic-impact", "economy", "Economic Impact", "Cost", "NOAA placed Rhode Island's damage in its $50 million to $500 million category ({{BLZ-000572|Storm Data}}). The Federal Reserve's February 1978 Redbook reported that all but emergency travel was banned in Rhode Island for four to six days ({{BLZ-000581|Redbook, February 21, 1978}}).", "collection", r"econom|cost|damage|business|insurance|loan|stores|profiteer|price|bill"),
    ("recovery", "recovery", "Recovery", "Digging out", "Snow removal, reopening, federal aid and the longer recovery. The Small Business Administration declared all five counties a disaster loan area on February 27, 1978 ({{BLZ-000571|Federal Register, March 7, 1978}}).", "collection", r"recover|clean|dig|snow removal|plow|reopen|loan|aid"),
    ("then-and-now", "then-now", "Then and Now", "Places", "", "thennow", None),
    ("archive", "archive", "Complete Searchable Archive", "Search", "Every item in the archive, with its persistent identifier, holder, rights status and verification status.", "archive", None),
    ("submit", "submit", "Submit Your Memories", "Contribute", "", "submit", None),
    ("research-journal", "journal", "Research Journal", "Method", "The archive is built by an autonomous research agent that runs on a schedule, reviews what has been collected, picks gaps, searches sources, verifies and catalogs what it finds, and records what it could not obtain. Every session is logged here.", "journal", None),
    ("sources-and-credits", "sources", "Sources and Credits", "Credits", "", "sources", None),
]

NAV_GROUPS = [
    ("Start here", ["", "the-blizzard", "timeline", "book"]),
    ("Documents and sources", ["documents", "sources-and-credits", "government-records", "newspapers", "archive"]),
    ("Pictures and recordings", ["photographs", "television", "radio"]),
    ("The storm", ["weather", "coastal-flooding", "interstate-95"]),
    ("The response", ["governor-garrahy", "national-guard", "police-fire-rescue", "economic-impact", "recovery"]),
    ("The people", ["cities-and-towns", "personal-stories", "in-memoriam", "then-and-now", "submit"]),
    ("The project", ["research-journal"]),
]


def resolve(text):
    return re.sub(r"\{\{(BLZ-\d{6})\|([^}]+)\}\}", lambda m: f'<a class="ev" href="{BASE}item/?id={m.group(1)}">{html.escape(m.group(2))}</a>', text)


def nav(active):
    by = {s[0]: s[2] for s in SECTIONS}
    by[""] = "Home"
    out = []
    for g, slugs in NAV_GROUPS:
        links = "".join(f'<a href="{BASE}{s + "/" if s else ""}"{" aria-current=\"page\"" if s == active else ""}>{html.escape(by[s])}</a>' for s in slugs)
        out.append(f'<h4>{g}</h4>{links}')
    return "".join(out)


def page(title, desc, body_attrs, main_html, active="", canonical=""):
    social_image = "book/anniversary-cover.webp" if active == "book" else "files/nara-117700241-woonsocket-snow-dump.jpg"
    social_w, social_h = (820, 1230) if active == "book" else (1344, 1034)
    image_note = " The anniversary cover is an illustration." if active == "book" else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="https://douggarceau.com{canonical}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="The Blizzard of ’78 in Rhode Island">
<meta property="og:url" content="https://douggarceau.com{canonical}">
<meta property="og:image" content="https://douggarceau.com{BASE}{social_image}">
<meta property="og:image:width" content="{social_w}">
<meta property="og:image:height" content="{social_h}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://douggarceau.com{BASE}{social_image}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{BASE}assets/style.css">
</head>
<body {body_attrs}>
<a class="skip" href="#app">Skip to content</a>
<nav class="side" aria-label="Archive sections"><a class="side-t" href="{BASE}">The Blizzard of ’78</a>{nav(active)}</nav>
<div class="page">
<header class="mast">
 <div class="mast-top"><a class="home-link" href="/">DougGarceau.com</a><a class="flag" href="{BASE}"><span class="flag-t">The Blizzard of ’78</span><span class="flag-s">Rhode Island · February 6–7, 1978 · the original records</span></a><form class="qs" action="{BASE}archive/" role="search"><label class="sr" for="q0">Search the archive</label><input id="q0" name="q" type="search" placeholder="Search a town, street, name or date"><button>Search</button></form></div>
</header>
{main_html}
<footer class="foot">
 <p>The Blizzard of 1978 Archive is an independent historical project at DougGarceau.com. Original materials remain the property of their holders; each record states its source and rights.{image_note}</p>
 <p><a href="{BASE}sources-and-credits/">Sources and credits</a> · <a href="{BASE}research-journal/">Research journal</a> · <a href="{BASE}archive/">Complete archive</a> · <a href="{BASE}data/catalog.json">Catalog data (JSON)</a></p>
</footer>
</div>
<script src="{BASE}assets/app.js" defer></script>
<script src="/nav.js" defer></script>
</body>
</html>
"""


def main():
    secs = []
    for slug, key, title, kicker, intro, ptype, rx in SECTIONS:
        secs.append(dict(slug=slug, key=key, title=title, kicker=kicker, type=ptype, rx=rx or ""))
        main_html = f'<main id="app" class="wrap"><div class="sechead"><div class="kick">{html.escape(kicker)}</div><h1>{html.escape(title)}</h1>{f"<p class=lede>{resolve(intro)}</p>" if intro else ""}</div><div id="view"><p class="loading">Loading the archive…</p></div><noscript><p>This archive needs JavaScript to display its catalog. The raw catalog is at <a href="{BASE}data/catalog.json">data/catalog.json</a>.</p></noscript></main>'
        desc = re.sub(r"<[^>]+>|\{\{BLZ-\d+\|([^}]+)\}\}", lambda m: m.group(1) or "", intro)[:155] or f"{title}: Blizzard of 1978 in Rhode Island, from original records."
        page_title = f"{title} · The Blizzard of ’78 in Rhode Island"
        if slug == "book":
            subtitle = "The Definitive History of Rhode Island’s Greatest Snowstorm"
            page_title = f"{title}: {subtitle}"
            desc = intro.split(" Each page", 1)[0]
            main_html = main_html.replace("</h1>", f'</h1><p class="lede">{subtitle}</p>', 1)
            teaser = '<div style="padding:1.1rem 0 1.1rem 1rem;border-left:4px solid #c6a25d;margin:1.2rem 0"><strong style="display:block;font-size:clamp(1.55rem,4.2vw,2.65rem);line-height:1.06">Coming <time datetime="2027-02-06">February 6, 2027</time></strong></div>'
            pdf_link = '<p><a class="btn" href="/blizzard1978/files/blizzard-of-78.pdf">Download the 100-page PDF</a></p>'
            main_html = main_html.replace('</div><div id="view">', teaser + pdf_link + '</div><div id="view">', 1)
            main_html = main_html.replace('</div><div id="view">', '<figure style="width:min(100%, 330px);margin:0 auto 2rem;text-align:center"><img src="/blizzard1978/book/anniversary-cover.webp" width="820" height="1230" alt="Book cover: The Blizzard of ’78 by Doug Garceau, with a figure walking by flashlight through deep snow" style="display:block;width:100%;height:auto"></figure><div id="view">', 1)
        out = ROOT / slug / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page(page_title, desc, f'data-page="{key}" data-type="{ptype}"', main_html, slug, f"{BASE}{slug}/"))
    # Municipality pages
    towns = load(DATA / "towns.json")["towns"]
    for t in towns:
        out = ROOT / "cities-and-towns" / t["slug"] / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        main_html = f'<main id="app" class="wrap"><div class="sechead"><div class="kick"><a href="{BASE}cities-and-towns/">All 39 Cities and Towns</a> · {html.escape(t["county"])}</div><h1>{html.escape(t["name"])}</h1></div><div id="view"><p class="loading">Loading…</p></div></main>'
        out.write_text(page(f"{t['name']}, Rhode Island · The Blizzard of ’78", f"The Blizzard of 1978 in {t['name']}, Rhode Island: photographs, records, accounts and observations.", f'data-page="town" data-type="town" data-town="{html.escape(t["name"])}"', main_html, "cities-and-towns", f"{BASE}cities-and-towns/{t['slug']}/"))
    # Item viewer
    (ROOT / "item").mkdir(exist_ok=True)
    (ROOT / "item" / "index.html").write_text(page("Archive record · The Blizzard of ’78 in Rhode Island", "A catalog record in the Blizzard of 1978 Rhode Island archive.", 'data-page="item" data-type="item"', '<main id="app" class="wrap"><div id="view"><p class="loading">Loading the record…</p></div></main>', "item", f"{BASE}item/"))
    # Home
    (ROOT / "index.html").write_text(page("The Blizzard of ’78 · Rhode Island’s storm, in original records", "A digital museum of the Blizzard of 1978 in Rhode Island: original photographs, broadcasts, newspapers, government records, weather observations and personal accounts, each tied to its source.", 'data-page="home" data-type="home" class="home"', '<main id="app" class="wrap"><div id="view"><p class="loading">Loading the archive…</p></div></main>', "", BASE))
    save(DATA / "sections.json", {"sections": secs, "groups": NAV_GROUPS})
    print("pages:", len(SECTIONS) + len(towns) + 2)


if __name__ == "__main__":
    main()
