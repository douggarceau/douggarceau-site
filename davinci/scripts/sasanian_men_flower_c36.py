"""INV-013 cycle 36: score H-062 predictions M1-M3 (data/sasanian_men_flower_prereg.json,
filed before any cycle-36 record was read) on the seal records read in cycle 36.

Records read in words only. Each record's design wording is copied from the museum page.
Caveat recorded per record: whether its URL first appeared in a search whose words named a
flower (possible selection bias toward flowers).
Output: data/sasanian_men_flower_c36.json
"""
import json, os
from scipy.stats import fisher_exact

R = [  # (url, accession, design words, class, flower, url_seen_in_flower_worded_search)
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89045", "Fitzwilliam ANE.72.1982", "magus, bearded, standing in adoration, holding a flower or spray of leaves", "man, full figure", True, True),
 ("https://collections.penn.museum/collections/object/251198", "Penn 48-21-7", "head of man, Pahlavi inscription", "man, bust", False, True),
 ("https://artmuseum.princeton.edu/art/collections/objects/29340", "Princeton y1964-20", "male head (subject tag: plant-derived motifs)", "man, bust", False, False),
 ("https://artmuseum.princeton.edu/art/collections/objects/31843", "Princeton y1970-87", "male bust", "man, bust", False, False),
 ("https://asia.si.edu/object/F1999.6.53/", "Freer F1999.6.53", "two reclining rams", "no human", False, True),
 ("https://asia.si.edu/object/F1999.6.56", "Freer F1999.6.56", "ostrich, Pahlavi inscription", "no human", False, True),
 ("https://collections.penn.museum/collections/object/44542", "Penn B7334", "bird on a stand or altar", "no human", False, True),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89267", "Fitzwilliam ANE.294.1982", "fire altar", "no human", False, False),
]
prior_lone_women = {"n": 4, "flower": 3, "from": "data/sasanian_women_heldout_c35.json (strict, deity excluded)"}
men = [r for r in R if r[3] == "man, full figure"]
km = sum(r[4] for r in men)
women_new = [r for r in R if r[3] == "woman alone, full figure"]
kw = prior_lone_women["flower"] + sum(r[4] for r in women_new)
nw = prior_lone_women["n"] + len(women_new)
out = {"investigation": "INV-013", "cycle": 36, "prereg": "data/sasanian_men_flower_prereg.json",
       "records": [dict(zip(["url", "acc", "design", "class", "flower", "seen_in_flower_search"], r)) for r in R],
       "counts": {c: sum(1 for r in R if r[3] == c) for c in sorted({r[3] for r in R})},
       "men_full_figure": {"n": len(men), "flower": km},
       "lone_women_full_figure_pooled": {"n": nw, "flower": kw},
       "M1_M2": "not scorable: share undefined with so few men" if len(men) < 8 else ("M2" if km / len(men) >= 0.25 else "M1"),
       "M3": "untestable (%d full-figure men; 8 needed)" % len(men) if len(men) < 8 else
             round(fisher_exact([[kw, nw - kw], [km, len(men) - km]], alternative="greater")[1], 4),
       "fetch_note": "Of 24 record pages requested, 8 were read; 16 refused (addresses not first seen in a search result, or robots.txt unreachable). Only search-listed pages could be read, so the sample follows search wording."}
if len(men) >= 1:
    out["background_all_cycles_men_full_figure"] = {"n": 3 + len(men), "flower": 1 + km,
        "note": "cycles 34-35 (3, 1 with a flower) plus cycle 36; exploratory only"}
here = os.path.dirname(os.path.abspath(__file__))
json.dump(out, open(os.path.join(here, "..", "data", "sasanian_men_flower_c36.json"), "w"), indent=1)
print(json.dumps({k: v for k, v in out.items() if k != "records"}, indent=1))
