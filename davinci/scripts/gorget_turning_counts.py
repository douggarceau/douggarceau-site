"""INV-011, cycle 21: run the filed test (data/gorget_turning_prereg.json) on the first published direction counts.

Counts: Marquardt and Kozuch 2015 (spoken paper, SAA 80th annual meeting), p. 4. They trace a spiral from the
edge to the center; the filed rule follows an arm from the center outward, so the whirl labels are flipped here.
The Hixon labels are NOT flipped: the text read does not say which spiral element was coded, and a striped pole
keeps its handedness whichever end it is followed from. Hixon is scored for preference only, outside D1-D3.
Also: how much the result leans on each ornament being an independent choice.
Writes data/gorget_turning_counts.json. No network.
"""
import json
from math import comb
from pathlib import Path

D = Path(__file__).resolve().parents[1] / "data"
ALPHA = 0.025


def p2(k, n):
    lo = min(k, n - k)
    return min(1.0, 2 * sum(comb(n, i) for i in range(lo + 1)) / 2 ** n)


def cp(k, n, a=0.05):
    """Exact (Clopper-Pearson) interval by bisection."""
    def tail_ge(p): return sum(comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(k, n + 1))
    def tail_le(p): return sum(comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(k + 1))
    def solve(f, rising):
        lo, hi = 0.0, 1.0
        for _ in range(80):
            m = (lo + hi) / 2
            if (f(m) < a / 2) == rising: lo = m
            else: hi = m
        return lo
    return [round(solve(tail_ge, True), 3), round(solve(tail_le, False), 3)]


flip = {"clockwise": "counterclockwise", "counterclockwise": "clockwise"}
src = {"whirl (triskele) gorgets": (18, 4), "Hixon-style bird gorgets": (8, 4)}
fam = {}
for name, (cw, ccw) in src.items():
    n = cw + ccw
    p = p2(cw, n)
    whirl = name.startswith("whirl")
    fam[name] = {"as_published": {"clockwise": cw, "counterclockwise": ccw},
                 "under_filed_rule": {flip["clockwise"]: cw, flip["counterclockwise"]: ccw} if whirl else "not converted",
                 "n": n, "majority_share": round(cw / n, 3), "exact_95pct_interval": cp(cw, n),
                 "two_sided_p": round(p, 4), "passes_filed_thresholds": cw / n >= 0.75 and p < ALPHA}

# If pieces came in matched sets (one maker, one choice), fewer independent choices exist.
# k is the number of minority choices left when majority and minority sets have the same size m.
sets = {}
for m in (1, 2):
    a, b = 18 // m, 4 // m
    sets[f"sets of {m}"] = {"independent_choices": a + b, "split": [a, b], "two_sided_p": round(p2(a, a + b), 4),
                            "passes": p2(a, a + b) < ALPHA and a / (a + b) >= 0.75}

# Coverage: 22 whirls coded of 104 in Smith's 2020 corpus. Worst case for the uncoded 82.
need = 104 - 26
out = {"investigation": "INV-011", "cycle": 21, "alpha_bonferroni": ALPHA,
       "source": "Marquardt and Kozuch 2015, p. 4, https://www.researchgate.net/publication/286048616_THE_PRACTICAL_AND_SPIRITUAL_SIGNIFICANCE_OF_THE_LIGHTNING_WHELK",
       "families": fam,
       "whirls_if_made_in_matched_sets": sets,
       "coverage": {"coded": 22, "corpus": 104, "uncoded": 82,
                    "majority_needed_among_uncoded_for_whole_corpus_to_pass": need - 18,
                    "as_share": round((need - 18) / 82, 3)},
       "rattlesnake_gorgets": "94% one way, no denominator given in the paper, so not tested here"}
(D / "gorget_turning_counts.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
