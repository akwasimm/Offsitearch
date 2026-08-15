import calendar
from datetime import date

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, select

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.main import app
from app.models import Attendance, Holiday, PayrollEntry, PayrollRun, SalaryComponent, User
from app.utils.enums import AttendanceStatus, UserRole

SUPERUSER_EMAIL = settings.first_superuser_email
SUPERUSER_PASSWORD = settings.first_superuser_password

PAY_ADMIN_EMAIL = "pay.admin@studioerp.dev"
PAY_ADMIN_PASSWORD = "pay-admin-pass-123"
PAY_EMP_EMAIL = "pay.emp@studioerp.dev"
PAY_EMP_PASSWORD = "pay-emp-pass-123"

PAYROLL_MONTH = 12
PAYROLL_YEAR = 2099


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
async def pay_admin():
    return await _create_user(PAY_ADMIN_EMAIL, PAY_ADMIN_PASSWORD, "Payroll Admin", UserRole.ADMIN)


@pytest.fixture(scope="session")
async def pay_employee():
    return await _create_user(PAY_EMP_EMAIL, PAY_EMP_PASSWORD, "Payroll Employee", UserRole.EMPLOYEE)


@pytest.fixture(scope="session")
async def pay_salary(pay_employee: User) -> SalaryComponent:
    async with AsyncSessionLocal() as db:
        existing = await db.scalar(
            select(SalaryComponent).where(SalaryComponent.user_id == pay_employee.id)
        )
        if existing is not None:
            return existing
        salary = SalaryComponent(
            user_id=pay_employee.id,
            basic=50000,
            hra=20000,
            special_allowance=10000,
            pf_deduction=5000,
        )
        db.add(salary)
        await db.commit()
        await db.refresh(salary)
        return salary


@pytest.fixture(scope="session")
async def pay_attendance(pay_employee: User) -> None:
    async with AsyncSessionLocal() as db:
        last_day = calendar.monthrange(PAYROLL_YEAR, PAYROLL_MONTH)[1]
        for day in range(1, last_day + 1):
            day_date = date(PAYROLL_YEAR, PAYROLL_MONTH, day)
            if day_date.weekday() >= 5:
                continue
            existing = await db.scalar(
                select(Attendance).where(
                    Attendance.user_id == pay_employee.id, Attendance.date == day_date
                )
            )
            if existing is not None:
                continue
            db.add(
                Attendance(
                    user_id=pay_employee.id,
                    date=day_date,
                    status=AttendanceStatus.PRESENT,
                )
            )
        await db.commit()


@pytest.fixture(scope="session")
async def clean_payroll_run() -> None:
    async with AsyncSessionLocal() as db:
        run = await db.scalar(
            select(PayrollRun).where(
                PayrollRun.month == PAYROLL_MONTH, PayrollRun.year == PAYROLL_YEAR
            )
        )
        if run is not None:
            await db.execute(
                delete(PayrollEntry).where(PayrollEntry.payroll_run_id == run.id)
            )
            await db.delete(run)
            await db.commit()


@pytest.fixture(scope="session")
async def weekend_holiday() -> date:
    holiday_date = date(PAYROLL_YEAR, PAYROLL_MONTH, 1)
    for day in range(1, 8):
        candidate = date(PAYROLL_YEAR, PAYROLL_MONTH, day)
        if candidate.weekday() == 5:
            holiday_date = candidate
            break
    async with AsyncSessionLocal() as db:
        existing = await db.scalar(select(Holiday).where(Holiday.date == holiday_date))
        if existing is None:
            db.add(Holiday(name="Weekend Holiday", date=holiday_date))
            await db.commit()
    yield holiday_date
    async with AsyncSessionLocal() as db:
        await db.execute(delete(Holiday).where(Holiday.date == holiday_date))
        await db.commit()


async def test_payroll_process_and_payslip(
    pay_admin: User,
    pay_employee: User,
    pay_salary: SalaryComponent,
    pay_attendance: None,
    clean_payroll_run: None,
    weekend_holiday: date,
) -> None:
    assert weekend_holiday.weekday() == 5
    last_day = calendar.monthrange(PAYROLL_YEAR, PAYROLL_MONTH)[1]
    payable = sum(
        1
        for day in range(1, last_day + 1)
        if date(PAYROLL_YEAR, PAYROLL_MONTH, day).weekday() < 5
    )

    async with _client() as client:
        token = await _login(client, PAY_ADMIN_EMAIL, PAY_ADMIN_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}

        preview = await client.get(
            f"/api/v1/payroll?month={PAYROLL_MONTH}&year={PAYROLL_YEAR}", headers=headers
        )
        assert preview.status_code == 200
        assert preview.json()["is_preview"] is True
        employee_entry = next(
            e for e in preview.json()["entries"] if e["user_id"] == pay_employee.id
        )
        assert employee_entry["working_days"] == payable

        processed = await client.post(
            "/api/v1/payroll/process",
            json={"month": PAYROLL_MONTH, "year": PAYROLL_YEAR},
            headers=headers,
        )
        assert processed.status_code == 200
        body = processed.json()
        assert body["is_preview"] is False
        assert body["status"] == "processed"
        assert body["id"] is not None
        entry = next(e for e in body["entries"] if e["user_id"] == pay_employee.id)
        assert entry["working_days"] == payable
        assert float(entry["gross_salary"]) == pytest.approx(80000.0)
        assert float(entry["deductions"]) == pytest.approx(5000.0)
        assert float(entry["net_pay"]) == pytest.approx(75000.0)

        again = await client.get(
            f"/api/v1/payroll?month={PAYROLL_MONTH}&year={PAYROLL_YEAR}", headers=headers
        )
        assert again.json()["is_preview"] is False
        assert again.json()["id"] == body["id"]

        redo = await client.post(
            "/api/v1/payroll/process",
            json={"month": PAYROLL_MONTH, "year": PAYROLL_YEAR},
            headers=headers,
        )
        assert redo.status_code == 409

        payslip = await client.get(
            f"/api/v1/payroll/{PAYROLL_MONTH}/{PAYROLL_YEAR}/payslips/{pay_employee.id}",
            headers=headers,
        )
        assert payslip.status_code == 200
        assert payslip.headers["content-type"].startswith("application/pdf")
        assert payslip.content.startswith(b"%PDF")


async def test_payroll_requires_admin(pay_employee: User) -> None:
    async with _client() as client:
        token = await _login(client, PAY_EMP_EMAIL, PAY_EMP_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.get("/api/v1/payroll", headers=headers)
        assert response.status_code == 403
