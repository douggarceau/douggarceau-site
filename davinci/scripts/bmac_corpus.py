"""INV-010: build the coding sheet for the Met's BMAC stamp seals and a fixed discovery/held-out split.

Reads data/bulk.json and data/objects.json (no network). Writes data/bmac_corpus.json with one row per seal
(Met id, accession number, title, size, photo URLs, blank design fields to be coded from the photographs),
a split fixed by a hash of the Met id (so it cannot be tuned after seeing designs), and the smallest number
of chiral designs at which prediction C2 (>= 75% one direction, two-sided binomial p < 0.05) could pass.
"""
import hashlib, json
from math import comb
from pathlib import Path

d = Path(__file__).resolve().parents[1] / "data"
bulk = json.loads((d / "bulk.json").read_text())["records"]
objs = json.loads((d / "objects.json").read_text())["objects"]


def split(mid):
    return "held-out" if int(hashlib.sha256(mid.encode()).hexdigest(), 16) % 2 else "discovery"


rows = []
for r in bulk:
    if not r["culture"].startswith("Bactria"):
        continue
    o = objs.get(r["id"], {})
    rows.append(dict(id=r["id"], accession=o.get("accessionNumber"), title=r["title"], medium=r["medium"],
                     dimensions=o.get("dimensions"), image=o.get("primaryImage"),
                     image_small=o.get("primaryImageSmall"), extra_images=len(o.get("additionalImages") or []),
                     page=o.get("objectURL") or r["url"], split=split(r["id"]),
                     compartmented=("ompartment" in r["title"]) or None,
                     code=dict(view=None, outline=None, rotation_order=None, mirror=None, chiral_direction=None)))


def two_sided_p(k, n):
    lo = min(k, n - k)
    p = sum(comb(n, i) for i in range(0, lo + 1)) / 2 ** n
    return min(1.0, 2 * p)


# smallest n at which a 75% split (rounded up) gives p < 0.05, and the p at each n
power = []
for n in range(4, 31):
    k = -(-3 * n // 4)
    power.append(dict(n=n, majority=k, p=round(two_sided_p(k, n), 4)))
min_n = next(x["n"] for x in power if x["p"] < 0.05)

out = dict(
    investigation="INV-010",
    source="data/bulk.json + data/objects.json (Met open access)",
    seals=len(rows),
    titled_compartmented=sum(1 for x in rows if x["compartmented"]),
    with_photo=sum(1 for x in rows if x["image"]),
    split_counts={s: sum(1 for x in rows if x["split"] == s) for s in ("discovery", "held-out")},
    titles_with_design_words=sorted({x["title"] for x in rows if ":" in x["title"] or " with " in x["title"]}),
    c2_minimum_chiral_designs=min_n,
    c2_power_table=power,
    rows=rows,
)
(d / "bmac_corpus.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print(json.dumps({k: v for k, v in out.items() if k not in ("rows", "c2_power_table")}, indent=1))
print([x for x in power if x["n"] in (6, 8, 10, 12, 16, 20)])
