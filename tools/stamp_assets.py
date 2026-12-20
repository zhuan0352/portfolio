"""Add a version to the stylesheet and script links in index.html.

Browsers keep their own copies of style.css and the scripts. Without this,
after an update a visitor can get the new page with an old script, and parts
of the page stop working. Each link gets ?v=<a short fingerprint of the
file>, so it changes exactly when the file does.

Run it before publishing:  python3 tools/stamp_assets.py
"""
import hashlib
import pathlib
import re

root = pathlib.Path(__file__).resolve().parent.parent
page = root / "index.html"
html = page.read_text()

def stamp(match):
    attr, path = match.group(1), match.group(2)
    digest = hashlib.sha1((root / path).read_bytes()).hexdigest()[:10]
    return f'{attr}="{path}?v={digest}"'

new = re.sub(r'(href|src)="(assets/(?:css|js)/[^"?]+)(?:\?v=[^"]*)?"', stamp, html)
if new != html:
    page.write_text(new)
    print("index.html updated")
else:
    print("already up to date")
