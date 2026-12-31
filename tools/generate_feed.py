"""Generate blog/feed.xml from blog/posts/registry.json.

Reads the registry, takes the 20 most recent entries by date (registry
order breaks ties), and writes a deterministic RSS 2.0 feed.
Only stdlib; same registry in, same feed out.
"""

import json
import xml.sax.saxutils as saxutils
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGISTRY = ROOT / "blog" / "posts" / "registry.json"
FEED = ROOT / "blog" / "feed.xml"

CHANNEL_TITLE = "York Develops \u2014 Blog"
CHANNEL_LINK = "https://yorkdevelops.com/blog/"
CHANNEL_DESCRIPTION = (
    "Six lanes: Conquered, The Day, Loose Ends, Off Script, Night Shift, and Just Asking. "
    "No jargon. No hype. Just the stuff that worked."
)
ITEM_LIMIT = 20


def esc(text):
    return saxutils.escape(str(text or ""))


def pub_date(iso_date):
    dt = datetime.strptime(iso_date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    return format_datetime(dt)


def main():
    entries = json.loads(REGISTRY.read_text(encoding="utf-8"))
    ordered = sorted(
        range(len(entries)),
        key=lambda i: (entries[i].get("date", ""), -i),
        reverse=True,
    )
    latest = [entries[i] for i in ordered[:ITEM_LIMIT]]

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0">',
        "  <channel>",
        f"    <title>{esc(CHANNEL_TITLE)}</title>",
        f"    <link>{esc(CHANNEL_LINK)}</link>",
        f"    <description>{esc(CHANNEL_DESCRIPTION)}</description>",
    ]
    for entry in latest:
        slug = entry.get("slug", "")
        url = f"https://yorkdevelops.com/blog/post.html?slug={slug}"
        lines += [
            "    <item>",
            f"      <title>{esc(entry.get('title', ''))}</title>",
            f"      <link>{esc(url)}</link>",
            f"      <guid>{esc(url)}</guid>",
            f"      <pubDate>{esc(pub_date(entry.get('date', '1970-01-01')))}</pubDate>",
            f"      <description>{esc(entry.get('description', ''))}</description>",
            f"      <category>{esc(entry.get('lane', 'conquered'))}</category>",
            "    </item>",
        ]
    lines += [
        "  </channel>",
        "</rss>",
        "",
    ]
    FEED.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {FEED} with {len(latest)} items.")


if __name__ == "__main__":
    main()
