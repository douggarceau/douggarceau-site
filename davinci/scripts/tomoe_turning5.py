"""INV-012, cycle 26: filed test T10 (one-sidedness at medieval sites) and exploratory Kyoto counts.

Filed prediction: data/tomoe_turning_prereg5.json (written before any search this session).
Counts are typed in from the pages listed in research/state.json INV-012 (cycle 26 sources).
Direction-blind: 'L' and 'R' are each report's own words. Standard library only.
"""
import json
from math import comb
from itertools import product
from pathlib import Path

from tomoe_turning3 import binom2, fisher_combine, expected_majority_share

D = Path(__file__).resolve().parents[1] / "data"

# (label, direction, date in the report)
toji = [("4", "L", "Kamakura"), ("5", "R", "Kamakura"), ("6", "R", "Kamakura"),
        ("8", "L", "Kamakura"), ("9", "R", "Muromachi")]            # tile 10 is dated early modern or later: left out
ginkakuji = [("35", "L", "late Heian"), ("37", "R", "Kamakura"), ("38", "R", "Kamakura"), ("39", "L", "Kamakura")]
rinsenji = [(t, "L", None) for t in ("T01", "T02", "T03", "T04", "T05", "T06", "T08")] + \
           [("T09", "R", None), ("T10", "R", None)]                 # no date per type in the part read
kamigyo = dict(pit44=[("3", "R"), ("4", "R"), ("5", "R"), ("6", "R")], north=[("7", "L"), ("8", "L")])  # early modern


def split(rows):
    left = sum(r[1] == "L" for r in rows)
    return left, len(rows) - left


def summary(sites):
    n = {k: sum(v) for k, v in sites.items()}
    units, maj = sum(n.values()), sum(max(v) for v in sites.values())
    ps = {k: binom2(max(v), sum(v)) for k, v in sites.items()}
    x, p = fisher_combine(list(ps.values()))
    exp = sum(expected_majority_share(m) * m for m in n.values())
    # exact chance that random 50/50 choice gives at least this many on the majority sides
    dist = {0: 1.0}
    for m in n.values():
        new = {}
        for s, q in dist.items():
            for k in range(m + 1):
                t = s + max(k, m - k)
                new[t] = new.get(t, 0) + q * comb(m, k) / 2 ** m
        dist = new
    return dict(sites_left_right=sites, units=units, on_local_majority=maj, share=round(maj / units, 3),
                null_expected_share=round(exp / units, 3), site_p={k: round(v, 3) for k, v in ps.items()},
                fisher_combined_p=round(p, 3), exact_p_majority_total=round(sum(q for s, q in dist.items() if s >= maj), 3))


def power(sizes, share):
    """Chance that Fisher's combined p < 0.05 if each site truly has `share` of its types on one side."""
    tot = 0.0
    for ks in product(*[range(m + 1) for m in sizes]):
        q = 1.0
        for k, m in zip(ks, sizes):
            q *= comb(m, k) * share ** k * (1 - share) ** (m - k)
        if fisher_combine([binom2(max(k, m - k), m) for k, m in zip(ks, sizes)])[1] < 0.05:
            tot += q
    return round(tot, 3)


kyoto = dict(toji=split(toji), ginkakuji=split(ginkakuji), rinsenji=split(rinsenji))
out = dict(
    T10=dict(eligible={"toji": split(toji)}, required="at least 2 sites and 12 types", result="untestable (1 eligible site, 5 tiles)",
             not_eligible={"ginkakuji": "only 3 whirl tiles dated inside the filed period; the fourth is late Heian",
                           "rinsenji": "no date per type in the part read",
                           "kamigyo": "tiles described as mostly early modern"}),
    T11="not run: bead counts are missing for most tiles at To-ji and Ginkaku-ji",
    exploratory_three_kyoto_temples=summary(kyoto),
    exploratory_with_arioka=summary(dict(kyoto, arioka=(7, 1))),
    power_if_true_share_is_80_percent=power([5, 4, 9], 0.8),
    kamigyo_early_modern=dict(pit44=split(kamigyo["pit44"]), north_deposit=split(kamigyo["north"]),
                              p_two_deposits_split_perfectly=round(1 / comb(6, 2), 4),
                              note="two-sided Fisher exact test of direction by deposit; noticed after reading"),
)
(D / "tomoe_turning5.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
