from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.main import app

SUPERUSER_EMAIL = settings.first_superuser_email
SUPERUSER_PASSWORD = settings.first_superuser_password


def _client() -> AsyncClient:
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


async def test_login_success() -> None:
    async with _client() as client:
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": SUPERUSER_EMAIL, "password": SUPERUSER_PASSWORD},
        )
    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["user"]["email"] == SUPERUSER_EMAIL
    assert body["user"]["role"] == "super_admin"


async def test_login_wrong_password() -> None:
    async with _client() as client:
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": SUPERUSER_EMAIL, "password": "wrong-password"},
        )
    assert response.status_code == 401


async def test_me_with_token() -> None:
    async with _client() as client:
        login = await client.post(
            "/api/v1/auth/login",
            json={"email": SUPERUSER_EMAIL, "password": SUPERUSER_PASSWORD},
        )
        token = login.json()["access_token"]
        response = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["email"] == SUPERUSER_EMAIL


async def test_me_without_token() -> None:
    async with _client() as client:
        response = await client.get("/api/v1/auth/me")
    assert response.status_code == 401


async def test_refresh_rotates_tokens() -> None:
    async with _client() as client:
        login = await client.post(
            "/api/v1/auth/login",
            json={"email": SUPERUSER_EMAIL, "password": SUPERUSER_PASSWORD},
        )
        refresh_token = login.json()["refresh_token"]
        first_access = login.json()["access_token"]

        refreshed = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert refreshed.status_code == 200
    body = refreshed.json()
    assert body["access_token"] != first_access
    assert body["refresh_token"] != refresh_token


async def test_logout_revokes_refresh() -> None:
    async with _client() as client:
        login = await client.post(
            "/api/v1/auth/login",
            json={"email": SUPERUSER_EMAIL, "password": SUPERUSER_PASSWORD},
        )
        refresh_token = login.json()["refresh_token"]

        await client.post("/api/v1/auth/logout", json={"refresh_token": refresh_token})

        reused = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert reused.status_code == 401
