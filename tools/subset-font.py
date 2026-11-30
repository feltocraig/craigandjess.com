"""Cut the script font down to only the letters the site uses.

    python tools/subset-font.py

Reads the full font from fonts-src/la-luxes-script.woff (gitignored, never
committed), finds every element in index.html set in 'CJ Script', keeps only
those characters, renames the font to "CJ Script" and writes
assets/fonts/cj-script.woff2. Run it after build.js whenever script-font text
changes, then run build.js again so the ?v= hash picks up the new file.

Needs: pip install fonttools brotli
"""
import html
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "fonts-src" / "la-luxes-script.woff"
OUT = ROOT / "assets" / "fonts" / "cj-script.woff2"

if not SRC.exists():
    sys.exit(f"Missing {SRC}. Copy the full La Luxes Script .woff there (see CLAUDE.md).")

page = (ROOT / "index.html").read_text(encoding="utf8")
texts = re.findall(r"font-family: 'CJ Script'[^>]*>([^<]*)<", page)
chars = "".join(sorted(set(html.unescape("".join(texts))) | {" "}))
print("Script-font text:", texts)
print("Keeping characters:", repr(chars))

font = TTFont(SRC)
opts = subset.Options()
opts.layout_features = ["*"]
opts.hinting = False
opts.desubroutinize = True
sub = subset.Subsetter(opts)
sub.populate(text=chars)
sub.subset(font)

keep = {1: "CJ Script", 2: "Regular", 4: "CJ Script", 6: "CJScript-Regular"}
font["name"].names = [n for n in font["name"].names if n.nameID in keep]
for n in font["name"].names:
    n.string = keep[n.nameID]

font.flavor = "woff2"
font.save(OUT)
print(f"Wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size} bytes)")
