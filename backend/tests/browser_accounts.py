"""Run two Chrome profiles against a private, disposable SQLite database."""

import os
import secrets
import socket
import subprocess
import tempfile
import threading
import time
from pathlib import Path
from unittest.mock import patch

import uvicorn

from backend.app.main import create_app
from backend.app.repositories.accounts import Accounts
from backend.app.services.feeds import FeedService


async def sample_feed(self, key):
    if key != "vn":
        return {"stale": True}
    return {
        "updated": int(time.time()),
        "data": [
            dict(
                title="Bản tin",
                url="https://example.org/news",
                source="Test",
                summary="",
                date=1,
                image="",
            )
        ],
    }


def run():
    with tempfile.TemporaryDirectory() as temp, socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        base = f"http://127.0.0.1:{sock.getsockname()[1]}"
        os.environ.update(
            APP_BASE_URL=base,
            GOOGLE_CLIENT_ID="test",
            GOOGLE_CLIENT_SECRET="test",
            SESSION_SECRET=secrets.token_hex(32),
        )
        app = create_app(Path(temp), start_scheduler=False)
        server = uvicorn.Server(uvicorn.Config(app, access_log=False))
        thread = threading.Thread(
            target=server.run, kwargs={"sockets": [sock]}, daemon=True
        )
        thread.start()
        try:
            for _ in range(100):
                if server.started:
                    break
                time.sleep(0.05)
            assert server.started
            repo = Accounts(Path(temp) / "devices.db")
            sessions = [
                repo.login({"sub": "demo", "email": "test@example.org"})
                for _ in range(2)
            ]
            subprocess.run(
                ["node", "frontend/tests/account.mjs"],
                env={
                    **os.environ,
                    "MORNING_TEST_URL": base,
                    "TEST_SESSIONS": ",".join(sessions),
                },
                check=True,
                timeout=60,
            )
        finally:
            server.should_exit = True
            thread.join(5)


if __name__ == "__main__":
    with patch.object(FeedService, "get_feed", sample_feed):
        run()
