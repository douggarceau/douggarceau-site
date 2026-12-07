"""Convert files/blizzard-of-78.pdf into data/book.json and page images in files/book/."""
import json, re, pdfplumber
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "files/blizzard-of-78.pdf"
# Corrections checked against the cited source (page number -> list of (old, new)).
FIX = {18: [("The hourly archive then lists 100 meters of visibility, roughly the same distance,", "The hourly archive then lists visibility of about 110 yards, roughly the same distance,")],
       28: [("The archived hourly feed has a 27.2 m/s gust, about 61 mph, in its 8 p.m. report.", "The archived hourly feed has a 61 mph gust in its 8 p.m. report.")],
       73: [("Its 11 p.m. observation lists visibility of 16 kilometers and no snow code.", "Its 11 p.m. observation lists visibility of about 10 miles and no snow code.")],
       81: [("The archive’s 100-meter visibility readings", "The archive’s 110-yard visibility readings")],
       82: [("visibility improving to 11.2 km while", "visibility improving to about 7 miles while")],
       47: [("The governor on Eaton Street", "The governor at Providence College"),
            ("Garrahy was being driven from Mount Pleasant toward the State House when his Jeep stuck on Eaton Street. The campus paper, The Cowl, later reported that the driver had taken that route to get around clogged Smith Street.",
             "Early Tuesday morning Garrahy was being driven from Mount Pleasant toward the State House, routed along Eaton Street to get around clogged Smith Street, when his Jeep stuck in a drift at Providence College. The campus paper, The Cowl, reported the episode on February 15, 1978.")]}

def lines_of(p):
    return [(round(l["chars"][0]["size"], 1), l["top"], l["x0"], l["text"].strip()) for l in p.extract_text_lines() if l["text"].strip()]

def word_cells(p, top, bottom):
    ws = sorted(p.crop((0, top - 1, p.width, bottom + 1)).extract_words(x_tolerance=1.5), key=lambda w: w["x0"])
    cells, end = [], None
    for w in ws:
        if cells and w["x0"] - end < 9:
            cells[-1][1] += " " + w["text"]
        else:
            cells.append([w["x0"], w["text"]])
        end = w["x1"]
    return cells


def parse_table(p, tlines):
    """tlines: text lines (dicts) in a 7.8pt table, header first."""
    hdr = word_cells(p, tlines[0]["top"], tlines[0]["bottom"])
    starts = [c[0] for c in hdr]
    bands = sorted({(round(r["top"]), round(r["bottom"])) for r in p.rects if r["width"] > 150 and r["height"] < 80 and r["top"] > 60})
    groups = []
    for l in tlines[1:]:
        bd = next((bd for bd in bands if bd[0] - 1 <= l["top"] < bd[1]), None) or (l["top"] - 1, l["bottom"] + 1)
        if not groups or groups[-1] != bd:
            if bd not in groups: groups.append(bd)
    rows = []
    for top, bottom in groups:
        ws = p.crop((0, top, p.width, bottom)).extract_words(x_tolerance=1.5)
        ws = [w for w in ws if round(w.get("size", 7.8), 1) == 7.8] if ws and "size" in ws[0] else ws
        row = [""] * len(starts)
        for w in sorted(ws, key=lambda w: (round(w["top"]), w["x0"])):
            ci = max([i for i, st in enumerate(starts) if st <= w["x0"] + 3] or [0])
            row[ci] = (row[ci] + " " + w["text"]).strip()
        rows.append(row)
    return [[c[1] for c in hdr]] + rows


def imperial(t):
    """Convert the metric hourly-archive tables to US units."""
    import re as _re
    h = t[0]
    conv = {"Vis m": "Visibility (miles)", "Wind m/s": "Wind / gust (mph)", "°C": "Temp (°F)", "hPa": "Pressure (in. Hg)"}
    if not any(x in conv for x in h):
        return t
    out = [[conv.get(x, x) for x in h]]
    for r in t[1:]:
        r = list(r)
        for i, name in enumerate(h):
            v = r[i]
            if not v or v == "—":
                continue
            if name == "Vis m":
                m = float(v.replace(",", "")); r[i] = f"{m / 1609.344:.2f}" if m < 1609 else f"{m / 1609.344:.1f}"
            elif name == "Wind m/s":
                r[i] = _re.sub(r"(?<![°\d])(\d+\.\d)", lambda mm: str(round(float(mm.group(1)) * 2.23694)), v)
            elif name == "°C":
                r[i] = f"{float(v.replace('−', '-')) * 9 / 5 + 32:.0f}"
            elif name == "hPa":
                r[i] = f"{float(v) * 0.0295300:.2f}"
        out.append(r)
    return out


def paras(ls):
    out, cur, last = [], [], None
    for sz, top, x0, t in ls:
        if cur and last is not None and top - last > sz * 2.0:
            out.append(" ".join(cur)); cur = []
        cur.append(t); last = top
    if cur: out.append(" ".join(cur))
    return [re.sub(r"(\w)- (\w)", r"\1-\2", x) for x in out]

pdf = pdfplumber.open(SRC)
pages = []
for i, p in enumerate(pdf.pages):
    n = i + 1
    if n == 1:
        pages.append({
            "n": 1, "section": "RHODE ISLAND • FEBRUARY 1978", "kicker": "",
            "title": "The Blizzard of ’78", "refs": [],
            "paras": ["FEBRUARY 6–7, 1978", "The Definitive History of Rhode Island’s Greatest Snowstorm",
                      "10:10 a.m. Monday → 10:44 p.m. Tuesday"],
        })
        continue
    ls = lines_of(p)
    section = next((t for s, top, x, t in ls if s == 7.0 and top < 40), "")
    kicker = " ".join(t for s, top, x, t in ls if s == 8.0 and top < 75)
    head = " ".join(t for s, top, x, t in ls if s >= 20)
    refl = [t for s, top, x, t in ls if s == 8.0 and top > 440]
    letters = re.findall(r"\[([A-Z])\]", " ".join(refl))
    links = sorted([h for h in p.hyperlinks if h["top"] > 440], key=lambda h: h["x0"])
    refs = [{"l": l, "url": (links[k]["uri"] if k < len(links) else "")} for k, l in enumerate(letters)]
    body_ls = [x for x in ls if x[0] in (11.6, 10.0, 11.0, 9.0, 8.7) or (x[0] == 8.0 and 75 <= x[1] <= 440)]
    entry = {"n": n, "section": section, "kicker": kicker, "title": head, "refs": refs}
    tl = [l for l in p.extract_text_lines() if round(l["chars"][0]["size"], 1) == 7.8]
    if tl:
        entry["tables"] = [imperial(parse_table(p, tl))]
        top_t, bot_t = tl[0]["top"], tl[-1]["bottom"]
        body_ls = [x for x in body_ls if not (top_t - 2 <= x[1] <= bot_t + 2)]
        entry["after_table"] = paras([x for x in body_ls if x[1] > bot_t])
        body_ls = [x for x in body_ls if x[1] < top_t]
    elif n == 77:  # storm totals list
        rows = [x[3].rsplit(" ", 1) for x in ls if x[0] == 8.0 and 140 < x[1] < 330]
        entry["tables"] = [[["Station", "Inches"]] + rows]
        body_ls = [x for x in body_ls if x[0] != 8.0]
    if p.images:
        im = p.images[0]
        f = f"files/book/page-{n:03d}.png"
        p.crop((im["x0"], im["top"], im["x1"], im["bottom"])).to_image(resolution=220).save(ROOT / f)
        entry["image"] = f
        entry["caption"] = " ".join(x[3] for x in ls if x[0] == 8.0 and 75 <= x[1] <= 440)
        body_ls = [x for x in body_ls if x[0] != 8.0]
    entry["paras"] = paras(body_ls)
    for old, new in FIX.get(n, []):
        entry["title"] = entry["title"].replace(old, new)
        entry["paras"] = [x.replace(old, new) for x in entry["paras"]]
        entry["after_table"] = [x.replace(old, new) for x in entry.get("after_table", [])]
        entry["corrected"] = True
    pages.append(entry)
json.dump({"title": "The Blizzard of ’78", "subtitle": "The Definitive History of Rhode Island’s Greatest Snowstorm", "pdf": "files/blizzard-of-78.pdf", "pages": pages}, open(ROOT / "data/book.json", "w"), ensure_ascii=False, indent=0)
print(len(pages), "pages;", sum(1 for x in pages if x.get("image")), "images;", sum(1 for x in pages if x.get("tables")), "table pages")
