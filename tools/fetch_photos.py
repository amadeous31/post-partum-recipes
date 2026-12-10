#!/usr/bin/env python3
"""Fetch free-licensed photos from Wikimedia Commons for recipes.

For each recipes/<cuisine>/<id>.md with a `wikipedia_en:` title (or a
`photo_commons_file:` override) and an empty `photo:`, this script:
  1. finds the lead image of that English Wikipedia article,
  2. keeps it only if it is hosted on Wikimedia Commons (free licence),
  3. downloads a ~960px version to images/<id>.jpg,
  4. fills in `photo`, `photo_credit` and `photo_source` in the front matter.

Usage:  python3 tools/fetch_photos.py [--force] [cuisine ...]
Then:   node tools/build.js
"""
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = "GoldenMonthRecipes/1.0 (static family recipe site; python-urllib)"
API = "https://en.wikipedia.org/w/api.php"
FORCE = "--force" in sys.argv
ONLY = [a for a in sys.argv[1:] if not a.startswith("--")]  # optional cuisine folders


def get(url, binary=False, tries=5):
    delay = 2
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                data = r.read()
                return data if binary else json.loads(data.decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            if attempt == tries - 1:
                raise
            print(f"    retry in {delay}s ({e})")
            time.sleep(delay)
            delay *= 2


def front_matter(text):
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    fm = {}
    if m:
        for line in m.group(1).splitlines():
            km = re.match(r"^([a-z_]+):\s*(.*)$", line)
            if km:
                fm[km.group(1)] = km.group(2).strip()
    return fm


def set_field(text, key, value):
    pat = re.compile(rf"^{key}:.*$", re.M)
    line = f"{key}: {value}"
    if pat.search(text):
        return pat.sub(lambda _: line, text, count=1)
    # insert before closing ---
    return re.sub(r"^(---\n.*?\n)(---\n)", lambda m: m.group(1) + line + "\n" + m.group(2), text, count=1, flags=re.S)


def lead_image_file(title):
    q = urllib.parse.urlencode({
        "action": "query", "titles": title, "prop": "pageimages",
        "piprop": "name", "redirects": 1, "format": "json",
    })
    d = get(f"{API}?{q}")
    for page in d.get("query", {}).get("pages", {}).values():
        if "pageimage" in page:
            return page["pageimage"]
    return None


def image_info(filename):
    q = urllib.parse.urlencode({
        "action": "query", "titles": f"File:{filename}", "prop": "imageinfo",
        "iiprop": "url|extmetadata", "iiurlwidth": 960, "format": "json",
    })
    d = get(f"{API}?{q}")
    for page in d.get("query", {}).get("pages", {}).values():
        if page.get("imagerepository") != "shared":
            return None  # local (possibly non-free) file on en.wikipedia: skip
        return page["imageinfo"][0]
    return None


def clean(s):
    s = re.sub(r"<[^>]+>", "", s or "")
    s = html.unescape(s).replace(":", " -").strip()
    return re.sub(r"\s+", " ", s)[:120]


def main():
    files = sorted(p for p in (ROOT / "recipes").glob("*/*.md"))
    for path in files:
        if ONLY and path.parent.name not in ONLY:
            continue
        text = path.read_text(encoding="utf-8")
        fm = front_matter(text)
        rid = fm.get("id") or path.stem
        if fm.get("photo") and not FORCE:
            continue
        filename = fm.get("photo_commons_file", "").removeprefix("File:")
        title = fm.get("wikipedia_en", "")
        if not filename and not title:
            print(f"- {rid}: no wikipedia_en, skipped")
            continue
        try:
            if not filename:
                filename = lead_image_file(title)
            if not filename:
                print(f"- {rid}: article '{title}' has no lead image")
                continue
            info = image_info(filename)
            if not info:
                print(f"- {rid}: '{filename}' is not on Commons (maybe non-free), skipped")
                continue
            ext = ".png" if filename.lower().endswith(".png") else ".jpg"
            out = ROOT / "images" / f"{rid}{ext}"
            out.write_bytes(get(info.get("thumburl") or info["url"], binary=True))
            meta = info.get("extmetadata", {})
            artist = clean(meta.get("Artist", {}).get("value")) or "Unknown author"
            lic = clean(meta.get("LicenseShortName", {}).get("value")) or "see source"
            text = set_field(text, "photo", f"images/{out.name}")
            text = set_field(text, "photo_credit", f"{artist}, {lic}, via Wikimedia Commons")
            text = set_field(text, "photo_source", info["descriptionurl"])
            path.write_text(text, encoding="utf-8")
            print(f"+ {rid}: {filename} ({lic})")
        except Exception as e:  # noqa: BLE001
            print(f"! {rid}: failed ({e})")
        time.sleep(1.5)


if __name__ == "__main__":
    main()
