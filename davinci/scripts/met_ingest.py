import json,time,urllib.request,urllib.parse
from pathlib import Path
BASE="https://collectionapi.metmuseum.org/public/collection/v1/"
OUT=Path(__file__).resolve().parents[1]/"data"/"met.json"
def get(path):
    time.sleep(.3)
    with urllib.request.urlopen(BASE+path,timeout=30) as r:
        return json.load(r)
def main():
    rows={r["id"]:r for r in json.loads(OUT.read_text())["records"]} if OUT.exists() else {}
    errors=[]
    for q in ("inscription","tablet","manuscript","amulet"):
        try:
            ids=get("search?"+urllib.parse.urlencode({"q":q,"hasImages":"true"})).get("objectIDs") or []
            for i in ids[:25]:
                if str(i) in rows: continue
                try:
                    x=get("objects/"+str(i))
                    if not x.get("isPublicDomain"): continue
                    rows[str(i)]={"id":str(i),"title":x.get("title"),"source_url":x.get("objectURL"),"image":x.get("primaryImageSmall"),"date_start":x.get("objectBeginDate"),"date_end":x.get("objectEndDate"),"culture":x.get("culture"),"medium":x.get("medium"),"rights":"Met Open Access public domain","modality":"artifact"}
                except Exception as e: errors.append(str(i)+": "+str(e))
        except Exception as e: errors.append(q+": "+str(e))
    OUT.parent.mkdir(parents=True,exist_ok=True)
    tmp=OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps({"records":list(rows.values()),"errors":errors},indent=2))
    tmp.replace(OUT)
    print(len(rows),"records;",len(errors),"errors")
if __name__=="__main__": main()
