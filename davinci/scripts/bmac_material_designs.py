"""INV-010 / agenda Q-039: are named swastika and spiral (chiral) designs concentrated on stone seals rather than
cast metal seals in the excavated Sapalli-culture corpus (Uzbekistan, Bronze Age)?

Data: the catalogue design field of K. Kaniuth and A. Shaydullaev, 'The Sapalli Culture Seal Corpus', Corpus of
Indus Seals and Inscriptions 3.3 (Helsinki 2022), data section pp. 667-675 (per-entry design field; pp. 476-495 are plate labels only), read as text in cycle 19 and re-verified in cycle 33.
Only actual seals made of metal or stone are compared (impressions, clay, terracotta and wood pieces, cylinder seals
and beads are left out). Counts are typed in below entry by entry so they can be checked against the catalogue.

Null model: design type is independent of material (two-sided Fisher exact test). Because 3 comparisons are run,
a Bonferroni threshold of 0.05/3 applies. Also reports how many seals per material would be needed for the
observed split to reach p < 0.05, so the result is read as 'underpowered' rather than 'no difference'.
No network access needed.
"""
import json
from pathlib import Path
from scipy.stats import fisher_exact

d = Path(__file__).resolve().parents[1] / "data"
URL = ("https://www.vorderas-archaeologie.uni-muenchen.de/personen/wiss_mitarbeiter/kaniuth/publikationen/"
       "kaniuth-shaydullaev2022sapalli.pdf")

# Metal seals: SC-A metal compartment seals (Sap-1..8, TiB-1..2, Dza-1..6 = 16) plus Dza-15 (metal square stamp, SC-C).
metal_total = 16 + 1
metal = {"chiral": [], "cross": ["Sap-2", "Sap-3", "Sap-8", "Dza-5", "Dza-15"]}
# Stone seals: SC-C stamp seals of stone, limestone, alabaster or gypsum (9 + 4 + 1 + 2 = 16).
stone_total = 9 + 4 + 1 + 2
stone = {"chiral": ["Sap-14 (swastika?)", "Dza-16 (spiral)"], "cross": ["Sap-10", "Dza-10", "Dza-11", "Dza-12"]}

out = {"investigation": "INV-010", "agenda": "Q-039", "cycle": 19, "source": URL,
       "pages": "data section pp. 667-675 (design field); plates pp. 476-495", "verified": "2026-12-27 (cycle 33)", "metal_seals": metal_total, "stone_seals": stone_total,
       "entries": {"metal": metal, "stone": stone}, "tests": []}
for k in ["chiral", "cross"]:
    a, b = len(metal[k]), len(stone[k])
    table = [[a, metal_total - a], [b, stone_total - b]]
    _, p = fisher_exact(table)
    out["tests"].append({"design": k, "metal": f"{a}/{metal_total}", "stone": f"{b}/{stone_total}",
                         "fisher_two_sided_p": round(p, 4), "bonferroni_threshold": round(0.05 / 3, 4)})
# Outside the seals: stone bead-amulet Sap-32 is also a named swastika, so with beads the stone count rises to 3.
_, p_beads = fisher_exact([[0, metal_total], [3, stone_total + 1 - 3]])
out["tests"].append({"design": "chiral incl. stone bead Sap-32 (stone n=17)", "metal": f"0/{metal_total}",
                     "stone": f"3/{stone_total + 1}", "fisher_two_sided_p": round(p_beads, 4),
                     "bonferroni_threshold": round(0.05 / 3, 4)})
# Power: with the observed rates (0 metal, 2/16 stone) how many seals per material give p < 0.05?
need = None
for n in range(16, 400):
    k = round(n * 2 / 16)
    if fisher_exact([[0, n], [k, n - k]])[1] < 0.05:
        need = n
        break
out["seals_per_material_needed_at_observed_rates"] = need
out["verdict"] = ("No significant difference: named whirls are absent on 17 metal seals and present on 2 of 16 stone "
                  "seals, which chance alone produces often (Fisher p shown). Crosses appear at similar rates on both "
                  "materials. Q-039's stone-vs-metal pattern is not supported by this corpus; it is underpowered, "
                  "not refuted.")
(d / "bmac_material_designs.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
