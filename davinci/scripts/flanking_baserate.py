"""Do flanked centres differ from each region's general motif base rates? (INV-009, Q-033, cycle 14)

Predictions B1-B4 and all unit rules were written first:
davinci/data/flanking_baserate_prereg.json (with a disclosure of what had been seen).

Evidence: Met titles of real seals, scarabs and design amulets in the Historical
Evidence Library (data/bulk.json; region from data/objects.json department or
bulk.json region, as in flanking_centers.py) and the flanking designs already
coded in cycles 12-13 (data/flanking_centers.json, data/flanking_heldout.json).

Tests
B1/B2  one-sided exact binomial: share of unique flanked designs with the
       region's emblem in the centre vs the share of base-rate objects showing
       that emblem anywhere in the title.
B3     chance that none of a region's flanked designs has the OTHER region's
       emblem in the centre, if centres were drawn at that region's base rate:
       (1 - rate) ** n.
B4     one-sided Fisher exact test within region (library objects only):
       emblem objects vs other coded objects, flanking or not.
Writes data/flanking_baserate.json. Deterministic (no random numbers).
"""
import json, re
from math import comb
from pathlib import Path

p = Path(__file__).resolve().parents[1] / "data"
rows = json.loads((p / "bulk.json").read_text())["records"]
objs = json.loads((p / "objects.json").read_text())["objects"]
fc = json.loads((p / "flanking_centers.json").read_text())
fh = json.loads((p / "flanking_heldout.json").read_text())

MOTIFS = {  # INV-009 vocabulary (seal_motif_patterns.py), unchanged
    "lion": r"\blions?\b|lion-", "griffin": r"griffin", "sphinx": r"sphinx",
    "bull": r"\bbulls?\b|bucranium|buffalo|\bcow\b", "bull-man": r"bull-?man|bullmen|human-headed bull",
    "horned animal": r"antelope|ibex|ibexes|\bgoats?\b|caprid|horned animal|\brams?\b|stag|\bdeer\b",
    "bird": r"\bbirds?\b|eagle|falcon|vulture|bird of prey", "snake": r"snake|serpent",
    "deity": r"\bgods?\b|goddess|deity|deities|divinit|Ishtar|Osiris|Horus|Taweret|Bes\b",
    "seated figure": r"seated|throne", "worshiper": r"worshiper|suppliant|offering bearer|libation",
    "hero": r"\bhero|master of animals|mistress of animals", "demon": r"demon|monster|Humbaba|dragon|genius",
    "sun / star / crescent": r"sun|star\b|crescent|rosette", "inscription": r"inscription|cartouche",
    "banquet": r"banquet|drinking", "hunter": r"hunter|hunting|archer|spearing", "nude figure": r"\bnude\b",
    "winged": r"winged|wings", "vessel": r"\bpots?\b|vessel|vase|containers?|boxes|incense",
    "geometric": r"geometric|oblique lines|guilloche|triangle", "monkey": r"monkey", "ankh / shen": r"ankh|shn symbol",
}
TREE = re.compile(r"\btrees?\b|palmette|\bplants?\b|\bpalm\b|branch|lotus|papyrus|\bflowers?\b", re.I)
ROYAL = re.compile(r"cartouche|throne name|prenomen|Horus name|\bkings?\b|king's|pharaoh|royal|queen|princess|\bprince\b|\bnamed?\b", re.I)
OBJ = re.compile(r"\b(seal|sealing|scarab|scaraboid|cowroid|stamp|signet|plaque|design amulet)", re.I)
SHAPE = re.compile(r"column|scepter|pendant|beads|frog", re.I)
EGYPT_REGION = re.compile(r"Egypt|Memphite|Thebes|Fayum|Delta", re.I)
EMBLEM = {"West Asia": "tree / plant", "Egypt": "royal name / king"}
OTHER = {"West Asia": "Egypt", "Egypt": "West Asia"}


def region(r):
    d = (objs.get(r["id"]) or {}).get("department")
    if d == "Ancient West Asian Art":
        return "West Asia"
    if d == "Egyptian Art":
        return "Egypt"
    reg = r.get("region") or ""
    if EGYPT_REGION.search(reg):
        return "Egypt"
    if re.search(r"Cyprus|Levant", reg):
        return "West Asia"
    return None


flank_ids = {x["id"] for x in fc["items"]} | {x["id"][4:] for x in fh["secondary_items"]}
# every library object coded as flanking in cycles 12-13 (secondary list in the held-out output is unique designs;
# re-add any secondary ids that the unique() step dropped)
flank_ids |= {"327819", "323614", "546621"}

units, seen = [], set()
for r in rows:
    try:
        s = int(r.get("start"))
    except (TypeError, ValueError):
        continue
    t = r["title"]
    if s > 1000 or not OBJ.search(t) or SHAPE.search(t):
        continue
    g = region(r)
    if not g:
        continue
    desc = t.split(":", 1)[1] if ":" in t else t
    codes = {k for k, rx in MOTIFS.items() if re.search(rx, desc, re.I)}
    if TREE.search(desc):
        codes.add("tree / plant")
    if ROYAL.search(desc):
        codes.add("royal name / king")
    if not codes:
        continue
    key = (g, desc.strip().lower(), s)
    if key in seen:
        continue
    seen.add(key)
    units.append({"id": r["id"], "region": g, "title": t, "codes": sorted(codes), "flanking": r["id"] in flank_ids})


def binom_tail(k, n, q):
    return sum(comb(n, i) * q ** i * (1 - q) ** (n - i) for i in range(k, n + 1))


def fisher_greater(a, b, c, d):
    """One-sided Fisher exact: P(top-left >= a) with margins fixed. Table [[a,b],[c,d]]."""
    r1, c1, n = a + b, a + c, a + b + c + d
    tot = comb(n, c1)
    return sum(comb(r1, x) * comb(n - r1, c1 - x) for x in range(a, min(r1, c1) + 1)) / tot


flanked = [x for x in fc["items"]]


def uniq(xs):
    s, out = set(), []
    for x in xs:
        k = (x["region"], x["centre"], x["start"])
        if k not in s:
            s.add(k)
            out.append(x)
    return out


designs = uniq(fc["items"]) + fh["primary_items"] + fh["secondary_items"]
out = {"script": "davinci/scripts/flanking_baserate.py", "prereg": "davinci/data/flanking_baserate_prereg.json",
       "base_rate_units": {}, "flanked_designs": {}, "B1_B2": {}, "B3": {}, "B4": {}}
for g in ("West Asia", "Egypt"):
    base = [u for u in units if u["region"] == g and not u["flanking"]]
    fd = [d for d in designs if d["region"] == g]
    em = EMBLEM[g]
    rate = sum(em in u["codes"] for u in base) / len(base)
    k = sum(d["centre_class"] == em for d in fd)
    out["base_rate_units"][g] = {"n": len(base), "tree / plant": sum("tree / plant" in u["codes"] for u in base),
                                 "royal name / king": sum("royal name / king" in u["codes"] for u in base)}
    out["flanked_designs"][g] = {"n": len(fd), "centres": sorted({d["centre_class"] for d in fd}),
                                 "emblem_centres": k}
    out["B1_B2"][g] = {"emblem": em, "base_rate": round(rate, 4), "flanked_share": round(k / len(fd), 3),
                       "k": k, "n": len(fd), "enrichment": round((k / len(fd)) / rate, 1) if rate else None,
                       "p_one_sided": float(f"{binom_tail(k, len(fd), rate):.3g}")}
    other_em = EMBLEM[OTHER[g]]
    orate = sum(other_em in u["codes"] for u in base) / len(base)
    out["B3"][g] = {"absent_centre": other_em, "base_rate_of_absent_emblem": round(orate, 4), "n_flanked": len(fd),
                    "observed_with_that_centre": sum(d["centre_class"] == other_em for d in fd),
                    "chance_none_if_base_rate": round((1 - orate) ** len(fd), 3)}
    lib = [u for u in units if u["region"] == g]
    a = sum(u["flanking"] and em in u["codes"] for u in lib)
    b = sum((not u["flanking"]) and em in u["codes"] for u in lib)
    c = sum(u["flanking"] and em not in u["codes"] for u in lib)
    d = sum((not u["flanking"]) and em not in u["codes"] for u in lib)
    out["B4"][g] = {"emblem": em, "emblem_objects_flanking": a, "emblem_objects_not": b,
                    "other_objects_flanking": c, "other_objects_not": d,
                    "flanking_rate_emblem": round(a / (a + b), 3) if a + b else None,
                    "flanking_rate_other": round(c / (c + d), 3) if c + d else None,
                    "p_one_sided": float(f"{fisher_greater(a, b, c, d):.3g}"),
                    "emblem_flanking_examples": [u["title"] for u in lib if u["flanking"] and em in u["codes"]][:8]}
wa, eg = out["B1_B2"]["West Asia"], out["B1_B2"]["Egypt"]
out["verdicts"] = {
    "B1": "held" if wa["p_one_sided"] < 0.05 else "failed",
    "B2": "held" if eg["p_one_sided"] < 0.05 else "failed",
    "B3": "held" if all(v["chance_none_if_base_rate"] < 0.05 for v in out["B3"].values()) else "failed",
    "B4_West_Asia": "held" if out["B4"]["West Asia"]["p_one_sided"] < 0.05 else "failed",
    "B4_Egypt": "held" if out["B4"]["Egypt"]["p_one_sided"] < 0.05 else "failed",
}
# Sensitivity (added after the main run, not pre-registered): the bare word 'name' may also catch private
# names, so recompute the Egyptian royal base rate without it (cartouche/king/pharaoh/queen/etc. only).
NARROW = re.compile(r"cartouche|throne name|prenomen|Horus name|\bkings?\b|king's|pharaoh|royal|queen|princess|\bprince\b", re.I)
eg_base = [u for u in units if u["region"] == "Egypt" and not u["flanking"]]
nr = sum(bool(NARROW.search(u["title"])) for u in eg_base) / len(eg_base)
eg_k, eg_n = out["B1_B2"]["Egypt"]["k"], out["B1_B2"]["Egypt"]["n"]
out["sensitivity_B2_narrow_royal_code"] = {"base_rate": round(nr, 4), "flanked_share": round(eg_k / eg_n, 3),
                                           "p_one_sided": float(f"{binom_tail(eg_k, eg_n, nr):.3g}"),
                                           "note": "not pre-registered; bare 'name' removed from the royal code"}
(p / "flanking_baserate.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print(json.dumps({k: v for k, v in out.items() if k not in ("script", "prereg")}, indent=1))
