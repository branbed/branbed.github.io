#!/usr/bin/env python3
"""Regenerate derived preview metadata from BranBed's publicly published note pages.

Run after editing publication.csv or when refreshing automatic translations.
No article body, login, private API, external translation, or copied article is used.
On retrieval failures, retain last known metadata and exit 2. Other errors fail the run.
"""
from __future__ import annotations
import argparse
import csv
import json
import re
import time
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / "publication.csv"
CACHE = ROOT / "journal/previews.json"
NOTE_PATH = re.compile(r"/branbed/n/n[0-9a-f]+\Z")
UA = "BranBedPreview/1.0 (public note metadata)"


class OpenGraph(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.lang = ""
        self.meta: dict[str, str] = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html":
            self.lang = (attrs.get("lang") or "").lower()
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name")
            if key and attrs.get("content"):
                self.meta[key] = attrs["content"]

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)


def source_url(url: str) -> str:
    u = urlparse(url)
    if u.scheme != "https" or u.netloc != "note.com" or not NOTE_PATH.fullmatch(u.path) or u.query or u.fragment:
        raise ValueError(f"Not a canonical public BranBed note URL: {url}")
    return url


def image_url(value: str | None):
    if not value:
        return None
    u = urlparse(value)
    return value if u.scheme == "https" and u.netloc == "assets.st-note.com" else None


def excerpt(value: str, lang: str) -> str:
    text = " ".join(value.split())
    if not text or re.fullmatch(r"[A-Z][0-9]+", text):
        return ""
    if lang == "en":
        text = re.sub(r"([.!?])(?=[A-Z])", r"\1 ", text)
    limit = 170 if lang == "en" else 100
    if len(text) <= limit:
        return text
    cut = text[:limit]
    ends = list(re.finditer(r"[.!?](?=\s|$)" if lang == "en" else r"[。！？]", cut))
    if ends and ends[-1].end() >= limit * .55:
        return cut[:ends[-1].end()]
    if lang == "en" and " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip() + "…"


def metadata(html: str) -> tuple[str, dict]:
    parser = OpenGraph()
    parser.feed(html)
    title = parser.meta.get("og:title", "").strip()
    if not title or not parser.lang.startswith(("ja", "en")):
        raise ValueError("Missing article Open Graph metadata or language")
    title = re.sub(r"\s*[｜|]\s*BranBed\s*$", "", title)
    if not title:
        raise ValueError("Missing title")
    lang = "en" if parser.lang.startswith("en") else "ja"
    result = {
        "title": title,
        "excerpt": excerpt(parser.meta.get("og:description", ""), lang),
        "image": image_url(parser.meta.get("og:image")),
    }
    return lang, result


def fetch(url: str) -> tuple[str, dict]:
    request = Request(url, headers={"User-Agent": UA, "Accept": "text/html"})
    with urlopen(request, timeout=20) as response:
        final = urlparse(response.geturl())
        expected = urlparse(url)
        if final.scheme != "https" or final.netloc != "note.com" or final.path != expected.path:
            raise ValueError("Unexpected response URL")
        if response.status != 200:
            raise ValueError(f"HTTP {response.status}")
        # A cap prevents accidentally caching unrelated large responses.
        html_bytes = response.read(8_000_001)
        if len(html_bytes) > 8_000_000:
            raise ValueError("Response too large")
        html = html_bytes.decode(response.headers.get_content_charset() or "utf-8")
    return metadata(html)


def load_rows():
    with CSV.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames != ["Date", "Title", "URL"]:
            raise ValueError("Unexpected publication.csv schema")
        rows = list(reader)
    seen = set()
    for row in rows:
        if None in row or any(v is None for v in row.values()):
            raise ValueError("Invalid publication row")
        if not row["Title"].strip():
            raise ValueError("Missing index title")
        if date.fromisoformat(row["Date"]).isoformat() != row["Date"]:
            raise ValueError("Expected YYYY-MM-DD date")
        url = source_url(row["URL"])
        if url in seen:
            raise ValueError(f"Duplicate article URL: {url}")
        seen.add(url)
    return rows


def load_cache():
    if not CACHE.exists():
        return {}
    data = json.loads(CACHE.read_text(encoding="utf-8"))
    if data.get("version") != 2 or data.get("source") != "note" or not isinstance(data.get("articles"), dict):
        raise ValueError("Unexpected previews.json format")
    return data["articles"]


def check(rows, cached):
    if set(cached) != {r["URL"] for r in rows}:
        raise ValueError("Cache URLs do not match publication.csv")
    for row in rows:
        item = cached.get(row["URL"])
        if not item or item.get("url") != row["URL"] or not item.get("ja", {}).get("title"):
            raise ValueError(f"Missing Japanese preview for {row['URL']}")
        mode = item.get("english")
        if mode not in {"available", "unavailable", "unverified"}:
            raise ValueError(f"Invalid translation status for {row['URL']}")
        if mode == "available" and not (item.get("en") or {}).get("title"):
            raise ValueError(f"Missing English title for {row['URL']}")
        for lang in ("ja", "en"):
            view = item.get(lang)
            if view and view.get("image") and not image_url(view["image"]):
                raise ValueError(f"Invalid image URL for {row['URL']}")
    print(f"Checked {len(rows)} entries; {sum(cached[r['URL']]['english']=='available' for r in rows)} English previews.")


def refresh(rows, previous):
    result = {}
    problems = 0
    # Only the curated list is fetched; leave unavailable translations unmodified until
    # there is a positive response and keep older translations on temporary failures.
    for row in rows:
        key = url = row["URL"]
        old = previous.get(key, {})
        old = old if old.get("url") == url else {}
        item = {
            "url": url,
            "ja": old.get("ja") or {"title": row["Title"], "excerpt": "", "image": None},
            "en": old.get("en"),
            "english": old.get("english", "unverified"),
        }
        jp_verified = False
        try:
            lang, jp = fetch(url)
            if lang != "ja":
                raise ValueError("Original page is not Japanese")
            item["ja"] = jp
            jp_verified = True
        except (HTTPError, URLError, TimeoutError, ValueError, UnicodeError, OSError) as error:
            print(f"{key} JP: retained previous preview ({error})")
            problems += 1
        time.sleep(.5)
        try:
            lang, en = fetch(url + "?hl=en")
            if lang == "en":
                # Reject a page that merely localized its UI while keeping Japanese
                # article metadata unchanged (the known source titles are Japanese).
                if en["title"] == item["ja"]["title"] and en["excerpt"] == item["ja"]["excerpt"]:
                    raise ValueError("English metadata is indistinguishable from the original")
                item["en"], item["english"] = en, "available"
            elif lang == "ja" and jp_verified:
                # Actual public page returned the original language.
                if en["title"] != item["ja"]["title"]:
                    raise ValueError("English request returned a different Japanese article")
                item["en"], item["english"] = None, "unavailable"
            else:
                raise ValueError("Translation status could not be verified")
        except (HTTPError, URLError, TimeoutError, ValueError, UnicodeError, OSError) as error:
            print(f"{key} EN: retained previous status ({error})")
            problems += 1
        result[key] = item
        time.sleep(.5)
    check(rows, result)
    tmp = CACHE.with_suffix(".json.tmp")
    tmp.write_text(json.dumps({"version": 2, "source": "note", "articles": result}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(CACHE)
    return problems


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true", help="Validate existing cache without network")
    args = cli.parse_args()
    rows, cached = load_rows(), load_cache()
    if args.check:
        check(rows, cached)
    else:
        raise SystemExit(2 if refresh(rows, cached) else 0)
