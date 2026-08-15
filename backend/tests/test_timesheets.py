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

LEAD_EMAIL = "ts.lead@studioerp.dev"
LEAD_PASSWORD = "ts-lead-pass-123"
EMP_EMAIL = "ts.emp@studioerp.dev"
EMP_PASSWORD = "ts-emp-pass-123"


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
async def timesheet_lead():
    return await _create_user(LEAD_EMAIL, LEAD_PASSWORD, "Timesheet Lead", UserRole.PROJECT_LEAD)


@pytest.fixture(scope="session")
async def timesheet_employee():
    return await _create_user(EMP_EMAIL, EMP_PASSWORD, "Timesheet Employee", UserRole.EMPLOYEE)


async def _make_project(admin_token: str) -> dict:
    async with _client() as client:
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = await client.post(
            "/api/v1/projects",
            json={"name": "Timesheet Hours Project", "project_type": "interior"},
            headers=headers,
        )
        assert response.status_code == 201
        return response.json()


async def test_timesheet_flow_submit_approve_updates_project_hours(
    timesheet_lead: User, timesheet_employee: User
) -> None:
    async with _client() as client:
        super_token = await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)
        project = await _make_project(super_token)

        emp_token = await _login(client, EMP_EMAIL, EMP_PASSWORD)
        emp_headers = {"Authorization": f"Bearer {emp_token}"}
        lead_headers = {"Authorization": f"Bearer {await _login(client, LEAD_EMAIL, LEAD_PASSWORD)}"}

        saved = await client.post(
            "/api/v1/timesheets/mine?week_start=2026-08-03",
            json={
                "entries": [
                    {
                        "project_id": project["id"],
                        "date": "2026-08-03",
                        "hours": 6,
                        "description": "Concept sketches",
                    },
                    {
                        "project_id": project["id"],
                        "date": "2026-08-05",
                        "hours": 4,
                        "description": "Mood boards",
                    },
                ]
            },
            headers=emp_headers,
        )
        assert saved.status_code == 200
        assert saved.json()["status"] == "draft"
        assert saved.json()["total_hours"] == "10.00"

        mine = await client.get("/api/v1/timesheets/mine?week_start=2026-08-05", headers=emp_headers)
        assert mine.status_code == 200
        timesheet_id = mine.json()["id"]

        submitted = await client.post(
            "/api/v1/timesheets/mine?week_start=2026-08-03",
            json={"entries": [], "submit": True},
            headers=emp_headers,
        )
        assert submitted.status_code == 200
        assert submitted.json()["status"] == "submitted"
        assert submitted.json()["total_hours"] == "10.00"

        cannot_edit = await client.post(
            "/api/v1/timesheets/mine?week_start=2026-08-03",
            json={"entries": [], "submit": False},
            headers=emp_headers,
        )
        assert cannot_edit.status_code == 409

        pending = await client.get("/api/v1/timesheets/pending", headers=lead_headers)
        assert pending.status_code == 200
        assert any(item["id"] == timesheet_id for item in pending.json()["items"])

        approved = await client.post(
            f"/api/v1/timesheets/{timesheet_id}/approve",
            headers=lead_headers,
        )
        assert approved.status_code == 200
        assert approved.json()["status"] == "approved"

        project_detail = await client.get(
            f"/api/v1/projects/{project['id']}",
            headers=lead_headers,
        )
        assert project_detail.status_code == 200
        assert project_detail.json()["hours_logged"] == "10.00"


async def test_timesheet_submit_requires_entry(timesheet_employee: User) -> None:
    async with _client() as client:
        token = await _login(client, EMP_EMAIL, EMP_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.post(
            "/api/v1/timesheets/mine?week_start=2026-09-07",
            json={"entries": [], "submit": True},
            headers=headers,
        )
        assert response.status_code == 409


async def test_timesheet_reject_requires_reason(
    timesheet_lead: User, timesheet_employee: User
) -> None:
    async with _client() as client:
        emp_token = await _login(client, EMP_EMAIL, EMP_PASSWORD)
        emp_headers = {"Authorization": f"Bearer {emp_token}"}
        lead_headers = {"Authorization": f"Bearer {await _login(client, LEAD_EMAIL, LEAD_PASSWORD)}"}

        saved = await client.post(
            "/api/v1/timesheets/mine?week_start=2026-09-14",
            json={
                "entries": [
                    {"project_id": None, "date": "2026-09-15", "hours": 2, "description": "Admin"}
                ]
            },
            headers=emp_headers,
        )
        timesheet_id = saved.json()["id"]
        await client.post(
            "/api/v1/timesheets/mine?week_start=2026-09-14",
            json={"entries": [], "submit": True},
            headers=emp_headers,
        )

        no_reason = await client.post(
            f"/api/v1/timesheets/{timesheet_id}/reject",
            json={"reason": ""},
            headers=lead_headers,
        )
        assert no_reason.status_code == 422

        rejected = await client.post(
            f"/api/v1/timesheets/{timesheet_id}/reject",
            json={"reason": "Missing site visit log"},
            headers=lead_headers,
        )
        assert rejected.status_code == 200
        assert rejected.json()["status"] == "rejected"
        assert rejected.json()["rejection_reason"] == "Missing site visit log"
