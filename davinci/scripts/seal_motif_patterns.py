"""Exploratory search for unknown motif patterns on ancient seals (INV-009).

Evidence: the Met's own descriptions of the motifs carved on real seals,
stamp seals, scarabs and sealings in the Historical Evidence Library
(data/bulk.json; each record has the Met object page URL). These are
museum descriptions of photographed objects, not Unicode glyphs.

Question: which motifs (and which ways of arranging them: flanking,
confronting, one above another, combat) appear together on the same seal
more often than chance, and does any such pattern hold up on seals the
search never saw?

Method
1. Code each description with a fixed motif vocabulary (MOTIFS) and four
   arrangement words (ARRANGEMENTS). The vocabulary was written before any
   counting.
2. Split the seals at random (fixed seed) into a discovery set (60%) and a
   held-out set (40%).
3. Discovery: for every pair seen together on at least 3 discovery seals,
   compare the real count of seals showing both with a null model that
   shuffles motif tokens among seals (each seal keeps its number of motifs,
   each motif keeps its total frequency). 2,000 permutations, one-sided p,
   Benjamini-Hochberg correction across all pairs tested.
4. Prediction fixed before the held-out set is scored: every pair that
   survives discovery at q < 0.10 will again co-occur more than chance on
   the held-out seals (one-sided p < 0.05 after Benjamini-Hochberg across
   the surviving pairs).
5. For each surviving pair, list the cultures and date span it covers in
   the whole sample.

Writes data/seal_motif_patterns.json. Deterministic (fixed seeds).
"""
import collections, itertools, json, random, re
from pathlib import Path

SEED = 20261206
PERMS = 2000
MIN_DISC = 3
p = Path(__file__).resolve().parents[1] / "data"
rows = json.loads((p / "bulk.json").read_text())["records"]

MOTIFS = {
    "lion": r"\blions?\b|lion-",
    "griffin": r"griffin",
    "sphinx": r"sphinx",
    "bull": r"\bbulls?\b|bucranium|buffalo|\bcow\b",
    "bull-man / human-headed bull": r"bull-?man|bullmen|human-headed bull",
    "horned animal": r"antelope|ibex|ibexes|\bgoats?\b|caprid|horned animal|\brams?\b|stag|\bdeer\b",
    "bird": r"\bbirds?\b|eagle|falcon|vulture|bird of prey",
    "snake": r"snake|serpent",
    "tree": r"\btree\b|palmette",
    "deity": r"\bgods?\b|goddess|deity|deities|divinit|Ishtar|Osiris|Horus|Taweret|Bes\b",
    "seated figure": r"seated|throne",
    "worshiper": r"worshiper|suppliant|offering bearer|libation",
    "king / royal": r"\bking\b|royal|pharaoh|ruler|noble",
    "hero / master of animals": r"\bhero|master of animals|mistress of animals",
    "demon / monster": r"demon|monster|Humbaba|dragon|genius",
    "sun / star / crescent": r"sun|star\b|crescent|rosette",
    "inscription": r"inscription|cartouche",
    "banquet / drinking": r"banquet|drinking",
    "hunter / archer": r"hunter|hunting|archer|spearing",
    "nude figure": r"\bnude\b",
    "winged": r"winged|wings",
    "vessel / container": r"\bpots?\b|vessel|vase|containers?|boxes|incense",
    "geometric": r"geometric|oblique lines|guilloche|triangle",
    "monkey": r"monkey",
    "ankh / shen": r"ankh|shn symbol",
}
ARRANGEMENTS = {
    "arr: flanking": r"flank",
    "arr: confronted": r"confronted|facing|\bfaces\b",
    "arr: above/below": r"\babove\b|\bbelow\b|\bover\b|surmounted",
    "arr: combat": r"combat|attack|wrestl|slay|subdu|master|grasp|spearing|dominat|at bay|smiting|contest|trampl",
}
CODES = {**MOTIFS, **ARRANGEMENTS}


def culture(r):
    return r.get("culture") or "unattributed"


def year(v):
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


seals = []
for r in rows:
    t = r["title"]
    if not re.search(r"(seal|sealing|scarab|scaraboid|seal ring)[^:]*:", t, re.I):
        continue
    if t.lower().startswith(("cuneiform", "triangular label", "envelope", "bulla", "administrative")):
        continue
    s, e = year(r.get("start")), year(r.get("end"))
    if s is None or s > 1000:  # ancient objects only
        continue
    desc = t.split(":", 1)[1]
    codes = sorted(k for k, rx in CODES.items() if re.search(rx, desc, re.I))
    if codes:
        seals.append({"id": r["id"], "url": r["url"], "culture": culture(r), "start": s, "end": e,
                      "description": desc.strip(), "codes": codes})

rng = random.Random(SEED)
order = list(range(len(seals)))
rng.shuffle(order)
cut = round(0.6 * len(seals))
disc = [seals[i] for i in order[:cut]]
held = [seals[i] for i in order[cut:]]


def pair_counts(sets):
    c = collections.Counter()
    for s in sets:
        for pr in itertools.combinations(sorted(set(s)), 2):
            c[pr] += 1
    return c


def perm_test(sample, pairs, perms, seed):
    sets = [x["codes"] for x in sample]
    observed = pair_counts(sets)
    pool = [c for s in sets for c in s]
    sizes = [len(s) for s in sets]
    r = random.Random(seed)
    ge = collections.Counter()
    tot = collections.Counter()
    for _ in range(perms):
        r.shuffle(pool)
        i, sh = 0, []
        for n in sizes:
            sh.append(pool[i:i + n])
            i += n
        nc = pair_counts(sh)
        for pr in pairs:
            v = nc.get(pr, 0)
            tot[pr] += v
            if v >= observed.get(pr, 0):
                ge[pr] += 1
    return {pr: {"observed": observed.get(pr, 0), "null_mean": round(tot[pr] / perms, 2),
                 "p": (ge[pr] + 1) / (perms + 1)} for pr in pairs}


def bh(res):
    items = sorted(res.items(), key=lambda kv: kv[1]["p"])
    m = len(items)
    q, prev = {}, 1.0
    for rank in range(m, 0, -1):
        pr, v = items[rank - 1]
        prev = min(prev, v["p"] * m / rank)
        q[pr] = prev
    for pr in res:
        res[pr]["q"] = round(q[pr], 4)
    return res


dc = pair_counts([x["codes"] for x in disc])
tested = sorted(pr for pr, n in dc.items() if n >= MIN_DISC)
dres = bh(perm_test(disc, tested, PERMS, SEED + 1))
surv = sorted(pr for pr in tested if dres[pr]["q"] < 0.10)
hres = bh(perm_test(held, surv, PERMS, SEED + 2)) if surv else {}


def spread(pr):
    hit = [s for s in seals if pr[0] in s["codes"] and pr[1] in s["codes"]]
    return {"cultures": sorted(collections.Counter(s["culture"] for s in hit).items(), key=lambda kv: -kv[1]),
            "earliest": min(s["start"] for s in hit), "latest": max(s["end"] or s["start"] for s in hit),
            "examples": [{"id": s["id"], "url": s["url"], "culture": s["culture"], "description": s["description"]} for s in hit[:6]]}


out = {
    "script": "davinci/scripts/seal_motif_patterns.py",
    "seed": SEED, "permutations": PERMS,
    "sample": {"seals": len(seals), "discovery": len(disc), "held_out": len(held),
               "cultures": sorted(collections.Counter(s["culture"] for s in seals).items(), key=lambda kv: -kv[1]),
               "motif_frequency": collections.Counter(c for s in seals for c in s["codes"]).most_common()},
    "prediction": "Every pair surviving discovery at q < 0.10 co-occurs above chance on the held-out seals (one-sided p < 0.05 after BH).",
    "discovery_pairs_tested": len(tested),
    "discovery": [{"pair": list(pr), **dres[pr]} for pr in sorted(tested, key=lambda k: dres[k]["p"])],
    "survivors": [{"pair": list(pr), "discovery": dres[pr], "held_out": hres.get(pr), "confirmed": bool(hres.get(pr) and hres[pr]["q"] < 0.05),
                   **spread(pr)} for pr in surv],
    "seals": seals,
}
(p / "seal_motif_patterns.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print("seals", len(seals), "discovery", len(disc), "held-out", len(held), "pairs tested", len(tested), "survivors", len(surv))
for x in out["survivors"]:
    h = x["held_out"]
    print(x["pair"], "disc", x["discovery"]["observed"], x["discovery"]["null_mean"], x["discovery"]["q"], "| held", h["observed"], h["null_mean"], h["p"], h["q"], "confirmed", x["confirmed"], "| cultures", x["cultures"])
print("top discovery:")
for x in out["discovery"][:12]:
    print(x)
