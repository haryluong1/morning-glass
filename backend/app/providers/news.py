import calendar
from html import unescape
from urllib.parse import urljoin, urlsplit

import feedparser
from bs4 import BeautifulSoup


def image_url(value: str, article_url: str) -> str:
    if not value or not value.strip():
        return ""
    try:
        url = urljoin(article_url, value.strip())
        parsed = urlsplit(url)
    except ValueError:
        return ""
    if parsed.scheme != "https" or not parsed.hostname:
        return ""
    if parsed.hostname == "images2.thanhnien.vn" and parsed.path.startswith(
        "/zoom/600_315/"
    ):
        # This CDN exposes the same crop in multiple sizes.
        return parsed._replace(
            path=parsed.path.replace("/zoom/600_315/", "/zoom/320_168/", 1)
        ).geturl()
    return url


def thumbnail(item, body: BeautifulSoup) -> str:
    article_url = item.link
    for media in item.get("media_thumbnail", ()):
        if src := image_url(media.get("url", ""), article_url):
            return src

    for image in body.find_all("img"):
        if image.get("width") == "1" or image.get("height") == "1":
            continue
        if src := image_url(image.get("src", ""), article_url):
            return src

    for media in (*item.get("media_content", ()), *item.get("enclosures", ())):
        if media.get("medium") == "image" or media.get("type", "").startswith("image/"):
            if src := image_url(media.get("url") or media.get("href", ""), article_url):
                return src
    return ""


def news(raw: bytes, default_source: str = "VnExpress") -> list[dict]:
    articles = []
    for item in feedparser.parse(raw).entries[:25]:
        if not item.get("link", "").startswith("https://") or not item.get("title"):
            continue
        body = BeautifulSoup(item.get("summary", ""), "html.parser")
        source = unescape(item.get("source", {}).get("title") or default_source)
        published = item.get("published_parsed")
        articles.append(
            {
                "title": unescape(item.title).removesuffix(" - " + source),
                "url": item.link,
                "source": source,
                "summary": ""
                if item.get("source")
                else body.get_text(" ", strip=True)[:340],
                "image": thumbnail(item, body),
                "date": calendar.timegm(published) if published else 0,
            }
        )
    return sorted(articles, key=lambda article: -article["date"])
