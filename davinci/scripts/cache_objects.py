"""Cache Met Open Access object details (photo URLs, accession numbers, places, periods)
for every record in data/bulk.json, into data/objects.json.

Polite: at most ~8 requests a second (the Met asks for under 80), retries with backoff,
and resumes from an existing cache so reruns only fetch what is missing.
"""
import json, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

d = Path(__file__).resolve().parents[1] / "data"
ids = [r["id"] for r in json.loads((d / "bulk.json").read_text())["records"]]
out = d / "objects.json"
cache = json.loads(out.read_text())["objects"] if out.exists() else {}
todo = [i for i in ids if i not in cache or cache[i].get("error")]
API = "https://collectionapi.metmuseum.org/public/collection/v1/objects/"
KEEP = ["accessionNumber", "isPublicDomain", "primaryImage", "primaryImageSmall", "additionalImages", "department",
        "objectName", "title", "culture", "period", "dynasty", "reign", "objectDate", "medium", "dimensions",
        "geographyType", "city", "state", "country", "region", "subregion", "locale", "excavation", "classification",
        "creditLine", "repository", "objectURL"]


def get(i):
    for attempt in range(5):
        try:
            with urllib.request.urlopen(API + i, timeout=30) as r:
                j = json.load(r)
            o = {k: j.get(k) for k in KEEP if j.get(k) not in (None, "", [])}
            o["additionalImages"] = (j.get("additionalImages") or [])[:4]
            o["tags"] = [t.get("term") for t in (j.get("tags") or []) if t.get("term")]
            return i, o
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return i, {"error": "not found at the Met (404)"}
            time.sleep(2 ** attempt)
        except Exception:
            time.sleep(2 ** attempt)
    return i, {"error": "request failed after retries"}


print(len(ids), "records;", len(todo), "to fetch")
t0 = time.time()
with ThreadPoolExecutor(4) as ex:
    for n, (i, o) in enumerate(ex.map(lambda i: (time.sleep(0.5), get(i))[1], todo), 1):
        cache[i] = o
        if n % 500 == 0:
            print(n, "fetched", round(time.time() - t0), "s")
            out.write_text(json.dumps({"source": API, "objects": cache}, ensure_ascii=False, separators=(",", ":")))
with_img = sum(1 for o in cache.values() if o.get("primaryImageSmall"))
out.write_text(json.dumps({"source": API, "fetched": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                           "objects": cache}, ensure_ascii=False, separators=(",", ":")))
print("cached", len(cache), "objects;", with_img, "with photographs;",
      sum(1 for o in cache.values() if o.get("error")), "errors")
