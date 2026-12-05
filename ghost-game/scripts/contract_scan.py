"""Collect recent federal contract award leads; never infer public ticker identity."""
import json, urllib.request, os
from datetime import datetime, timezone, timedelta
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "data" / "contract-leads.json"
URL = "https://api.usaspending.gov/api/v2/search/spending_by_award/"
FIELDS = ["Award ID", "Recipient Name", "Award Amount", "Description", "Awarding Agency", "Start Date"]
def main():
    now = datetime.now(timezone.utc)
    leads = []
    seen = set()
    complete = False
    for page in range(1, 6):
        payload = {"filters":{"time_period":[{"start_date":(now-timedelta(days=7)).date().isoformat(),"end_date":now.date().isoformat()}],"award_type_codes":["A","B","C","D"]},"fields":FIELDS,"page":page,"limit":100,"sort":"Start Date","order":"desc","subawards":False}
        req = urllib.request.Request(URL, data=json.dumps(payload).encode(), headers={"Content-Type":"application/json","User-Agent":"Ghost Wealth research collector"}, method="POST")
        with urllib.request.urlopen(req, timeout=45) as response:
            data = json.load(response)
        if not isinstance(data.get("results"),list):
            raise ValueError("Unexpected API response")
        for row in data["results"]:
            key = row.get("generated_internal_id")
            if not key or key in seen: continue
            seen.add(key)
            leads.append({"id":key,"recipient":row.get("Recipient Name"),"award_id":row.get("Award ID"),"award_amount_usd":row.get("Award Amount"),"description":row.get("Description"),"agency":row.get("Awarding Agency"),"award_start_date":row.get("Start Date"),"detected_at":now.isoformat(),"source_url":"https://www.usaspending.gov/award/"+urllib.parse.quote(key,safe=""),"ticker":None,"status":"unreviewed"})
        if data.get("page_metadata",{}).get("hasNext") is False:
            complete = True
            break
    old=json.loads(OUT.read_text()) if OUT.exists() else {"leads":[]}
    merged={r["id"]:r for r in old["leads"]}
    for r in leads: merged.setdefault(r["id"],r)
    result={"schema_version":1,"last_successful_scan":now.isoformat(),"coverage":"Award start dates in last seven days; not announcement dates; maximum five pages","pagination_complete":complete,"leads":list(merged.values())}
    OUT.parent.mkdir(parents=True,exist_ok=True)
    tmp=OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(result,indent=2)+"\n")
    tmp.replace(OUT)
if __name__=="__main__":
    import urllib.parse
    main()
