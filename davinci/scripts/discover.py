import json, collections, itertools, math
from pathlib import Path
p=Path(__file__).resolve().parents[1]/"data"
rows=json.loads((p/"bulk.json").read_text())["records"]
index=collections.defaultdict(lambda:collections.defaultdict(list))
for r in rows:
    c=r.get("culture")
    if not c: continue
    tags=sorted(set(t.strip().lower() for t in (r.get("tags") or "").split("|") if t.strip()))
    for pair in itertools.combinations(tags,2):
        index[pair][c].append(r)
leads=[]
for pair,groups in index.items():
    if len(groups)<2: continue
    evidence=[dict(id=rs[0]["id"],culture=c,title=rs[0]["title"],url=rs[0]["url"],start=rs[0]["start"],end=rs[0]["end"]) for c,rs in sorted(groups.items())]
    leads.append(dict(motifs=pair,cultures=len(groups),records=sum(map(len,groups.values())),evidence=evidence,status="unvalidated catalog co-tag candidate"))
leads.sort(key=lambda x:(-x["cultures"],x["records"],x["motifs"]))
result=dict(records_scanned=len(rows),candidate_count=len(leads),method="Cross-cultural co-occurrence of two museum catalog tags; descriptive ranking only, not statistical significance or evidence of lost capabilities",leads=leads[:200])
(p/"leads.json").write_text(json.dumps(result,ensure_ascii=False,indent=2))
print("Scanned",len(rows),"records; generated",len(leads),"candidate motif pairs")
