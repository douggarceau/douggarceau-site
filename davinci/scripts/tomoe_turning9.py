"""INV-012 cycle 30: filed test T16 (data/tomoe_turning_prereg8.json), second and last session.
Same filed rules as cycle 29: eligible units from Kyoto City Archaeological Research Institute reports
outside the discovery set. Cycle 29 units are taken from data/tomoe_turning8.json unchanged; cycle 30 adds
units from five reports read for the first time (2001-12, 2009-1, 2011-1, 2018-8, 2024-5).
R = migi-maki, L = hidari-maki, the report's own word. No whirl tile is stated to share a mold.
Output: data/tomoe_turning9.json
"""
import json
from math import comb

prev = json.load(open("data/tomoe_turning8.json"))
UNITS_29 = [tuple(u) for u in prev["units"]]
UNITS_30 = [
 ("2001-12", "Shimogamo shrine precinct (Nara-no-ogawa, survey 2)", "5", "R", "medieval", "group: all eave tiles late Heian (p. 20)"),
 ("2001-12", "Shimogamo shrine precinct (Nara-no-ogawa, survey 2)", "6", "R", "medieval", "group: all eave tiles late Heian (p. 20)"),
 ("2009-1", "Sakyo 7-jo 1-bo 4-cho / Odoi", "44", "R", "medieval", "feature: ditch 12, end of Heian to early Kamakura (p. 9)"),
 ("2009-1", "Sakyo 7-jo 1-bo 4-cho / Odoi", "45", "L", "medieval", "feature: ditch 12, end of Heian to early Kamakura (p. 9)"),
 ("2011-1", "Kamigamo shrine precinct", "10", "R", "early modern", "tile: early modern or later (p. 12)"),
 ("2024-5", "Heian palace Otonoi / Jurakudai", "tile 3", "R", "medieval", "tile: estimated late Heian (p. 19)"),
 ("2024-5", "Heian palace Otonoi / Jurakudai", "tile 4", "R", "medieval", "tile: late Heian, Owari ware (p. 20)"),
]
EXCLUDED_30 = {
 "2001-12 tile 7 and survey 1 tiles 20, 22": "whirl tiles with no direction word in the text",
 "2018-8 Kitano temple": "no whirl tile",
}
UNITS = UNITS_29 + UNITS_30

def fisher_one_sided_greater(a, b, c, d):
    n1, n2, m = a + b, c + d, a + c
    N = n1 + n2
    lo, hi = max(0, m - n2), min(n1, m)
    return sum(comb(n1, x) * comb(n2, m - x) for x in range(a, hi + 1)) / comb(N, m)

def count(units):
    em = [u for u in units if u[4] == "early modern"]; md = [u for u in units if u[4] == "medieval"]
    return (sum(u[3] == "R" for u in em), sum(u[3] == "L" for u in em),
            sum(u[3] == "R" for u in md), sum(u[3] == "L" for u in md))

a, b, c, d = count(UNITS)
T16 = dict(early_modern_right=a, early_modern_left=b, medieval_right=c, medieval_left=d, required_per_era=8)
T16["early_modern_share_right"] = round(a / (a + b), 3)
T16["medieval_share_right"] = round(c / (c + d), 3)
T16["one_sided_fisher_p"] = round(fisher_one_sided_greater(a, b, c, d), 4)
T16["conditions"] = dict(early_modern_at_least_85=a / (a + b) >= 0.85, medieval_under_75=c / (c + d) < 0.75,
                         p_under_005=T16["one_sided_fisher_p"] < 0.05)
T16["result"] = "supported" if all(T16["conditions"].values()) else "not supported"

# Sensitivity, not a test: drop units dated only by feature or group
strict = [u for u in UNITS if u[5].startswith("tile")]
sa, sb, sc, sd = count(strict)
sens = dict(early_modern=f"{sa} R / {sb} L", medieval=f"{sc} R / {sd} L",
            one_sided_fisher_p=round(fisher_one_sided_greater(sa, sb, sc, sd), 4),
            note="tile-dated units only; exploratory")
# Exploratory pooling with the cycle 28 discovery-set counts (28 R / 2 L early modern, 9 R / 4 L medieval)
pool = dict(early_modern_right=28 + a, early_modern_left=2 + b, medieval_right=9 + c, medieval_left=4 + d)
pool["one_sided_fisher_p"] = round(fisher_one_sided_greater(*pool.values()), 4)
pool["note"] = "exploratory; cycle 28 counts suggested the test"
res = dict(filed="data/tomoe_turning_prereg8.json", T16=T16, units=UNITS, new_units_cycle30=UNITS_30,
           excluded_cycle30=EXCLUDED_30, excluded_cycle29=prev["excluded"],
           sensitivity_tile_dated_only=sens, exploratory_pooled_with_cycle28=pool)
json.dump(res, open("data/tomoe_turning9.json", "w"), indent=1)
print(json.dumps({k: res[k] for k in ("T16", "sensitivity_tile_dated_only", "exploratory_pooled_with_cycle28")}, indent=1))
