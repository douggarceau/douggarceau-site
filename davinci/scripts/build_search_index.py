"""Build davinci/data/search_index.json for the AI Archaeology search page.

Combines, without inventing anything:
  data/bulk.json                 Met Open Access records (title, culture, place, dates, medium, tags)
  data/objects.json              Met API details for cached objects (photo, object type, period, accession)
  data/seal_motif_patterns.json  motifs the lab coded from the Met's own seal descriptions
  research/symbols.json          symbols the lab catalogued from real objects
  research/state.json            investigations that cite a record

Every record keeps its Met object number so it links back to the museum page.
"""
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IMG_PREFIX = "https://images.metmuseum.org/CRDImages/"


def load(rel, default=None):
    p = ROOT / rel
    if not p.exists():
        return default
    return json.loads(p.read_text(encoding="utf-8"))


def to_int(v):
    v = str(v if v is not None else "").strip()
    return int(v) if re.fullmatch(r"-?\d+", v) else None


def clean_title(t):
    t = (t or "").strip()
    # bulk titles sometimes carry an original-script title before an English one: "原題|English title"
    if "|" in t:
        parts = [x.strip() for x in t.split("|") if x.strip()]
        if parts:
            t = parts[-1] + (" (" + parts[0] + ")" if len(parts) > 1 else "")
    return t


def main():
    bulk = load("data/bulk.json", {"records": []})["records"]
    objects = (load("data/objects.json", {}) or {}).get("objects", {})
    seals = {str(s["id"]): s for s in (load("data/seal_motif_patterns.json", {}) or {}).get("seals", [])}
    symbols = (load("research/symbols.json", {}) or {}).get("symbols", [])
    state = load("research/state.json", {}) or {}

    # lab references: object id -> [reference labels]
    refs = {}

    def add_ref(oid, label):
        oid = str(oid)
        refs.setdefault(oid, [])
        if label not in refs[oid]:
            refs[oid].append(label)

    for inv in state.get("investigations", []):
        text = json.dumps(inv)
        for oid in set(re.findall(r"collection/search/(\d+)", text)):
            add_ref(oid, inv["id"])
    for s in symbols:
        if s.get("object_id"):
            add_ref(s["object_id"], s["id"])
    for oid in seals:
        add_ref(oid, "INV-009")

    tag_names = []
    tag_ix = {}

    def tix(name):
        if name not in tag_ix:
            tag_ix[name] = len(tag_names)
            tag_names.append(name)
        return tag_ix[name]

    out = []
    seen = set()
    for r in bulk:
        oid = str(r["id"])
        if oid in seen:
            continue
        seen.add(oid)
        o = objects.get(oid) or {}
        if o.get("error"):
            o = {}
        tags = [t.strip() for t in (r.get("tags") or "").split("|") if t.strip()]
        for t in o.get("tags") or []:
            if isinstance(t, str) and t.strip() and t.strip() not in tags:
                tags.append(t.strip())
        start, end = to_int(r.get("start")), to_int(r.get("end"))
        culture = (r.get("culture") or o.get("culture") or "").strip()
        place = (r.get("region") or "").strip() or ", ".join(x for x in [o.get("region"), o.get("country")] if x)
        img = o.get("primaryImageSmall") or ""
        if img.startswith(IMG_PREFIX):
            img = img[len(IMG_PREFIX):]
        seal = seals.get(oid)
        out.append([
            int(oid),                                   # 0 Met object number
            clean_title(r.get("title") or o.get("title")),  # 1 title
            culture,                                    # 2 culture
            place,                                      # 3 place
            start,                                      # 4 start year (negative = BCE)
            end,                                        # 5 end year
            (o.get("objectDate") or "").strip(),        # 6 date as catalogued
            (o.get("objectName") or "").strip(),        # 7 object type
            (r.get("medium") or o.get("medium") or "").strip(),  # 8 material
            [tix(t) for t in tags],                     # 9 symbol tags
            img,                                        # 10 photo
            (o.get("accessionNumber") or "").strip(),   # 11 accession
            (o.get("period") or "").strip(),            # 12 period
            seal["description"] if seal else "",        # 13 seal scene as described by the Met (lab-coded)
            seal["codes"] if seal else [],              # 14 motifs the lab coded on that seal
            refs.get(oid, []),                          # 15 lab references
        ])

    labsyms = [{
        "id": s["id"], "object": s.get("object_id"), "civilization": s.get("civilization"),
        "date": s.get("date"), "origin": s.get("origin"), "where": s.get("location"),
        "interpretation": s.get("established_interpretation"), "source": s.get("source"),
        "image": s.get("image"), "confidence": s.get("confidence"),
    } for s in symbols]
    invs = [{"id": i["id"], "title": i["title"], "status": i.get("status", "")} for i in state.get("investigations", [])]

    doc = {
        "built": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "Metropolitan Museum of Art Open Access (public domain records)",
        "fields": ["id", "title", "culture", "place", "start", "end", "date", "type", "material", "tags", "photo",
                   "accession", "period", "seal_scene", "seal_motifs", "lab_refs"],
        "photo_prefix": IMG_PREFIX,
        "record_url": "https://www.metmuseum.org/art/collection/search/",
        "tags": tag_names,
        "records": out,
        "lab_symbols": labsyms,
        "investigations": invs,
    }
    path = ROOT / "data" / "search_index.json"
    if path.exists():
        try:
            old = json.loads(path.read_text(encoding="utf-8"))
            old_built = old.pop("built", None)
            if old == {k: v for k, v in doc.items() if k != "built"}:
                print(f"search index unchanged ({len(out)} records), kept build time {old_built}")
                return
        except ValueError:
            pass
    path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(out)} records, {len(tag_names)} tags, {sum(1 for x in out if x[10])} with photos -> {path} ({path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
