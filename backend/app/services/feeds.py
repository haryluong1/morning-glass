import asyncio
import json
import logging
import time
from pathlib import Path

from ..core.config import CACHE_SECONDS, RETRY_SECONDS
from ..providers.feeds import fetch_feed
from ..providers.sources import URLS
from ..schemas.feeds import validate_payload

logger = logging.getLogger(__name__)


class FeedService:
    def __init__(self, directory: Path, fetch=fetch_feed):
        self.directory = directory
        self.fetch = fetch
        self.locks = {key: asyncio.Lock() for key in URLS}
        self.retry = {}

    def _cached(self, path: Path, key: str) -> dict:
        try:
            cached = json.loads(path.read_text(encoding="utf-8"))
            data = validate_payload(key, cached["data"])
            return {"data": data, "updated": int(cached["updated"])}
        except FileNotFoundError:
            return {}
        except (OSError, ValueError, KeyError, TypeError):
            logger.warning("Ignoring invalid cache for %s", key)
            return {}

    async def get_feed(self, key: str) -> dict:
        async with self.locks[key]:
            path = self.directory / f"{key}.json"
            now = time.time()
            cached = self._cached(path, key)
            if now - cached.get("updated", 0) < CACHE_SECONDS:
                return cached
            if now >= self.retry.get(key, 0):
                self.retry[key] = now + RETRY_SECONDS
                try:
                    payload = await self.fetch(key)
                    if payload:
                        payload = validate_payload(key, payload)
                        result = {"data": payload, "updated": int(now)}
                        tmp = path.with_suffix(".tmp")
                        tmp.write_text(
                            json.dumps(result, ensure_ascii=False), encoding="utf-8"
                        )
                        tmp.replace(path)
                        return result
                except Exception as exc:
                    logger.warning("Failed to refresh %s (%s)", key, type(exc).__name__)
            return {**cached, "stale": True}
