"""What sits in the middle of 'flanking' compositions, West Asia vs Egypt? (INV-009, cycle 12)

Evidence: every ancient object (dated no later than AD 1000) in the Historical
Evidence Library (data/bulk.json) whose Met title says 'flank', 'between two',
'antithetic' or 'heraldic'. Region = Met department (data/objects.json), or the
bulk.json region when the department is missing. The central element of each
composition is coded by hand from the title (table CENTER below, one line per
object, so every coding decision can be checked against the object page).

Question: the antithetic/heraldic frame (two figures facing a centre) occurs in
both regions. Is the CENTRE drawn from the same pool of things, or does each
region put its own sacred or royal emblem in the middle?

Test: chi-square statistic of region x centre-class, compared with 20,000
random relabellings of region (permutation null). Run twice: on all objects,
and on unique designs (objects with the same description and date counted
once, because the Met holds runs of near-identical scarabs from one deposit).
Prediction stated before running: centre classes differ by region (p < 0.05)
on unique designs; 'tree' occurs only in West Asia and 'royal name / king' only
in Egypt. This is NOT a held-out test: the titles had been seen when the
prediction was written (disclosed in state.json).

Writes data/flanking_centers.json. Deterministic (fixed seed).
"""
import collections, json, random, re
from pathlib import Path

SEED = 20261207
PERMS = 20000
p = Path(__file__).resolve().parents[1] / "data"
rows = {r["id"]: r for r in json.loads((p / "bulk.json").read_text())["records"]}
objs = json.loads((p / "objects.json").read_text())["objects"]

# id: (centre class, what the title says is in the middle)
CENTER = {
    "323744": ("deity", "Osiris"),
    "323973": ("tree / plant", "tree"),
    "323993": ("tree / plant", "tree"),
    "323998": ("tree / plant", "stylized tree"),
    "326980": ("deity", "war goddess"),
    "327230": ("deity", "mistress of animals"),
    "327435": ("tree / plant", "tree (heraldic griffins at tree)"),
    "327458": ("deity", "bearded deity"),
    "327460": ("standard / pillar", "standard"),
    "327521": ("tree / plant", "tree"),
    "327747": ("animal", "goat"),
    "327777": ("sun disc", "sun-disc"),
    "327802": ("human figure", "human figure"),
    "327818": ("tree / plant", "palmette tree"),
    "544206": ("royal name / king", "King Amenemhat I"),
    "544401": ("ankh (life sign)", "ankh"),
    "544406": ("ankh (life sign)", "ankh"),
    "544410": ("ankh (life sign)", "ankh"),
    "554696": ("royal name / king", "name of Amenhotep III"),
    "559158": ("sun disc", "sun disk"),
    "559810": ("royal name / king", "name Maatkare"),
    "559811": ("royal name / king", "name Maatkare"),
    "559812": ("royal name / king", "name Maatkare"),
    "559813": ("royal name / king", "name Maatkare"),
    "559814": ("royal name / king", "name Maatkare"),
    "559815": ("royal name / king", "name Maatkare"),
    "559827": ("royal name / king", "name Maatkare"),
    "559838": ("royal name / king", "name Maatkare"),
    "559839": ("royal name / king", "name Maatkare"),
    "559841": ("royal name / king", "name Maatkare"),
    "561561": ("standard / pillar", "djed pillar"),
    "561706": ("ankh (life sign)", "ankh"),
}
PAT = re.compile(r"flank|between two|antithetic|heraldic", re.I)
EGYPT_REGION = re.compile(r"Egypt|Memphite|Thebes|Fayum|Delta", re.I)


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


found = []
for r in rows.values():
    try:
        s = int(r.get("start"))
    except (TypeError, ValueError):
        continue
    if s <= 1000 and PAT.search(r["title"]):
        found.append(r["id"])
missing = sorted(set(found) - set(CENTER))
assert not missing, f"uncoded objects: {missing}"

items = []
for i, (cls, what) in CENTER.items():
    r = rows[i]
    items.append({"id": i, "url": r["url"], "region": region(r), "start": int(r["start"]), "title": r["title"],
                  "centre_class": cls, "centre": what})


def unique(xs):
    seen, out = set(), []
    for x in xs:
        key = (x["region"], x["centre"], x["start"])
        if key not in seen:
            seen.add(key)
            out.append(x)
    return out


def chi2(regs, cls):
    t = collections.Counter(zip(regs, cls))
    rr, cc, n = collections.Counter(regs), collections.Counter(cls), len(regs)
    return sum((t[(a, b)] - rr[a] * cc[b] / n) ** 2 / (rr[a] * cc[b] / n) for a in rr for b in cc)


def test(xs, seed):
    regs = [x["region"] for x in xs]
    cls = [x["centre_class"] for x in xs]
    obs = chi2(regs, cls)
    rnd = random.Random(seed)
    sh, ge = regs[:], 0
    for _ in range(PERMS):
        rnd.shuffle(sh)
        if chi2(sh, cls) >= obs - 1e-12:
            ge += 1
    table = collections.defaultdict(dict)
    for (a, b), n in collections.Counter(zip(regs, cls)).items():
        table[b][a] = n
    shared = sorted(b for b in table if len(table[b]) == 2)
    return {"n": len(xs), "chi2": round(obs, 2), "p": round((ge + 1) / (PERMS + 1), 5),
            "table": dict(sorted(table.items())), "classes_in_both_regions": shared}


out = {"script": "davinci/scripts/flanking_centers.py", "seed": SEED, "permutations": PERMS,
       "prediction": "Centre classes differ by region (p < 0.05) on unique designs; 'tree / plant' only in West Asia, 'royal name / king' only in Egypt. Not held-out (titles seen first).",
       "all_objects": test(items, SEED), "unique_designs": test(unique(items), SEED + 1), "items": items}
(p / "flanking_centers.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
for k in ("all_objects", "unique_designs"):
    print(k, json.dumps(out[k]))
