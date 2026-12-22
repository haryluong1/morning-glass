from fastapi import APIRouter, HTTPException

from ...providers.sources import URLS
from ...schemas.device import Device
from ...schemas.feeds import FeedResponse
from ...services.feeds import FeedService
from ...services.notifications import Notifications


def create_router(feeds: FeedService, notifications: Notifications) -> APIRouter:
    router = APIRouter()

    @router.get(
        "/feed/{key}", tags=["Feeds"], response_model=FeedResponse,
        response_model_exclude_none=True, responses={404: {"description": "Unknown feed"}},
    )
    async def feed(key: str):
        if key not in URLS:
            raise HTTPException(404)
        return await feeds.get_feed(key)

    @router.get("/key", tags=["Push"])
    def public_key() -> str:
        return notifications.push.public_key()

    @router.post("/device", tags=["Push"], responses={400: {"description": "Unsupported endpoint"}})
    def save(device: Device) -> bool:
        try:
            notifications.subscribe(device)
        except ValueError as exc:
            raise HTTPException(400, "Địa chỉ thông báo chưa được hỗ trợ") from exc
        return True

    @router.delete("/device", tags=["Push"])
    def remove(device: Device) -> bool:
        notifications.unsubscribe(device.endpoint)
        return True

    return router
