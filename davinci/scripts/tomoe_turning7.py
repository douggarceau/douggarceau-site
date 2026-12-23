"""INV-012 cycle 28: filed test T14 (data/tomoe_turning_prereg7.json).
Do Kyoto City Archaeological Research Institute reports, read for the first time in cycle 28,
call most whirl round eave tiles 'right-wound' site by site?
Units are the report's own words (R = migi-maki, L = hidari-maki); no tile is stated to share a mold.
Output: data/tomoe_turning7.json
"""
import json
from math import comb

# (site, report, kind, units as (catalog no, direction, period flag))
TEST = [
 ("Kyoto Shinjo / Kugemachi", "2019-11", "castle",
  [("17","R","Momoyama"),("19","R","Edo"),("20","R","Edo"),("21","R","Edo")]),
 ("Sakyo 4-jo 1-bo 13-cho", "2006-10", "city",
  [("96","R","Kamakura"),("97","R","Kamakura"),("98","R","Kamakura"),("99","R","Kamakura"),
   ("118","L","late Heian"),("119","R","late Heian"),("120","L","late Heian")]),
 ("Rinsen-ji area, Arashiyama", "2014-07", "temple", [("5","L","Muromachi"),("6","R","Muromachi")]),
 ("Rokuon-ji (Kinkaku-ji) garden, 12th dig", "2015-09", "temple",
  [("1","R","Kamakura-Muromachi"),("2","R","Kamakura-Muromachi"),("3","L","Kamakura-Muromachi"),
   ("5","R","Edo or later"),("6","R","Edo or later")]),
 ("Hojuji-dono", "2019-14", "palace", [("48","R","late Heian-Kamakura")]),
 ("Tenryu-ji area, Arashiyama", "2012-22", "temple", [("15","L","Edo layer")]),
 ("Fushimi Castle outer works", "2012-17", "castle",
  [("17","R","Fushimi 1592-1623"),("18","R","Fushimi 1592-1623"),("19","R","Fushimi 1592-1623")]),
 ("Fushimi Castle, Satake residence", "2007-10", "castle",
  [("35","R","Tokugawa Fushimi"),("36","R","Tokugawa Fushimi"),("40","R","1594-96"),
   ("42","L","1594-96"),("48","R","undated"),("49","R","1594-96")]),
 ("Yodo Castle second bailey", "2017-14", "castle",
  [(str(n),"R","17th-18th c.") for n in range(39,53)]),
]
EARLY_MODERN = ("Momoyama","Edo","Fushimi","Tokugawa","1594","17th","Edo or later","Edo layer","undated")

def binom_upper(k, n):
    return sum(comb(n, i) for i in range(k, n + 1)) / 2 ** n

def fisher_two_sided(a, b, c, d):
    n1, n2, m = a + b, c + d, a + c
    N = n1 + n2
    def p(x): return comb(n1, x) * comb(n2, m - x) / comb(N, m)
    obs = p(a)
    lo, hi = max(0, m - n2), min(n1, m)
    return sum(p(x) for x in range(lo, hi + 1) if p(x) <= obs * (1 + 1e-9))

def majority(units):
    r = sum(u[1] == "R" for u in units); l = len(units) - r
    return r, l, ("R" if r > l else "L" if l > r else "tie")

sites = {}
elig = []
for name, rep, kind, units in TEST:
    r, l, m = majority(units)
    ok = len(units) >= 3
    sites[rep] = dict(site=name, kind=kind, right=r, left=l, majority=m, eligible=ok)
    if ok and m != "tie":
        elig.append(m)
n = len(elig); k = elig.count("R")
T14 = dict(eligible_non_tied_sites=n, majority_right=k, share=round(k / n, 3) if n else None,
           one_sided_binomial_p=round(binom_upper(k, n), 4) if n else None, required_sites=6)
T14["result"] = ("untestable" if n < 6 else
                 "supported" if k / n > 0.7 and T14["one_sided_binomial_p"] < 0.05 else "not supported")

# T15 descriptive: temple-precinct units against other units
tr = sum(sites[r]["right"] for r in sites if sites[r]["kind"] == "temple")
tl = sum(sites[r]["left"] for r in sites if sites[r]["kind"] == "temple")
orr = sum(sites[r]["right"] for r in sites if sites[r]["kind"] != "temple")
ol = sum(sites[r]["left"] for r in sites if sites[r]["kind"] != "temple")
T15 = dict(temple_right=tr, temple_left=tl, other_right=orr, other_left=ol,
           fisher_two_sided_p=round(fisher_two_sided(tr, tl, orr, ol), 4), note="descriptive, not a test")

# Exploratory, after the test: drop early modern units, and drop castle sites
def recount(filter_unit, filter_site=lambda kind: True):
    out = []
    for name, rep, kind, units in TEST:
        if not filter_site(kind): continue
        u = [x for x in units if filter_unit(x)]
        r, l, m = majority(u)
        if len(u) >= 3 and m != "tie": out.append(m)
    return dict(sites=len(out), majority_right=out.count("R"),
                p=round(binom_upper(out.count("R"), len(out)), 4) if out else None)
medieval = lambda x: not any(t in x[2] for t in EARLY_MODERN)
expl = dict(
    medieval_units_only=recount(medieval),
    non_castle_sites_only=recount(lambda x: True, lambda kind: kind != "castle"),
    medieval_unit_totals=dict(
        right=sum(1 for _,_,_,us in TEST for x in us if medieval(x) and x[1]=="R"),
        left=sum(1 for _,_,_,us in TEST for x in us if medieval(x) and x[1]=="L")),
    early_modern_unit_totals=dict(
        right=sum(1 for _,_,_,us in TEST for x in us if not medieval(x) and x[1]=="R"),
        left=sum(1 for _,_,_,us in TEST for x in us if not medieval(x) and x[1]=="L")),
)
m, e = expl["medieval_unit_totals"], expl["early_modern_unit_totals"]
expl["medieval_vs_early_modern_fisher_p"] = round(fisher_two_sided(m["right"], m["left"], e["right"], e["left"]), 4)
res = dict(filed="data/tomoe_turning_prereg7.json", T14=T14, T15=T15, per_site=sites,
           exploratory_after_test=expl)
json.dump(res, open("data/tomoe_turning7.json", "w"), indent=1)
print(json.dumps(res, indent=1))
