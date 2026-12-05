"""Collect SEC 8-K leads, not stock predictions. Python standard library."""
import os, json, re, html, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "sec-leads.json"
NS = {"a": "http://www.w3.org/2005/Atom"}
FEED = "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&owner=exclude&count=100&output=atom"
def fetch(url):
    agent = os.environ.get("SEC_USER_AGENT", "")
    if not re.search(r"[^\s@]+@[^\s@]+\.[^\s@]+", agent):
        raise RuntimeError("Set SEC_USER_AGENT to organization and real contact email")
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": agent, "Accept": "*/*"}), timeout=30) as r:
        return r.read(10_000_000)
def parse(raw, tickers, now):
    root = ET.fromstring(raw)
    if root.tag != "{"+NS["a"]+"}feed":
        raise ValueError("Unexpected SEC response")
    rows = []
    for e in root.findall("a:entry", NS):
        title = e.findtext("a:title", "", NS)
        match = re.search(r"\((\d{10})\)", title)
        link = e.find("a:link[@rel='alternate']", NS)
        if link is None: link = e.find("a:link", NS)
        if not match or link is None: continue
        url = link.get("href", "")
        if urllib.parse.urlparse(url).hostname != "www.sec.gov": continue
        cik = int(match.group(1))
        summary = re.sub(r"<[^>]+>", " ", html.unescape(e.findtext("a:summary", "", NS)))
        items = sorted(set(re.findall(r"\b[1-9]\.\d{2}\b", summary)))
        rows.append({"id":e.findtext("a:id",url,NS),"title":title,"cik":cik,"tickers":tickers.get(cik,[]),"source_url":url,"feed_updated":e.findtext("a:updated","",NS),"detected_at":now,"items":items,"status":"unreviewed","market_cap_usd":None,"attention_score":None})
    return rows
def main():
    now=datetime.now(timezone.utc).isoformat()
    raw=fetch(FEED)
    mapping=json.loads(fetch("https://www.sec.gov/files/company_tickers.json"))
    tickers={}
    for v in mapping.values(): tickers.setdefault(int(v["cik_str"]),[]).append(v["ticker"])
    rows=parse(raw,tickers,now)
    old=json.loads(OUT.read_text()) if OUT.exists() else {"leads":[]}
    merged={r["id"]:r for r in old["leads"]}
    for r in rows: merged.setdefault(r["id"],r)
    result={"schema_version":1,"last_successful_scan":now,"feed_entries":len(rows),"coverage":"Latest 8-K feed only; not full market coverage","leads":list(merged.values())}
    OUT.parent.mkdir(parents=True,exist_ok=True)
    tmp=OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(result,indent=2)+"\n")
    tmp.replace(OUT)
    print("Collected",len(rows),"feed entries;",len(merged),"unique leads")
if __name__=="__main__": main()
