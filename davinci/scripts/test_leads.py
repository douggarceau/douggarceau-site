"""Null-model test of the catalog co-tag leads in data/leads.json.

Question: does a motif pair appear across more cultures than chance would
produce, given how often each tag is used and how many tags each record has?

Null model: every tag token among culture-attributed, tagged records is
shuffled across records (each record keeps its number of tags; each tag
keeps its total frequency). For every candidate pair we count the number of
distinct cultures in which it co-occurs, in the real data and in each
permutation. One-sided permutation p-values are corrected with
Benjamini-Hochberg across all tested pairs.

Writes data/lead_tests.json. Deterministic (fixed seed).
"""
import collections, itertools, json, random
from pathlib import Path

PERMUTATIONS = 500
SEED = 20261205
p = Path(__file__).resolve().parents[1] / "data"
rows = json.loads((p / "bulk.json").read_text())["records"]
leads = json.loads((p / "leads.json").read_text())

recs = []
for r in rows:
    c = r.get("culture")
    tags = sorted(set(t.strip().lower() for t in (r.get("tags") or "").split("|") if t.strip()))
    if c and tags:
        recs.append((c, tags))

targets = [tuple(l["motifs"]) for l in leads["leads"]]
target_set = set(targets)


def culture_counts(records):
    seen = collections.defaultdict(set)
    for c, tags in records:
        for pair in itertools.combinations(sorted(set(tags)), 2):
            if pair in target_set:
                seen[pair].add(c)
    return {k: len(v) for k, v in seen.items()}


observed = culture_counts(recs)
pool = [t for _, tags in recs for t in tags]
sizes = [len(tags) for _, tags in recs]
cultures = [c for c, _ in recs]
rng = random.Random(SEED)
exceed = collections.Counter()
null_sum = collections.Counter()
for _ in range(PERMUTATIONS):
    rng.shuffle(pool)
    i, shuffled = 0, []
    for c, n in zip(cultures, sizes):
        shuffled.append((c, pool[i:i + n]))
        i += n
    null = culture_counts(shuffled)
    for pair in targets:
        v = null.get(pair, 0)
        null_sum[pair] += v
        if v >= observed.get(pair, 0):
            exceed[pair] += 1

results = []
for pair in targets:
    pv = (exceed[pair] + 1) / (PERMUTATIONS + 1)
    results.append(dict(motifs=list(pair), observed_cultures=observed.get(pair, 0),
                        expected_cultures=round(null_sum[pair] / PERMUTATIONS, 2), p=pv))
# Benjamini-Hochberg
m = len(results)
order = sorted(range(m), key=lambda i: results[i]["p"])
q_prev = 1.0
for rank in range(m, 0, -1):
    i = order[rank - 1]
    q_prev = min(q_prev, results[i]["p"] * m / rank)
    results[i]["q"] = round(q_prev, 4)
for r in results:
    r["verdict"] = "exceeds null (q<0.05)" if r["q"] < 0.05 else "explained by tag frequency"
results.sort(key=lambda r: (r["q"], -r["observed_cultures"]))
survivors = [r for r in results if r["q"] < 0.05]
out = dict(
    method="Tag-token permutation null model, %d permutations, seed %d, Benjamini-Hochberg FDR" % (PERMUTATIONS, SEED),
    records_tested=len(recs), pairs_tested=m, pairs_exceeding_null=len(survivors), results=results)
(p / "lead_tests.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print("Tested", m, "pairs on", len(recs), "records;", len(survivors), "exceed the null at q<0.05")
for r in survivors[:15]:
    print(r)
