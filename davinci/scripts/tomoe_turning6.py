"""INV-012, cycle 27: filed test T12 (Q-053) - do whirl tiles in one deposit agree in direction
more often than a shuffle within each site predicts?

Filed prediction: data/tomoe_turning_prereg6.json (written before any search this session).
Counts are typed in from the reports listed in research/state.json INV-012 (cycle 27 sources).
Direction-blind: 'L' and 'R' are each report's own words. Standard library only.
Exact null: for each site, all ways to place its left-wound tiles among its units, deposit sizes fixed
(multivariate hypergeometric); sites independent, so the distributions are convolved.
"""
import json, random
from math import comb
from pathlib import Path

D = Path(__file__).resolve().parents[1] / "data"

# site -> deposit -> list of (tile number, direction)
SITES = {
    # Kyoto City Archaeological Research Institute report 2009-7, pp. 61-63 (tile 17, only 'possibly' right, left out)
    "hachijo_3bo_4_5cho_2009_7": {
        "spring241": [("7", "R")], "posthole286": [("18", "R"), ("19", "R")],
        "building146": [("20", "L"), ("29", "L")],
        "pond160": [("21", "L"), ("22", "L"), ("23", "R"), ("25", "R"), ("26", "R"), ("27", "R"), ("28", "R")],
        "layer3_area1": [("24", "R")], "building160": [("30", "R")]},
    # report 2010-15, pp. 34, 43 (Tokiwa Nakanocho site)
    "tokiwa_2010_15": {
        "surface1": [("1", "R")], "pit3-841": [("6", "R"), ("8", "R"), ("9", "R"), ("11", "R")],
        "pit3-286": [("7", "R")], "stones3-316": [("10", "L"), ("12", "R")]},
    # report 2020-11, p. 16 (Muromachi-dono / Kamigyo site; a different dig from the excluded 2018-3)
    "muromachidono_2020_11": {
        "pit284": [("2", "R")], "pit37": [("3", "R")], "pit282": [("4", "R")],
        "levelling2": [("5", "R"), ("10", "R")],
        "stone_chamber128": [("6", "R"), ("7", "R"), ("11", "L"), ("12", "L")],
        "wall50_upper": [("8", "R")], "pit17": [("9", "R")]},
}


def pairs_same(left_by_dep, sizes):
    return sum(comb(l, 2) + comb(n - l, 2) for l, n in zip(left_by_dep, sizes))


def site_null(sizes, L):
    """Exact distribution of same-direction within-deposit pairs when L left tiles are placed at random."""
    total = comb(sum(sizes), L)
    dist = {}
    def rec(i, remaining, ways, ls):
        if i == len(sizes):
            if remaining == 0:
                s = pairs_same(ls, sizes)
                dist[s] = dist.get(s, 0) + ways / total
            return
        for l in range(0, min(sizes[i], remaining) + 1):
            rec(i + 1, remaining - l, ways * comb(sizes[i], l), ls + [l])
    rec(0, L, 1, [])
    return dist


def convolve(a, b):
    out = {}
    for x, p in a.items():
        for y, q in b.items():
            out[x + y] = out.get(x + y, 0) + p * q
    return out


per_site, total_dist, S_obs, units = {}, {0: 1.0}, 0, 0
uniform_obs, uniform_exp, multi = 0, 0.0, 0
for site, deps in SITES.items():
    sizes = [len(v) for v in deps.values()]
    lefts = [sum(d == "L" for _, d in v) for v in deps.values()]
    L, n = sum(lefts), sum(sizes)
    s = pairs_same(lefts, sizes)
    dist = site_null(sizes, L)
    exp = sum(k * p for k, p in dist.items())
    per_site[site] = dict(units=n, left=L, right=n - L, deposits=len(sizes), observed_same_pairs=s,
                          expected_same_pairs=round(exp, 3),
                          one_sided_p=round(sum(p for k, p in dist.items() if k >= s), 4))
    total_dist = convolve(total_dist, dist)
    S_obs += s; units += n
    # T13: deposits with 2+ units that are all one direction, observed vs expected (hypergeometric)
    for l, m in zip(lefts, sizes):
        if m >= 2:
            multi += 1
            uniform_obs += (l == 0 or l == m)
            uniform_exp += (comb(n - L, m) + comb(L, m)) / comb(n, m)

exp_total = sum(k * p for k, p in total_dist.items())
p_exact = sum(p for k, p in total_dist.items() if k >= S_obs)

# independent check by random shuffling inside each site
random.seed(27)
hits, R = 0, 100000
flat = {s: ([d for v in deps.values() for _, d in v], [len(v) for v in deps.values()]) for s, deps in SITES.items()}
for _ in range(R):
    tot = 0
    for dirs, sizes in flat.values():
        x = dirs[:]; random.shuffle(x); i = 0
        for m in sizes:
            l = x[i:i + m].count("L"); tot += comb(l, 2) + comb(m - l, 2); i += m
    hits += tot >= S_obs

out = dict(
    T12=dict(eligible_sites=len(SITES), units=units, required="at least 3 sites and 12 units",
             observed_same_pairs=S_obs, expected_same_pairs=round(exp_total, 3),
             exact_one_sided_p=round(p_exact, 4), shuffle_check_p=round(hits / R, 4),
             result="supported" if (S_obs > exp_total and p_exact < 0.05) else "not supported"),
    per_site=per_site,
    T13=dict(deposits_with_2_or_more=multi, all_one_direction_observed=uniform_obs,
             all_one_direction_expected=round(uniform_exp, 2)),
)
(D / "tomoe_turning6.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
