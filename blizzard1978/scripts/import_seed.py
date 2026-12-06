"""One-time import of the founder's seed research (data/records.json and research/seed/seed_catalog.json,
committed to main on 2026-12-06 before this archive's catalog existed) as leads for the research agent.

Seed entries are not published as archive items until the agent has opened and verified each one;
entries whose URL already matches a catalog item are skipped. The seed files themselves are kept unchanged.
"""
import json
from common import *
import merge_intake

recs = load(DATA / "records.json")
seed = load(ROOT / "research" / "seed" / "seed_catalog.json")
leads = []
for r in recs["records"]:
    leads.append({"title": r["title"], "holder": r.get("source", ""), "url": r.get("url", ""),
                  "what": f"From the founder's seed research ({r['id']}, {r.get('category', '')}, {r.get('era', '')}): {r.get('notes', '')}. Seed status: {r.get('review_status') or r.get('status', '')}.",
                  "how_to_obtain": "Open the source, verify it concerns the February 1978 blizzard in Rhode Island, then catalog it (or record why not).", "priority": "medium"})
for i in seed["items"]:
    leads.append({"title": i["title"], "holder": i.get("kind", ""), "url": i.get("url", ""),
                  "what": f"From the founder's seed catalog ({i['id']}): {i.get('description', '')} Seed status: {i.get('status', '')}.",
                  "how_to_obtain": "Open and verify; catalog the specific holdings it points to.", "priority": "medium"})
out = ROOT / "research" / "intake" / "seed-import.json"
save(out, {"agent": "founder seed research import", "searched": [], "items": [], "timeline": [], "memoriam": [], "leads": leads})
merge_intake.main(str(out))
