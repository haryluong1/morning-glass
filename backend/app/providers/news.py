import calendar

import feedparser
from bs4 import BeautifulSoup


def news(raw: bytes, default_source: str = "VnExpress") -> list[dict]:
    articles = []
    for item in feedparser.parse(raw).entries[:25]:
        if not item.get("link", "").startswith("https://") or not item.get("title"):
            continue
        body = BeautifulSoup(item.get("summary", ""), "html.parser")
        image = body.find("img")
        src = image.get("src", "") if image else ""
        source = item.get("source", {}).get("title") or default_source
        published = item.get("published_parsed")
        articles.append({
            "title": item.title.removesuffix(" - " + source),
            "url": item.link,
            "source": source,
            "summary": "" if item.get("source") else body.get_text(" ", strip=True)[:340],
            "image": src if src.startswith("https://") else "",
            "date": calendar.timegm(published) if published else 0,
        })
    return sorted(articles, key=lambda article: -article["date"])
