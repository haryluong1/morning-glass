import asyncio
import json
import time

from backend.app.providers.events import events
from backend.app.providers.news import news
from backend.app.services.feeds import FeedService


def test_parsers():
    rss = b"""<rss version="2.0"><channel>
    <item><title>Morning</title><link>https://example.com/a</link></item>
    <item><title>Missing link</title></item></channel></rss>"""
    assert [item["title"] for item in news(rss)] == ["Morning"]
    one = b"""<div><div><a class="title" href="https://www.onefc.com/events/demo/">ONE</a>
    </div><div data-timestamp="1800000000"></div></div>"""
    assert events(one, "one")[0]["date"] == 1800000000
    espn = b"""<title>MMA 2026</title><table><tr><td>Dec 12</td>
    <td><a href="/test">UFC</a></td></tr></table>"""
    assert events(espn, "ufc")[0]["url"] == "https://www.espn.com/test"


def test_stale(tmp_path):
    old = {"data": {"current": {"time": "06:00", "us_aqi": 30, "pm2_5": 12}}, "updated": 1}
    (tmp_path / "air.json").write_text(json.dumps(old))
    feeds = FeedService(tmp_path)
    feeds.retry["air"] = float("inf")
    assert asyncio.run(feeds.get_feed("air")) == {**old, "stale": True}


def test_corrupt_cache_and_failed_upstream(tmp_path):
    (tmp_path / "weather.json").write_text("{")

    async def invalid(key):
        return {"current": {"time": "06:00"}}  # missing hourly series

    feeds = FeedService(tmp_path, invalid)
    assert asyncio.run(feeds.get_feed("weather")) == {"stale": True}


def test_simultaneous_requests_share_cache(tmp_path):
    calls = []

    async def upstream(key):
        calls.append(key)
        await asyncio.sleep(0)
        return [{"title": "ONE", "date": 1800000000, "url": "https://example.org/event"}]

    async def check():
        feeds = FeedService(tmp_path, upstream)
        first, second = await asyncio.gather(feeds.get_feed("one"), feeds.get_feed("one"))
        assert first == second
        assert 0 <= time.time() - first["updated"] < 10
        assert calls == ["one"]

    asyncio.run(check())
