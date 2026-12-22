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


def test_category_fallback(tmp_path):
    import httpx

    from backend.app.providers.feeds import fetch_category
    from backend.app.providers.sources import FALLBACK_URLS, URLS

    async def check(mode, key):
        calls = []

        def respond(request):
            calls.append(str(request.url))
            if str(request.url) == URLS[key]:
                if mode == "timeout":
                    raise httpx.ReadTimeout("Timeout", request=request)
                if mode == "empty":
                    return httpx.Response(200, text="<html>no RSS</html>")
                if mode != "primary":
                    return httpx.Response(403)
            elif mode == "both_failed":
                return httpx.Response(503)
            return httpx.Response(200, content=b"""<rss version="2.0"><channel><item>
                <title>Headline</title><link>https://example.org/news</link>
                </item></channel></rss>""")

        async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
            async def fetch(k):
                return await fetch_category(client, k)

            service = FeedService(tmp_path, fetch)
            result = await service.get_feed(key)
            expected = [URLS[key]]
            if mode != "primary":
                expected.append(FALLBACK_URLS[key])
            assert calls == expected
            if mode == "both_failed":
                assert result == {"stale": True}
            else:
                source = "VnExpress" if mode == "primary" else "Google News"
                assert result["data"][0]["source"] == source
                assert not result.get("stale")

    for mode, key in zip(("primary", "timeout", "empty", "blocked", "both_failed"),
                         ("vn", "tech", "sport", "world", "fun"), strict=True):
        asyncio.run(check(mode, key))
