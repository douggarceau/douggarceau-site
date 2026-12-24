"""INV-012 cycle 29: filed test T16 (data/tomoe_turning_prereg8.json).
Era split in Kyoto City Archaeological Research Institute reports read for the first time in cycle 29:
are early modern whirl round eave tiles nearly all 'right-wound' (migi-maki) while medieval ones are mixed?
Units are the report's own words (R = migi-maki, L = hidari-maki); no whirl tile is stated to share a mold.
Dates: the report's date for the tile, or for its feature when the tile has none (marked 'feature').
Output: data/tomoe_turning8.json
"""
import json
from math import comb

# (report, site, catalog no, direction, era, date basis)
UNITS = [
 ("2015-14", "Hokoji / Rokuhara", "32", "R", "early modern", "tile: Azuchi-Momoyama"),
 ("2015-14", "Hokoji / Rokuhara", "33", "R", "early modern", "tile: Azuchi-Momoyama"),
 ("2015-14", "Hokoji / Rokuhara", "34", "R", "early modern", "tile: Edo"),
 ("2015-14", "Hokoji / Rokuhara", "35", "R", "early modern", "group: Edo to Meiji"),
 ("2005-6", "Ukyo 7-jo 2-bo 4-cho (West Market)", "5", "L", "early modern", "feature: mid-late Edo"),
 ("2005-6", "Ukyo 7-jo 2-bo 4-cho (West Market)", "6", "R", "early modern", "feature: mid-late Edo"),
 ("2021-12", "Nijo Castle", "2", "R", "early modern", "tile: mid Edo or earlier"),
 ("2021-12", "Nijo Castle", "3", "R", "early modern", "tile: Edo"),
 ("2006-9", "Arashiyama", "30", "L", "medieval", "feature: late Muromachi"),
 ("2013-9", "Rokuharamitsu-ji / Rokuhara", "1", "R", "medieval", "tile: Muromachi"),
 ("2015-6", "Heian palace / Jurakudai", "32", "R", "medieval", "tile: late Heian"),
 ("2016-12", "Shirakawa", "144", "R", "medieval", "feature: 14th-15th c."),
]
# Read but left out of T16 under the filed rules
EXCLUDED = {
 "2007-18 Honganji / East Market": "8 whirl tiles called 'clockwise' (tokei-mawari), feature-dated late Momoyama to Edo; clockwise words are not converted without a stated rule",
 "2009-2 Nanzen-ji": "1 tile whose head 'winds toward the right' (not the filed word), tentatively Kamakura",
 "Toba palace Kongoshin-in (houkokusyo 20)": "21 whirl types with directions (16 R, 5 L; one is four-comma) but no date given to any tile or feature",
 "2022-5, 2024-4, 2016-19, 2014-6, 2015-4, 2007-4, 2009-13": "no whirl tile with a stated direction",
 "2012-25": "not readable (fetch refused)",
}

def fisher_one_sided_greater(a, b, c, d):
    """P(X >= a) for the top-left cell with margins fixed: first row has a larger share of the first column."""
    n1, n2, m = a + b, c + d, a + c
    N = n1 + n2
    lo, hi = max(0, m - n2), min(n1, m)
    return sum(comb(n1, x) * comb(n2, m - x) for x in range(a, hi + 1)) / comb(N, m)

em = [u for u in UNITS if u[4] == "early modern"]
md = [u for u in UNITS if u[4] == "medieval"]
emR = sum(u[3] == "R" for u in em); mdR = sum(u[3] == "R" for u in md)
T16 = dict(early_modern_right=emR, early_modern_left=len(em) - emR,
           medieval_right=mdR, medieval_left=len(md) - mdR, required_per_era=8)
if len(em) < 8 or len(md) < 8:
    T16["result"] = "untestable"
else:
    p = fisher_one_sided_greater(emR, len(em) - emR, mdR, len(md) - mdR)
    T16["one_sided_fisher_p"] = round(p, 4)
    T16["result"] = "supported" if emR / len(em) >= 0.85 and mdR / len(md) < 0.75 and p < 0.05 else "not supported"
T16["early_modern_share_right"] = round(emR / len(em), 3)
T16["medieval_share_right"] = round(mdR / len(md), 3)

# T17 descriptive: early modern castle site against others
castle = [u for u in em if "Castle" in u[1]]
T17 = dict(castle_right=sum(u[3] == "R" for u in castle), castle_left=sum(u[3] == "L" for u in castle),
           other_right=sum(u[3] == "R" for u in em if u not in castle),
           other_left=sum(u[3] == "L" for u in em if u not in castle), note="descriptive, not a test")

# Exploratory, after the test: pool with the cycle 28 held-out counts (28 R / 2 L early modern, 9 R / 4 L medieval)
pool = dict(early_modern_right=28 + emR, early_modern_left=2 + len(em) - emR,
            medieval_right=9 + mdR, medieval_left=4 + len(md) - mdR)
pool["one_sided_fisher_p"] = round(fisher_one_sided_greater(pool["early_modern_right"], pool["early_modern_left"],
                                                            pool["medieval_right"], pool["medieval_left"]), 4)
pool["note"] = "exploratory: cycle 28 counts were the discovery set for T16, so this is not a test"
# Exploratory: Toba Kongoshin-in types if they belong to the 12th-century temple (an assumption the report text does not state)
toba = dict(right=16, left=5, three_comma_only_right=15, three_comma_only_left=5,
            note="exploratory; the report dates some pond-14 pottery to the later 12th century, but gives the tiles no date")
res = dict(filed="data/tomoe_turning_prereg8.json", T16=T16, T17=T17, units=UNITS, excluded=EXCLUDED,
           exploratory_pooled_with_cycle28=pool, exploratory_toba_types=toba)
json.dump(res, open("data/tomoe_turning8.json", "w"), indent=1)
print(json.dumps({k: res[k] for k in ("T16", "T17", "exploratory_pooled_with_cycle28", "exploratory_toba_types")}, indent=1))
