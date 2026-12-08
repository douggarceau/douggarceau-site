"""Held-out test of the flanking-centre contrast (INV-009, Q-031, cycle 13).

Prediction and sample rule were written BEFORE any object below was searched
for or read: davinci/data/flanking_heldout_prereg.json (P1-P4, amendment 1).

PRIMARY sample: objects NOT in data/bulk.json, read on their museum pages on
2026-12-08 (Met records outside the library snapshot, Walters Art Museum,
Brooklyn Museum). Every object found whose page describes a two-sided
flanking / antithetic composition is kept; objects whose page describes no
such composition are listed in EXCLUDED with the reason.

SECONDARY sample (amendment 1): library objects with flanking compositions
worded 'between <plural>' or 'confronted' that the cycle-12 title filter missed.

Coding notes (disclosed judgement calls, all made in the direction that makes
P1 harder to pass): addorsed (back-to-back) pairs with something between them
are counted as flanking (Met 553373, Walters 42.583); attack scenes with the
prey between two attackers are counted with centre 'animal' (Walters 42.582);
Met 545223 (uraei in front of and above an ibex) is counted as flanking.

Test: chi-square of region x centre class, 20,000 relabellings, seed 20261208,
unique designs. P1 needs >= 6 unique designs per region, otherwise the
permutation p is reported but the test is 'underpowered'.
Writes data/flanking_heldout.json. Deterministic.
"""
import collections, json, random
from pathlib import Path

SEED, PERMS = 20261208, 20000
p = Path(__file__).resolve().parents[1] / "data"
bulk_ids = {r["id"] for r in json.loads((p / "bulk.json").read_text())["records"]}

# (museum id, region, start year, centre class, centre, url, note)
PRIMARY = [
    ("met:559820", "Egypt", -1473, "royal name / king", "cartouche Maatkare (Hatshepsut)", "https://www.metmuseum.org/art/collection/search/559820", "two falcons, one with ankh"),
    ("met:545223", "Egypt", -1640, "animal", "horned animal (gazelle or ibex)", "https://www.metmuseum.org/art/collection/search/545223", "uraei in front of and above it; Lisht; Canaanite-style period"),
    ("met:553373", "Egypt", -1080, "other sign or emblem", "hieroglyph for praise", "https://www.metmuseum.org/art/collection/search/553373", "two addorsed crowned cobras"),
    ("met:560720", "Egypt", -1550, "deity", "face of Hathor", "https://www.metmuseum.org/art/collection/search/560720", "flanked by uraei"),
    ("walters:42.992", "West Asia", -1500, "tree / plant", "stylized tree", "https://art.thewalters.org/detail/9720", "Mitanni; two men hold the tree"),
    ("walters:42.694", "West Asia", -1000, "tree / plant", "stylized tree with sun disc", "https://art.thewalters.org/object/42.694/", "authenticity questioned by the museum"),
    ("walters:42.777", "West Asia", -521, "tree / plant", "sacred tree, winged disc above", "https://art.thewalters.org/object/42.777/", "Achaemenid; two kingly figures"),
    ("walters:42.583", "West Asia", -2000, "other sign or emblem", "inverted crescent", "https://art.thewalters.org/object/42.583/", "crossed lions back to back; contest scene"),
    ("walters:42.582", "West Asia", -1900, "animal", "horned quadruped attacked", "https://art.thewalters.org/object/42.582/", "lion and griffin attack it; contest scene"),
    ("brooklyn:73.31.6", "West Asia", -750, "other sign or emblem", "offering table", "https://www.brooklynmuseum.org/objects/99452", "Neo-Assyrian; title only"),
]
EXCLUDED = {
    "met:558716": "cobra with beetle behind it; no two-sided composition",
    "walters:42.686": "king faces two deities; no centre flanked",
    "walters:42.720": "two separate combats; no centre",
    "walters:42.655": "single worshipper before tree",
    "walters:42.800": "crowded scene; no flanking described",
    "walters:42.33": "crowns and cobras grid; no flanking described",
    "met:557092": "Sobek holds one uraeus, a second at his feet faces away; not two-sided (Canaanite scarab, Lisht)",
}
SECONDARY = [
    ("met:327819", "West Asia", -1400, "deity", "Master of Animals", "https://www.metmuseum.org/art/collection/search/327819", "between lions, griffins; Cypriot"),
    ("met:323614", "West Asia", -1800, "unclear / none", "confronted sphinxes, centre not named", "https://www.metmuseum.org/art/collection/search/323614", "sealing"),
    ("met:546621", "Egypt", -1645, "deity", "falcon-headed figure", "https://www.metmuseum.org/art/collection/search/546621", "between uraei"),
]
for x in PRIMARY:
    if x[0].startswith("met:"):
        assert x[0][4:] not in bulk_ids, x
for x in SECONDARY:
    assert x[0][4:] in bulk_ids, x


def rows(xs):
    return [dict(zip(("id", "region", "start", "centre_class", "centre", "url", "note"), x)) for x in xs]


def unique(xs):
    seen, out = set(), []
    for x in xs:
        k = (x["region"], x["centre"], x["start"])
        if k not in seen:
            seen.add(k)
            out.append(x)
    return out


def chi2(regs, cls):
    t = collections.Counter(zip(regs, cls))
    rr, cc, n = collections.Counter(regs), collections.Counter(cls), len(regs)
    return sum((t[(a, b)] - rr[a] * cc[b] / n) ** 2 / (rr[a] * cc[b] / n) for a in rr for b in cc)


def test(xs, seed):
    regs, cls = [x["region"] for x in xs], [x["centre_class"] for x in xs]
    obs = chi2(regs, cls)
    rnd, sh, ge = random.Random(seed), regs[:], 0
    for _ in range(PERMS):
        rnd.shuffle(sh)
        if chi2(sh, cls) >= obs - 1e-12:
            ge += 1
    table = collections.defaultdict(dict)
    for (a, b), n in collections.Counter(zip(regs, cls)).items():
        table[b][a] = n
    per = collections.Counter(regs)
    return {"n": len(xs), "per_region": dict(per), "chi2": round(obs, 2), "p": round((ge + 1) / (PERMS + 1), 4),
            "powered": all(per[r] >= 6 for r in ("Egypt", "West Asia")),
            "table": dict(sorted(table.items())), "classes_in_both_regions": sorted(b for b in table if len(table[b]) == 2)}


prim = unique(rows(PRIMARY))
sec = unique(rows(SECONDARY))
res = test(prim, SEED)
both = test(prim + sec, SEED + 1)
checks = {
    "P1": ("passed" if res["p"] < 0.05 else "failed") if res["powered"] else f"underpowered (p = {res['p']}, test not passed)",
    "P2_no_egyptian_tree": all(not (x["region"] == "Egypt" and x["centre_class"] == "tree / plant") for x in prim + sec),
    "P3_no_west_asian_royal_name": all(not (x["region"] == "West Asia" and x["centre_class"] == "royal name / king") for x in prim + sec),
    "P4_shared_classes": res["classes_in_both_regions"],
}


def exclusion_p(xs):
    """Exact chance that, with region labels shuffled, every tree centre falls in West Asia AND every
    royal-name centre falls in Egypt (P2 and P3 together), given the observed region sizes."""
    from itertools import combinations
    n = len(xs)
    k = sum(x["region"] == "West Asia" for x in xs)
    hits = tot = 0
    for wa in combinations(range(n), k):
        s = set(wa)
        tot += 1
        ok = all(i in s for i, x in enumerate(xs) if x["centre_class"] == "tree / plant") and \
            all(i not in s for i, x in enumerate(xs) if x["centre_class"] == "royal name / king")
        hits += ok
    return round(hits / tot, 4)


checks["P2_and_P3_joint_chance_primary"] = exclusion_p(prim)
checks["P2_and_P3_joint_chance_primary_plus_secondary"] = exclusion_p(prim + sec)
out = {"script": "davinci/scripts/flanking_heldout.py", "prereg": "davinci/data/flanking_heldout_prereg.json",
       "seed": SEED, "permutations": PERMS, "primary_heldout": res, "primary_plus_secondary": both,
       "prediction_checks": checks, "primary_items": prim, "secondary_items": sec, "excluded": EXCLUDED}
(p / "flanking_heldout.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print(json.dumps({"primary": res, "with_secondary": both, "checks": checks}, indent=1))
