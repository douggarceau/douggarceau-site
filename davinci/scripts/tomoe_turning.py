"""INV-012: turning direction of three-comma whirls on Japanese eave tiles, from written records.

Counts are the authors' own words ("left-wound"/"right-wound"), typed in from the pages listed in
research/state.json INV-012. Filed predictions: data/tomoe_turning_prereg.json. Standard library only.
"""
import json
from itertools import product
from math import comb
from pathlib import Path

D = Path(__file__).resolve().parents[1] / "data"


def binom2(k, n):
    """Two-sided exact test against 50/50."""
    k = max(k, n - k)
    return min(1.0, 2 * sum(comb(n, i) for i in range(k, n + 1)) / 2 ** n)


def fisher2(a, b, c, d):
    r, s, k = a + b, c + d, a + c
    p = lambda x: comb(r, x) * comb(s, k - x) / comb(r + s, k)
    p0 = p(a)
    return sum(p(x) for x in range(max(0, k - s), min(r, k) + 1) if p(x) <= p0 * (1 + 1e-9))


def row(left, right):
    n = left + right
    return dict(left=left, right=right, n=n, left_share=round(left / n, 3), p=round(binom2(left, n), 4),
                passes_T1=n >= 12 and max(left, right) / n >= .75 and binom2(left, n) < .025)


# (left, right) in each author's own words
matsue_molds = (20, 6)      # Hanatani p. 39: A 4+1+9+4+1+1, B 2+4 (molds)
matsue_types = (6, 2)       # the same, as types
matsue_b2_left = (24, 2)    # if the figure heading, not the text, is right about type B-2
toda_molds = (6, 0)         # Hanatani p. 44
norioka_types = (3, 6)      # Norioka p. 78: A (right) 1, 2, 3a, 3b, 4, 5; B (left) 1, 2, 3
kiyosu_types = (15, 4)      # Suzuki pp. 62-63; types, not proven to be single molds
hara_types = (5, 3)         # Ito p. 190
nagasaki_types = (8, 3)     # Hara + Manzai 1 + Oki 2; the Hinoe tile shares a Hara mold, so not counted again
wakabayashi_types = (3, 0)  # 34 tiles, three types, all "left"
numata_types = (1, 7)       # Numata report p. 234: 7 of 8 "right", read by the way the round head faces
numata_converted = (7, 1)   # a head facing clockwise trails its tail counterclockwise: "left" in Hanatani's rule

tests = {k: row(*v) for k, v in dict(
    matsue_molds=matsue_molds, matsue_types_only=matsue_types, matsue_if_B2_is_left=matsue_b2_left,
    toda_molds=toda_molds, izumo_castles_molds=(26, 6), norioka_matsue_types=norioka_types,
    kiyosu_types=kiyosu_types, hara_types=hara_types, nagasaki_types=nagasaki_types,
    wakabayashi_types=wakabayashi_types, numata_types_converted=numata_converted,
    stated_rule_corpora=(26 + 7, 6 + 1)).items()}

# T2: earlier (16th-century) Izumo sites against the castles, same author and same reading rule
early_low, early_high = (3, 3), (3, 4)   # Gakuenji 2 left 1 right; Sadamae 1 left, 2 right (a third is doubtful)
t2 = dict(early_sites=early_low, castles=(26, 6), p=round(fisher2(*early_low, 26, 6), 4),
          p_with_doubtful_tile=round(fisher2(*early_high, 26, 6), 4))

# Same castle, two authors: do the words agree?
labels = dict(hanatani_types=matsue_types, norioka_types=norioka_types,
              apparent_difference_p=round(fisher2(*matsue_types, *norioka_types), 4),
              after_converting_norioka=(6, 3), p_after=round(fisher2(*matsue_types, 6, 3), 4))

# Three corpora never state their reading rule. Try every possible meaning of "left" for them.
known = (26 + 7, 6 + 1)   # Izumo castles plus Numata, converted
unknown = [kiyosu_types, nagasaki_types, wakabayashi_types]
shares = []
for flips in product([0, 1], repeat=3):
    l, r = known
    for f, (a, b) in zip(flips, unknown):
        l, r = (l + b, r + a) if f else (l + a, r + b)
    shares.append(dict(flipped=flips, share=round(l / (l + r), 3), n=l + r, p=round(binom2(l, l + r), 4)))
out = dict(tests=tests, T2=t2, label_check=labels,
           pooled_by_reading_rule=dict(note="share turning counterclockwise, head to tail", scenarios=shares,
                                       lowest=min(s["share"] for s in shares), highest=max(s["share"] for s in shares)))
(D / "tomoe_turning.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out))
