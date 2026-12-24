from uuid import uuid4
from fastapi.testclient import TestClient
from authlib.integrations.starlette_client.apps import StarletteOAuth2App
from backend.app.main import create_app
from backend.app.database.sqlite import connect

BASE = "https://glass.test"


def test_guest(tmp_path, monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    with TestClient(create_app(tmp_path, start_scheduler=False)) as c:
        assert c.get("/api/v1/auth/me").json() == {"enabled": False, "user": None}
        assert c.get("/api/v1/sync").status_code == 401
        assert c.get("/api/v1/auth/google").status_code == 503


def test_account(tmp_path, monkeypatch):
    for key, val in dict(
        APP_BASE_URL=BASE,
        SESSION_SECRET="a" * 32,
        GOOGLE_CLIENT_ID="example",
        GOOGLE_CLIENT_SECRET="example",
    ).items():
        monkeypatch.setenv(key, val)
    claims = {"sub": "one", "email": "a@example.com", "email_verified": False}

    async def provider(self, request):
        return {"userinfo": claims}

    with TestClient(create_app(tmp_path, start_scheduler=False), base_url=BASE) as c:

        def login():
            c.get("/api/v1/auth/google/callback?code=test&state=bad")
            return c.get("/api/v1/auth/me").json()["user"]

        assert not login()
        monkeypatch.setattr(StarletteOAuth2App, "authorize_access_token", provider)
        assert not login()
        claims["email_verified"] = True
        uid = login()["id"]
        headers = {"X-Morning-User": uid, "Origin": BASE}

        def patch(op):
            return c.patch(
                "/api/v1/sync",
                headers=headers,
                json={"revision": 0, "operations": [op]},
            )

        op = {
            "id": str(uuid4()),
            "settings": {
                "count": 4,
                "theme": "seasonal",
                "snow": True,
                "snowIntensity": "heavy",
                "snowSize": "large",
            },
            "favorites": {"sigh": True},
            "training": {"2026-12-20": True},
            "saved": [
                dict(
                    url="https://example.org",
                    title="News",
                    image="",
                    source="A",
                    date=1,
                    summary="",
                    topic="vn",
                )
            ],
        }
        headers["Origin"] = "https://other.test"
        assert patch(op).status_code == 403
        headers["Origin"] = BASE
        assert patch({**op, "settings": {"alarm": "06:00"}}).status_code == 422
        assert patch({**op, "settings": {"theme": "unknown"}}).status_code == 422
        assert patch({**op, "settings": {"snowSize": "enormous"}}).status_code == 422
        assert patch(op).json()["revision"] == 1
        assert patch(op).json()["revision"] == 1
        result = patch(
            {
                "id": str(uuid4()),
                "settings": {"name": "An"},
                "removed": ["https://example.org"],
                "training": {"2026-12-20": False},
            }
        ).json()
        assert result["merged"] and result["settings"] == {
            "name": "An",
            "count": 4,
            "theme": "seasonal",
            "snow": True,
            "snowIntensity": "heavy",
            "snowSize": "large",
        }
        result = c.post(
            "/api/v1/sync/import",
            headers=headers,
            json={
                **op,
                "id": str(uuid4()),
                "settings": {"count": 6},
                "favorites": {"new": True},
            },
        ).json()
        assert (
            not result["saved"]
            and not result["training"]
            and result["settings"]["count"] == 4
        )
        assert result["favorites"] == ["new", "sigh"]
        claims["sub"] = "two"
        second = login()["id"]
        assert second != uid and patch(op).status_code == 401
        headers["X-Morning-User"] = second
        assert not c.get("/api/v1/sync", headers=headers).json()["favorites"]
        assert c.post("/api/v1/auth/logout", headers=headers).is_success
        assert c.get("/api/v1/sync", headers=headers).status_code == 401
        assert login()["id"] == second
        with connect(tmp_path / "devices.db") as db:
            db.execute("UPDATE sessions SET expires=0")
        assert not c.get("/api/v1/auth/me").json()["user"]


def test_authorization_redirect(tmp_path, monkeypatch):
    from urllib.parse import parse_qs, urlsplit

    async def metadata(self):
        return {
            "authorization_endpoint": "https://accounts.google.com/o/oauth2/v2/auth"
        }

    monkeypatch.setattr(StarletteOAuth2App, "load_server_metadata", metadata)
    for key, val in dict(
        APP_BASE_URL=BASE,
        SESSION_SECRET="a" * 32,
        GOOGLE_CLIENT_ID="example",
        GOOGLE_CLIENT_SECRET="example",
    ).items():
        monkeypatch.setenv(key, val)
    with TestClient(create_app(tmp_path, start_scheduler=False), base_url=BASE) as c:
        res = c.get("/api/v1/auth/google", follow_redirects=False)
        params = parse_qs(urlsplit(res.headers["location"]).query)
        assert params["redirect_uri"] == [BASE + "/api/v1/auth/google/callback"]
        assert (
            params["state"]
            and params["nonce"]
            and params["code_challenge_method"] == ["S256"]
        )
        assert (
            "httponly" in res.headers["set-cookie"].lower()
            and "secure" in res.headers["set-cookie"].lower()
        )
