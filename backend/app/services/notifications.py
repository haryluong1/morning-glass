import asyncio
import logging
from datetime import datetime
from urllib.parse import urlparse

from pywebpush import WebPushException

from ..models.device import ScheduledDevice
from ..providers.webpush import PushProvider
from ..repositories.devices import DeviceRepository
from ..schemas.device import Device
from .feeds import FeedService

logger = logging.getLogger(__name__)
PUSH_HOSTS = {"fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"}


def message_body(day: str, weather: dict, news: dict) -> str:
    current = weather.get("data", {}).get("current", {})
    body = "Mở bản tin hôm nay."
    if current.get("time", "").startswith(day):
        body = f"Hà Nội {current['temperature_2m']}°C. " + body
    if news.get("data") and not news.get("stale"):
        body += " " + news["data"][0]["title"]
    return body


class Notifications:
    def __init__(self, devices: DeviceRepository, feeds: FeedService, push: PushProvider):
        self.devices = devices
        self.feeds = feeds
        self.push = push

    def subscribe(self, device: Device) -> None:
        url = urlparse(device.endpoint)
        if (
            url.scheme != "https"
            or url.netloc not in PUSH_HOSTS
            or not url.path.startswith("/")
            or any(c.isspace() for c in device.endpoint)
        ):
            raise ValueError("Unsupported push endpoint")
        info = device.model_dump_json(exclude={"alarm"})
        self.devices.save(device.endpoint, info, device.alarm)

    def unsubscribe(self, endpoint: str) -> None:
        self.devices.remove(endpoint)

    async def tick(self, now: datetime) -> None:
        due = self.devices.due(now)
        if not due:
            return
        day = now.date().isoformat()
        weather, news = await asyncio.gather(
            self.feeds.get_feed("weather"), self.feeds.get_feed("vn")
        )
        body = message_body(day, weather, news)
        await asyncio.gather(*(self._send(device, day, body) for device in due))

    async def _send(self, device: ScheduledDevice, day: str, body: str) -> None:
        try:
            await asyncio.to_thread(self.push.deliver, device.info, body)
        except WebPushException as exc:
            if exc.response is not None and exc.response.status_code in (404, 410):
                self.unsubscribe(device.endpoint)
            else:
                logger.warning("Push failed")
        except Exception:
            logger.warning("Invalid subscription or network failure")
        else:
            self.devices.mark_sent(device.endpoint, day)
