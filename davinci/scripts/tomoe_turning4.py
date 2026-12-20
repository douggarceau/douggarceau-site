"""INV-012, cycle 25: Q-050. Does type-splitting create the within-castle one-sidedness?

Filed prediction: data/tomoe_turning_prereg4.json (written before any search this session).
Counts typed in from the pages listed in research/state.json INV-012 (cycle 25 re-reads):
Hanatani (Matsue, Toda), Numata ch. 8, Sakata (Tottori), Kato (Yokosuka).
Standard library only; main p values checked with scipy where available.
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
    return round(x, 3), exp(-x / 2) * sum((x / 2) ** j / factorial(j) for j in range(len(ps)))


def exp_major(n):
    return sum(comb(n, k) * max(k, n - k) for k in range(n + 1)) / 2 ** n


# ---- T8 as filed: family = the coarsest grouping ABOVE types that the report itself states,
# not defined by direction. Families with both directions count once on each side.
# Matsue / Toda (Hanatani p. 38, 43): only grouping above type is A/B, which IS direction -> not eligible.
# Numata (ch. 8): ring-line groups: with ring line A-01, A-02, A-05, A-06 (all one way);
#   without: A-03, A-07, A-08 (one way) + A-04 (other way) -> 3 family-sides, under 4 -> not eligible.
# Tottori (Sakata): stated groups 1-5, 6-16, 17-19 (3) and three face-size groups (3) -> under 4.
# Yokosuka (Kato p. 95, 98, 107): design letters a, b, c across classes I and II:
#   a: 1a1, 1a2 (I) and 11a1 (II, said to lie in 1a2's range); b: 1b1 (I); c: 1c1 (I)  -> I 3, II 1.
t8_eligible = {"yokosuka_design_letters": (3, 1)}
t8 = dict(eligible=t8_eligible, families=sum(sum(v) for v in t8_eligible.values()),
          required="at least 2 records and 10 families", result="untestable (1 eligible record, 4 families)")

# ---- T9: molds vs types where both are given.
t9 = {
    "matsue": dict(types=(6, 2), molds=(20, 6)),          # Hanatani p. 38-42: A-1 4, A-2 1, A-3 9, A-4 4, A-5 1, A-6 1; B-1 2, B-2 4
    "toda": dict(types=(5, 0), molds=(6, 0)),             # Hanatani p. 43
    "numata": dict(types=(7, 1), molds=(7, 1)),           # classes assigned by mold (A-03 split into A-03 and A-08)
    "tottori": dict(types=(15, 4), molds=(15, 4)),        # each type a separate mold (16: one mold, two forms)
}
for v in t9.values():
    v["type_share"] = round(max(v["types"]) / sum(v["types"]), 3)
    v["mold_share"] = round(max(v["molds"]) / sum(v["molds"]), 3)
    v["difference_points"] = round(100 * (v["mold_share"] - v["type_share"]), 1)
t9_holds = all(abs(v["difference_points"]) <= 10 for v in t9.values())

# ---- Correction to H-048: Hanatani p. 50 lists three Matsue left-wound molds (A-1 B, A-2 A, A-4 A)
# with same-mold counterparts at Toda. Counting each physical mold once:
izumo_old = (26, 6)
izumo_unique = (26 - 3, 6)
h048 = dict(old=izumo_old, old_p=round(binom2(*izumo_old[:1], 32), 5),
            unique_molds=izumo_unique, unique_p=round(binom2(23, 29), 5),
            unique_share=round(23 / 29, 3))

# ---- Exploratory (NOT the filed test): families by bead count, a feature every report states.
# Matsue: left beads {17,19,16,18,12} (A-1 and A-4 both 17), right {13,16} -> 5 left, 2 right
# Toda: beads 21,17,19,17,15 -> 4 families, all left
# Tottori: cw {none,8,13,17,18,19,22}, ccw {none,12,17} -> 7, 3
# Yokosuka: design letters -> 3, 1
# Numata excluded: nearly all types have 16 beads, so bead count does not separate designs.
expl = dict(matsue=(5, 2), toda=(4, 0), tottori=(7, 3), yokosuka=(3, 1))
x, p = fisher_combine([binom2(max(v), sum(v)) for v in expl.values()])
units = sum(sum(v) for v in expl.values())
maj = sum(max(v) for v in expl.values())
null = sum(exp_major(sum(v)) for v in expl.values())
same_records_by_type = dict(matsue=(6, 2), toda=(5, 0), tottori=(15, 4), yokosuka=(4, 1))
xt, pt = fisher_combine([binom2(max(v), sum(v)) for v in same_records_by_type.values()])
ut = sum(sum(v) for v in same_records_by_type.values())
mt = sum(max(v) for v in same_records_by_type.values())
nt = sum(exp_major(sum(v)) for v in same_records_by_type.values())

out = dict(
    T8=t8,
    T9=dict(records=t9, holds=t9_holds),
    H048_correction=h048,
    exploratory_bead_families=dict(
        note="framed after reading; not the filed test", counts=expl, fisher_X=x,
        combined_p=float(f"{p:.3g}"), units=units, on_majority=maj, share=round(maj / units, 3),
        null_expected_share=round(null / units, 3)),
    same_records_by_type=dict(counts=same_records_by_type, fisher_X=xt, combined_p=float(f"{pt:.3g}"),
                              units=ut, on_majority=mt, share=round(mt / ut, 3),
                              null_expected_share=round(nt / ut, 3)),
)
(D / "tomoe_turning4.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
