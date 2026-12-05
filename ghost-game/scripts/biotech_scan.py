"""Public biotechnology lead collection; no inference of ticker or efficacy."""
import json
import urllib.request
import urllib.parse
from datetime import datetime, timezone, timedelta
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "data" / "biotech-leads.json"
def get(base, params):
    url = base + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent":"Ghost Wealth research collector","Accept":"application/json"})
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.load(r)

def trials(now):
    cutoff=(now-timedelta(days=7)).date().isoformat()
    rows=[]
    token=None
    for page in range(5):
        params={"query.term":"AREA[ResultsFirstPostDate]RANGE["+cutoff+", MAX]","pageSize":100,"format":"json"}
        if token: params["pageToken"]=token
        data=get("https://clinicaltrials.gov/api/v2/studies",params)
        for study in data["studies"]:
            p=study["protocolSection"]
            ident=p["identificationModule"]
            nct=ident["nctId"]
            status=p.get("statusModule",{})
            rows.append({"id":"ct:"+nct,"source":"ClinicalTrials.gov","title":ident.get("briefTitle"),"sponsor":p.get("sponsorCollaboratorsModule",{}).get("leadSponsor",{}).get("name"),"results_first_posted":status.get("resultsFirstPostDateStruct",{}).get("date"),"source_url":"https://clinicaltrials.gov/study/"+nct,"detected_at":now.isoformat(),"ticker":None,"status":"unreviewed"})
        token=data.get("nextPageToken")
        if not token: break
    return rows, not bool(token)

def approvals(now):
    cutoff=(now-timedelta(days=7)).strftime("%Y%m%d")
    end=now.strftime("%Y%m%d")
    data=get("https://api.fda.gov/drug/drugsfda.json",{"search":"submissions.submission_status_date:["+cutoff+" TO "+end+"] AND submissions.submission_status:AP","limit":100})
    rows=[]
    for app in data["results"]:
        for sub in app.get("submissions",[]):
            date=sub.get("submission_status_date","")
            if not cutoff<=date<=end or sub.get("submission_status")!="AP": continue
            num=app["application_number"]
            rows.append({"id":"fda:"+num+":"+str(sub.get("submission_type"))+":"+str(sub.get("submission_number"))+":"+date,"source":"Drugs@FDA","sponsor":app.get("sponsor_name"),"application":num,"submission_type":sub.get("submission_type"),"approval_date":date,"source_url":"https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo="+num[3:],"detected_at":now.isoformat(),"ticker":None,"status":"unreviewed"})
    return rows, data.get("meta",{}).get("results",{}).get("total",101)<=100

def main():
    now=datetime.now(timezone.utc)
    old=json.loads(OUT.read_text()) if OUT.exists() else {"leads":[]}
    merged={r["id"]:r for r in old["leads"]}
    scans={}
    for name,fn in [("clinical_trials",trials),("fda",approvals)]:
        try:
            rows,complete=fn(now)
            for row in rows: merged.setdefault(row["id"],row)
            scans[name]={"status":"completed","count":len(rows),"pagination_complete":complete}
        except Exception as e:
            scans[name]={"status":"failed","error":str(e)}
    OUT.parent.mkdir(parents=True,exist_ok=True)
    tmp=OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps({"schema_version":1,"attempted_at":now.isoformat(),"scans":scans,"leads":list(merged.values())},indent=2)+"\n")
    tmp.replace(OUT)
    if all(s["status"]=="failed" for s in scans.values()): raise SystemExit(1)
if __name__=="__main__": main()
