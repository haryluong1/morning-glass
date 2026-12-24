import asyncio
import json
from datetime import datetime, timedelta

from fastapi.testclient import TestClient

from backend.app.core.config import VN
from backend.app.database.sqlite import connect, migrate
from backend.app.main import create_app
from backend.app.repositories.devices import DeviceRepository

DEVICE = {
    "alarm": "06:00",
    "keys": {"auth": "x", "p256dh": "x"},
    "endpoint": "https://fcm.googleapis.com/test",
}
MORNING = datetime(2026, 12, 22, 6, tzinfo=VN)


def test_health_after_startup(tmp_path):
    app = create_app(tmp_path, start_scheduler=False)
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}
        assert (tmp_path / "devices.db").exists()
        assert (tmp_path / "push.pem").exists()


def test_migrate_legacy_database(tmp_path):
    path = tmp_path / "devices.db"
    with connect(path) as db:
        db.execute("CREATE TABLE devices(endpoint TEXT PRIMARY KEY, info TEXT, alarm TEXT, sent TEXT DEFAULT '')")
        db.execute("INSERT INTO devices VALUES (?, ?, ?, ?)", ("old", "{}", "06:00", "2026-12-21"))
    migrate(path)
    migrate(path)
    with connect(path) as db:
        assert db.execute("PRAGMA user_version").fetchone() == (3,)
        assert db.execute("SELECT * FROM devices").fetchone() == ("old", "{}", "06:00", "2026-12-21")
    devices = DeviceRepository(path)
    assert devices.due(MORNING)[0].endpoint == "old"
    devices.mark_sent("old", "2026-12-22")
    devices.save("old", "{}", "07:00")
    assert not devices.due(MORNING + timedelta(hours=1))


def test_schedule(tmp_path, monkeypatch):
    app = create_app(tmp_path, start_scheduler=False)
    notifications = app.state.notifications
    messages = []

    async def fixture(key):
        if key == "weather":
            return {"data": {"current": {"time": "2026-12-22T06:00", "temperature_2m": 20}}}
        return {"data": [{"title": "Tin sáng"}]}

    monkeypatch.setattr(notifications.feeds, "get_feed", fixture)
    monkeypatch.setattr(notifications.push, "deliver", lambda info, body: messages.append(body))
    with TestClient(app) as client:
        public = client.get("/api/key").json()
        assert len(public) == 87 and client.get("/api/v1/key").json() == public
        bad_time = {**DEVICE, "alarm": "27:00"}
        assert client.post("/api/device", json=bad_time).status_code == 422
        invalid = {**DEVICE, "endpoint": "https://example.com/test"}
        assert client.post("/api/v1/device", json=invalid).status_code == 400
        assert client.post("/api/device", json=DEVICE).is_success
        asyncio.run(notifications.tick(MORNING - timedelta(minutes=1)))
        assert not messages
        asyncio.run(notifications.tick(MORNING))
        asyncio.run(notifications.tick(MORNING))
        assert len(messages) == 1 and "20°C" in messages[0] and "Tin sáng" in messages[0]
        assert client.request("DELETE", "/api/v1/device", json=DEVICE).is_success
        asyncio.run(notifications.tick(MORNING + timedelta(days=1)))
        assert len(messages) == 1


def test_both_api_prefixes(tmp_path):
    app = create_app(tmp_path, start_scheduler=False)
    article = {"title": "Demo", "date": 0, "url": "https://example.org/",
               "image": "", "source": "Sample", "summary": "Test"}
    old = {"data": [article], "updated": 1}
    (tmp_path / "vn.json").write_text(json.dumps(old))

    async def unavailable(key):
        return []

    app.state.notifications.feeds.fetch = unavailable
    with TestClient(app) as client:
        for prefix in ("/api", "/api/v1"):
            assert client.get(prefix + "/feed/vn").json() == {**old, "stale": True}
            assert client.get(prefix + "/feed/air").json() == {"stale": True}
            assert client.get(prefix + "/feed/nope").status_code == 404
