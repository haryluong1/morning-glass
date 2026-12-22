import asyncio
import json

import httpx

from .events import events
from .news import news
from .sources import URLS


def parse(raw: bytes, key: str):
    if key in ("one", "ufc"):
        return events(raw, key)
    if key in ("weather", "air"):
        return json.loads(raw)
    return news(raw)


async def fetch_feed(key: str):
    async with httpx.AsyncClient(timeout=12, follow_redirects=True) as client:
        response = await client.get(URLS[key])
        response.raise_for_status()
    return await asyncio.to_thread(parse, response.content, key)
