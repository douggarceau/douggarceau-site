"""Merge a research-session intake file (research/intake/*.json, format in agent/INTAKE_SCHEMA.md) into the archive data.

    python3 scripts/merge_intake.py research/intake/<file>.json

- ITEMs become data/manual_items.json entries (skipped if the URL is already in the catalog or a harvested candidate).
- EVENTs are added to data/events.json (skipped if the same source URL already supports an event on that date with the same text).
- PERSONs are added to data/memoriam.json people only when status is confirmed_by_source; others go to "uncertain".
- LEADs are added to data/leads.json with the next LEAD id (skipped if a lead with the same URL or title exists).
  Open leads whose URL now matches a catalog item are marked "obtained".
Prints what was added. Nothing is deleted.
"""
import sys, re, glob
from common import *

RI_WORDS = re.compile(r"Rhode Island|Providence|Newport|Warwick|Cranston|Pawtucket|Woonsocket|Garrahy|\bRI\b|R\.I\.|WJAR|WPRI|WTEV|WSBE|WPRO|Narragansett", re.I)
SECTION_KEYS = {"blizzard", "timeline", "photos", "television", "radio", "newspapers", "weather", "government", "garrahy", "guard", "police-fire", "i95", "coastal", "towns", "stories", "memoriam", "economy", "recovery", "then-now"}
MT = {"finding_aid": "document", "web_article": "web_article"}


LEAD_RX = [("memoriam", r"death|mortality|obituar|died|victim"), ("television", r"WJAR|WPRI|WTEV|WSBE|television|news film|Peabody|video"),
           ("radio", r"radio|WPRO|audio"), ("newspapers", r"newspaper|Journal|Herald|Cowl|Daily News|Beacon"), ("photos", r"photo|print|negative"),
           ("garrahy", r"Garrahy|governor"), ("guard", r"Guard"), ("stories", r"diary|memor|reminisc|oral")]


def lead_section(l):
    t = l["title"] + " " + l.get("what", "")
    return next((k for k, rx in LEAD_RX if re.search(rx, t, re.I)), "blizzard")


def yt_id(url):
    m = re.search(r"(?:v=|youtu\.be/)([\w-]{11})", url)
    return m.group(1) if m else None


def main(path):
    src = load(path)
    known = set()
    try:
        known |= {i["url"].rstrip("/") for i in load(DATA / "catalog.json")["items"]}
    except Exception:
        pass
    for f in glob.glob(str(CAND / "*.json")):
        known |= {c["url"].rstrip("/") for c in load(f)["records"]}
    man = load(DATA / "manual_items.json", {"items": []})
    known |= {m["url"].rstrip("/") for m in man["items"]}
    added = 0
    for i in src.get("items", []):
        u = i["url"].rstrip("/")
        if u in known:
            continue
        if i.get("section") not in SECTION_KEYS:
            i["section"] = "blizzard"
        text = " ".join([i["title"], i.get("description", ""), i.get("institution", ""), " ".join(i.get("towns", []))])
        m = {"key": "manual:" + i["url"], "title": i["title"], "url": i["url"], "media_url": i.get("media_url", ""),
             "institution": i.get("institution", ""), "catalog_id": i.get("catalog_id", ""), "creator": i.get("creator", ""),
             "date": i.get("date", ""), "media_type": MT.get(i.get("media_type"), i.get("media_type") or "document"),
             "section": i["section"], "scope": "ri" if (i.get("towns") or RI_WORDS.search(text)) else "regional",
             "towns": i.get("towns", []), "description": i.get("description", ""), "contemporary": i.get("contemporary", "retrospective"),
             "access": i.get("access_status", "external_source"), "rights": i.get("rights", "Not stated by source"),
             "verification": "awaiting_verification" if i.get("access_status") == "awaiting_verification" else "verified",
             "verified": i.get("verified", today()), "evidence": i.get("evidence", ""), "acquired": today(), "source": "research"}
        if i.get("media_type") == "finding_aid":
            m["note"] = "Catalog or finding-aid description; the material it describes is not online."
        y = yt_id(i["url"])
        if y:
            m["embed"] = "https://www.youtube-nocookie.com/embed/" + y
            m["thumb"] = f"https://i.ytimg.com/vi/{y}/hqdefault.jpg"
        elif re.search(r"\.(jpe?g|png)(\?|$)", i.get("media_url", ""), re.I) or "googleusercontent" in i.get("media_url", ""):
            m["thumb"] = i["media_url"]
        man["items"].append(m)
        known.add(u)
        added += 1
    save(DATA / "manual_items.json", man)

    ev = load(DATA / "events.json")
    sig = {(e["when"][:10], s["url"].rstrip("/"), e["event"][:40]) for e in ev["events"] for s in e["sources"]}
    ne = 0
    for e in src.get("timeline", []):
        k = (e["when"][:10], e["source_url"].rstrip("/"), e["event"][:40])
        if k in sig:
            continue
        ev["events"].append({"when": e["when"], "precision": e.get("precision", "day"), "event": e["event"], "towns": e.get("towns", []),
                             "sources": [{"title": e["source_title"], "url": e["source_url"], "kind": e.get("source_kind", "")}]})
        sig.add(k)
        ne += 1
    save(DATA / "events.json", ev)

    mem = load(DATA / "memoriam.json")
    np_ = 0
    for p in src.get("memoriam", []):
        bucket = "people" if p.get("status") == "confirmed_by_source" else "uncertain"
        mem.setdefault(bucket, [])
        if any(x["name"] == p["name"] and x.get("source_url") == p.get("source_url") for x in mem[bucket]):
            continue
        mem[bucket].append(p)
        np_ += 1
    save(DATA / "memoriam.json", mem)

    L = load(DATA / "leads.json")
    seen = {(l.get("url") or "").rstrip("/") for l in L["leads"] if l.get("url")} | {l["title"].lower() for l in L["leads"]}
    n = max(int(l["id"].split("-")[1]) for l in L["leads"]) if L["leads"] else 0
    nl = 0
    for l in src.get("leads", []):
        if (l.get("url") or "").rstrip("/") in seen and l.get("url") or l["title"].lower() in seen:
            continue
        n += 1
        L["leads"].append({"id": "LEAD-%04d" % n, "title": l["title"], "holder": l.get("holder", ""), "url": l.get("url", ""), "what": l.get("what", ""),
                           "how_to_obtain": l.get("how_to_obtain", ""), "priority": l.get("priority", "medium"), "section": l.get("section") or lead_section(l),
                           "status": "open", "logged": today()})
        seen |= {(l.get("url") or "").rstrip("/"), l["title"].lower()}
        nl += 1
    for l in L["leads"]:
        if l["status"] == "open" and l.get("url") and l["url"].rstrip("/") in known:
            l["status"] = "obtained"
            l["resolved"] = today()
    save(DATA / "leads.json", L)
    print(f"items +{added}, events +{ne}, memoriam +{np_}, leads +{nl}")


if __name__ == "__main__":
    main(sys.argv[1])
