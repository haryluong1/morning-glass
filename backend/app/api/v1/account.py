import os
from urllib.parse import urlsplit

from authlib.integrations.starlette_client import OAuth
from authlib.integrations.base_client import OAuthError
from fastapi import APIRouter, FastAPI, HTTPException, Request, Response
from httpx import HTTPError
from joserfc.errors import JoseError
from starlette.middleware.sessions import SessionMiddleware
from starlette.responses import RedirectResponse

from ...repositories.accounts import Accounts, SESSION_TTL
from ...schemas.account import Changes, Operation

COOKIE = "mg_session"


def install_accounts(app: FastAPI, accounts: Accounts):
    base = os.getenv("APP_BASE_URL", "").rstrip("/")
    secret = os.getenv("SESSION_SECRET", "")
    client = os.getenv("GOOGLE_CLIENT_ID")
    password = os.getenv("GOOGLE_CLIENT_SECRET")
    origin = urlsplit(base)
    secure = origin.scheme == "https"
    enabled = bool(
        client
        and password
        and len(secret) >= 32
        and origin.hostname
        and (
            secure
            or (
                origin.scheme == "http"
                and origin.hostname in {"localhost", "127.0.0.1"}
            )
        )
        and not (origin.path or origin.query or origin.fragment)
    )
    router = APIRouter(prefix="/api/v1", tags=["Account"])
    if enabled:
        app.add_middleware(
            SessionMiddleware,
            secret_key=secret,
            session_cookie="mg_oauth",
            max_age=600,
            https_only=secure,
            same_site="lax",
            path="/api/v1/auth",
        )
        google = OAuth().register(
            "google",
            client_id=client,
            client_secret=password,
            server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
            client_kwargs={
                "scope": "openid email profile",
                "code_challenge_method": "S256",
            },
        )

    def token(request):
        return request.cookies.get(COOKIE, "")

    def require_user(request):
        user = accounts.current(token(request)) if enabled else None
        if not user or request.headers.get("X-Morning-User") != user["id"]:
            raise HTTPException(401)
        if request.method != "GET" and request.headers.get("origin") != base:
            raise HTTPException(403)
        return user["id"]

    @router.get("/auth/me")
    def me(request: Request, response: Response):
        response.headers["Cache-Control"] = "no-store"
        return dict(
            enabled=enabled, user=accounts.current(token(request)) if enabled else None
        )

    @router.get("/auth/google")
    async def login(request: Request):
        if not enabled:
            raise HTTPException(503, "Google login is disabled")
        try:
            return await google.authorize_redirect(
                request, base + "/api/v1/auth/google/callback"
            )
        except (HTTPError, OAuthError):
            return RedirectResponse("/?login=error")

    @router.get("/auth/google/callback")
    async def callback(request: Request):
        if not enabled:
            raise HTTPException(503)
        try:
            # Authlib validates the state, ID token signature, audience, issuer and nonce.
            result = await google.authorize_access_token(request)
            claims = result.get("userinfo") or {}
            if (
                not claims.get("sub")
                or not claims.get("email")
                or claims.get("email_verified") is not True
            ):
                return RedirectResponse("/?login=error")
        except (HTTPError, OAuthError, JoseError, ValueError):
            return RedirectResponse("/?login=error")
        session = accounts.login(claims, token(request))
        response = RedirectResponse(
            "/", status_code=303, headers={"Cache-Control": "no-store"}
        )
        response.set_cookie(
            COOKIE,
            session,
            max_age=SESSION_TTL,
            httponly=True,
            secure=secure,
            samesite="lax",
        )
        return response

    @router.post("/auth/logout")
    def logout(request: Request, response: Response):
        require_user(request)
        accounts.logout(token(request))
        response.delete_cookie(COOKIE, secure=secure, httponly=True)

    @router.get("/sync")
    def snapshot(request: Request, response: Response):
        response.headers["Cache-Control"] = "no-store"
        return accounts.sync(require_user(request))

    @router.patch("/sync")
    def update(request: Request, changes: Changes):
        return accounts.sync(
            require_user(request), tuple(changes.operations), base=changes.revision
        )

    @router.post("/sync/import")
    def import_guest(request: Request, operation: Operation):
        return accounts.sync(require_user(request), (operation,), importing=True)

    app.include_router(router)
