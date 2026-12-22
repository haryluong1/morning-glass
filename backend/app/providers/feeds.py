import asyncio
import json
import logging

import httpx

from .events import events
from .news import news
from .sources import FALLBACK_URLS, THANH_NIEN_URLS, URLS

logger = logging.getLogger(__name__)


def parse(raw: bytes, key: str):
    if key in ("one", "ufc"):
        return events(raw, key)
    if key in ("weather", "air"):
        return json.loads(raw)
    return news(raw, "Google News")


async def fetch_category(client: httpx.AsyncClient, key: str) -> list[dict]:
    primary = []
    try:
        response = await client.get(URLS[key], timeout=6)
        response.raise_for_status()
        primary = await asyncio.to_thread(news, response.content)
        if any(item["image"] for item in primary):
            return primary
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("VnExpress %s: %s", key, exc)

    try:
        response = await client.get(THANH_NIEN_URLS[key], timeout=5)
        response.raise_for_status()
        secondary = await asyncio.to_thread(news, response.content, "Thanh Niên")
        if secondary and (not primary or any(item["image"] for item in secondary)):
            return secondary
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("Thanh Niên %s: %s", key, exc)

    if primary:
        return primary

    logger.info("Trying Google News for %s", key)
    response = await client.get(FALLBACK_URLS[key])
    response.raise_for_status()
    return await asyncio.to_thread(news, response.content, "Google News")


async def fetch_feed(key: str):
    async with httpx.AsyncClient(timeout=12, follow_redirects=True) as client:
        if key in FALLBACK_URLS:
            return await fetch_category(client, key)
        response = await client.get(URLS[key])
        response.raise_for_status()
    return await asyncio.to_thread(parse, response.content, key)
