"""Harvest candidate records about the Blizzard of 1978 from public catalog APIs.

Each source adapter writes data/candidates/<source>.json: a list of normalized
candidate records. Nothing here decides publication; curate.py applies relevance
rules plus the human/agent decisions in data/curation.json.

Usage: python3 harvest.py [source ...]   (default: all)
"""
import re, sys, time, json
from common import *

TOWNS = ["Barrington","Bristol","Burrillville","Central Falls","Charlestown","Coventry","Cranston","Cumberland","East Greenwich","East Providence","Exeter","Foster","Glocester","Hopkinton","Jamestown","Johnston","Lincoln","Little Compton","Middletown","Narragansett","New Shoreham","Newport","North Kingstown","North Providence","North Smithfield","Pawtucket","Portsmouth","Providence","Richmond","Scituate","Smithfield","South Kingstown","Tiverton","Warren","Warwick","West Greenwich","West Warwick","Westerly","Woonsocket"]
# Villages and landmarks that map unambiguously to one RI municipality.
PLACES = {"Block Island":"New Shoreham","Wakefield":"South Kingstown","Peace Dale":"South Kingstown","Matunuck":"South Kingstown","Kingston, R":"South Kingstown","Galilee":"Narragansett","Point Judith":"Narragansett","Misquamicut":"Westerly","Watch Hill":"Westerly","Oakland Beach":"Warwick","Conimicut":"Warwick","Apponaug":"Warwick","Pawtuxet":"Warwick","T.F. Green":"Warwick","Quonset":"North Kingstown","Wickford":"North Kingstown","Davisville":"North Kingstown","Riverside, R":"East Providence","Rumford":"East Providence","Greenville, R":"Smithfield","Pascoag":"Burrillville","Harrisville, R":"Burrillville","Chepachet":"Glocester","Ashaway":"Hopkinton","Hope Valley":"Hopkinton","Shannock":"Charlestown","Arctic, R":"West Warwick","Valley Falls":"Cumberland","Slatersville":"North Smithfield","Fruit Hill":"North Providence","Federal Hill":"Providence","College Hill":"Providence","Fox Point":"Providence","Kennedy Plaza":"Providence","Narragansett Bay":None,"Conanicut":"Jamestown","Sakonnet":"Little Compton","Adamsville":"Little Compton","Weekapaug":"Westerly","Quonochontaug":"Charlestown","Pawcatuck":None}
RI_RE = re.compile(r"Rhode Island|\bR\.\s?I\.|, RI\b|\bRI\b(?! ?[-#])|Providence|Pawtucket|Woonsocket|Cranston|Narragansett|Warwick|Westerly|Garrahy|Block Island|Newport, R|Galilee|Misquamicut|Burrillville|Smithfield|Tiverton|Jamestown, R|WJAR|WPRI|WPRO|WEAN|WLNE|WTEV|WSBE", re.I)
STORM_RE = re.compile(r"blizzard|storm of .?78|great storm of 1978|snowstorm.*1978|1978.*snowstorm|\b78 storm", re.I)
EXCL_RE = re.compile(r"Ohio|Indiana|Michigan|Chicago|Illinois|Wisconsin|Kentucky|Iowa|Minnesota|1978/79|1978-79|Katastrophenwinter|Schneekatastrophe|Grateful Dead|Ozzy|Blizzard v\.|Blizzard of Ozz|World of Warcraft|Blizzard Entertainment|Scotland|geograph\.org\.uk", re.I)

def towns_in(text):
    found = []
    for t in TOWNS:
        if re.search(r"\b%s\b" % re.escape(t), text):
            found.append(t)
    for p, t in PLACES.items():
        if t and p in text and t not in found:
            found.append(t)
    # Drop ambiguous names unless Rhode Island context is present
    ambiguous = {"Bristol","Warren","Lincoln","Richmond","Portsmouth","Newport","Jamestown","Exeter","Scituate","Charlestown","Cumberland","Coventry","Foster","Warwick","Middletown","Barrington","Johnston","Smithfield"}
    if not re.search(r"Rhode Island|\bR\.\s?I\.|, RI\b", text):
        found = [t for t in found if t not in ambiguous]
    return found

def first(v):
    if isinstance(v, list):
        return v[0] if v else ""
    return v or ""

def joined(v):
    return "; ".join(v) if isinstance(v, list) else (v or "")

def cand(**kw):
    base = dict(key="", source="", institution="", title="", url="", media_url="", thumb="", catalog_id="",
                creator="", date="", media_type="", description="", subjects="", rights="", collection="", harvested=today())
    base.update(kw)
    text = " ".join(str(base[k]) for k in ("title", "description", "subjects", "collection"))
    base["towns"] = towns_in(text)
    base["ri_signal"] = bool(RI_RE.search(text))
    base["storm_signal"] = bool(STORM_RE.search(text))
    base["exclude_signal"] = bool(EXCL_RE.search(text))
    return base

# ---------------------------------------------------------------- Internet Archive
IA_QUERIES = [
    '"blizzard of 78" OR "blizzard of \'78" OR "blizzard of 1978" OR "1978 blizzard"',
    'blizzard AND 1978 AND ("rhode island" OR providence OR warwick OR newport OR narragansett OR westerly)',
    'blizzard AND ("rhode island" OR garrahy)',
    'title:(blizzard) AND date:[1978-01-01 TO 1978-12-31]',
    '"storm of 78" OR "storm of \'78" OR "great storm of 1978"',
    'subject:"Blizzard of 1978" OR subject:"Blizzards -- New England"',
    'blizzard AND 1978 AND (boston OR "new england" OR massachusetts OR connecticut)',
    '"blizzard" AND "february 1978"',
]
IA_MT = {"movies": "video", "audio": "audio", "texts": "document", "image": "photograph", "etree": "audio", "software": "other", "data": "dataset"}

def harvest_ia():
    seen, out = set(), []
    fl = ["identifier", "title", "mediatype", "date", "creator", "description", "subject", "collection", "licenseurl", "rights", "publicdate", "runtime"]
    for q in IA_QUERIES:
        page = 1
        while True:
            d = get_json("https://archive.org/advancedsearch.php", {"q": q, "fl[]": fl, "rows": 500, "page": page, "output": "json"})
            docs = d["response"]["docs"]
            for x in docs:
                i = x["identifier"]
                if i in seen:
                    continue
                seen.add(i)
                desc = re.sub(r"<[^>]+>", " ", joined(x.get("description")))
                desc = re.sub(r"\s+", " ", desc).strip()[:1500]
                out.append(cand(key="ia:" + i, source="ia", institution="Internet Archive", title=first(x.get("title")),
                                url="https://archive.org/details/" + i, thumb="https://archive.org/services/img/" + i,
                                catalog_id=i, creator=joined(x.get("creator")), date=str(first(x.get("date")))[:10],
                                media_type=IA_MT.get(x.get("mediatype"), "other"), description=desc,
                                subjects=joined(x.get("subject")), rights=first(x.get("rights")) or first(x.get("licenseurl")),
                                collection=joined(x.get("collection")), runtime=first(x.get("runtime"))))
            if len(docs) < 500:
                break
            page += 1
        time.sleep(1)
    return out

# ---------------------------------------------------------------- Wikimedia Commons
COMMONS_API = "https://commons.wikimedia.org/w/api.php"

def commons_members(cat, depth=2, seen=None):
    seen = seen if seen is not None else set()
    files = []
    cont = {}
    while True:
        d = get_json(COMMONS_API, dict(action="query", list="categorymembers", cmtitle=cat, cmlimit=500, format="json", **cont))
        for m in d["query"]["categorymembers"]:
            if m["ns"] == 6:
                files.append(m["title"])
            elif m["ns"] == 14 and depth > 0 and m["title"] not in seen:
                seen.add(m["title"])
                files += commons_members(m["title"], depth - 1, seen)
        if "continue" not in d:
            break
        cont = {"cmcontinue": d["continue"]["cmcontinue"]}
        time.sleep(1)
    return files

def harvest_commons():
    titles = set(commons_members("Category:Northeastern United States blizzard of 1978"))
    for q in ["blizzard 1978 rhode island", "blizzard of 1978", "blizzard of '78", "1978 blizzard", "blizzard 1978 providence", "blizzard 1978 new england", "February 1978 snow Rhode Island"]:
        d = get_json(COMMONS_API, dict(action="query", list="search", srsearch=q, srnamespace=6, srlimit=100, format="json"))
        titles.update(m["title"] for m in d["query"]["search"])
        time.sleep(2)
    titles = sorted(titles)
    out = []
    for i in range(0, len(titles), 40):
        batch = titles[i:i + 40]
        d = get_json(COMMONS_API, dict(action="query", titles="|".join(batch), prop="imageinfo|categories", iiprop="url|extmetadata|sha1|size|mime",
                                       iiurlwidth=960, cllimit=500, format="json"))
        for p in d["query"]["pages"].values():
            ii = (p.get("imageinfo") or [{}])[0]
            em = ii.get("extmetadata", {})
            g = lambda k: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", str(em.get(k, {}).get("value", "")))).strip()
            cats = [c["title"].replace("Category:", "") for c in p.get("categories", [])]
            mime = ii.get("mime", "")
            mt = "photograph" if mime.startswith("image/") else ("document" if "pdf" in mime else "other")
            out.append(cand(key="commons:" + p["title"], source="commons", institution="Wikimedia Commons", title=g("ObjectName") or p["title"][5:],
                            url=ii.get("descriptionurl", ""), media_url=ii.get("url", ""), thumb=ii.get("thumburl", ""), catalog_id=p["title"],
                            creator=g("Artist"), date=(lambda d: d[:10] if re.match(r"\d{4}-\d\d", d) else re.sub(r"^Taken (on|in) ", "", d)[:40])(g("DateTimeOriginal").strip()), media_type=mt, description=g("ImageDescription")[:1500],
                            subjects="; ".join(cats), rights=g("LicenseShortName") or g("UsageTerms"), license_url=g("LicenseUrl"),
                            credit=g("Credit")[:300], sha1=ii.get("sha1", ""), width=ii.get("width"), height=ii.get("height")))
        time.sleep(2)
    return out

# ---------------------------------------------------------------- Brown Digital Repository
def harvest_brown():
    out = []
    # Brown Daily Herald issues, February-April 1978, with article titles mentioning the storm
    d = get_json("https://repository.library.brown.edu/api/search/", dict(q='primary_title:"Brown Daily Herald" AND dateIssued:[1978-02-01T00:00:00Z TO 1978-04-30T00:00:00Z]', rows=200,
                 fl="pid,primary_title,dateIssued,mods_constituent_display_ssim,mods_title_full_primary_tsi,mods_title_part_volume_ssi"))
    for x in d["response"]["docs"]:
        arts = [a.rstrip(":") for a in x.get("mods_constituent_display_ssim", [])]
        storm = [a for a in arts if re.search(r"blizzard|snow|storm|garrahy|national guard|emergency|plow|shovel", a, re.I)]
        date = x.get("dateIssued", "")[:10]
        out.append(cand(key=x["pid"], source="brown", institution="Brown University Library", title="The Brown Daily Herald, " + date,
                        url="https://repository.library.brown.edu/studio/item/" + x["pid"] + "/", thumb="https://repository.library.brown.edu/viewers/image/thumbnail/" + x["pid"] + "/",
                        media_url="https://repository.library.brown.edu/storage/" + x["pid"] + "/PDF/", catalog_id=x["pid"], creator="The Brown Daily Herald",
                        date=date, media_type="newspaper", description=("Articles in this issue that concern the storm: " + "; ".join(storm)) if storm else "No article titles in this issue mention the storm.",
                        subjects="; ".join(arts[:80]), rights="Brown Daily Herald; reproduction rights per Brown University Library", collection="Brown Daily Herald",
                        storm_articles=storm, towns_hint=["Providence"]))
    # Everything else mentioning the blizzard
    d = get_json("https://repository.library.brown.edu/api/search/", dict(q='(blizzard OR "storm of 78") AND NOT primary_title:"Brown Daily Herald"', rows=200,
                 fl="pid,primary_title,dateCreated,mods_type_of_resource,abstract,ir_collection_name,keyword,mods_access_condition_use_text_tsim,creator"))
    for x in d["response"]["docs"]:
        out.append(cand(key=x["pid"], source="brown", institution="Brown University Library", title=x.get("primary_title", ""),
                        url="https://repository.library.brown.edu/studio/item/" + x["pid"] + "/", thumb="https://repository.library.brown.edu/viewers/image/thumbnail/" + x["pid"] + "/",
                        catalog_id=x["pid"], creator=joined(x.get("creator")), date=str(x.get("dateCreated", ""))[:10], media_type=first(x.get("mods_type_of_resource")) or "document",
                        description=joined(x.get("abstract"))[:1500], subjects=joined(x.get("keyword")), rights=joined(x.get("mods_access_condition_use_text_tsim")),
                        collection=joined(x.get("ir_collection_name"))))
    return out

# ---------------------------------------------------------------- Digital Commonwealth (Massachusetts; regional context + any RI items)
def harvest_dc():
    out, page = [], 1
    while True:
        d = get_json("https://www.digitalcommonwealth.org/search.json", {"q": "blizzard 1978", "per_page": 100, "page": page})
        for x in d["data"]:
            a = x["attributes"]
            g = lambda k: joined(a.get(k))
            out.append(cand(key="dc:" + x["id"], source="dc", institution=g("institution_name_ssi") or "Digital Commonwealth",
                            title=g("title_info_primary_tsi"), url="https://www.digitalcommonwealth.org/search/" + x["id"],
                            thumb="https://www.digitalcommonwealth.org/thumbnail/" + x["id"], catalog_id=x["id"], creator=g("name_tsim"),
                            date=g("date_edtf_ssm") or g("date_tsim"), media_type="photograph" if "Photographs" in g("genre_basic_ssim") else (g("genre_basic_ssim") or "document").lower(),
                            description=(g("abstract_tsi") or g("note_tsim"))[:1500], subjects=g("subject_facet_ssim") + "; " + g("subject_geographic_sim"),
                            rights=g("rights_ssm") or g("license_ssm"), collection=g("related_item_host_ssim") or g("collection_name_ssim")))
        if page >= d["meta"]["pages"]["total_pages"]:
            break
        page += 1
        time.sleep(1)
    return out

# ---------------------------------------------------------------- Open Library (books)
def harvest_books():
    out, seen = [], set()
    for q in ["blizzard of 1978", "blizzard of 78", "blizzard 1978 rhode island", "great blizzard 1978 new england", "new england storms blizzard 1978"]:
        d = get_json("https://openlibrary.org/search.json", {"q": q, "limit": 100, "fields": "key,title,author_name,first_publish_year,publisher,isbn,subject,ia"})
        for x in d["docs"]:
            if x["key"] in seen:
                continue
            seen.add(x["key"])
            out.append(cand(key="ol:" + x["key"], source="openlibrary", institution="Open Library", title=x.get("title", ""),
                            url="https://openlibrary.org" + x["key"], catalog_id=x["key"], creator=joined(x.get("author_name")),
                            date=str(x.get("first_publish_year", "")), media_type="book", description="Publisher: " + joined((x.get("publisher") or [])[:3]),
                            subjects=joined((x.get("subject") or [])[:30]), rights="In copyright (book)", isbn=(x.get("isbn") or [""])[0], ia=(x.get("ia") or [])[:3]))
        time.sleep(1)
    return out

# ---------------------------------------------------------------- FEMA declarations
def harvest_fema():
    out = []
    d = get_json("https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries", {"$filter": "state eq 'RI' and declarationDate ge '1978-01-01T00:00:00.000Z' and declarationDate le '1978-12-31T00:00:00.000Z'"})
    seen = set()
    for x in d["DisasterDeclarationsSummaries"]:
        n = x["femaDeclarationString"]
        counties = sorted({y["designatedArea"] for y in d["DisasterDeclarationsSummaries"] if y["femaDeclarationString"] == n})
        if n in seen:
            continue
        seen.add(n)
        out.append(cand(key="fema:" + n, source="fema", institution="Federal Emergency Management Agency (OpenFEMA)", title=f"{n}: {x['declarationTitle'].title()} — {x['declarationType']} declaration for Rhode Island",
                        url="https://www.fema.gov/disaster/" + str(x["disasterNumber"]), catalog_id=n, creator="Federal Disaster Assistance Administration / FEMA records",
                        date=x["declarationDate"][:10], media_type="document",
                        description=f"Federal {('major disaster' if x['declarationType']=='DR' else 'emergency')} declaration {n}, incident {x['incidentType']}, incident period {x['incidentBeginDate'][:10]} to {(x.get('incidentEndDate') or '')[:10]}. Designated areas: {', '.join(counties)}.",
                        subjects="Rhode Island; " + x["incidentType"], rights="U.S. government record (public domain)", collection="OpenFEMA Disaster Declarations Summaries v2",
                        fema=x, designated=counties))
    return out

SOURCES = {"ia": harvest_ia, "commons": harvest_commons, "brown": harvest_brown, "dc": harvest_dc, "books": harvest_books, "fema": harvest_fema}

if __name__ == "__main__":
    names = sys.argv[1:] or list(SOURCES)
    for n in names:
        try:
            rows = SOURCES[n]()
        except Exception as e:
            print(f"{n}: FAILED {e!r}; keeping previous candidates")
            continue
        if not rows:
            print(f"{n}: no rows; keeping previous candidates")
            continue
        save(CAND / f"{n}.json", {"source": n, "harvested": today(), "count": len(rows), "records": rows})
        print(f"{n}: {len(rows)} candidates")
