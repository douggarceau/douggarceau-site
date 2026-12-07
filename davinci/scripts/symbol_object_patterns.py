"""Cross-civilization test of motif pairings on small symbol-bearing objects (INV-009, Q-030).

Evidence: the Met's own descriptions (titles) of real seals, sealings, scarabs,
amulets, plaques and signet objects in the Historical Evidence Library
(data/bulk.json, with departments from data/objects.json; each record links
the Met object page). These are museum descriptions of photographed objects,
not Unicode glyphs. Photographs could not be opened in this session, so
coding still comes from titles (see Q-029).

Question: do any pairings of motifs or arrangements that recur above chance
on West Asian objects ALSO recur above chance on Egyptian objects, once the two
famous Mesopotamian scene types already found in INV-009 (deity + worshiper,
the 'presentation scene'; hero + combat, the 'contest scene') are removed?

Method
1. Same fixed motif and arrangement vocabulary as seal_motif_patterns.py
   (written before INV-009's counting; not changed for this test).
2. Units: objects dated no later than AD 1000 whose title names a seal,
   sealing, scarab, scaraboid, amulet, plaque, signet, cowroid or stamp,
   with at least two codes. Objects coded deity + worshiper or hero + combat
   are removed (known scene types).
3. Discovery set = Department 'Ancient West Asian Art'. Shuffle-tokens
   permutation null (each object keeps its number of codes, each code keeps
   its total frequency), 5,000 permutations, Benjamini-Hochberg.
4. Prediction, fixed before the Egyptian set is scored: every pair that
   survives discovery at q < 0.10 and is seen on at least 2 Egyptian objects
   co-occurs above chance on the Egyptian objects (one-sided p < 0.05 after
   BH). Pairs that never occur in Egypt count as failures of transfer.
5. Reverse direction reported as a secondary, exploratory check.

Correction made after the first run (2026-12-07, disclosed): data/objects.json
lacks about 2,500 records, almost all Egyptian, so grouping by department alone
kept only 20 Egyptian objects. The first run (department only) is kept in the
output as 'run1_department_only'; the corrected run adds a fallback to the
bulk.json region (Egyptian regions -> Egypt, Levant -> West Asia). Vocabulary,
removal rule, thresholds and prediction are unchanged.

Writes data/symbol_object_patterns.json. Deterministic (fixed seeds).
"""
import collections, itertools, json, random, re
from pathlib import Path

SEED = 20261207
PERMS = 5000
MIN_DISC = 3
p = Path(__file__).resolve().parents[1] / "data"
rows = json.loads((p / "bulk.json").read_text())["records"]
objs = json.loads((p / "objects.json").read_text())["objects"]

# Vocabulary copied unchanged from seal_motif_patterns.py (INV-009).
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
OBJ = re.compile(r"\b(seal|sealing|scarab|scaraboid|amulet|plaque|signet|cowroid|stamp)", re.I)
KNOWN = [("deity", "worshiper"), ("arr: combat", "hero / master of animals")]
GROUPS = {"Ancient West Asian Art": "West Asia", "Egyptian Art": "Egypt"}


def year(v):
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


EGYPT_REGION = re.compile(r"Egypt|Memphite|Thebes|Fayum|Delta", re.I)


def group(r, fallback):
    g = GROUPS.get((objs.get(r["id"]) or {}).get("department"))
    if g or not fallback:
        return g
    reg = r.get("region") or ""
    if EGYPT_REGION.search(reg):
        return "Egypt"
    if re.search(r"Levant", reg):
        return "West Asia"
    return None


def build(fallback):
  units, removed = [], 0
  for r in rows:
    s = year(r.get("start"))
    if s is None or s > 1000 or not OBJ.search(r["title"]):
        continue
    g = group(r, fallback)
    if not g:
        continue
    t = r["title"]
    desc = t.split(":", 1)[1] if ":" in t else t
    codes = sorted(k for k, rx in CODES.items() if re.search(rx, desc, re.I))
    if len(codes) < 2:
        continue
    if any(a in codes and b in codes for a, b in KNOWN):
        removed += 1
        continue
    units.append({"id": r["id"], "url": r["url"], "group": g, "culture": r.get("culture") or "unattributed",
                  "start": s, "description": desc.strip(), "codes": codes})
  return units, removed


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
    ge, tot = collections.Counter(), collections.Counter()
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
                 "p": round((ge[pr] + 1) / (perms + 1), 5)} for pr in pairs}


def bh(res):
    items = sorted(res.items(), key=lambda kv: kv[1]["p"])
    m, q, prev = len(items), {}, 1.0
    for rank in range(m, 0, -1):
        pr, v = items[rank - 1]
        prev = min(prev, v["p"] * m / rank)
        q[pr] = prev
    for pr in res:
        res[pr]["q"] = round(q[pr], 4)
    return res


def direction(train, test, seed):
    tc = pair_counts([x["codes"] for x in train])
    tested = sorted(pr for pr, n in tc.items() if n >= MIN_DISC)
    dres = bh(perm_test(train, tested, PERMS, seed))
    surv = sorted(pr for pr in tested if dres[pr]["q"] < 0.10)
    ec = pair_counts([x["codes"] for x in test])
    eligible = [pr for pr in surv if ec.get(pr, 0) >= 2]
    hres = bh(perm_test(test, eligible, PERMS, seed + 1)) if eligible else {}
    out = []
    for pr in surv:
        h = hres.get(pr)
        out.append({"pair": list(pr), "discovery": dres[pr], "test_count": ec.get(pr, 0), "test": h,
                    "confirmed": bool(h and h["q"] < 0.05),
                    "examples_test": [{"id": x["id"], "url": x["url"], "description": x["description"]}
                                      for x in test if pr[0] in x["codes"] and pr[1] in x["codes"]][:6],
                    "examples_discovery": [{"id": x["id"], "url": x["url"], "description": x["description"]}
                                           for x in train if pr[0] in x["codes"] and pr[1] in x["codes"]][:6]})
    return {"pairs_tested": len(tested), "survivors": len(surv), "eligible_in_test": len(eligible),
            "confirmed": sum(o["confirmed"] for o in out), "results": out}


u1, rm1 = build(False)
wa1 = [u for u in u1 if u["group"] == "West Asia"]
eg1 = [u for u in u1 if u["group"] == "Egypt"]
run1 = {"units": len(u1), "west_asia": len(wa1), "egypt": len(eg1), "removed_known_scenes": rm1,
        "west_asia_to_egypt": direction(wa1, eg1, SEED)}
units, removed = build(True)
wa = [u for u in units if u["group"] == "West Asia"]
eg = [u for u in units if u["group"] == "Egypt"]
out = {
    "run1_department_only": run1,
    "script": "davinci/scripts/symbol_object_patterns.py", "seed": SEED, "permutations": PERMS,
    "sample": {"units": len(units), "west_asia": len(wa), "egypt": len(eg), "removed_known_scenes": removed,
               "code_frequency_west_asia": collections.Counter(c for u in wa for c in u["codes"]).most_common(),
               "code_frequency_egypt": collections.Counter(c for u in eg for c in u["codes"]).most_common()},
    "prediction": "Every pair surviving West Asian discovery at q < 0.10 and present on at least 2 Egyptian objects co-occurs above chance on the Egyptian objects (one-sided p < 0.05 after BH).",
    "west_asia_to_egypt": direction(wa, eg, SEED),
    "egypt_to_west_asia_exploratory": direction(eg, wa, SEED + 10),
    "units": units,
}
(p / "symbol_object_patterns.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print("RUN 1 (department only): units", run1["units"], "Egypt", run1["egypt"], "survivors", run1["west_asia_to_egypt"]["survivors"], "eligible", run1["west_asia_to_egypt"]["eligible_in_test"], "confirmed", run1["west_asia_to_egypt"]["confirmed"])
print("units", len(units), "West Asia", len(wa), "Egypt", len(eg), "removed known scenes", removed)
for k in ("west_asia_to_egypt", "egypt_to_west_asia_exploratory"):
    d = out[k]
    print("\n==", k, "tested", d["pairs_tested"], "survivors", d["survivors"], "eligible", d["eligible_in_test"], "confirmed", d["confirmed"])
    for x in d["results"]:
        print(x["pair"], "disc", x["discovery"]["observed"], x["discovery"]["null_mean"], x["discovery"]["q"],
              "| test n", x["test_count"], (x["test"] or {}).get("null_mean"), (x["test"] or {}).get("q"), "confirmed", x["confirmed"])
