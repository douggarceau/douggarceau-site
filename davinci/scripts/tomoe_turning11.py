"""INV-012 cycle 32: second and last session for filed test T18 (data/tomoe_turning_prereg9.json).
No new Osaka City unit with a direction word was found this session, so the pooled count stays at the
8 units of cycle 31 (data/tomoe_turning10.json). This script asks a bounding question: how many further
units, all 'right-wound', would the Osaka City corpus need before T18's 70% threshold could be met?
It also records the Osaka Prefecture tiles (another institute, excluded by the filed rules) now read verbatim.
Output: data/tomoe_turning11.json
"""
import json
from math import comb

prev = json.load(open("data/tomoe_turning10.json"))
n0, r0 = prev["T18"]["units"], prev["T18"]["right"]

def binom_two_sided(k, n):
    p = [comb(n, i) / 2 ** n for i in range(n + 1)]
    return min(1.0, sum(x for x in p if x <= p[k] + 1e-12))

# smallest k extra units (all R) so that (r0+k)/(n0+k) >= 0.70
k = 0
while (r0 + k) / (n0 + k) < 0.70:
    k += 1
best_case_at_10 = (r0 + (10 - n0)) / 10
res = dict(
    filed="data/tomoe_turning_prereg9.json",
    new_osaka_city_units_this_session=0,
    T18=dict(units=n0, right=r0, left=n0 - r0, required=10, testable=False,
             result="untestable after the two sessions allowed (8 units, 10 required)"),
    bound=dict(best_case_share_right_at_10_units=best_case_at_10,
               extra_all_right_units_needed_for_70pct=k,
               note="Even if the next two units were both R, the share would be 30 percent, far under 70 percent; "
                    "T18 could be met only after %d further units in a row, all R." % k),
    exploratory=dict(binomial_p_8_units=round(binom_two_sided(r0, n0), 4),
                     fisher_vs_kyoto=prev["exploratory"]["fisher_two_sided_kyoto_vs_osaka"]),
    volumes_read_this_session=[
        "Osaka City FY2003 annual volume (2004): no whirl tiles",
        "Osaka City FY2012 annual volume (2014): 2 whirl tiles, no direction word",
        "Osaka-jo OS06-7 (2007), re-read: whirl tiles, no direction word (already counted as none in cycle 31)",
        "Three Osaka City catalogue sheets (re-read): no whirl round eave tiles",
        "Fallback, Nara City annual reports FY2019 (2022) and FY2020 (2023): no whirl tile described",
    ],
    excluded_other_institute=dict(
        report="Osaka Prefecture Cultural Properties Center, Osaka-jo ato 5 (2015)",
        tiles={"708": "R", "709+710": "L (stated likely same mold; one unit)"},
        units_R=1, units_L=1,
        note="Read verbatim this session (cycle 31 saw it only in a summary). Not counted: another institute, "
             "not named in the filed fallback. 14 further whirl tiles there and 17 in Osaka-jo ato 6 (2016) have no direction word."),
    refused=["Osaka City FY2001-2002 volume (file 66114)", "Namba 1-chome site B report (file 66295)"],
    reading_rule_found=False,
)
json.dump(res, open("data/tomoe_turning11.json", "w"), indent=1)
print(json.dumps(res["bound"], indent=1))
