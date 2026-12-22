import asyncio
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .api.v1.account import install_accounts
from .repositories.accounts import Accounts
from .api.v1.routes import create_router
from .core.config import DATA, DIST
from .database.sqlite import migrate
from .providers.webpush import PushProvider
from .repositories.devices import DeviceRepository
from .scheduler.worker import worker
from .services.feeds import FeedService
from .services.notifications import Notifications


def create_app(data_dir: Path = DATA, *, start_scheduler: bool = True) -> FastAPI:
    devices = DeviceRepository(data_dir / "devices.db")
    push = PushProvider(data_dir / "push.pem")
    feeds = FeedService(data_dir)
    notifications = Notifications(devices, feeds, push)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        data_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
        migrate(devices.path)
        push.initialize()
        task = asyncio.create_task(worker(notifications)) if start_scheduler else None
        try:
            yield
        finally:
            if task:
                task.cancel()
                await asyncio.gather(task, return_exceptions=True)

    app = FastAPI(title="Morning Glass", version="1.0.0", lifespan=lifespan)

    @app.get("/health", tags=["Operations"])
    async def health() -> dict[str, str]:
        # Respond after startup, without contacting external news providers.
        return {"status": "ok"}

    install_accounts(app, Accounts(devices.path))
    app.state.notifications = notifications
    router = create_router(feeds, notifications)
    app.include_router(router, prefix="/api/v1")
    # Keep the original API usable by installed PWAs.
    app.include_router(router, prefix="/api", include_in_schema=False)
    if (DIST / "index.html").exists():
        app.mount("/", StaticFiles(directory=DIST, html=True))
    return app


app = create_app()
