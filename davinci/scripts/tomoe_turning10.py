"""INV-012 cycle 31: filed test T18 (data/tomoe_turning_prereg9.json), Q-058.
Second institute: Osaka City bodies (Osaka City Board of Education with the Osaka City Cultural
Properties Association / Osaka Cultural Heritage Research Institute). Units are whirl round eave tiles
with the report's own direction word, read in this session. Tiles stated to share a mold count once.
R = migi-maki, L = hidari-maki. Output: data/tomoe_turning10.json
"""
import json
from math import comb

UNITS = [
 ("Osaka-jo OS07-11 (2008)", "8", "L", "Toyotomi to mid-17th century (feature SX01)", "gold-leaf; direction word verbatim"),
 ("Annual report FY2007 (2009), NX07-1", "13", "L", "19th century (well SE01 fill)", "verbatim"),
 ("Annual report FY2007 (2009), NX07-1", "14+15", "R", "early Tokugawa (tile 15)", "15 stated same mold as 14; counted once"),
 ("Annual report FY2009 (2011), OS09-8", "5", "L", "late 18th century (pit SK08 fill)", "verbatim"),
 ("Annual report FY2006 (2008), US06-2", "31", "L", "not stated", "'all left-wound', no shared mold stated"),
 ("Annual report FY2006 (2008), US06-2", "32", "L", "not stated", "as 31"),
 ("Annual report FY2006 (2008), US06-2", "33", "L", "not stated", "as 31"),
 ("Annual report FY2006 (2008), US06-2", "34", "L", "not stated", "as 31"),
]
EXCLUDED = {
 "Osaka Prefecture reports (Osaka-jo 5 and 6)": "another institute; Osaka-jo 5 tiles 708 R, 709-710 L seen only in a model summary, unverified",
 "OS09-8 tile 6, US06-2 tile 41": "not round eave tiles (eave and ridge-end tiles)",
 "about 40 whirl round eave tiles in the same reports": "no direction word",
}

def binom_two_sided(k, n):
    p = [comb(n, i) / 2 ** n for i in range(n + 1)]
    return min(1.0, sum(x for x in p if x <= p[k] + 1e-12))

n = len(UNITS); r = sum(u[2] == "R" for u in UNITS)
T18 = dict(units=n, right=r, left=n - r, required=10, share_right=round(r / n, 3))
T18["testable"] = n >= 10
T18["result"] = "untestable (fewer than 10 units)" if n < 10 else (
    "supported" if r / n >= 0.70 and binom_two_sided(r, n) < 0.05 else "not supported")
explor = dict(two_sided_binomial_p=round(binom_two_sided(r, n), 4),
              note="exploratory only; T18 has too few units. Kyoto City held-out units for comparison: 16 R / 3 L (cycles 29-30)")
# exploratory Fisher two-sided, Kyoto City held-out (16 R / 3 L) vs Osaka City
def fisher_two_sided(a, b, c, d):
    n1, n2, m = a + b, c + d, a + c; N = n1 + n2
    f = lambda x: comb(n1, x) * comb(n2, m - x) / comb(N, m)
    lo, hi = max(0, m - n2), min(n1, m); p0 = f(a)
    return sum(f(x) for x in range(lo, hi + 1) if f(x) <= p0 + 1e-12)
explor["fisher_two_sided_kyoto_vs_osaka"] = round(fisher_two_sided(16, 3, r, n - r), 5)
res = dict(filed="data/tomoe_turning_prereg9.json", T18=T18, exploratory=explor, units=UNITS, excluded=EXCLUDED,
           reading_rule_found=False)
json.dump(res, open("data/tomoe_turning10.json", "w"), indent=1)
print(json.dumps({k: res[k] for k in ("T18", "exploratory")}, indent=1))
