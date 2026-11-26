#!/usr/bin/env python3
"""Download the brand fonts (Latin + Latin Extended) into ios/fonts and write a local fonts.css.

Fonts (all SIL Open Font License, free to bundle): Barlow Condensed, Inter, JetBrains Mono.
Usage: python3 -I ios/fetch-fonts.py   (reads ios/fonts/google.css, fetched from Google Fonts)
"""
import re
import sys
import urllib.request
from pathlib import Path

FONTS = Path(__file__).resolve().parent / "fonts"
KEEP = {"latin", "latin-ext"}

css = (FONTS / "google.css").read_text()
blocks = re.findall(r"/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})", css, re.S)
out, fetched = [], {}
for subset, block in blocks:
    if subset not in KEEP:
        continue
    url = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)", block).group(1)
    if not url.startswith("https://fonts.gstatic.com/"):
        sys.exit(f"unexpected font host: {url}")
    family = re.search(r"font-family: '([^']+)'", block).group(1)
    style = re.search(r"font-style: (\w+)", block).group(1)
    weight = re.search(r"font-weight: ([\d ]+);", block).group(1).replace(" ", "-")
    if url not in fetched:
        name = f"{family.replace(' ', '')}-{style}-{weight}-{subset}.woff2"
        with urllib.request.urlopen(url, timeout=30) as r:
            data = r.read()
        if data[:4] != b"wOF2":
            sys.exit(f"{url} is not a woff2 font")
        (FONTS / name).write_bytes(data)
        fetched[url] = name
    out.append(f"/* {family} {style} {weight} · {subset} */\n" + block.replace(url, f"fonts/{fetched[url]}"))

(FONTS / "fonts.css").write_text("/* Brand fonts bundled for offline use. SIL Open Font License 1.1 (see fonts/OFL.txt). */\n" + "\n".join(out) + "\n")
print(f"{len(fetched)} font files, {len(out)} @font-face rules")
