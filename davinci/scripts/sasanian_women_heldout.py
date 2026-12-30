"""INV-013 held-out scoring (cycles 34-35) of filed predictions W1-W3
(data/sasanian_women_prereg.json) plus exploratory Q-063 count of
flower-holding men in the same neutral record samples.

Records are museum descriptions read in words only (no photographs).
British Museum seals are excluded because Brunner 1979 drew comparison seals
from the British Museum and the overlap cannot be checked without his list.
Output: data/sasanian_women_heldout_c35.json
"""
import json, os
from scipy.stats import binomtest, fisher_exact

R = [  # (url, accession, design words, group, flower)
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89038", "Fitzwilliam ANE.65.1982", "woman dancing", "woman alone", False),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89268?format=txt", "Fitzwilliam ANE.295.1982", "woman holding flower in archway", "woman alone", True),
 ("https://hvrd.art/o/146551", "Harvard 2002.50.101", "seated woman holding a flower under her nose", "woman alone", True),
 ("https://asia.si.edu/explore-art-culture/collections/search/edanmdm:fsg_F1999.6.50", "Freer F1999.6.50", "standing female figure, braided hair, holding a flower", "woman alone", True),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89175", "Fitzwilliam ANE.202.1982", "Anahita standing holding lily", "goddess alone", True),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/88840", "Fitzwilliam ANE.182.1891", "two women facing, flower between", "two women", True),
 ("https://art.thewalters.org/object/42.761/", "Walters 42.761", "two seated figures facing (sex not stated)", "pair, sex unknown", False),
 # men, full figure
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89043", "Fitzwilliam ANE.70.1982", "standing man holding lily (Anahita ?)", "man figure", True),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89174", "Fitzwilliam", "two magi at fire altar", "man figure", False),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89172", "Fitzwilliam", "magus before altar", "man figure", False),
 # men, bust only
 ("https://data.fitzmuseum.cam.ac.uk/id/object/88964", "Fitzwilliam", "male bust", "man bust", False),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/88860", "Fitzwilliam", "male bust", "man bust", False),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89032?format=txt", "Fitzwilliam ANE.59.1982", "bearded male bust", "man bust", False),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/89031", "Fitzwilliam ANE.58.1982", "bearded male bust", "man bust", False),
 ("https://asia.si.edu/object/F1993.15.3", "Freer F1993.15.3", "male bust, earring and necklace", "man bust", False),
 ("https://art.thewalters.org/object/42.361/", "Walters 42.361", "bust of a bearded man, legend", "man bust", False),
]
def n(g): return [r for r in R if r[3] in g]
lone = n({"woman alone"}); lone_g = n({"woman alone", "goddess alone"})
couple = n({"woman with man"})
men = n({"man figure"})
out = {"investigation": "INV-013", "cycle": 35, "prereg": "data/sasanian_women_prereg.json",
       "exclusions": "British Museum seals (possible overlap with Brunner's comparison list); Carlos Museum 2012.044.152 ('Bust', sex not stated); Fitzwilliam O.40-1951 (no date or period); LACMA records with no design words",
       "records": [dict(zip(["url", "acc", "design", "group", "flower"], r)) for r in R]}
for name, L in [("lone_women_strict", lone), ("lone_women_with_goddess", lone_g)]:
    k = sum(r[4] for r in L)
    out[name] = {"n": len(L), "flower": k,
                 "W1_at_least_half": (k >= len(L) / 2),
                 "W3": ("scored" if len(L) >= 8 else "untestable (n < 8)"),
                 "binomial_p_vs_25pct_for_reference_only": round(binomtest(k, len(L), 0.25, alternative="greater").pvalue, 4)}
out["W2"] = "untestable: %d seals of a woman with a man found (3 needed)" % len(couple)
km = sum(r[4] for r in men); kl = sum(r[4] for r in lone)
out["Q063_exploratory"] = {"men_full_figure": {"n": len(men), "flower": km},
    "men_bust": {"n": len(n({"man bust"})), "flower": 0},
    "lone_women_full_figure": {"n": len(lone), "flower": kl},
    "fisher_two_sided_women_vs_men_full_figure": round(fisher_exact([[kl, len(lone) - kl], [km, len(men) - km]])[1], 4),
    "note": "Not filed in advance; far too few to test; busts carry no hands so are not comparable."}
here = os.path.dirname(os.path.abspath(__file__))
json.dump(out, open(os.path.join(here, "..", "data", "sasanian_women_heldout_c35.json"), "w"), indent=1)
print(json.dumps({k: v for k, v in out.items() if k != "records"}, indent=1))
