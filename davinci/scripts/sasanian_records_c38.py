"""INV-013 cycle 38: code every seal record read in cycle 38 by the filed rules
(data/sasanian_women_prereg.json for women, data/sasanian_men_flower_prereg.json for men)
and update the running counts for W1-W3, M1-M3 and the Q-066 format mix.

Records read in words only (museum record text; where a record has no description, the
museum's image alt text is used only if stated, and flagged). No record was skipped.
Output: data/sasanian_records_c38.json
"""
import json, os
from scipy.stats import fisher_exact, binomtest

R = [  # (url, accession, design words, class, flower, basis)
 ("https://asia.si.edu/object/F1993.15.62", "Freer F1993.15.62", "no design description (tag: Pahlavi script)", "undescribed", False, "record"),
 ("https://asia.si.edu/explore-art-culture/collections/search/edanmdm:fsg_F1993.15.5", "Freer F1993.15.5", "couchant lion, Pahlavi inscription", "no human", False, "record"),
 ("https://asia.si.edu/object/F1993.15.6/", "Freer F1993.15.6", "striding lion, Pahlavi inscription", "no human", False, "record"),
 ("https://asia.si.edu/object/F1993.18.21", "Freer F1993.18.21", "no design description", "undescribed", False, "record"),
 ("https://asia.si.edu/object/F1999.6.49", "Freer F1999.6.49", "bearded male bust, diadem, on a wing-like base", "man, bust", False, "record"),
 ("https://asia.si.edu/object/F1993.15.19/", "Freer F1993.15.19", "striding camel, Pahlavi personal name", "no human", False, "record"),
 ("https://asia.si.edu/object/F1993.18.33", "Freer F1993.18.33", "no design description", "undescribed", False, "record"),
 ("https://asia.si.edu/object/F1993.18.14/", "Freer F1993.18.14", "male bust, diadem, pointed beard, traces of inscription", "man, bust", False, "record"),
 ("https://collections.lacma.org/object/46992", "LACMA M.84.31.17", "robed standing figure facing a stepped altar", "sex not stated, full figure", False, "image alt text only"),
 ("https://collections.lacma.org/object/81917", "LACMA AC1997.258.3", "star or snowflake motifs", "no human", False, "image alt text only"),
 ("https://collections.lacma.org/object/46942", "LACMA M.84.31.18", "no description, no image", "undescribed", False, "record"),
 ("https://collections.lacma.org/object/46979", "LACMA M.84.31.19", "winged figure holding balance scales, small quadruped above", "sex not stated, full figure", False, "image alt text only"),
 ("https://collections.lacma.org/object/46963", "LACMA M.84.31.13", "no description, no image", "undescribed", False, "record"),
 ("https://data.fitzmuseum.cam.ac.uk/id/object/206677", "Fitzwilliam O.40-1951", "bust of a man facing right (found near Charsadda)", "man, bust", False, "record"),
 ("https://portal.hearstmuseum.berkeley.edu/catalog/01c338bb-ef8d-4ff8-b777-e7bf5e5b63f4", "Hearst ring bezel (no number shown)", "standing nude male holding an object in each hand; card note 'Sasanian, fourth century', system field 'Babylonian' struck out", "man, full figure", False, "card note; attribution uncertain"),
 ("https://www.brooklynmuseum.org/objects/101590", "Brooklyn 75.55.12", "title: recumbent stag with ribbons", "no human", False, "title only"),
 ("https://www.brooklynmuseum.org/objects/101591", "Brooklyn 75.55.13", "title: ram surmounting wings", "no human", False, "title only"),
 ("https://www.brooklynmuseum.org/objects/101601", "Brooklyn 75.55.23", "title: plant with five leaves surmounting ribbons", "no human", False, "title only"),
 ("https://www.brooklynmuseum.org/objects/101593", "Brooklyn 75.55.15", "title: recumbent gazelle with plant", "no human", False, "title only"),
 ("https://www.brooklynmuseum.org/objects/101588", "Brooklyn 75.55.10", "title: recumbent humped bull with tree and leafy branch", "no human", False, "title only"),
]
classes = sorted({r[3] for r in R})
counts = {c: sum(1 for r in R if r[3] == c) for c in classes}

# Running held-out counts carried from earlier cycles (re-read from their files)
here = os.path.dirname(os.path.abspath(__file__))
d = os.path.join(here, "..", "data")
c36 = json.load(open(os.path.join(d, "sasanian_men_flower_c36.json")))
men_prev = c36["men_full_figure"]                     # cycle 36 (the M1-M3 test set starts there)
women_prev = c36["lone_women_full_figure_pooled"]     # cycles 34-36, strict
men_new = [r for r in R if r[3] == "man, full figure"]
women_new = [r for r in R if r[3].startswith("woman")]
men = {"n": men_prev["n"] + len(men_new), "flower": men_prev["flower"] + sum(r[4] for r in men_new),
       "n_without_uncertain_hearst": men_prev["n"], "note": "cycle 37 added no full-figure man"}
women = {"n": women_prev["n"] + len(women_new), "flower": women_prev["flower"] + sum(r[4] for r in women_new)}
out = {"investigation": "INV-013", "cycle": 38,
       "rules": ["data/sasanian_women_prereg.json", "data/sasanian_men_flower_prereg.json"],
       "records": [dict(zip(["url", "acc", "design", "class", "flower", "basis"], r)) for r in R],
       "counts": counts,
       "women_found_this_cycle": len(women_new),
       "lone_women_heldout": women,
       "men_full_figure_test_set": men,
       "W1": "consistent (%d of %d), unchanged" % (women["flower"], women["n"]),
       "W2": "untestable (no couple seal)",
       "W3": "untestable (%d lone women; 8 needed)" % women["n"] if women["n"] < 8 else
             round(binomtest(women["flower"], women["n"], 0.25, alternative="greater").pvalue, 4),
       "M3": "untestable (%d full-figure men; 8 needed)" % men["n"] if men["n"] < 8 else
             round(fisher_exact([[women["flower"], women["n"] - women["flower"]], [men["flower"], men["n"] - men["flower"]]], alternative="greater")[1], 4)}
# Q-066 format mix among described records (undescribed left out)
desc = [r for r in R if r[3] != "undescribed"]
fmt = {"no human": sum(r[3] == "no human" for r in desc),
       "bust or head": sum("bust" in r[3] for r in desc),
       "full figure": sum("full figure" in r[3] for r in desc)}
walters = {"no human": 8, "bust or head": 4, "full figure": 2}
out["format_mix_c38"] = {"n_described": len(desc), **fmt}
out["format_mix_walters_c37"] = walters
tab = [[fmt["full figure"], fmt["bust or head"] + fmt["no human"]], [walters["full figure"], walters["bust or head"] + walters["no human"]]]
out["format_full_figure_share_fisher_p"] = round(fisher_exact(tab)[1], 4)
out["format_note"] = ("Exploratory, not filed in advance; cycle 38 records were search-listed, Walters records were not. "
                      "Three of the four human figures here rest on alt text or a card note.")
json.dump(out, open(os.path.join(d, "sasanian_records_c38.json"), "w"), indent=1)
print(json.dumps({k: out[k] for k in ["counts", "lone_women_heldout", "men_full_figure_test_set", "W3", "M3", "format_mix_c38", "format_full_figure_share_fisher_p"]}, indent=1))
