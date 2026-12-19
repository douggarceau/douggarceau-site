"""INV-012, cycle 24: filed test T6 (one-sidedness at new castles) and null-model check T7.

Filed prediction: data/tomoe_turning_prereg3.json (written before any search this session).
Counts are typed in from the pages listed in research/state.json INV-012 (cycle 24 sources).
Standard library only.
"""
import json
from math import comb, log, exp, factorial
from pathlib import Path

D = Path(__file__).resolve().parents[1] / "data"


def binom2(k, n):
    k = max(k, n - k)
    return min(1.0, 2 * sum(comb(n, i) for i in range(k, n + 1)) / 2 ** n)


def fisher_combine(ps):
    x = -2 * sum(log(p) for p in ps)
    m = len(ps)
    return round(x, 3), exp(-x / 2) * sum((x / 2) ** j / factorial(j) for j in range(m))


def expected_majority_share(n):
    """Exact expected share of types on the majority side if each of n types is a fair coin flip."""
    return sum(comb(n, k) * max(k, n - k) for k in range(n + 1)) / 2 ** n / n


# T6 eligibility: early modern castle (about 1580-1868), not among the seven cycle-23 records,
# at least 4 whirl types with direction stated type by type in one report.
eligible = {}   # none found in 10 searches and 21 pages read this session

# Found but OUTSIDE the filed era: Arioka Castle / Itami (Itami city report, ch. 4, pp. 212-215),
# medieval tiles of the 15th-16th centuries: type A right-wound; types B-H left-wound (8 types).
arioka = (7, 1)
arioka_tiles_by_catalogue_number = (22, 6)   # tallied from the catalogue numbers listed under each type

t6 = dict(eligible_castles=list(eligible), required="at least 2 castles and 12 types",
          result="untestable (no eligible castle found)")
t7 = {str(n): round(expected_majority_share(n), 3) for n in (4, 5, 8, 12, 19, 20)}

# Exploratory only: add Arioka (medieval, outside the filed era) to the cycle-23 direction-blind combination.
c23 = dict(izumo_molds=(26, 6), numata=(1, 7), kiyosu=(15, 4), nagasaki_area=(8, 3), wakabayashi=(3, 0),
           tottori=(15, 4), yokosuka=(4, 1))
x23, p23 = fisher_combine([binom2(max(v), sum(v)) for v in c23.values()])
c24 = dict(c23, arioka_medieval=arioka)
x24, p24 = fisher_combine([binom2(max(v), sum(v)) for v in c24.values()])
units = sum(sum(v) for v in c24.values())
maj = sum(max(v) for v in c24.values())
exp_maj = sum(expected_majority_share(sum(v)) * sum(v) for v in c24.values())

out = dict(
    T6=t6,
    T7_null_expected_majority_share_by_castle_size=t7,
    arioka=dict(note="medieval (15th-16th c.), outside the filed era; exploratory", types=arioka,
                majority_share=round(7 / 8, 3), p=round(binom2(*arioka[:1], 8), 4),
                null_expected_majority_share=round(expected_majority_share(8), 3),
                tiles_by_catalogue_number=arioka_tiles_by_catalogue_number),
    cycle23_recheck=dict(fisher_X=x23, combined_p=float(f"{p23:.3g}")),
    with_arioka=dict(fisher_X=x24, df=2 * len(c24), combined_p=float(f"{p24:.3g}"), units=units,
                     on_local_majority=maj, share=round(maj / units, 3),
                     null_expected_on_majority=round(exp_maj, 1),
                     null_expected_share=round(exp_maj / units, 3)),
)
(D / "tomoe_turning3.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
