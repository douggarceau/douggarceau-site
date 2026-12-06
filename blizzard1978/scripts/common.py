"""Shared helpers for the Blizzard of 1978 archive harvesters (standard library only)."""
import json, time, hashlib, urllib.request, urllib.parse, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
CAND = DATA / "candidates"
UA = "BlizzardArchiveResearch/1.0 (https://douggarceau.com/blizzard1978/; historical archive)"

def fetch(url, params=None, accept="application/json", timeout=60, tries=5, raw=False):
    if params:
        url = url + ("&" if "?" in url else "?") + urllib.parse.urlencode(params, doseq=True)
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                body = r.read()
            return body if raw else body.decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (404, 400, 403):
                raise
            time.sleep(3 * (i + 1) + (30 * (i + 1) if e.code == 429 else 0))
        except Exception as e:  # network hiccup
            last = e
            time.sleep(3 * (i + 1))
    raise last

def get_json(url, params=None, **kw):
    return json.loads(fetch(url, params, **kw))

def sha256(b):
    return hashlib.sha256(b).hexdigest()

def save(path, obj):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=1))
    tmp.replace(path)

def load(path, default=None):
    path = Path(path)
    return json.loads(path.read_text()) if path.exists() else default

def today():
    return time.strftime("%Y-%m-%d", time.gmtime())
