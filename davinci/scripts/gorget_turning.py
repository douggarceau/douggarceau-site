"""INV-011: what could published wording on Mississippian gorget direction prove, and how fragile are the labels?

No direction counts are published, so this does NOT test D1-D3. It computes
(1) how many exceptions each corpus could contain and still pass the filed test (>= 75% one way and
    two-sided binomial p < 0.025, Bonferroni over D1 and D2), for the published corpus sizes;
(2) how many wrong or flipped labels would turn a true one-way corpus into a failure;
(3) a geometry check: the word 'clockwise' for one and the same spiral arm when it is followed outward or
    inward, and when the view is mirrored (other face of the shell, rubbing, or reversed printing).
Writes data/gorget_turning_bounds.json. No network.
"""
import json, math
from math import comb
from pathlib import Path

D = Path(__file__).resolve().parents[1] / "data"
ALPHA = 0.025


def p2(k, n):
    lo = min(k, n - k)
    return min(1.0, 2 * sum(comb(n, i) for i in range(lo + 1)) / 2 ** n)


def max_exceptions(n):
    return max(x for x in range(n // 2 + 1) if (n - x) / n >= 0.75 and p2(n - x, n) < ALPHA)


def min_unanimous():
    return next(n for n in range(2, 40) if p2(n, n) < ALPHA)


def label(inward, mirrored, turns=0.5, steps=200):
    """Sign of the summed angle swept along a spiral arm that curls counterclockwise when followed outward."""
    pts = []
    for i in range(steps + 1):
        t = i / steps
        r, a = 0.2 + 0.8 * t, 2 * math.pi * turns * t
        x, y = r * math.cos(a), r * math.sin(a)
        pts.append((-x if mirrored else x, y))
    if inward:
        pts.reverse()
    s = sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(pts, pts[1:]))
    return "counterclockwise" if s > 0 else "clockwise"


corp = {"triskele gorgets (Smith 2020 corpus)": 104, "Cox Mound bird-head gorgets ('just over thirty'; 31 used)": 31}
out = {"investigation": "INV-011", "cycle": 20, "alpha_bonferroni": ALPHA,
       "note": "Bounds only. No source read publishes a count by direction; D1-D3 stay untested.",
       "bounds": {k: {"n": n, "largest_number_of_exceptions_that_still_passes": max_exceptions(n),
                      "p_at_that_split": float(f"{p2(n - max_exceptions(n), n):.2g}")} for k, n in corp.items()},
       "smallest_all_one_way_sample_that_passes": min_unanimous(),
       "same_arm_four_labels": {f"followed {'inward' if i else 'outward'}, {'mirrored view' if m else 'engraved face'}": label(i, m)
                                for i in (0, 1) for m in (0, 1)}}
(D / "gorget_turning_bounds.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
