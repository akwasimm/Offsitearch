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

VEN_ADMIN_EMAIL = "ven.admin@studioerp.dev"
VEN_ADMIN_PASSWORD = "ven-admin-pass-123"
VEN_EMP_EMAIL = "ven.emp@studioerp.dev"
VEN_EMP_PASSWORD = "ven-emp-pass-123"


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
async def ven_admin():
    return await _create_user(VEN_ADMIN_EMAIL, VEN_ADMIN_PASSWORD, "Vendor Admin", UserRole.ADMIN)


@pytest.fixture(scope="session")
async def ven_employee():
    return await _create_user(VEN_EMP_EMAIL, VEN_EMP_PASSWORD, "Vendor Employee", UserRole.EMPLOYEE)


async def _make_project(headers: dict) -> int:
    async with _client() as client:
        created = await client.post(
            "/api/v1/projects",
            json={"name": "Vendor Link Tower", "project_type": "commercial", "status": "draft"},
            headers=headers,
        )
        assert created.status_code == 201
        return created.json()["id"]


async def test_vendor_crud_and_permissions(ven_admin: User, ven_employee: User) -> None:
    async with _client() as client:
        admin_token = await _login(client, VEN_ADMIN_EMAIL, VEN_ADMIN_PASSWORD)
        super_token = await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)
        emp_token = await _login(client, VEN_EMP_EMAIL, VEN_EMP_PASSWORD)
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        super_headers = {"Authorization": f"Bearer {super_token}"}
        emp_headers = {"Authorization": f"Bearer {emp_token}"}

        project_id = await _make_project(admin_headers)

        created = await client.post(
            "/api/v1/vendors",
            json={
                "name": "Bharat Contractors",
                "category": "contractor",
                "contact_person": "Ramesh Kumar",
                "phone": "9988776655",
                "gst_number": "29AABCT1234F1Z5",
                "rating": 4.5,
                "project_ids": [project_id],
            },
            headers=admin_headers,
        )
        assert created.status_code == 201
        vendor_id = created.json()["id"]
        assert created.json()["category"] == "contractor"
        assert len(created.json()["projects"]) == 1

        listing = await client.get("/api/v1/vendors?category=contractor", headers=admin_headers)
        assert listing.status_code == 200
        row = next(v for v in listing.json()["items"] if v["id"] == vendor_id)
        assert row["project_count"] == 1

        profile = await client.get(f"/api/v1/vendors/{vendor_id}", headers=admin_headers)
        assert profile.status_code == 200
        assert profile.json()["projects"][0]["project_code"].startswith("ARC-")

        updated = await client.patch(
            f"/api/v1/vendors/{vendor_id}",
            json={"name": "Bharat Contractors LLP", "rating": 4.8},
            headers=admin_headers,
        )
        assert updated.status_code == 200
        assert updated.json()["name"] == "Bharat Contractors LLP"
        assert float(updated.json()["rating"]) == pytest.approx(4.8)

        forbidden = await client.post(
            "/api/v1/vendors",
            json={"name": "Nope", "category": "other"},
            headers=emp_headers,
        )
        assert forbidden.status_code == 403

        admin_delete = await client.delete(f"/api/v1/vendors/{vendor_id}", headers=admin_headers)
        assert admin_delete.status_code == 403

        deleted = await client.delete(f"/api/v1/vendors/{vendor_id}", headers=super_headers)
        assert deleted.status_code == 204

        after = await client.get(f"/api/v1/vendors/{vendor_id}", headers=admin_headers)
        assert after.status_code == 200
        assert after.json()["is_active"] is False

        listing_after = await client.get("/api/v1/vendors", headers=admin_headers)
        assert all(v["id"] != vendor_id for v in listing_after.json()["items"])
