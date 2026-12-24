"""Build the public catalog from harvested candidates, curation decisions and manually verified items.

Inputs : data/candidates/*.json, data/curation.json, data/manual_items.json, data/ids.json (persistent ID registry)
Outputs: data/catalog.json (published items), data/excluded.json (rejected candidates with reasons),
         data/stats.json (actual counts), data/ids.json (updated; IDs are never reused or renumbered)
"""
import json, re, glob
from collections import Counter
from common import *

ACCESS = ["digitized_available", "external_source", "cataloged_not_digitized", "restricted_copyright", "awaiting_verification", "awaiting_permission"]
SECTIONS = ["blizzard", "timeline", "photos", "television", "radio", "newspapers", "weather", "government", "garrahy", "guard", "police-fire", "i95", "coastal", "towns", "stories", "memoriam", "economy", "recovery", "then-now"]
OPEN_RIGHTS = re.compile(r"public domain|^pd|cc0|cc[- ]by|creative commons|no known (copyright )?restrictions|u\.s\. government", re.I)
STORM_WORD = re.compile(r"blizzard|storm of .?78", re.I)


def section_for(c):
    mt = c.get("media_type", "")
    if mt in ("photograph", "still image"):
        return "photos"
    if mt in ("video", "moving image", "motion pictures", "home_movie"):
        return "television"
    if mt in ("audio", "sound recordings"):
        return "radio"
    if mt in ("newspaper", "newspapers"):
        return "newspapers"
    return "blizzard"


def norm_media(mt):
    mt = (mt or "").lower()
    return {"still image": "photograph", "moving image": "video", "motion pictures": "video", "sound recordings": "audio", "newspapers": "newspaper",
            "albums (books)": "photograph", "mixed material": "oral_history", "text": "document"}.get(mt, mt or "document")


def access_for(c):
    if c["source"] == "commons" and OPEN_RIGHTS.search(c.get("rights", "")):
        return "digitized_available"
    if c["source"] == "ia" and OPEN_RIGHTS.search(c.get("rights", "")):
        return "digitized_available"
    if c["source"] in ("fema",):
        return "digitized_available"
    return "external_source"


MONTHS = {m: i for i, m in enumerate(["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"], 1)}


def commons_date(c):
    """Commons 'date' is often an upload or scan date. Prefer a creation date stated in the description;
    for files in the 1978 blizzard category with only a 2000s upload date, use February 1978 and say so."""
    d, desc = (c.get("date") or "").strip(), c.get("description", "")
    m = re.search(r"Date:\s*(1978)\s+([A-Za-z]+)(?:\s+(\d{1,2}))?", desc)
    if m and m.group(2).lower() in MONTHS:
        return "1978-%02d" % MONTHS[m.group(2).lower()] + ("-%02d" % int(m.group(3)) if m.group(3) else ""), "creation date from the source's own catalog data in the description"
    m = re.match(r"(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?$", d) or None
    if m and m.group(2).lower() in MONTHS and (m.group(3) or "1978") == "1978":
        return "1978-%02d-%02d" % (MONTHS[m.group(2).lower()], int(m.group(1))), ""
    m = re.match(r"([A-Za-z]+)\s+(\d{1,2}),?\s+(1978)$", d)
    if m and m.group(1).lower() in MONTHS:
        return "1978-%02d-%02d" % (MONTHS[m.group(1).lower()], int(m.group(2))), ""
    m = re.match(r"([A-Za-z]+)\s+(1978)$", d)
    if m and m.group(1).lower() in MONTHS:
        return "1978-%02d" % MONTHS[m.group(1).lower()], ""
    if re.match(r"(19[89]\d|20\d\d)", d) and "Northeastern United States blizzard of 1978" in c.get("subjects", "") and re.search(r"Flickr|scan|uploaded|1978", desc + c.get("subjects", ""), re.I) and not re.search(r"\b(19[89]\d|20\d\d) in ", c.get("subjects", "")):
        return "1978-02", f"Commons gives {d}, which is the upload or scan date; dated February 1978 by its blizzard category"
    return d, ""


def auto_decision(c):
    """Automatic relevance rules. Returns (include, reason, overrides)."""
    s = c["source"]
    text = " ".join([c["title"], c["description"], c["subjects"]])
    if s == "fema":
        return True, "Federal declaration for Rhode Island, February 1978", {"scope": "ri", "section": "government", "contemporary": "contemporary"}
    if s == "dc":
        if STORM_WORD.search(c["title"] + " " + c["subjects"] + " " + c["description"]) and "1978" in (c["date"] + c["title"] + c["description"]):
            return True, "Digital Commonwealth record of the February 1978 blizzard", {"scope": "ri" if c["ri_signal"] else "regional", "contemporary": "contemporary" if c["date"].startswith("1978") else "retrospective"}
        return False, "Digital Commonwealth result not dated 1978 or not about the blizzard", {}
    if s == "commons":
        cats = c["subjects"]
        nd, why = commons_date(c)
        c["date"], c["date_note"] = nd, why
        if "Northeastern United States blizzard of 1978" in cats or (STORM_WORD.search(text) and re.search(r"1978|'78", text) and not c["exclude_signal"] and re.search(r"New England|Massachusetts|Rhode Island|Boston|Connecticut|Northeast", text)):
            return True, "Wikimedia Commons file of the February 1978 Northeastern blizzard", {"scope": "ri" if c["ri_signal"] else "regional", "contemporary": "contemporary" if c["date"].startswith("1978") else "retrospective"}
        return False, "Commons search hit not about the February 1978 Northeastern blizzard", {}
    return False, "Not selected by curation (not about the February 1978 New England blizzard, or not yet reviewed)", {}


def main():
    cur = load(DATA / "curation.json", {})
    inc = cur.get("include", {})
    ids = load(DATA / "ids.json", {"next": 1, "ids": {}})
    items, excluded, dups = [], [], []

    def assign(key):
        if key not in ids["ids"]:
            ids["ids"][key] = "BLZ-%06d" % ids["next"]
            ids["next"] += 1
        return ids["ids"][key]

    cands = []
    for f in sorted(glob.glob(str(CAND / "*.json"))):
        cands += load(f)["records"]
    by_key = {c["key"]: c for c in cands}

    for c in cands:
        dec = inc.get(c["key"])
        if c["source"] == "brown" and c.get("collection") == "Brown Daily Herald":
            arts = cur.get("brown_daily_herald_articles", {}).get(c["key"])
            if not arts:
                excluded.append({"key": c["key"], "title": c["title"], "reason": "Brown Daily Herald issue with no storm article identified"})
                continue
            dec = {"scope": "ri", "section": "newspapers", "contemporary": "contemporary", "towns": ["Providence"]}
        if dec and dec.get("exclude"):
            excluded.append({"key": c["key"], "title": c["title"], "reason": dec["exclude"]})
            continue
        if dec and dec.get("duplicate_of"):
            dups.append({"key": c["key"], "duplicate_of": dec["duplicate_of"], "title": c["title"], "url": c["url"]})
            continue
        if dec is None:
            ok, reason, dec = auto_decision(c)
            if not ok:
                excluded.append({"key": c["key"], "title": c["title"], "url": c["url"], "reason": reason})
                continue
        mt = norm_media(dec.get("media_type") or c.get("media_type"))
        it = {
            "id": assign(c["key"]), "key": c["key"], "title": c["title"].strip() or "(untitled)", "url": c["url"],
            "media_url": c.get("media_url", ""), "thumb": c.get("thumb", ""), "institution": c["institution"], "catalog_id": c["catalog_id"],
            "creator": c.get("creator", ""), "date": dec.get("date") or c.get("date", ""), "media_type": mt,
            "section": dec.get("section") or section_for({"media_type": mt}), "scope": dec.get("scope", "regional"),
            "towns": dec.get("towns") or c.get("towns") or [], "description": c.get("description", ""),
            "contemporary": dec.get("contemporary") or ("contemporary" if str(c.get("date", "")).startswith("1978") else "retrospective"),
            "access": dec.get("access") or access_for(c), "rights": dec.get("rights") or c.get("rights") or "Not stated by source",
            "verification": dec.get("verification", "verified_catalog_record"), "acquired": c.get("harvested", today()), "source": c["source"],
            "collection": c.get("collection", ""), "note": dec.get("note", "") or (("Date: " + c["date_note"] + ".") if c.get("date_note") else ""),
        }
        if c.get("sha1"):
            it["checksum"] = "sha1:" + c["sha1"]
        if c.get("runtime"):
            it["duration"] = c["runtime"]
        if c.get("license_url"):
            it["license_url"] = c["license_url"]
        if c.get("credit"):
            it["credit"] = c["credit"]
        if c.get("designated"):
            it["designated_areas"] = c["designated"]
        if dec.get("duplicate_group"):
            it["duplicate_group"] = dec["duplicate_group"]
        if c["source"] == "ia" and mt in ("video", "audio", "home_movie"):
            it["embed"] = "https://archive.org/embed/" + c["catalog_id"]
        items.append(it)
        # Article-level records for Brown Daily Herald issues
        if c["source"] == "brown" and c.get("collection") == "Brown Daily Herald":
            for a in cur["brown_daily_herald_articles"][c["key"]]:
                k = c["key"] + "#" + re.sub(r"[^a-z0-9]+", "-", a.lower()).strip("-")[:60]
                items.append({**it, "id": assign(k), "key": k, "title": a, "media_type": "photograph" if a.startswith("Photo:") else "newspaper_article",
                              "section": cur.get("brown_article_sections", {}).get(a, "newspapers"), "parent": it["id"], "thumb": it["thumb"],
                              "description": f"{'Photograph' if a.startswith('Photo:') else 'Article'} in The Brown Daily Herald, {c['date']} (Providence). Read it in the digitized issue at Brown University Library."})

    # Manually verified items (from research sessions)
    for m in load(DATA / "manual_items.json", {"items": []})["items"]:
        k = m["key"]
        if k in by_key:
            continue
        it = {"verification": "verified_catalog_record", "source": "research", "thumb": "", "media_url": "", "towns": [], "note": ""}
        it.update(m)
        it["id"] = assign(k)
        it["media_type"] = norm_media(it.get("media_type"))
        for alternate in it.get("alternate_sources", []):
            dups.append({"key": alternate["key"], "duplicate_of": k,
                         "title": alternate["title"], "url": alternate["url"]})
        items.append(it)

    files = load(DATA / "files.json", {"files": {}})["files"]
    for it in items:
        f = files.get(it["key"])
        if f:
            it["local_file"] = f["path"]
            it["checksum"] = "sha256:" + f["sha256"]
            it["access"] = "digitized_available"
            it["thumb"] = f.get("preview", it.get("thumb", ""))
            it["preserved"] = f["retrieved"]

    # Acquisition date = the day an item first entered the catalog (kept in the ID registry; never moves forward).
    first = ids.setdefault("first_acquired", {})
    for it in items:
        first.setdefault(it["key"], it.get("acquired") or today())
        it["acquired"] = first[it["key"]]

    # Rhode Island only (owner's instruction, 2026-12-06): material about the storm elsewhere is not published.
    # Harvested candidates are kept, and permanent IDs stay reserved, so this can be reversed.
    for it in [i for i in items if i["scope"] != "ri"]:
        excluded.append({"key": it["key"], "title": it["title"], "url": it["url"], "id_reserved": it["id"],
                         "reason": "Not Rhode Island material (the archive holds Rhode Island items only)"})
    items = [i for i in items if i["scope"] == "ri"]

    items.sort(key=lambda x: x["id"])
    for it in items:
        assert it["access"] in ACCESS, (it["id"], it["access"])
        assert it["section"] in SECTIONS, (it["id"], it["section"])

    def cnt(f):
        return dict(Counter(f(i) for i in items).most_common())
    stats = {
        "generated": today(), "total_items": len(items),
        "rhode_island_items": sum(1 for i in items if i["scope"] == "ri"), "regional_context_items": sum(1 for i in items if i["scope"] != "ri"),
        "by_section": cnt(lambda i: i["section"]), "by_media_type": cnt(lambda i: i["media_type"]), "by_institution": cnt(lambda i: i["institution"]),
        "by_access": {a: sum(1 for i in items if i["access"] == a) for a in ACCESS}, "by_period": cnt(lambda i: i["contemporary"]),
        "by_scope": cnt(lambda i: i["scope"]), "by_verification": cnt(lambda i: i["verification"]),
        "towns_with_items": len({t for i in items for t in i["towns"]}),
        "candidates_reviewed": len(cands), "excluded": len(excluded), "duplicates": len(dups),
        "leads_open": sum(1 for l in load(DATA / "leads.json", {"leads": []})["leads"] if l["status"] == "open"),
        "leads_obtained": sum(1 for l in load(DATA / "leads.json", {"leads": []})["leads"] if l["status"] == "obtained"),
        "towns_with_items_list": sorted({t for i in items for t in i["towns"]}),
        "target": 10000, "target_note": "Initial acquisition target. Counts are computed from data/catalog.json; the target has not been reached until total_items says so.",
    }
    save(DATA / "catalog.json", {"generated": today(), "count": len(items), "items": items})
    save(DATA / "excluded.json", {"generated": today(), "excluded": excluded, "duplicates": dups})
    save(DATA / "stats.json", stats)
    save(DATA / "ids.json", ids)
    print(json.dumps({k: stats[k] for k in ("total_items", "rhode_island_items", "regional_context_items", "by_access", "candidates_reviewed", "excluded", "duplicates")}, indent=1))


if __name__ == "__main__":
    main()
