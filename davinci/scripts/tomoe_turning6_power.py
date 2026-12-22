"""INV-012, cycle 27: power of filed test T12 for the deposit sizes actually found.
Alternative ('batch' model): each deposit gets one direction (left with the site's observed left share);
each tile follows its deposit's direction with probability `follow`, otherwise the other way.
Uses the exact null from tomoe_turning6.py. Standard library only.
"""
import json, random
from functools import lru_cache
from tomoe_turning6 import SITES, site_null, convolve, pairs_same
from pathlib import Path

sizes = {s: tuple(len(v) for v in d.values()) for s, d in SITES.items()}
share = {s: sum(x == "L" for v in d.values() for _, x in v) / sum(sizes[s]) for s, d in SITES.items()}

@lru_cache(None)
def null(s, L):
    return site_null(list(sizes[s]), L)

def pval(sample):
    dist, S = {0: 1.0}, 0
    for s, lefts in sample.items():
        dist = convolve(dist, null(s, sum(lefts)))
        S += pairs_same(lefts, sizes[s])
    return sum(p for k, p in dist.items() if k >= S)

random.seed(2712)
res = {}
for follow in (0.8, 0.9, 1.0):
    hits, R = 0, 2000
    for _ in range(R):
        sample = {}
        for s in SITES:
            lefts = []
            for m in sizes[s]:
                dep_left = random.random() < share[s]
                lefts.append(sum((random.random() < follow) == dep_left for _ in range(m)))
            sample[s] = lefts
        hits += pval(sample) < 0.05
    res[f"follow_{follow}"] = round(hits / R, 3)
out = dict(power_of_T12=res, runs_each=2000, note="share of simulated data sets in which T12 would reach p < 0.05")
(Path(__file__).resolve().parents[1] / "data" / "tomoe_turning6_power.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
