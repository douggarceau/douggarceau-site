"""Retrieve original NOAA observations for the Blizzard of 1978 (Rhode Island and neighbors).

Outputs (data/weather/):
  hourly.json   - NCEI Integrated Surface Database hourly reports, Feb 4-10 1978 (UTC in source; local EST added)
  daily.json    - GHCN-Daily station records Feb 1-15 1978 (original metric values + US customary conversions)
  tides.json    - NOAA CO-OPS verified hourly water levels and astronomical predictions, Feb 4-10 1978
Original source values are kept verbatim in *_raw / metric fields; conversions are labeled.
"""
import csv, io, json, math
from datetime import datetime, timedelta
from common import *

OUT = DATA / "weather"
HOURLY_STATIONS = {"72507014765": "Providence (T.F. Green Airport), Warwick", "72505899999": "Block Island", "72507999999": "Newport (Navy)", "72505699999": "Point Judith Coast Guard Station"}
REGION = (41.10, 42.20, -72.10, -70.90)  # lat min/max, lon min/max: RI plus border towns

def isd_hourly():
    stations = {}
    for sid, name in HOURLY_STATIONS.items():
        txt = fetch("https://www.ncei.noaa.gov/access/services/data/v1", dict(dataset="global-hourly", stations=sid, startDate="1978-02-04T00:00:00", endDate="1978-02-11T06:00:00", format="csv"), accept="text/csv", timeout=180)
        rows = []
        for r in csv.DictReader(io.StringIO(txt)):
            utc = datetime.fromisoformat(r["DATE"])
            def part(field, i):
                v = (r.get(field) or "").split(",")
                return v[i] if len(v) > i else ""
            def num(s, scale, missing):
                try:
                    v = int(s)
                except ValueError:
                    return None
                return None if abs(v) >= missing else v / scale
            t = num(part("TMP", 0), 10, 999)
            dp = num(part("DEW", 0), 10, 999)
            slp = num(part("SLP", 0), 10, 9999)
            wd = num(part("WND", 0), 1, 999)
            ws = num(part("WND", 3), 10, 9999)
            vis = num(part("VIS", 0), 1, 999999)
            gust = num(part("OC1", 0), 10, 9999)
            rows.append({
                "utc": r["DATE"], "est": (utc - timedelta(hours=5)).strftime("%Y-%m-%dT%H:%M"), "type": r.get("REPORT_TYPE", "").strip(),
                "temp_f": None if t is None else round(t * 9 / 5 + 32, 1), "dewpt_f": None if dp is None else round(dp * 9 / 5 + 32, 1),
                "slp_inhg": None if slp is None else round(slp * 0.0295300, 2), "wind_dir": wd, "wind_mph": None if ws is None else round(ws * 2.23694, 1),
                "gust_mph": None if gust is None else round(gust * 2.23694, 1), "vis_mi": None if vis is None else round(vis / 1609.344, 2),
                "weather_raw": " ".join(x for x in [r.get("MW1", ""), r.get("MW2", ""), r.get("AU1", "")] if x),
                "raw": {k: r.get(k, "") for k in ("TMP", "DEW", "SLP", "WND", "VIS", "OC1", "MW1", "AA1", "REM") if r.get(k)},
            })
        stations[sid] = {"name": name, "lat": float(r["LATITUDE"]) if rows else None, "lon": float(r["LONGITUDE"]) if rows else None, "reports": rows}
        print("hourly", sid, len(rows))
    save(OUT / "hourly.json", {"source": "NOAA National Centers for Environmental Information, Integrated Surface Database (global-hourly)",
                               "source_url": "https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database",
                               "retrieved": today(), "rights": "U.S. government data, public domain",
                               "units_note": "Source units: temperature tenths of deg C, pressure tenths of hPa, wind m/s x10, visibility meters (kept in raw). Display fields converted to deg F, inHg, mph, miles. est = UTC minus 5 hours.",
                               "stations": stations})

STATION_TOWN = {"USC00374266": "South Kingstown", "USC00375215": "Newport", "USC00375270": "Foster", "USC00379423": "Woonsocket", "USW00014765": "Warwick", "USW00094793": "New Shoreham"}  # RI municipality each station stands in


def ghcn_daily():
    sts = []
    inv = fetch("https://www.ncei.noaa.gov/pub/data/ghcn/daily/ghcnd-inventory.txt", accept="text/plain", timeout=300)
    meta = {}
    for l in fetch("https://www.ncei.noaa.gov/pub/data/ghcn/daily/ghcnd-stations.txt", accept="text/plain", timeout=300).splitlines():
        if not l.startswith("US"):
            continue
        lat, lon = float(l[12:20]), float(l[21:30])
        if REGION[0] <= lat <= REGION[1] and REGION[2] <= lon <= REGION[3]:
            meta[l[:11]] = dict(id=l[:11], name=l[41:71].strip().title(), state=l[38:40], lat=lat, lon=lon, elev_ft=round(float(l[31:37]) * 3.28084), **({"town": STATION_TOWN[l[:11]]} if l[:11] in STATION_TOWN else {}))
    active = set()
    for l in inv.splitlines():
        if l[:11] in meta and l[31:35] in ("SNOW", "PRCP", "SNWD") and int(l[36:40]) <= 1978 <= int(l[41:45]):
            active.add(l[:11])
    out = {}
    ids = sorted(active)
    for i in range(0, len(ids), 25):
        chunk = ids[i:i + 25]
        for units in ("metric", "standard"):
            d = get_json("https://www.ncei.noaa.gov/access/services/data/v1", dict(dataset="daily-summaries", stations=",".join(chunk), startDate="1978-02-01", endDate="1978-02-15",
                                                                                   dataTypes="PRCP,SNOW,SNWD,TMAX,TMIN,WESF", units=units, format="json", includeStationName="true"), timeout=180)
            for r in d:
                s = out.setdefault(r["STATION"], dict(meta[r["STATION"]], days={}))
                day = s["days"].setdefault(r["DATE"], {})
                for k in ("PRCP", "SNOW", "SNWD", "TMAX", "TMIN", "WESF"):
                    if k in r and str(r[k]).strip() != "":
                        day[k + ("_metric" if units == "metric" else "")] = float(r[k])
    for s in out.values():
        snow = [v.get("SNOW") for d, v in s["days"].items() if "1978-02-05" <= d <= "1978-02-08" and v.get("SNOW") is not None]
        s["storm_snow_in"] = round(sum(snow), 1) if snow else None
        s["max_depth_in"] = max([v.get("SNWD") for v in s["days"].values() if v.get("SNWD") is not None] or [None]) if any(v.get("SNWD") is not None for v in s["days"].values()) else None
    print("daily stations", len(out))
    save(OUT / "daily.json", {"source": "NOAA NCEI Global Historical Climatology Network - Daily (GHCN-Daily)", "source_url": "https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily",
                              "retrieved": today(), "rights": "U.S. government data, public domain",
                              "units_note": "Fields without suffix are US customary as served by NCEI (inches, deg F); *_metric fields are the metric values as served (mm, deg C). storm_snow_in sums SNOW for observation dates Feb 5-8 (cooperative observers usually read in the morning, so a date's value covers the previous 24 hours).",
                              "stations": out})

TIDE_STATIONS = {"8452660": "Newport", "8454000": "Providence"}

def tides():
    res = {}
    for sid, name in TIDE_STATIONS.items():
        obs = get_json("https://api.tidesandcurrents.noaa.gov/api/prod/datagetter", dict(begin_date="19780204", end_date="19780210", station=sid, product="hourly_height", datum="MLLW", units="english", time_zone="lst", format="json", application="blizzard1978_archive"))
        pred = get_json("https://api.tidesandcurrents.noaa.gov/api/prod/datagetter", dict(begin_date="19780204", end_date="19780210", station=sid, product="predictions", interval="h", datum="MLLW", units="english", time_zone="lst", format="json", application="blizzard1978_archive"))
        pm = {p["t"]: float(p["v"]) for p in pred.get("predictions", [])}
        series = []
        for o in obs.get("data", []):
            v = float(o["v"]) if o["v"] not in ("", None) else None
            p = pm.get(o["t"])
            series.append({"t": o["t"], "observed_ft": v, "predicted_ft": p, "surge_ft": round(v - p, 2) if v is not None and p is not None else None})
        res[sid] = {"name": name, "meta": obs.get("metadata", {}), "series": series}
        print("tide", sid, len(series))
    save(OUT / "tides.json", {"source": "NOAA Center for Operational Oceanographic Products and Services (CO-OPS)", "source_url": "https://tidesandcurrents.noaa.gov/",
                              "retrieved": today(), "rights": "U.S. government data, public domain",
                              "units_note": "Feet above Mean Lower Low Water (MLLW), local standard time, as served. surge_ft = observed minus astronomical prediction (computed here).",
                              "stations": res})

if __name__ == "__main__":
    import sys
    for f in (sys.argv[1:] or ["isd_hourly", "ghcn_daily", "tides"]):
        try:
            globals()[f]()
        except Exception as e:
            print(f, "FAILED", repr(e))
