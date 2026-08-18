import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.main import app
from app.models import User
from app.utils.enums import UserRole

SUPERUSER_EMAIL = settings.first_superuser_email
SUPERUSER_PASSWORD = settings.first_superuser_password

ADMIN_EMAIL = "adm.admin@studioerp.dev"
ADMIN_PASSWORD = "adm-admin-pass-123"
LEAD_EMAIL = "adm.lead@studioerp.dev"
LEAD_PASSWORD = "adm-lead-pass-123"
TARGET_EMAIL = "adm.target@studioerp.dev"
TARGET_PASSWORD = "adm-target-pass-123"


def _client() -> AsyncClient:
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


async def _login(client: AsyncClient, email: str, password: str) -> str:
    response = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    return response.json()["access_token"]


async def _create_user(email: str, password: str, name: str, role: UserRole) -> User:
    async with AsyncSessionLocal() as db:
        user = User(
            email=email,
            name=name,
            role=role,
            password_hash=hash_password(password),
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        return user


@pytest.fixture(scope="session")
async def adm_admin():
    return await _create_user(ADMIN_EMAIL, ADMIN_PASSWORD, "Admin", UserRole.ADMIN)


async def test_lead_can_list_users(adm_admin: User) -> None:
    async with _client() as client:
        await _create_user(LEAD_EMAIL, LEAD_PASSWORD, "Lead", UserRole.PROJECT_LEAD)
        token = await _login(client, LEAD_EMAIL, LEAD_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.get("/api/v1/users?active_only=true", headers=headers)
        assert response.status_code == 200, response.text
        assert any(u["email"] == ADMIN_EMAIL for u in response.json())


async def test_super_admin_can_create_and_update_user(adm_admin: User) -> None:
    async with _client() as client:
        token = await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.post(
            "/api/v1/users",
            headers=headers,
            json={
                "name": "New Hire",
                "email": TARGET_EMAIL,
                "password": TARGET_PASSWORD,
                "role": "employee",
                "designation": "Architect",
                "employee_id": "NEW001",
            },
        )
        assert response.status_code == 201, response.text
        created = response.json()
        assert created["is_active"] is True
        assert created["role"] == "employee"

        actual_email = created["email"]
        actual_password = created["generated_password"]
        new_login = await _login(client, actual_email, actual_password)
        assert new_login

        response = await client.patch(
            f"/api/v1/users/{created['id']}",
            headers=headers,
            json={"is_active": False, "designation": "Senior Architect"},
        )
        assert response.status_code == 200
        assert response.json()["is_active"] is False
        assert response.json()["designation"] == "Senior Architect"

        login_after = await client.post(
            "/api/v1/auth/login", json={"email": actual_email, "password": actual_password}
        )
        assert login_after.status_code == 401


async def test_non_super_admin_cannot_manage_users(adm_admin: User) -> None:
    async with _client() as client:
        token = await _login(client, ADMIN_EMAIL, ADMIN_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.post(
            "/api/v1/users",
            headers=headers,
            json={"name": "Nope", "email": "nope@studioerp.dev", "password": "Nope@12345"},
        )
        assert response.status_code == 403


async def test_duplicate_email_rejected() -> None:
    async with _client() as client:
        token = await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}
        # First create a user with name "Dup"
        await client.post(
            "/api/v1/users",
            headers=headers,
            json={"name": "Dup", "password": "Dup@12345"},
        )
        # Creating another with the same name generates the same email → 409
        response = await client.post(
            "/api/v1/users",
            headers=headers,
            json={"name": "Dup", "password": "Dup@12345"},
        )
        assert response.status_code == 409
