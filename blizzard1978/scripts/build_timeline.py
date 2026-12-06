"""Build data/timeline.json: curated cited events (data/events.json) plus events computed directly
from NOAA observations (data/weather/*.json). Every event carries its sources; sources that match a
catalog item are linked to that item's persistent ID."""
import re
from common import *


def snow_code(r):
    m = re.match(r"(\d\d)", (r.get("raw", {}).get("MW1") or ""))
    return bool(m) and (70 <= int(m.group(1)) <= 79 or int(m.group(1)) in (36, 37, 38, 39, 85, 86))


def fmt12(est):
    h, m = int(est[11:13]), est[14:16]
    return f"{(h % 12) or 12}:{m} {'a.m.' if h < 12 else 'p.m.'}"


def derived():
    ev = []
    H = load(DATA / "weather" / "hourly.json")
    src = {"title": "NOAA NCEI Integrated Surface Database, hourly reports (data/weather/hourly.json)", "url": H["source_url"], "kind": "data"}
    pvd = [r for r in H["stations"]["72507014765"]["reports"] if r["est"] >= "1978-02-05"]
    first = next((r for r in pvd if snow_code(r)), None)
    if first:
        ev.append(dict(when=first["est"], precision="exact", event=f"First snow reported in the hourly observations at T.F. Green Airport, Warwick ({fmt12(first['est'])} EST), with visibility {first['vis_mi']} miles.", towns=["Warwick"], sources=[src], computed=True))
    low = next((r for r in pvd if r["vis_mi"] is not None and r["vis_mi"] <= 0.1), None)
    if low:
        ev.append(dict(when=low["est"], precision="exact", event=f"Visibility at T.F. Green falls to {low['vis_mi']} miles (about {round(low['vis_mi']*5280,-1):.0f} feet) in heavy and blowing snow.", towns=["Warwick"], sources=[src], computed=True))
    g = max((r for r in pvd if r["gust_mph"]), key=lambda r: r["gust_mph"])
    ev.append(dict(when=g["est"], precision="exact", event=f"Peak gust in the Providence airport reports: {g['gust_mph']:.0f} mph (sustained {g['wind_mph']:.0f} mph, direction {g['wind_dir']:.0f} degrees).", towns=["Warwick"], sources=[src], computed=True))
    p = min((r for r in pvd if r["slp_inhg"]), key=lambda r: r["slp_inhg"])
    ev.append(dict(when=p["est"], precision="exact", event=f"Lowest sea-level pressure reported at Providence: {p['slp_inhg']:.2f} inches of mercury.", towns=["Warwick"], sources=[src], computed=True))
    snowing = [r for r in pvd if snow_code(r) and r["est"] < "1978-02-09"]
    if snowing:
        last = snowing[-1]
        ev.append(dict(when=last["est"], precision="exact", event=f"Last report of falling or blowing snow at T.F. Green in the storm's main period ({fmt12(last['est'])} EST).", towns=["Warwick"], sources=[src], computed=True))
    bi = [r for r in H["stations"].get("72505899999", {}).get("reports", []) if r["gust_mph"] or r["wind_mph"]]
    if bi:
        b = max(bi, key=lambda r: (r["gust_mph"] or 0, r["wind_mph"] or 0))
        val = b["gust_mph"] or b["wind_mph"]
        ev.append(dict(when=b["est"], precision="exact", event=f"Strongest wind in the Block Island reports: {val:.0f} mph{' gust' if b['gust_mph'] else ' sustained'}.", towns=["New Shoreham"], sources=[src], computed=True))
    T = load(DATA / "weather" / "tides.json")
    tsrc = {"title": "NOAA CO-OPS verified hourly water levels and predictions (data/weather/tides.json)", "url": T["source_url"], "kind": "data"}
    for sid, s in T["stations"].items():
        obs = [x for x in s["series"] if x["observed_ft"] is not None]
        if not obs:
            continue
        hi = max(obs, key=lambda x: x["observed_ft"])
        su = max((x for x in obs if x["surge_ft"] is not None), key=lambda x: x["surge_ft"])
        town = "Newport" if s["name"] == "Newport" else "Providence"
        ev.append(dict(when=hi["t"].replace(" ", "T"), precision="exact", event=f"Highest hourly water level at the {s['name']} tide gauge during the storm: {hi['observed_ft']:.1f} feet above mean lower low water, {hi['observed_ft']-hi['predicted_ft']:.1f} feet above the predicted tide.", towns=[town], sources=[tsrc], computed=True))
        if su["t"] != hi["t"]:
            ev.append(dict(when=su["t"].replace(" ", "T"), precision="exact", event=f"Largest storm surge at {s['name']}: water {su['surge_ft']:.1f} feet above the predicted tide.", towns=[town], sources=[tsrc], computed=True))
    return ev


def main():
    cat = load(DATA / "catalog.json")["items"]
    by_url = {}
    for it in cat:
        by_url.setdefault(it["url"].rstrip("/"), it["id"])
    events = load(DATA / "events.json")["events"] + derived()
    for e in events:
        for s in e["sources"]:
            iid = by_url.get(s["url"].rstrip("/"))
            if iid:
                s["item"] = iid
        e["date"] = e["when"][:10]
    events.sort(key=lambda e: (e["when"][:10], e["when"] if len(e["when"]) > 10 else e["when"][:10] + "T99"))
    for i, e in enumerate(events):
        e["n"] = i + 1
    save(DATA / "timeline.json", {"generated": today(), "note": "Local time (EST). precision exact = time given by the source or observation; approximate = source gives an approximate time; day = date only. computed = derived by this archive from the NOAA observation files.", "events": events})
    print(len(events), "timeline events")


if __name__ == "__main__":
    main()
