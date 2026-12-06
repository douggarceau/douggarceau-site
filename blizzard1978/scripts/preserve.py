"""Preserve copies of public-domain source documents (U.S. government works) in the archive.

For each entry in PRESERVE the original is downloaded, optional pages are extracted, and the
file is stored under files/ with a SHA-256 checksum recorded in data/files.json. Only
public-domain material is copied; everything else stays as a link to its holder.
"""
import io, re, sys
from pypdf import PdfReader, PdfWriter
from common import *

FILES = ROOT / "files"
PRESERVE = [
    # key in catalog, source URL, local name, page finder (regexes that must all match on a page, or a list of 1-based page numbers) or None for whole file
    ("manual:https://www.ncei.noaa.gov/nerms/api/document/DB34EA5F923A4867B029A1AAE92F445B/download", "https://www.ncei.noaa.gov/nerms/api/document/DB34EA5F923A4867B029A1AAE92F445B/download", "noaa-lcd-providence-1978-02.pdf", None),
    ("manual:https://www.ncei.noaa.gov/nerms/api/document/D2E03E4B64B544738F61718F46DCC1F1/download", "https://www.ncei.noaa.gov/nerms/api/document/D2E03E4B64B544738F61718F46DCC1F1/download", "noaa-storm-data-1978-02.pdf", None),
    ("manual:https://www.ncei.noaa.gov/nerms/api/document/2A36171DBF484D62A144AD265BE75C95/download", "https://www.ncei.noaa.gov/nerms/api/document/2A36171DBF484D62A144AD265BE75C95/download", "noaa-climatological-data-new-england-1978-02.pdf", None),
    ("manual:https://www.loc.gov/item/fr043038/", "https://tile.loc.gov/storage-services/service/ll/fedreg/fr043/fr043038/fr043038.pdf", "federal-register-1978-02-24-ri-emergency.pdf", [r"Rhode Island", r"[Ee]mergency"]),
    ("manual:https://www.loc.gov/item/fr043049/", "https://tile.loc.gov/storage-services/service/ll/fedreg/fr043/fr043049/fr043049.pdf", "federal-register-1978-03-13-ri-major-disaster.pdf", [r"Rhode Island", r"[Mm]ajor [Dd]isaster"]),
    ("manual:https://www.loc.gov/item/fr043045/", "https://tile.loc.gov/storage-services/service/ll/fedreg/fr043/fr043045/fr043045.pdf", "federal-register-1978-03-07-sba-loan-area-1445.pdf", [r"1445", r"Rhode Island"]),
    ("manual:https://catalog.archives.gov/id/117700241", "https://catalog.archives.gov/medialz/boston/rg-077/7268541/117700241/117700241_001.jpg", "nara-117700241-woonsocket-snow-dump.jpg", None),
    ("manual:https://www.weather.gov/media/publications/assessments/Northeast%20Blizzard%20of%201978.pdf", "https://www.weather.gov/media/publications/assessments/Northeast%20Blizzard%20of%201978.pdf", "noaa-ndsr-78-1-wso-providence-pp27-29.pdf", [1, 32, 33, 34]),
    ("manual:https://catalog.archives.gov/id/24468976", "https://catalog.archives.gov/medialz/boston/rg-077/7268541/24468976/Army_Corps_Pamphlet.pdf", "usace-coming-through-1978.pdf", None),
]


def main():
    FILES.mkdir(exist_ok=True)
    reg = load(DATA / "files.json", {"note": "Preserved public-domain copies. sha256 is of the stored file; source_sha256 of the file as downloaded.", "files": {}})
    for key, url, name, finder in PRESERVE:
        if name in {f["file"] for f in reg["files"].values()} and (FILES / name).exists():
            continue
        try:
            raw = fetch(url, accept="*/*", raw=True, timeout=300)
        except Exception as e:
            print("FAILED", url, e)
            continue
        pages = None
        data = raw
        if finder:
            r = PdfReader(io.BytesIO(raw))
            if isinstance(finder[0], int):  # explicit 1-based page numbers (scanned PDFs without a text layer)
                pages = [n - 1 for n in finder]
            else:
                pages = [i for i, p in enumerate(r.pages) if all(re.search(rx, p.extract_text() or "") for rx in finder)]
            if not pages:
                print("no matching page", url)
                continue
            w = PdfWriter()
            for i in pages:
                w.add_page(r.pages[i])
            b = io.BytesIO()
            w.write(b)
            data = b.getvalue()
        (FILES / name).write_bytes(data)
        reg["files"][key] = {"file": name, "path": "files/" + name, "source_url": url, "pages_extracted": [p + 1 for p in pages] if pages else "all",
                             "bytes": len(data), "sha256": sha256(data), "source_sha256": sha256(raw), "retrieved": today(), "rights": "U.S. government work, public domain"}
        print("saved", name, len(data), pages)
    save(DATA / "files.json", reg)


if __name__ == "__main__":
    main()
