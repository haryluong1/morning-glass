import asyncio
import logging
from datetime import datetime

from ..core.config import POLL_SECONDS, VN
from ..services.notifications import Notifications


async def worker(notifications: Notifications) -> None:
    while True:
        try:
            await notifications.tick(datetime.now(VN))
        except Exception:
            logging.exception("Scheduler failed")
        await asyncio.sleep(POLL_SECONDS)
