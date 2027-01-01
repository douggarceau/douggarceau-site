"""INV-013 cycle 37: a census of Sasanian seals NOT chosen by search words (Q-065).

The Walters Art Museum publishes its whole collection as a CSV on GitHub. Every record whose
text says "Sasanian" and whose object name is a seal or intaglio is taken, with no choice by
the lab. Each seal is coded by the rules filed in data/sasanian_men_flower_prereg.json and
data/sasanian_women_prereg.json, from the museum's own title and description words.
Records read on the web in cycle 37 (Brooklyn, Freer, Fitzwilliam) are added as a separate,
search-listed group and coded the same way.

Usage: python3 sasanian_open_census_c37.py [path/to/walters/art.csv]
Without a path the CSV is downloaded from the pinned commit below.
Output: data/sasanian_open_census_c37.json
"""
import csv, io, json, os, re, sys, urllib.request
from scipy.stats import beta

WALTERS_COMMIT = "90459e68ea079ec6e95d0bbf120475ee55151eeb"  # 2026-12-14
WALTERS_URL = ("https://raw.githubusercontent.com/WaltersArtMuseum/api-thewalters-org/"
               f"{WALTERS_COMMIT}/art.csv")

WOMAN = re.compile(r"\b(woman|women|female|queen|goddess|anahita|lady)\b", re.I)
MAN = re.compile(r"\b(man|men|male|king|magus|bearded|horseman|rider|hunter)\b", re.I)
BUST = re.compile(r"\b(bust|head|heads)\b", re.I)
FULL = re.compile(r"\b(standing|seated|figure|figures|rider|horseman|dancer|dancers|kneeling)\b", re.I)
FLOWER = re.compile(r"\b(flower|tulip|lily|lotus|blossom|rosette)\b", re.I)
HOLD = re.compile(r"\b(holding|holds|raising)\b", re.I)


HUMAN = re.compile(r"\b(figure|figures|dancer|dancers|rider|horseman|person|human)\b", re.I)
HYBRID = re.compile(r"\b(lamassu|sphinx|griffin|gryphon)\b", re.I)


def code(text):
    """Human only if the words name a person; pose words alone (a lion 'standing') do not count.
    Human-headed hybrid beasts count as 'no human'."""
    t = text
    if HYBRID.search(t) or not (WOMAN.search(t) or MAN.search(t) or HUMAN.search(t)):
        return "no human"
    sex = "woman" if WOMAN.search(t) and not MAN.search(t) else (
        "man" if MAN.search(t) and not WOMAN.search(t) else (
            "both" if WOMAN.search(t) else "sex not stated"))
    fmt = "full figure" if FULL.search(t) and not re.search(r"\bheads? of\b|\bbust\b", t, re.I) else (
        "bust or head" if BUST.search(t) else "full figure")
    return f"{sex}, {fmt}"


def walters(path=None):
    raw = open(path, encoding="utf-8").read() if path else urllib.request.urlopen(WALTERS_URL).read().decode("utf-8")
    csv.field_size_limit(10 ** 9)
    rows = []
    for x in csv.DictReader(io.StringIO(raw)):
        name = (x["ObjectName"] + " " + x["Classification"]).lower()
        if not ("seal" in name or "intaglio" in name):
            continue
        if "sasan" not in " ".join(x.values()).lower():
            continue
        desc = re.sub("<[^>]+>", "", x["Description"]).split("For the latest information")[0].strip()
        words = x["Title"] + ". " + desc
        rows.append({"acc": "Walters " + x["AccessionNumber"], "url": x["ResourceURL"], "design": words,
                     "class": code(words), "flower_held": bool(FLOWER.search(words) and HOLD.search(words))})
    return rows


WEB_C37 = [  # (acc, url, museum words, class by hand under the filed rules)
    ("Brooklyn 75.55.4", "https://www.brooklynmuseum.org/objects/101582",
     "Gayomard figure holding two poles, dog below", "mythic figure (Gayomard), full figure; sex not stated by the record"),
    ("Brooklyn 75.55.3", "https://www.brooklynmuseum.org/objects/101581", "two human heads", "sex not stated, bust or head"),
    ("Brooklyn 75.55.11", "https://brooklynmuseum.org/opencollection/print/object/101589", "recumbent stag with plant", "no human"),
    ("Brooklyn 75.55.14", "https://www.brooklynmuseum.org/objects/101592", "gazelle with flying ribbons; legend 'reliance on God'", "no human"),
    ("Brooklyn 75.55.22", "https://www.brooklynmuseum.org/opencollection/objects/101600", "flower surmounting ribbons", "no human"),
    ("Freer F1993.15.46", "https://www.si.edu/object/stamp-seal:fsg_F1993.15.46", "eagle attacking a ram, crescent", "no human"),
    ("Freer F1993.18.20", "https://asia.si.edu/explore-art-culture/collections/search/edanmdm:fsg_F1993.18.20",
     "male bust, pointed beard, diadem; legend 'reliance on the gods'", "man, bust or head"),
    ("Fitzwilliam ANE.194.1982", "https://data.fitzmuseum.cam.ac.uk/id/object/89167", "crescent, Pahlavi border legend", "no human"),
    ("Fitzwilliam CG 1053", "https://data.fitzmuseum.cam.ac.uk/id/object/124853", "personal emblem (nishan), linked crescents", "no human"),
    ("Fitzwilliam CG 1047", "https://data.fitzmuseum.cam.ac.uk/id/object/124847", "personal emblem (nishan), crescent and yoke", "no human"),
]


def upper95_zero(n):
    """Exact one-sided 95% upper bound on a share when 0 of n are seen."""
    return round(1 - 0.05 ** (1 / n), 3)


def main():
    w = walters(sys.argv[1] if len(sys.argv) > 1 else None)
    counts = {}
    for r in w:
        counts[r["class"]] = counts.get(r["class"], 0) + 1
    lone_women = sum(1 for r in w if r["class"].startswith("woman"))
    sexed_full = sum(1 for r in w if r["class"] in ("woman, full figure", "man, full figure"))
    n = len(w)
    # planning: how many unbiased seals are needed to expect 8 lone women, for plausible rates
    plan = {f"{p:.2f}": int(-(-8 // p)) for p in (0.05, 0.10, 0.15, 0.19)}
    hi = beta.ppf(0.975, lone_women + 1, n - lone_women) if n else None
    out = {
        "investigation": "INV-013", "cycle": 37, "question": "Q-065",
        "walters_source": WALTERS_URL,
        "walters_rule": "every Walters record with 'Sasanian' in its text and a seal or intaglio object name; no choice by the lab",
        "walters_n": n, "walters_counts": counts, "walters_records": w,
        "walters_lone_women": lone_women, "walters_sexed_full_figures": sexed_full,
        "walters_lone_woman_share_upper95": upper95_zero(n) if lone_women == 0 else round(float(hi), 3),
        "cleveland": {"source": "https://github.com/ClevelandMuseumArt/openaccess (data.csv, commit of 2026-12-18)",
                      "sasanian_glyptic": 1, "record": "1954.593 Fire Altar Intaglio (fire altar, bird, fish)", "class": "no human"},
        "art_institute_chicago": {"source": "https://github.com/art-institute-of-chicago/api-data (allArtworks.jsonl, 2026-12-27)",
                                  "sasanian_seals": 0},
        "open_census_total": n + 1, "open_census_lone_women": lone_women,
        "open_census_lone_woman_share_upper95": upper95_zero(n + 1) if lone_women == 0 else None,
        "web_c37_records": [dict(zip(["acc", "url", "design", "class"], r)) for r in WEB_C37],
        "web_c37_counts": {c: sum(1 for r in WEB_C37 if r[3] == c) for c in sorted({r[3] for r in WEB_C37})},
        "planning_seals_needed_for_8_lone_women_by_rate": plan,
        "M1_M3": "untestable: no sexed full-figure man in the census or the cycle-37 web records",
        "W1_W3": "untestable: no new lone woman",
    }
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, "..", "data", "sasanian_open_census_c37.json"), "w") as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
    print(json.dumps({k: out[k] for k in ("walters_n", "walters_counts", "walters_lone_women",
                                          "walters_lone_woman_share_upper95", "open_census_total",
                                          "open_census_lone_woman_share_upper95",
                                          "planning_seals_needed_for_8_lone_women_by_rate")}, indent=1))


if __name__ == "__main__":
    main()
