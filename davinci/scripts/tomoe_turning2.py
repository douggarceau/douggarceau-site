"""INV-012, cycle 23: filed test T4 and a direction-blind check of within-castle uniformity.

Counts are typed in from the pages listed in research/state.json INV-012 (cycle 23 sources).
Filed prediction: data/tomoe_turning_prereg2.json. Standard library only.
"""
import json
from math import comb, log, exp, factorial
from pathlib import Path

D = Path(__file__).resolve().parents[1] / "data"


def binom2(k, n):
    """Two-sided exact test against 50/50 (direction-blind: depends only on the larger side)."""
    k = max(k, n - k)
    return min(1.0, 2 * sum(comb(n, i) for i in range(k, n + 1)) / 2 ** n)


def bsplit(v):
    """Two-sided test for a (left, right) split."""
    return binom2(v[0], v[0] + v[1])


def fisher_combine(ps):
    """Fisher's method: X = -2 sum ln p, chi-square with 2m degrees of freedom (closed form, even df)."""
    x = -2 * sum(log(p) for p in ps)
    m = len(ps)
    return round(x, 3), exp(-x / 2) * sum((x / 2) ** j / factorial(j) for j in range(m))


# T4: eligible = early modern castle outside Shimane and Numata, direction type by type, AND a stated rule
# that fixes head-to-tail direction. Cycle 23 found:
tottori_types = (15, 4)   # Sakata, 'Tottori Castle tiles', p. 6 ff.: 15 'clockwise', 4 'counterclockwise';
                          # rule names the head as reference but does not say head-pointing or head-to-tail
yokosuka_types = (4, 1)   # Kato, Yokosuka Castle, pp. 95-99: 1a1, 1a2, 1b1, 1c1 'left'; one 'right'; no rule
yokosuka_molds = (3, 1)   # 1a1 and 1a2 share a mold
eligible = []             # no report fully meets the filed rule requirement
t4 = dict(eligible_reports=eligible, eligible_types=0, required=10, result="untestable (fewer than 10 eligible types)",
          tottori_if_rule_means_head_pointing=dict(ccw_head_to_tail=15, cw=4, share=round(15 / 19, 3), p=round(binom2(15, 19), 4)),
          tottori_if_rule_means_head_to_tail=dict(ccw_head_to_tail=4, cw=15, share=round(4 / 19, 3), p=round(binom2(4, 19), 4)))

# Exploratory (NOT filed in advance): are castles internally uniform, whatever 'left' means?
# One unit per type; one row per independent castle record; Izumo = Matsue + Toda (same lord's builders);
# Norioka's Matsue list is left out as a second reading of the same tiles.
castles = dict(izumo_molds=(26, 6), numata=(1, 7), kiyosu=(15, 4), nagasaki_area=(8, 3), wakabayashi=(3, 0),
               tottori=(15, 4), yokosuka=(4, 1))
rows = {k: dict(split=v, majority_share=round(max(v) / sum(v), 3), p=round(bsplit(v), 4)) for k, v in castles.items()}
x, p_comb = fisher_combine([bsplit(v) for v in castles.values()])
# sensitivity: Izumo counted by type (6, 2) + Toda by mold (6, 0) instead of 26/6 molds
alt = dict(castles, izumo_molds=(12, 2))
x2, p_comb2 = fisher_combine([bsplit(v) for v in alt.values()])
types_total = sum(sum(v) for v in castles.values())
majority_total = sum(max(v) for v in castles.values())
out = dict(T4=t4, yokosuka=dict(types=yokosuka_types, molds=yokosuka_molds, p_types=round(bsplit(yokosuka_types), 4)),
           within_castle_uniformity=dict(note="exploratory, chosen after reading; direction-blind; types within a castle are copies of each other, so p values are optimistic",
                                         castles=rows, fisher_X=x, df=2 * len(rows), combined_p=float(f"{p_comb:.3g}"),
                                         combined_p_izumo_by_type=float(f"{p_comb2:.3g}"),
                                         units=types_total, units_on_local_majority=majority_total,
                                         share_on_local_majority=round(majority_total / types_total, 3)))
(D / "tomoe_turning2.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
