#!/usr/bin/env python3
"""Copy the games section of the Mode Drops website into the iOS app.

Run this after changing any game on the website:
    python3 ios/sync-web.py

It reads ../website and writes ModeGames/Web, turning games.html into the app's
home screen (index.html) and stripping the site-only parts: nav, cart, footer,
and links to the shop pages that don't exist inside the app.
"""
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE = ROOT.parent / "website"
WEB = ROOT / "ModeGames" / "Web"

FILES = [
    "styles.css", "games.css", "games.js", "games-pro.js",
    "world.html", "world.css", "world.js", "world-data.js",
    "assets/mark.svg",
]
APP_VIEWPORT = '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">'


def local_fonts(html: str) -> str:
    """Swap Google Fonts for the bundled copies in ios/fonts, so the app looks right offline
    and never waits on the network to paint."""
    html = re.sub(r'\s*<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>', "", html)
    html, n = re.subn(r'<link href="https://fonts\.googleapis\.com/[^"]+" rel="stylesheet">', '<link rel="stylesheet" href="fonts.css">', html)
    if n != 1:
        raise SystemExit("sync-web: expected one Google Fonts link to replace. Update sync-web.py.")
    return html


def cut(html: str, start: str, end: str) -> str:
    """Remove everything from the first `start` marker through the next `end` marker."""
    i = html.find(start)
    if i == -1:
        raise SystemExit(f"sync-web: couldn't find {start!r} in games.html. Update sync-web.py.")
    j = html.find(end, i)
    if j == -1:
        raise SystemExit(f"sync-web: couldn't find {end!r} after {start!r}.")
    return html[:i] + html[j + len(end):]


def main() -> None:
    if WEB.exists():
        shutil.rmtree(WEB)
    (WEB / "assets").mkdir(parents=True)
    for name in FILES:
        shutil.copy2(SITE / name, WEB / name)

    # bundled brand fonts (downloaded once by fetch-fonts.py)
    fonts = ROOT / "fonts"
    if not (fonts / "fonts.css").exists():
        raise SystemExit("sync-web: ios/fonts/fonts.css is missing. Run: python3 -I ios/fetch-fonts.py")
    (WEB / "fonts").mkdir()
    for f in list(fonts.glob("*.woff2")) + list(fonts.glob("OFL-*.txt")):
        shutil.copy2(f, WEB / "fonts" / f.name)
    shutil.copy2(fonts / "fonts.css", WEB / "fonts.css")

    # ---- games.html -> index.html (the app's home screen) ----
    html = (SITE / "games.html").read_text()
    html = re.sub(r'<meta name="viewport"[^>]*>', APP_VIEWPORT, html, count=1)
    html = cut(html, '<a class="skip"', "</a>")
    html = cut(html, '<header class="nav', "</header>")
    html = cut(html, '<section class="gcta">', "</section>")
    html = cut(html, '<footer class="footer">', "</footer>")
    html = cut(html, "<!-- Cart drawer -->", '<div class="toast" id="toast" role="status" aria-live="polite"></div>')
    html = html.replace('  <script src="shop.js"></script>\n', "")
    html = html.replace('<link rel="stylesheet" href="games.css">', '<link rel="stylesheet" href="games.css">\n  <link rel="stylesheet" href="app.css">')
    html = html.replace("<title>Mode Drops — Game mode</title>", "<title>Mode Games</title>")
    (WEB / "index.html").write_text(local_fonts(html))

    # ---- world.html: back button returns to the app home ----
    world = (WEB / "world.html").read_text()
    world = re.sub(r'<meta name="viewport"[^>]*>', APP_VIEWPORT, world, count=1)
    world = world.replace('href="games.html"', 'href="index.html"')
    world = world.replace('<link rel="stylesheet" href="world.css">', '<link rel="stylesheet" href="world.css">\n  <link rel="stylesheet" href="app.css">')
    (WEB / "world.html").write_text(local_fonts(world))

    # ---- the end-of-game "Get the real drops" link points at the shop; hide it in the app ----
    shutil.copy2(ROOT / "app.css", WEB / "app.css")
    print(f"sync-web: wrote {sum(1 for _ in WEB.rglob('*') if _.is_file())} files to {WEB}")


if __name__ == "__main__":
    main()
