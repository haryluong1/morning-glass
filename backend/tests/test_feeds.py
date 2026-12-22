import asyncio
import json
import time

from backend.app.providers.events import events, one_bouts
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


def test_news_decodes_rss_title_entities():
    raw = b"""<rss version="2.0"><channel>
    <item><title><![CDATA[Gi&aacute; v&agrave;ng &amp; USD - Thanh Ni&ecirc;n]]></title>
    <link>https://example.com/a</link>
    </item></channel></rss>"""
    assert news(raw, "Thanh Niên")[0]["title"] == "Giá vàng & USD"


def test_cached_news_decodes_legacy_titles(tmp_path):
    old = {
        "updated": int(time.time()),
        "data": [
            {
                "title": "Ng&#432;&#7901;i d&ugrave;ng",
                "source": "Thanh Ni&ecirc;n",
                "summary": "",
                "image": "",
                "url": "https://example.com/a",
                "date": 1,
            }
        ],
    }
    (tmp_path / "vn.json").write_text(json.dumps(old))

    async def no_fetch(key):
        raise AssertionError("Fresh cache should be reused")

    result = asyncio.run(FeedService(tmp_path, no_fetch).get_feed("vn"))
    assert result["updated"] == old["updated"]
    assert result["data"][0]["title"] == "Người dùng"
    assert result["data"][0]["source"] == "Thanh Niên"


def test_one_fight_card():
    raw = b"""<div class="event-matchup">
    <div class="title">Flyweight MMA</div><table>
    <tr class="vs"><td><a href="/athletes/an/">An Tuan Ho</a></td>
    <td>VS</td><td><a href="/athletes/naito/">Taiki Naito</a></td></tr>
    </table></div>
    <div class="event-matchup"><div class="title">Unannounced</div></div>"""
    assert one_bouts(raw) == [
        {"left": "An Tuan Ho", "right": "Taiki Naito", "category": "Flyweight MMA"},
    ]


def test_rss_thumbnails():
    raw = b"""<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>
    <item><title>Thumbnail</title><link>https://news.example.org/a</link>
      <media:thumbnail url="https://cdn.example.org/thumb.jpg" />
      <description><![CDATA[<img src="https://cdn.example.org/full.jpg">]]></description>
    </item>
    <item><title>Relative image</title><link>https://news.example.org/b</link>
      <description><![CDATA[<img width="1" src="/pixel.gif"><img src="/b.jpg">]]></description>
    </item>
    <item><title>Media image</title><link>https://news.example.org/c</link>
      <media:content medium="image" url="https://cdn.example.org/c.jpg" />
    </item>
    <item><title>Image enclosure</title><link>https://news.example.org/d</link>
      <enclosure type="image/jpeg" url="https://cdn.example.org/d.jpg" />
    </item>
    <item><title>Thanh Nien crop</title><link>https://thanhnien.vn/demo</link>
      <media:thumbnail url="https://images2.thanhnien.vn/zoom/600_315/demo.jpg" />
    </item>
    <item><title>Audio only</title><link>https://news.example.org/e</link>
      <enclosure type="audio/mpeg" url="https://cdn.example.org/e.mp3" />
      <description><![CDATA[<img src="http://cdn.example.org/unsafe.jpg">]]></description>
    </item>
    </channel></rss>"""
    assert [item["image"] for item in news(raw)] == [
        "https://cdn.example.org/thumb.jpg",
        "https://news.example.org/b.jpg",
        "https://cdn.example.org/c.jpg",
        "https://cdn.example.org/d.jpg",
        "https://images2.thanhnien.vn/zoom/320_168/demo.jpg",
        "",
    ]


def test_stale(tmp_path):
    old = {
        "data": {"current": {"time": "06:00", "us_aqi": 30, "pm2_5": 12}},
        "updated": 1,
    }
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
        return [
            {"title": "ONE", "date": 1800000000, "url": "https://example.org/event"}
        ]

    async def check():
        feeds = FeedService(tmp_path, upstream)
        first, second = await asyncio.gather(
            feeds.get_feed("one"), feeds.get_feed("one")
        )
        assert first == second
        assert 0 <= time.time() - first["updated"] < 10
        assert calls == ["one"]

    asyncio.run(check())


def test_category_fallback(tmp_path):
    import httpx

    from backend.app.providers.feeds import fetch_category
    from backend.app.providers.sources import FALLBACK_URLS, THANH_NIEN_URLS, URLS

    async def check(mode, key):
        calls = []

        def respond(request):
            calls.append(str(request.url))
            if str(request.url) == URLS[key]:
                if mode == "timeout":
                    raise httpx.ReadTimeout("Timeout", request=request)
                if mode == "empty":
                    return httpx.Response(200, text="<html>no RSS</html>")
                if mode not in ("primary", "primary_without_image", "retain_primary"):
                    return httpx.Response(403)
            elif str(request.url) == THANH_NIEN_URLS[key]:
                if mode in ("second", "primary_without_image"):
                    return httpx.Response(
                        200,
                        content=b"""<rss version="2.0"><channel><item>
                    <title>Headline</title><link>https://example.org/second</link>
                    <description><![CDATA[<img src="https://example.org/thumb.jpg">]]></description>
                    </item></channel></rss>""",
                    )
                return httpx.Response(403)
            elif mode == "both_failed":
                return httpx.Response(503)
            image = (
                b"<description><![CDATA[<img src='https://example.org/vn.jpg'>]]></description>"
                if mode == "primary"
                else b""
            )
            return httpx.Response(
                200,
                content=b"""<rss version="2.0"><channel><item>
                <title>Headline</title><link>https://example.org/news</link>"""
                + image
                + b"""
                </item></channel></rss>""",
            )

        async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:

            async def fetch(k):
                return await fetch_category(client, k)

            directory = tmp_path / mode
            directory.mkdir()
            service = FeedService(directory, fetch)
            result = await service.get_feed(key)
            expected = [URLS[key]]
            if mode != "primary":
                expected.append(THANH_NIEN_URLS[key])
            if mode not in (
                "primary",
                "retain_primary",
                "second",
                "primary_without_image",
            ):
                expected.append(FALLBACK_URLS[key])
            assert calls == expected
            if mode == "both_failed":
                assert result == {"stale": True}
            else:
                source = {
                    "primary": "VnExpress",
                    "retain_primary": "VnExpress",
                    "second": "Thanh Niên",
                    "primary_without_image": "Thanh Niên",
                }.get(mode, "Google News")
                assert result["data"][0]["source"] == source
                assert not result.get("stale")

    for mode in (
        "primary",
        "timeout",
        "empty",
        "blocked",
        "both_failed",
        "second",
        "primary_without_image",
        "retain_primary",
    ):
        asyncio.run(check(mode, "vn"))
