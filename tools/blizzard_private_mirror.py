"""Copy the Blizzard of '78 research archive to Doug's private, unlisted address.

The public /blizzard1978/ address shows only the 50th Anniversary announcement, and the
research archive folder is kept off GitHub Pages (see _config.yml). This script copies that
folder to an unlisted folder, points every internal link at the new address, and marks every
page noindex, so Doug can still open all the tabs, sources, archive and the timeline book.

Run from the repository root:  python tools/blizzard_private_mirror.py
"""
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "blizzard1978"
SLUG = "blizzard78-desk-ce9164"
DST = ROOT / SLUG

SKIP_DIRS = {"scripts", "agent"}
TEXT_EXT = {".html", ".css", ".js", ".json", ".xml", ".txt", ".webmanifest", ".svg"}
PATH_RE = re.compile(r"/blizzard1978(?=[/\"'?#\s<)]|$)")
NOINDEX = '<meta name="robots" content="noindex, nofollow">'


def main():
    if DST.exists():
        shutil.rmtree(DST)
    for src in SRC.rglob("*"):
        rel = src.relative_to(SRC)
        if rel.parts and rel.parts[0] in SKIP_DIRS:
            continue
        dst = DST / rel
        if src.is_dir():
            dst.mkdir(parents=True, exist_ok=True)
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        if src.suffix.lower() in TEXT_EXT:
            text = src.read_text(encoding="utf-8")
            text = PATH_RE.sub("/" + SLUG, text)
            if src.suffix.lower() == ".html":
                text = re.sub(r'<meta name="robots"[^>]*>', "", text)
                text = text.replace("<head>", "<head>\n" + NOINDEX, 1)
            dst.write_text(text, encoding="utf-8")
        else:
            shutil.copy2(src, dst)
    print(f"Mirrored {SRC.name} to {SLUG}")


if __name__ == "__main__":
    main()
