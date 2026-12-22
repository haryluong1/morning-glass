import re
from datetime import datetime
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from ..core.config import VN
from .sources import ESPN


def one_events(page: BeautifulSoup):
    for link in page.select('a.title[href*="/events/"]'):
        stamp = link.parent.parent.select_one("[data-timestamp]")
        if stamp and stamp["data-timestamp"].isdigit():
            yield {
                "title": link.get_text(strip=True),
                "date": int(stamp["data-timestamp"]),
                "url": link["href"],
            }


def ufc_events(page: BeautifulSoup):
    year = re.search(r"20\d\d", page.title.text if page.title else "")
    if not year:
        return
    for row in page.select("tr"):
        cells = row.select("td")
        if len(cells) < 2 or "UFC" not in cells[1].text or not cells[1].a:
            continue
        try:
            label = cells[0].get_text(strip=True) + " " + year[0]
            day = datetime.strptime(label, "%b %d %Y")
        except ValueError:
            continue
        yield {
            "title": cells[1].text.strip(),
            "date": int(day.replace(tzinfo=VN).timestamp()),
            "url": urljoin(ESPN, cells[1].a["href"]),
        }


def one_bouts(raw: bytes) -> list[dict]:
    page = BeautifulSoup(raw, "html.parser", from_encoding="utf-8")
    bouts = []
    for card in page.select(".event-matchup"):
        names = [
            link.get_text(" ", strip=True)
            for link in card.select('.vs a[href*="/athletes/"]')
        ]
        if len(names) != 2 or not all(names):
            continue
        category = card.select_one(".title")
        bouts.append(
            {
                "left": names[0],
                "right": names[1],
                "category": category.get_text(" ", strip=True) if category else "",
            }
        )
    return bouts


def events(raw: bytes, key: str) -> list[dict]:
    page = BeautifulSoup(raw, "html.parser", from_encoding="utf-8")
    rows = one_events(page) if key == "one" else ufc_events(page)
    return [item for item in rows if item["url"].startswith("https://")]
