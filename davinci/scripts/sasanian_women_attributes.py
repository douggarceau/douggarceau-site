"""INV-013: attributes of women on Sasanian stamp seals (Brunner 1979 tally).

Discovery data: C. J. Brunner, 'Sasanian Seals in the Moore Collection',
Metropolitan Museum Journal 14 (1979), comparison catalogue pp. 44-45:
86 published seals showing a woman; woman alone 57, with man 19 (plus with
child(ren) 9 and with man and child 1, not used here). Submotif totals by
group (woman alone / with man) as printed on p. 45.
Tests whether an attribute is more common for a woman alone than for a woman
shown with a man (two-sided Fisher exact), Holm-corrected over the attributes
that occur in both groups' table. Output: data/sasanian_women_attributes.json
"""
import json, os
from scipy.stats import fisher_exact

N_ALONE, N_MAN = 57, 19
TABLE = {  # attribute: (alone, with man)
    "tulip": (41, 5), "gesture": (12, 3), "hands clasped": (0, 4),
    "ring": (8, 6), "branch": (2, 1), "couch": (1, 4), "parasol": (0, 3),
    "no attribute": (2, 0),
}
rows = []
for k, (a, m) in TABLE.items():
    odds, p = fisher_exact([[a, N_ALONE - a], [m, N_MAN - m]])
    rows.append({"attribute": k, "alone": a, "alone_share": round(a / N_ALONE, 3),
                 "with_man": m, "with_man_share": round(m / N_MAN, 3), "p": p})
# Holm correction
order = sorted(range(len(rows)), key=lambda i: rows[i]["p"])
mx = 0
for rank, i in enumerate(order):
    adj = min(1.0, (len(rows) - rank) * rows[i]["p"])
    mx = max(mx, adj); rows[i]["p_holm"] = round(mx, 6); rows[i]["p"] = round(rows[i]["p"], 6)
out = {"investigation": "INV-013", "source": "Brunner 1979, Metropolitan Museum Journal 14, pp. 44-45",
       "n_alone": N_ALONE, "n_with_man": N_MAN,
       "caveat": "Counts are Brunner's own tally of published seals; one seal may carry more than one attribute; a seal can appear in more than one publication only once per Brunner.",
       "rows": rows}
here = os.path.dirname(os.path.abspath(__file__))
json.dump(out, open(os.path.join(here, "..", "data", "sasanian_women_attributes.json"), "w"), indent=1)
for r in rows: print(r)
