from datetime import date, datetime, time, timezone

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.main import app
from app.models import User
from app.schemas.attendance import CheckInRequest, CheckOutRequest
from app.seeds.data import ATTENDANCE_SETTINGS
from app.services import attendance_service
from app.utils.enums import AttendanceStatus, UserRole
from app.utils.errors import AttendanceError

SUPERUSER_EMAIL = settings.first_superuser_email
SUPERUSER_PASSWORD = settings.first_superuser_password

EMPLOYEE_EMAIL = "attendance.employee@studioerp.dev"
EMPLOYEE_PASSWORD = "employee-pass-123"


def _client() -> AsyncClient:
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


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
async def employee():
    return await _create_user(EMPLOYEE_EMAIL, EMPLOYEE_PASSWORD, "Test Employee", UserRole.EMPLOYEE)


async def test_check_in_check_out_service_flow(employee: User) -> None:
    check_in_time = datetime(2026, 8, 10, 4, 30, tzinfo=timezone.utc)  # 10:00 IST → late 60
    check_out_time = datetime(2026, 8, 10, 12, 30, tzinfo=timezone.utc)  # 8h minus break → 7.00

    async with AsyncSessionLocal() as db:
        record = await attendance_service.check_in(
            db, employee, CheckInRequest(method="web"), now=check_in_time
        )
        assert record.date == date(2026, 8, 10)
        assert record.status == AttendanceStatus.LATE
        assert record.late_minutes == 60

        # duplicate check-in is rejected
        with pytest.raises(AttendanceError):
            await attendance_service.check_in(
                db, employee, CheckInRequest(method="web"), now=check_in_time
            )

        record = await attendance_service.check_out(
            db, employee, CheckOutRequest(), now=check_out_time
        )
        assert record.check_out_time == check_out_time
        assert float(record.total_hours) == 7.0


async def test_check_out_without_check_in_rejected(employee: User) -> None:
    with pytest.raises(AttendanceError) as exc_info:
        async with AsyncSessionLocal() as db:
            await attendance_service.check_out(db, employee, CheckOutRequest())
    assert exc_info.value.status_code == 404


async def test_late_and_half_day_logic() -> None:
    cfg = {key: dict(value) for key, value in ATTENDANCE_SETTINGS.items()}
    work = cfg["working_hours"]
    late = cfg["late_policy"]

    status, minutes = attendance_service.compute_check_in_status(
        datetime.combine(date(2026, 8, 10), time(8, 55)), work, late
    )
    assert (status, minutes) == (AttendanceStatus.PRESENT, 0)

    status, minutes = attendance_service.compute_check_in_status(
        datetime.combine(date(2026, 8, 10), time(9, 20)), work, late
    )
    assert (status, minutes) == (AttendanceStatus.LATE, 20)

    status, minutes = attendance_service.compute_check_in_status(
        datetime.combine(date(2026, 8, 10), time(11, 30)), work, late
    )
    assert (status, minutes) == (AttendanceStatus.HALF_DAY, 150)


async def test_total_hours_subtracts_break() -> None:
    work = dict(ATTENDANCE_SETTINGS["working_hours"])
    check_in = datetime(2026, 8, 10, 3, 30, tzinfo=timezone.utc)
    check_out = datetime(2026, 8, 10, 12, 30, tzinfo=timezone.utc)
    assert float(attendance_service.compute_total_hours(check_in, check_out, work)) == 8.0


async def test_http_check_in_flow(employee: User) -> None:
    async with _client() as client:
        token = await _login(client, EMPLOYEE_EMAIL, EMPLOYEE_PASSWORD)
        today = attendance_service.now_local().date()

        check_in = await client.post(
            "/api/v1/attendance/check-in",
            headers={"Authorization": f"Bearer {token}"},
            json={"method": "web"},
        )
        assert check_in.status_code == 201
        body = check_in.json()
        assert body["user_id"] == employee.id
        assert body["date"] == today.isoformat()
        assert body["status"] in {"present", "late", "half_day"}

        duplicate = await client.post(
            "/api/v1/attendance/check-in",
            headers={"Authorization": f"Bearer {token}"},
            json={"method": "web"},
        )
        assert duplicate.status_code == 409

        check_out = await client.post(
            "/api/v1/attendance/check-out",
            headers={"Authorization": f"Bearer {token}"},
            json={},
        )
        assert check_out.status_code == 200
        assert check_out.json()["check_out_time"] is not None

        summary = await client.get(
            "/api/v1/attendance/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert summary.status_code == 200
        assert summary.json()["user"]["email"] == EMPLOYEE_EMAIL


async def test_admin_endpoints_denied_for_employee(employee: User) -> None:
    async with _client() as client:
        token = await _login(client, EMPLOYEE_EMAIL, EMPLOYEE_PASSWORD)
        today = await client.get(
            "/api/v1/attendance/today", headers={"Authorization": f"Bearer {token}"}
        )
        users = await client.get("/api/v1/users", headers={"Authorization": f"Bearer {token}"})
        report = await client.get(
            "/api/v1/attendance/report?from_date=2026-08-01&to_date=2026-08-31",
            headers={"Authorization": f"Bearer {token}"},
        )
    assert today.status_code == 403
    assert users.status_code == 403
    assert report.status_code == 403


async def test_admin_bulk_and_employee_summary(employee: User) -> None:
    async with _client() as client:
        token = await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)

        today = await client.get(
            "/api/v1/attendance/today", headers={"Authorization": f"Bearer {token}"}
        )
        assert today.status_code == 200

        bulk = await client.post(
            "/api/v1/attendance/bulk",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "date": "2026-08-11",
                "entries": [{"user_id": employee.id, "status": "present"}],
            },
        )
        assert bulk.status_code == 200

        summary = await client.get(
            f"/api/v1/attendance/employee/{employee.id}?month=8&year=2026",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert summary.status_code == 200
        assert summary.json()["user"]["id"] == employee.id


async def test_holidays_list() -> None:
    async with _client() as client:
        token = await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)
        response = await client.get(
            "/api/v1/attendance/holidays?year=2026",
            headers={"Authorization": f"Bearer {token}"},
        )
    assert response.status_code == 200
    names = {row["name"] for row in response.json()}
    assert {"Republic Day", "Independence Day", "Diwali"} <= names


async def test_report_csv() -> None:
    async with _client() as client:
        token = await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)
        response = await client.get(
            "/api/v1/attendance/report?from_date=2026-08-01&to_date=2026-08-31&format=csv",
            headers={"Authorization": f"Bearer {token}"},
        )
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert "user_name" in response.text
