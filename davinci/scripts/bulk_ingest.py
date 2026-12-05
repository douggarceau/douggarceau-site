import csv,gzip,json,re,urllib.request
from pathlib import Path
url="https://media.githubusercontent.com/media/metmuseum/openaccess/master/MetObjects.csv"
out=Path(__file__).resolve().parents[1]/"data"
out.mkdir(exist_ok=True)
pattern=re.compile(r"inscription|hieroglyph|cuneiform|manuscript|pictograph|calligraph|seal|tablet|amulet|symbol|glyph|ideogram|rock art|petroglyph",re.I)
rows=[]
with urllib.request.urlopen(url,timeout=180) as response:
    import io
    reader=csv.DictReader(io.TextIOWrapper(response,encoding="utf-8-sig"))
    print("CSV headers:",reader.fieldnames)
    if "Object ID" not in (reader.fieldnames or []): raise RuntimeError("Invalid catalog response")
    for r in reader:
        if r.get("Is Public Domain","").strip().lower()!="true": continue
        fields=" ".join(r.get(k,"") for k in ("Title","Object Name","Tags","Classification"))
        if not pattern.search(fields): continue
        rows.append(dict(id=r["Object ID"],title=r["Title"],culture=r["Culture"],region=r["Region"] or r["Country"],start=r["Object Begin Date"],end=r["Object End Date"],url=r.get("Link Resource") or ("https://www.metmuseum.org/art/collection/search/"+r["Object ID"]),tags=r["Tags"],medium=r["Medium"]))
if not rows: raise RuntimeError("No matching records; refusing to overwrite corpus")
tmp=out/"bulk.tmp"
tmp.write_text(json.dumps({"source":url,"records":rows},ensure_ascii=False,separators=(",",":")))
tmp.replace(out/"bulk.json")
print("Imported",len(rows),"catalog records")
