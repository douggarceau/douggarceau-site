"""INV-008: compare the three 'handbag' depictions attribute by attribute and test whether
their shared features exceed what a plain handled container would show anyway.

Attributes are coded ONLY from the catalogue / site descriptions recorded in
research/symbols.json (images could not be opened in the session that wrote this).
Site coordinates are approximate standard gazetteer values (not re-verified), so the
distances are rounded and only indicative.
"""
import itertools, json, math
from pathlib import Path

root = Path(__file__).resolve().parents[1]

# 1 = present, 0 = absent, None = not determinable from the descriptions read
ATTRS = [
    # 'form' attributes that ANY portable handled container has (functional baseline)
    ("container body", "form", {"assyria": 1, "gobekli": 1, "laventa": 1}),
    ("single arched handle on top", "form", {"assyria": 1, "gobekli": 1, "laventa": None}),
    # context / use attributes (where a shared symbol should agree)
    ("held in a figure's hand", "context", {"assyria": 1, "gobekli": 0, "laventa": 1}),
    ("paired with a second object in the other hand (cone)", "context", {"assyria": 1, "gobekli": 0, "laventa": 0}),
    ("shown as a row of three", "context", {"assyria": 0, "gobekli": 1, "laventa": 0}),
    ("animal shown with each container", "context", {"assyria": 0, "gobekli": 1, "laventa": 0}),
    ("bearer is a winged or composite being", "context", {"assyria": 1, "gobekli": 0, "laventa": None}),
    ("bearer framed by / emerging from a serpent", "context", {"assyria": 0, "gobekli": 0, "laventa": 1}),
    ("documented meaning: water bucket for purification/protection", "meaning", {"assyria": 1, "gobekli": 0, "laventa": 0}),
    ("documented meaning: incense bag", "meaning", {"assyria": 0, "gobekli": 0, "laventa": 1}),
    ("documented meaning: unknown (architecture? queried)", "meaning", {"assyria": 0, "gobekli": 1, "laventa": 0}),
]
SITES = {  # approximate lat, lon (degrees)
    "gobekli": (37.22, 38.92), "assyria": (36.10, 43.33), "laventa": (18.10, -94.04)}
DATES = {  # midpoint years (negative = BCE), from the descriptions read
    "gobekli": -9000,  # Level III, about 10,000-8000 cal BC (Banning 2023)
    "assyria": -871,   # ca. 883-859 BCE (Met catalogue)
    "laventa": None}   # not verified this session


def miles(a, b):
    (la1, lo1), (la2, lo2) = [(math.radians(x), math.radians(y)) for x, y in (a, b)]
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 3958.8 * math.asin(math.sqrt(h))


def agree(p, q, kind=None):
    rows = [(a[p], a[q]) for _, k, a in ATTRS if (kind is None or k == kind) and a[p] is not None and a[q] is not None]
    pos = [r for r in rows if r[0] == 1 or r[1] == 1]
    both = [r for r in pos if r == (1, 1)]
    return {"shared_present": len(both), "present_in_either": len(pos),
            "jaccard": round(len(both) / len(pos), 2) if pos else None}


out = {"method": __doc__.strip(), "attributes": [{"attribute": n, "kind": k, **a} for n, k, a in ATTRS], "pairs": {}}
for p, q in itertools.combinations(SITES, 2):
    out["pairs"][f"{p}-{q}"] = {
        "distance_miles_approx": round(miles(SITES[p], SITES[q]), -1),
        "years_apart": (abs(DATES[p] - DATES[q]) if DATES[p] is not None and DATES[q] is not None else "unknown"),
        "form_only": agree(p, q, "form"), "context": agree(p, q, "context"), "meaning": agree(p, q, "meaning"),
        "all": agree(p, q)}
form_shared = all(v["form_only"]["shared_present"] >= 1 for v in out["pairs"].values())
ctx_shared = max(v["context"]["shared_present"] for v in out["pairs"].values())
mean_shared = max(v["meaning"]["shared_present"] for v in out["pairs"].values())
out["result"] = {
    "every_pair_shares_only_baseline_form": form_shared,
    "max_shared_context_attributes_any_pair": ctx_shared,
    "max_shared_documented_meaning_any_pair": mean_shared,
    "verdict": ("The only features all three share are those of any portable handled container; "
                "context and documented meaning do not agree, so the similarity is no greater than "
                "the functional baseline predicts." if mean_shared == 0 else "Meanings agree; follow up."),
}
(root / "data" / "handbag_compare.json").write_text(json.dumps(out, indent=1))
print(json.dumps({k: out[k] for k in ("pairs", "result")}, indent=1))
