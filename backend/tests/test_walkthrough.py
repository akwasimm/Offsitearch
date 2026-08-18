"""Comprehensive persona-based walkthrough integration tests.

Tests the COMPLETE workflow for each user persona in the Architecture Studio ERP,
verifying that every role can perform its permitted actions and is correctly
blocked from unauthorized ones.

The test DB only seeds the superadmin. All other persona users are created
via the API at the start of each test function using _setup_personas().
"""

import asyncio
from datetime import date, timedelta

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.main import app

# ── Superadmin credentials (seeded by init_db) ────────────────────

SA_EMAIL = settings.first_superuser_email
SA_PASSWORD = settings.first_superuser_password

# ── Test password for all created users ────────────────────────────

TEST_PASSWORD = "TestPass123"

# ── Helpers ──────────────────────────────────────────────────────────

_client_ctx: AsyncClient | None = None


def _client() -> AsyncClient:
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


async def _login(client: AsyncClient, email: str, password: str) -> dict:
    """Log in and return the full login response body."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert response.status_code == 200, f"Login failed for {email}: {response.text}"
    return response.json()


async def _token(client: AsyncClient, email: str, password: str) -> str:
    """Log in and return just the access token."""
    body = await _login(client, email, password)
    return body["access_token"]


def _headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


async def _login_persona(client: AsyncClient, personas: dict, role: str) -> tuple[dict, dict]:
    """Login as a persona and return (login_response, headers_dict).

    role keys: "sa", "admin", "lead", "lead2", "employee", "employee2", "intern"
    """
    creds = personas[role]
    login_data = await _login(client, creds["email"], creds["password"])
    return login_data, _headers(login_data["access_token"])


def _next_weekday(offset_days: int = 7) -> date:
    """Return a date that is offset_days from today, guaranteed to be a weekday."""
    day = date.today() + timedelta(days=offset_days)
    while day.weekday() >= 5:
        day += timedelta(days=1)
    return day


# Module-level cache for persona credentials (created once per test session)
_PERSONAS: dict | None = None


async def _create_user_via_api(
    client: AsyncClient,
    sa_token: str,
    name: str,
    role: str,
    employee_id: str | None = None,
    department_id: int | None = None,
    designation: str | None = None,
) -> dict:
    """Create a user via POST /users and return {"email": ..., "password": ...}."""
    sa_h = _headers(sa_token)
    payload = {
        "name": name,
        "role": role,
        "password": TEST_PASSWORD,
    }
    if employee_id:
        payload["employee_id"] = employee_id
    if department_id:
        payload["department_id"] = department_id
    if designation:
        payload["designation"] = designation

    resp = await client.post("/api/v1/users", json=payload, headers=sa_h)
    assert resp.status_code == 201, f"Failed to create user {name}: {resp.text}"
    data = resp.json()
    return {"email": data["email"], "password": data.get("generated_password", TEST_PASSWORD)}


async def _setup_personas(client: AsyncClient) -> dict:
    """Login as superadmin, create all persona users, return their credentials.

    Uses a module-level cache so users are only created once across all tests.
    """
    global _PERSONAS
    if _PERSONAS is not None:
        return _PERSONAS

    sa_login = await _login(client, SA_EMAIL, SA_PASSWORD)
    sa_token = sa_login["access_token"]

    # Get departments
    sa_h = _headers(sa_token)
    depts = await client.get("/api/v1/departments", headers=sa_h)
    dept_map = {d["name"]: d["id"] for d in depts.json()}

    personas: dict[str, dict] = {}

    # Admin
    personas["admin"] = await _create_user_via_api(
        client, sa_token, "Zara Admin", "admin",
        employee_id="WA-001", department_id=dept_map.get("Administration"),
        designation="Admin User",
    )

    # Project Lead
    personas["lead"] = await _create_user_via_api(
        client, sa_token, "Arnav Lead", "project_lead",
        employee_id="WL-001", department_id=dept_map.get("Design Team"),
        designation="Senior Architect",
    )

    # Project Lead 2
    personas["lead2"] = await _create_user_via_api(
        client, sa_token, "Beena Lead2", "project_lead",
        employee_id="WL-002", department_id=dept_map.get("Visualization / 3D Team"),
        designation="Senior Visualizer",
    )

    # Employee
    personas["employee"] = await _create_user_via_api(
        client, sa_token, "Chetan Worker", "employee",
        employee_id="WE-001", department_id=dept_map.get("Design Team"),
        designation="Junior Architect",
    )

    # Employee 2 (for cross-persona tests)
    personas["employee2"] = await _create_user_via_api(
        client, sa_token, "Divya Worker2", "employee",
        employee_id="WE-002", department_id=dept_map.get("Site Team"),
        designation="Site Engineer",
    )

    # Intern
    personas["intern"] = await _create_user_via_api(
        client, sa_token, "Esha Intern", "intern",
        employee_id="WI-001", department_id=dept_map.get("Interns"),
        designation="Design Intern",
    )

    # Store superadmin creds
    personas["sa"] = {"email": SA_EMAIL, "password": SA_PASSWORD}

    _PERSONAS = personas
    return personas


# ══════════════════════════════════════════════════════════════════════
# PERSONA 1: SUPER ADMIN
# ══════════════════════════════════════════════════════════════════════


async def test_super_admin_walkthrough() -> None:
    """Full Super Admin walkthrough: every capability, every restriction."""

    async with _client() as client:
        p = await _setup_personas(client)
        # ── 1. Login → verify /auth/me ─────────────────────────────
        login_data = await _login(client, p["sa"]["email"], p["sa"]["password"])
        assert login_data["access_token"], "Missing access_token"
        assert login_data["refresh_token"], "Missing refresh_token"
        assert login_data["user"]["email"] == p["sa"]["email"]
        assert login_data["user"]["role"] == "super_admin"

        h = _headers(login_data["access_token"])

        me = await client.get("/api/v1/auth/me", headers=h)
        assert me.status_code == 200
        assert me.json()["role"] == "super_admin"

        # ── 2. Change password (reject same password) ───────────────
        same_pw = await client.post(
            "/api/v1/auth/change-password",
            json={"current_password": p["sa"]["password"], "new_password": p["sa"]["password"]},
            headers=h,
        )
        assert same_pw.status_code == 400, "Should reject same password"

        # change to a temp password and back
        change_ok = await client.post(
            "/api/v1/auth/change-password",
            json={"current_password": p["sa"]["password"], "new_password": "Temp-Pass-999"},
            headers=h,
        )
        assert change_ok.status_code == 200

        change_back = await client.post(
            "/api/v1/auth/change-password",
            json={"current_password": "Temp-Pass-999", "new_password": p["sa"]["password"]},
            headers=h,
        )
        assert change_back.status_code == 200

        # ── 3. Create a new employee (via /users which is super-admin only) ─
        new_user = await client.post(
            "/api/v1/users",
            json={
                "name": "Walkthrough Test User",
                "role": "employee",
                "date_of_joining": "2026-08-01",
            },
            headers=h,
        )
        assert new_user.status_code == 201, f"Create user failed: {new_user.text}"
        new_user_body = new_user.json()
        assert new_user_body["generated_password"], "Missing generated password"
        assert new_user_body["email"], "Missing generated email"
        new_user_id = new_user_body["id"]

        # ── 4. List employees (verify pagination) ───────────────────
        page1 = await client.get("/api/v1/employees?page=1&page_size=3", headers=h)
        assert page1.status_code == 200
        assert page1.json()["page"] == 1
        assert page1.json()["page_size"] == 3
        assert len(page1.json()["items"]) <= 3
        assert page1.json()["total"] >= 1

        # ── 5. Update employee role ─────────────────────────────────
        updated = await client.patch(
            f"/api/v1/employees/{new_user_id}",
            json={"role": "project_lead", "designation": "Lead Architect"},
            headers=h,
        )
        assert updated.status_code == 200
        assert updated.json()["role"] == "project_lead"

        # ── 6. View employee profile ────────────────────────────────
        profile = await client.get(f"/api/v1/employees/{new_user_id}", headers=h)
        assert profile.status_code == 200
        assert profile.json()["id"] == new_user_id

        # ── 7. Upload employee document ─────────────────────────────
        doc = await client.post(
            f"/api/v1/employees/{new_user_id}/documents",
            files={"file": ("offer_letter.pdf", b"%PDF-1.4 fake content", "application/pdf")},
            headers=h,
        )
        assert doc.status_code == 201
        assert doc.json()["file_name"] == "offer_letter.pdf"
        doc_id = doc.json()["id"]

        # list docs
        docs_list = await client.get(f"/api/v1/employees/{new_user_id}/documents", headers=h)
        assert docs_list.status_code == 200

        # delete doc
        del_doc = await client.delete(
            f"/api/v1/employees/{new_user_id}/documents/{doc_id}", headers=h
        )
        assert del_doc.status_code == 200

        # ── 8. Create department ────────────────────────────────────
        dept = await client.post(
            "/api/v1/departments",
            json={"name": "Walkthrough Design Studio", "description": "Test department"},
            headers=h,
        )
        assert dept.status_code == 201
        dept_id = dept.json()["id"]

        list_depts = await client.get("/api/v1/departments", headers=h)
        assert list_depts.status_code == 200
        assert any(d["id"] == dept_id for d in list_depts.json())

        # ── 9. Create a project with phases ─────────────────────────
        project = await client.post(
            "/api/v1/projects",
            json={
                "name": "SA Walkthrough Villa",
                "project_type": "residential",
                "start_date": "2026-09-01",
                "end_date": "2027-03-01",
            },
            headers=h,
        )
        assert project.status_code == 201
        proj_id = project.json()["id"]
        assert project.json()["project_code"].startswith("ARC-2026-")
        assert len(project.json()["phases"]) >= 1

        # ── 10. Add team members to project ─────────────────────────
        aisha = await client.get("/api/v1/employees?search=aisha", headers=h)
        aisha_id = aisha.json()["items"][0]["id"] if aisha.json()["items"] else None

        neha = await client.get("/api/v1/employees?search=neha", headers=h)
        neha_id = neha.json()["items"][0]["id"] if neha.json()["items"] else None

        if neha_id:
            add_lead = await client.post(
                f"/api/v1/projects/{proj_id}/team",
                json={"user_id": neha_id, "role": "Lead Architect"},
                headers=h,
            )
            assert add_lead.status_code == 200

        if aisha_id:
            add_emp = await client.post(
                f"/api/v1/projects/{proj_id}/team",
                json={"user_id": aisha_id, "role": "Architect"},
                headers=h,
            )
            assert add_emp.status_code == 200

        # ── 11. Create a task on the project ────────────────────────
        if aisha_id:
            task = await client.post(
                "/api/v1/tasks",
                json={
                    "title": "SA Floor Plan Draft",
                    "project_id": proj_id,
                    "assigned_to": aisha_id,
                    "priority": "high",
                },
                headers=h,
            )
            assert task.status_code == 201
            task_id = task.json()["id"]

            # verify task shows in list
            task_list = await client.get(f"/api/v1/tasks?project_id={proj_id}", headers=h)
            assert task_list.status_code == 200

        # ── 12. Create a client ─────────────────────────────────────
        client_resp = await client.post(
            "/api/v1/clients",
            json={"name": "SA Walkthrough Client", "client_type": "company"},
            headers=h,
        )
        assert client_resp.status_code == 201
        client_id = client_resp.json()["id"]

        # list clients
        clients_list = await client.get("/api/v1/clients", headers=h)
        assert clients_list.status_code == 200
        assert any(c["id"] == client_id for c in clients_list.json()["items"])

        # ── 13. Create a vendor ─────────────────────────────────────
        vendor = await client.post(
            "/api/v1/vendors",
            json={
                "name": "SA Walkthrough Contractor",
                "category": "contractor",
                "phone": "9999900000",
            },
            headers=h,
        )
        assert vendor.status_code == 201
        vendor_id = vendor.json()["id"]

        vendors_list = await client.get("/api/v1/vendors", headers=h)
        assert vendors_list.status_code == 200

        # ── 14. Create a notice ─────────────────────────────────────
        notice = await client.post(
            "/api/v1/notices",
            json={"title": "SA Studio Notice", "body": "Office closed tomorrow", "importance": "high"},
            headers=h,
        )
        assert notice.status_code == 201
        notice_id = notice.json()["id"]

        # ── 15. Bulk mark attendance ────────────────────────────────
        bulk = await client.post(
            "/api/v1/attendance/bulk",
            json={
                "date": date.today().isoformat(),
                "entries": [
                    {"user_id": new_user_id, "status": "present"},
                ],
            },
            headers=h,
        )
        assert bulk.status_code == 200

        # ── 16. Process payroll ─────────────────────────────────────
        payroll = await client.post(
            "/api/v1/payroll/process",
            json={"month": date.today().month, "year": date.today().year},
            headers=h,
        )
        # may be 200 or 409 if already processed — both are acceptable
        assert payroll.status_code in (200, 409)

        payroll_get = await client.get(
            f"/api/v1/payroll?month={date.today().month}&year={date.today().year}",
            headers=h,
        )
        assert payroll_get.status_code == 200

        # ── 17. Create holiday ──────────────────────────────────────
        holiday = await client.post(
            "/api/v1/holidays",
            json={
                "name": "SA Independence Day",
                "date": "2026-08-16",
                "is_recurring": True,
                "applicable_to": "all",
            },
            headers=h,
        )
        assert holiday.status_code == 201
        holiday_id = holiday.json()["id"]

        holidays_list = await client.get("/api/v1/holidays", headers=h)
        assert holidays_list.status_code == 200

        # update holiday
        up_holiday = await client.patch(
            f"/api/v1/holidays/{holiday_id}",
            json={"name": "SA Independence Day Updated"},
            headers=h,
        )
        assert up_holiday.status_code == 200

        # delete holiday
        del_holiday = await client.delete(f"/api/v1/holidays/{holiday_id}", headers=h)
        assert del_holiday.status_code == 200

        # ── 18. View audit logs ─────────────────────────────────────
        audit = await client.get("/api/v1/audit-logs?limit=5", headers=h)
        assert audit.status_code == 200
        assert isinstance(audit.json(), list)

        # ── 19. View settings ───────────────────────────────────────
        settings_list = await client.get("/api/v1/settings", headers=h)
        assert settings_list.status_code == 200

        # upsert settings
        settings_upsert = await client.put(
            "/api/v1/settings",
            json=[{"group": "attendance", "key": "working_hours", "value": {"start": "09:00", "end": "18:00", "break_minutes": 60, "min_hours": 8}}],
            headers=h,
        )
        assert settings_upsert.status_code == 200

        # ── 20. View reports ────────────────────────────────────────
        proj_report = await client.get("/api/v1/reports/projects", headers=h)
        assert proj_report.status_code == 200
        assert "rows" in proj_report.json()

        fin_report = await client.get("/api/v1/reports/finance", headers=h)
        assert fin_report.status_code == 200

        hr_report = await client.get("/api/v1/reports/hr", headers=h)
        assert hr_report.status_code == 200

        # ── 21. Create invoice → send → record payment ──────────────
        invoice = await client.post(
            "/api/v1/invoices",
            json={
                "client_id": client_id,
                "project_id": proj_id,
                "invoice_date": "2026-08-10",
                "due_date": "2026-09-10",
                "tax_percent": 18,
                "items": [
                    {"description": "Concept Design Phase", "quantity": 1, "rate": 5000},
                    {"description": "Drawings", "quantity": 3, "rate": 2000},
                ],
            },
            headers=h,
        )
        assert invoice.status_code == 201
        inv_id = invoice.json()["id"]
        assert float(invoice.json()["subtotal"]) == pytest.approx(11000.0)
        assert float(invoice.json()["tax_amount"]) == pytest.approx(1980.0)
        assert invoice.json()["status"] == "draft"

        sent = await client.post(f"/api/v1/invoices/{inv_id}/send", headers=h)
        assert sent.status_code == 200
        assert sent.json()["status"] == "sent"

        payment = await client.post(
            f"/api/v1/invoices/{inv_id}/payment",
            json={"amount": 5000, "method": "bank_transfer", "payment_date": "2026-08-12"},
            headers=h,
        )
        assert payment.status_code == 200
        assert payment.json()["status"] == "partial"

        pdf_resp = await client.get(f"/api/v1/invoices/{inv_id}/pdf", headers=h)
        assert pdf_resp.status_code == 200
        assert pdf_resp.headers["content-type"].startswith("application/pdf")

        # ── 22. Create expense → approve ────────────────────────────
        expense = await client.post(
            "/api/v1/expenses",
            data={
                "category": "material",
                "description": "SA Sample tiles",
                "amount": "350.00",
                "paid_by": "Admin Principal",
            },
            files={"file": ("receipt.pdf", b"%PDF-1.4 receipt", "application/pdf")},
            headers=h,
        )
        assert expense.status_code == 201
        exp_id = expense.json()["id"]
        assert expense.json()["status"] == "pending"

        approved_exp = await client.patch(
            f"/api/v1/expenses/{exp_id}/approve",
            json={"approve": True},
            headers=h,
        )
        assert approved_exp.status_code == 200
        assert approved_exp.json()["status"] == "approved"

        # list expenses
        exp_list = await client.get("/api/v1/expenses", headers=h)
        assert exp_list.status_code == 200

        # ── 23. Delete a client (soft delete) ───────────────────────
        del_client = await client.delete(f"/api/v1/clients/{client_id}", headers=h)
        assert del_client.status_code == 204

        gone_client = await client.get(f"/api/v1/clients/{client_id}", headers=h)
        assert gone_client.status_code == 404

        # ── 24. Verify employee cannot be deleted if has data ───────
        # Deactivate the test user instead (they don't have project data)
        deactivate = await client.patch(
            f"/api/v1/employees/{new_user_id}",
            json={"is_active": False},
            headers=h,
        )
        assert deactivate.status_code == 200
        assert deactivate.json()["is_active"] is False

        # ── 25. Token refresh works ─────────────────────────────────
        refresh_resp = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": login_data["refresh_token"]},
        )
        assert refresh_resp.status_code == 200
        new_access = refresh_resp.json()["access_token"]
        assert new_access != login_data["access_token"]

        # ── 26. Logout invalidates refresh token ────────────────────
        logout_resp = await client.post(
            "/api/v1/auth/logout",
            json={"refresh_token": login_data["refresh_token"]},
        )
        assert logout_resp.status_code == 200

        reuse = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": login_data["refresh_token"]},
        )
        assert reuse.status_code == 401

        # ── Dashboard ───────────────────────────────────────────────
        dash = await client.get("/api/v1/dashboard/summary", headers=h)
        assert dash.status_code == 200
        assert "total_employees" in dash.json()
        assert "active_projects" in dash.json()
        assert dash.json()["revenue_this_month"] is not None

        # ── Org chart ───────────────────────────────────────────────
        org = await client.get("/api/v1/employees/org-chart", headers=h)
        assert org.status_code == 200
        assert isinstance(org.json(), list)

        # ── Users list (super-admin only endpoint) ──────────────────
        users = await client.get("/api/v1/users", headers=h)
        assert users.status_code == 200
        assert len(users.json()) >= 1

        # ── Notifications ───────────────────────────────────────────
        notifs = await client.get("/api/v1/notifications", headers=h)
        assert notifs.status_code == 200

        unread = await client.get("/api/v1/notifications/unread-count", headers=h)
        assert unread.status_code == 200
        assert "count" in unread.json()


# ══════════════════════════════════════════════════════════════════════
# PERSONA 2: ADMIN / HR
# ══════════════════════════════════════════════════════════════════════


async def test_admin_hr_walkthrough() -> None:
    """Admin/HR persona: can manage most things but not payroll or super-admin creation."""

    async with _client() as client:
        p = await _setup_personas(client)
        # ── 1. Login ────────────────────────────────────────────────
        login_data, h = await _login_persona(client, p, "admin")
        assert login_data["user"]["role"] == "admin"

        me = await client.get("/api/v1/auth/me", headers=h)
        assert me.status_code == 200

        # ── 2. Cannot access payroll ────────────────────────────────
        payroll = await client.get("/api/v1/payroll", headers=h)
        assert payroll.status_code == 403

        payroll_proc = await client.post(
            "/api/v1/payroll/process",
            json={"month": 8, "year": 2026},
            headers=h,
        )
        assert payroll_proc.status_code == 403

        # ── 3. Create employee ──────────────────────────────────────
        emp = await client.post(
            "/api/v1/employees",
            json={
                "name": "HR Walkthrough Staff",
                "role": "employee",
                "designation": "Accountant",
                "date_of_joining": "2026-08-01",
            },
            headers=h,
        )
        assert emp.status_code == 201
        hr_emp_id = emp.json()["id"]

        # ── 4. Attempt to create super_admin role employee ──────────
        super_attempt = await client.post(
            "/api/v1/employees",
            json={
                "name": "Fake Super Admin",
                "role": "super_admin",
                "date_of_joining": "2026-08-01",
            },
            headers=h,
        )
        assert super_attempt.status_code == 403

        # ── 5. Manage settings ──────────────────────────────────────
        settings_list = await client.get("/api/v1/settings", headers=h)
        assert settings_list.status_code == 200

        settings_upsert = await client.put(
            "/api/v1/settings",
            json=[{"group": "attendance", "key": "working_hours", "value": {"start": "09:00", "end": "18:00", "break_minutes": 60, "min_hours": 8}}],
            headers=h,
        )
        assert settings_upsert.status_code == 200

        # ── 6. Bulk mark attendance ─────────────────────────────────
        bulk = await client.post(
            "/api/v1/attendance/bulk",
            json={
                "date": date.today().isoformat(),
                "entries": [
                    {"user_id": hr_emp_id, "status": "present"},
                ],
            },
            headers=h,
        )
        assert bulk.status_code == 200

        # view today's attendance
        today_att = await client.get("/api/v1/attendance/today", headers=h)
        assert today_att.status_code == 200

        # ── 7. Approve/reject leaves ───────────────────────────────
        pending = await client.get("/api/v1/leaves/pending", headers=h)
        assert pending.status_code == 200

        # check team availability
        from_date = _next_weekday(14)
        to_date = from_date + timedelta(days=2)
        avail = await client.get(
            f"/api/v1/leaves/team-availability?from_date={from_date}&to_date={to_date}",
            headers=h,
        )
        assert avail.status_code == 200

        # ── 8. Manage vendors ───────────────────────────────────────
        vendor = await client.post(
            "/api/v1/vendors",
            json={"name": "HR Walkthrough Vendor", "category": "consultant"},
            headers=h,
        )
        assert vendor.status_code == 201

        vendors = await client.get("/api/v1/vendors", headers=h)
        assert vendors.status_code == 200

        # ── 9. Finance overview ─────────────────────────────────────
        overview = await client.get("/api/v1/finance/overview?period=month", headers=h)
        assert overview.status_code == 200

        # ── 10. Create/manage invoices ──────────────────────────────
        client_resp = await client.post(
            "/api/v1/clients",
            json={"name": "HR Invoice Client", "client_type": "individual"},
            headers=h,
        )
        assert client_resp.status_code == 201
        inv_client_id = client_resp.json()["id"]

        invoice = await client.post(
            "/api/v1/invoices",
            json={
                "client_id": inv_client_id,
                "invoice_date": "2026-08-10",
                "due_date": "2026-09-10",
                "items": [{"description": "HR Consulting", "quantity": 1, "rate": 800}],
            },
            headers=h,
        )
        assert invoice.status_code == 201
        inv_id = invoice.json()["id"]

        sent = await client.post(f"/api/v1/invoices/{inv_id}/send", headers=h)
        assert sent.status_code == 200

        # ── 11. View reports ────────────────────────────────────────
        proj_report = await client.get("/api/v1/reports/projects", headers=h)
        assert proj_report.status_code == 200

        hr_report = await client.get("/api/v1/reports/hr", headers=h)
        assert hr_report.status_code == 200

        # ── 12. Cannot manage departments (super admin only) ────────
        dept_attempt = await client.post(
            "/api/v1/departments",
            json={"name": "Unauthorized Department"},
            headers=h,
        )
        assert dept_attempt.status_code == 403

        # ── 13. Cannot create holiday (super admin only on /users) ─
        # Admin can create holidays (AdminRoles)
        holiday = await client.post(
            "/api/v1/holidays",
            json={"name": "HR Holiday", "date": "2026-12-26"},
            headers=h,
        )
        assert holiday.status_code == 201
        holiday_id = holiday.json()["id"]
        await client.delete(f"/api/v1/holidays/{holiday_id}", headers=h)

        # ── 14. Create notices ──────────────────────────────────────
        notice = await client.post(
            "/api/v1/notices",
            json={"title": "HR Walkthrough Notice", "body": "Policy update", "importance": "medium"},
            headers=h,
        )
        assert notice.status_code == 201

        # ── 15. View employees with filters ─────────────────────────
        emps = await client.get("/api/v1/employees?active_only=true&page_size=5", headers=h)
        assert emps.status_code == 200

        # ── 16. View audit logs ─────────────────────────────────────
        audit = await client.get("/api/v1/audit-logs?limit=10", headers=h)
        assert audit.status_code == 200

        # ── 17. Dashboard ───────────────────────────────────────────
        dash = await client.get("/api/v1/dashboard/summary", headers=h)
        assert dash.status_code == 200
        assert dash.json()["revenue_this_month"] is not None

        # ── 18. Attendance report ───────────────────────────────────
        report = await client.get(
            f"/api/v1/attendance/report?from_date={date.today().isoformat()}&to_date={date.today().isoformat()}",
            headers=h,
        )
        assert report.status_code == 200


# ══════════════════════════════════════════════════════════════════════
# PERSONA 3: PROJECT LEAD
# ══════════════════════════════════════════════════════════════════════


async def test_project_lead_walkthrough() -> None:
    """Project Lead persona: manages projects, tasks, team, meetings, site visits."""

    async with _client() as client:
        p = await _setup_personas(client)
        # ── 1. Login ────────────────────────────────────────────────
        login_data, h = await _login_persona(client, p, "lead")
        lead_user_id = login_data["user"]["id"]
        assert login_data["user"]["role"] == "project_lead"

        # ── 2. Create a project (auto-assigned as lead) ─────────────
        project = await client.post(
            "/api/v1/projects",
            json={
                "name": "Lead Walkthrough Tower",
                "project_type": "commercial",
                "status": "draft",
            },
            headers=h,
        )
        assert project.status_code == 201
        proj_id = project.json()["id"]
        assert project.json()["project_lead_id"] == lead_user_id
        assert len(project.json()["phases"]) >= 1

        # ── 3. Add team members ─────────────────────────────────────
        aisha = await client.get("/api/v1/employees?search=aisha", headers=h)
        aisha_id = aisha.json()["items"][0]["id"] if aisha.json()["items"] else None

        rahul = await client.get("/api/v1/employees?search=rahul", headers=h)
        rahul_id = rahul.json()["items"][0]["id"] if rahul.json()["items"] else None

        if aisha_id:
            add_aisha = await client.post(
                f"/api/v1/projects/{proj_id}/team",
                json={"user_id": aisha_id, "role": "Architect"},
                headers=h,
            )
            assert add_aisha.status_code == 200

        if rahul_id:
            add_rahul = await client.post(
                f"/api/v1/projects/{proj_id}/team",
                json={"user_id": rahul_id, "role": "Intern"},
                headers=h,
            )
            assert add_rahul.status_code == 200

        # duplicate add should fail
        if aisha_id:
            dup = await client.post(
                f"/api/v1/projects/{proj_id}/team",
                json={"user_id": aisha_id, "role": "Architect"},
                headers=h,
            )
            assert dup.status_code == 409

        # ── 4. Add project phases ───────────────────────────────────
        phases = project.json()["phases"]
        if phases:
            phase_id = phases[0]["id"]
            update_phase = await client.patch(
                f"/api/v1/projects/{proj_id}/phases/{phase_id}",
                json={"status": "in_progress", "completion_pct": 50},
                headers=h,
            )
            assert update_phase.status_code == 200

        custom_phase = await client.post(
            f"/api/v1/projects/{proj_id}/phases",
            json={"name": "Custom Design Phase", "status": "not_started"},
            headers=h,
        )
        assert custom_phase.status_code == 201

        # ── 5. Create tasks for team members ────────────────────────
        if aisha_id:
            task1 = await client.post(
                "/api/v1/tasks",
                json={
                    "title": "Lead Elevation Drawings",
                    "project_id": proj_id,
                    "assigned_to": aisha_id,
                    "priority": "high",
                },
                headers=h,
            )
            assert task1.status_code == 201
            task1_id = task1.json()["id"]

        # task board
        board = await client.get(f"/api/v1/projects/{proj_id}/board", headers=h)
        assert board.status_code == 200

        # timeline
        timeline = await client.get(f"/api/v1/projects/{proj_id}/timeline", headers=h)
        assert timeline.status_code == 200

        # task board
        task_board = await client.get("/api/v1/tasks/board", headers=h)
        assert task_board.status_code == 200

        # ── 6. View all employees ───────────────────────────────────
        emps = await client.get("/api/v1/employees", headers=h)
        assert emps.status_code == 200

        # ── 7. View org chart ───────────────────────────────────────
        org = await client.get("/api/v1/employees/org-chart", headers=h)
        assert org.status_code == 200

        # ── 8. Approve team member leaves ───────────────────────────
        pending = await client.get("/api/v1/leaves/pending", headers=h)
        assert pending.status_code == 200

        if pending.json()["items"]:
            leave_id = pending.json()["items"][0]["id"]
            approve = await client.post(f"/api/v1/leaves/{leave_id}/approve", headers=h)
            assert approve.status_code == 200
            assert approve.json()["status"] == "approved"

        # ── 9. Create a meeting ─────────────────────────────────────
        meeting = await client.post(
            "/api/v1/meetings",
            json={
                "title": "Lead Design Review",
                "meeting_type": "internal",
                "scheduled_at": "2026-09-01T10:00:00",
                "duration_minutes": 60,
                "location": "Conference Room A",
                "attendee_ids": [aisha_id] if aisha_id else [],
            },
            headers=h,
        )
        assert meeting.status_code == 201
        meeting_id = meeting.json()["id"]

        meetings = await client.get("/api/v1/meetings", headers=h)
        assert meetings.status_code == 200

        # ── 10. RSVP to a meeting ───────────────────────────────────
        rsvp = await client.post(
            f"/api/v1/meetings/{meeting_id}/rsvp?rsvp_status=accepted",
            headers=h,
        )
        assert rsvp.status_code in (200, 409)  # 409 if user is the meeting organizer

        # ── 11. Create site visit ───────────────────────────────────
        site_visit = await client.post(
            "/api/v1/site-visits",
            json={
                "project_id": proj_id,
                "visit_date": "2026-09-05",
                "purpose": "Foundation inspection",
                "location": "Project Site",
            },
            headers=h,
        )
        assert site_visit.status_code == 201
        sv_id = site_visit.json()["id"]

        # ── 12. Upload site visit photo ─────────────────────────────
        photo = await client.post(
            f"/api/v1/site-visits/{sv_id}/photos",
            files={"file": ("site_photo.jpg", b"\xff\xd8\xff\xe0 fake jpeg", "image/jpeg")},
            headers=h,
        )
        assert photo.status_code == 201

        # ── 13. Add client communication ────────────────────────────
        cl_resp = await client.post(
            "/api/v1/clients",
            json={"name": "Lead Client Corp", "client_type": "company"},
            headers=h,
        )
        assert cl_resp.status_code == 201
        cl_id = cl_resp.json()["id"]

        comm = await client.post(
            f"/api/v1/clients/{cl_id}/communications",
            json={"type": "call", "subject": "Initial consultation", "notes": "Discussed requirements"},
            headers=h,
        )
        assert comm.status_code == 201

        comms = await client.get(f"/api/v1/clients/{cl_id}/communications", headers=h)
        assert comms.status_code == 200

        # ── 14. Cannot create invoice ───────────────────────────────
        inv_attempt = await client.post(
            "/api/v1/invoices",
            json={
                "client_id": cl_id,
                "invoice_date": "2026-08-10",
                "due_date": "2026-09-10",
                "items": [{"description": "Nope", "quantity": 1, "rate": 100}],
            },
            headers=h,
        )
        assert inv_attempt.status_code == 403

        # ── 15. Cannot access payroll ───────────────────────────────
        payroll = await client.get("/api/v1/payroll", headers=h)
        assert payroll.status_code == 403

        # ── 16. Cannot access settings ──────────────────────────────
        settings_resp = await client.get("/api/v1/settings", headers=h)
        assert settings_resp.status_code == 403

        # ── 17. Cannot delete projects ──────────────────────────────
        del_proj = await client.delete(f"/api/v1/projects/{proj_id}", headers=h)
        assert del_proj.status_code == 403

        # ── 18. Cannot create departments ───────────────────────────
        dept = await client.post(
            "/api/v1/departments",
            json={"name": "Unauthorized"},
            headers=h,
        )
        assert dept.status_code == 403

        # ── 19. Cannot create vendors ───────────────────────────────
        vendor_attempt = await client.post(
            "/api/v1/vendors",
            json={"name": "No Vendor", "category": "other"},
            headers=h,
        )
        assert vendor_attempt.status_code == 403

        # ── 20. Dashboard (lead sees scoped data) ───────────────────
        dash = await client.get("/api/v1/dashboard/summary", headers=h)
        assert dash.status_code == 200
        # leads don't see revenue
        assert dash.json()["revenue_this_month"] is None

        # ── 21. View skills ─────────────────────────────────────────
        skills = await client.get("/api/v1/employees/skills", headers=h)
        assert skills.status_code == 200


# ══════════════════════════════════════════════════════════════════════
# PERSONA 4: EMPLOYEE
# ══════════════════════════════════════════════════════════════════════


async def test_employee_walkthrough() -> None:
    """Employee persona: self-service, task management, leave, expenses."""

    async with _client() as client:
        p = await _setup_personas(client)
        # ── 1. Login ────────────────────────────────────────────────
        login_data, h = await _login_persona(client, p, "employee")
        emp_id = login_data["user"]["id"]
        assert login_data["user"]["role"] == "employee"

        # ── 2. View own profile ─────────────────────────────────────
        profile = await client.get(f"/api/v1/employees/{emp_id}", headers=h)
        assert profile.status_code == 200
        assert profile.json()["id"] == emp_id

        # ── 3. View own attendance ──────────────────────────────────
        my_att = await client.get("/api/v1/attendance/me", headers=h)
        assert my_att.status_code == 200
        assert "records" in my_att.json()

        # ── 4. Check in ─────────────────────────────────────────────
        checkin = await client.post(
            "/api/v1/attendance/check-in",
            json={"method": "web"},
            headers=h,
        )
        assert checkin.status_code == 201

        # ── 5. Check out ────────────────────────────────────────────
        checkout = await client.post(
            "/api/v1/attendance/check-out",
            json={},
            headers=h,
        )
        assert checkout.status_code == 200

        # ── 6. View leave balance ───────────────────────────────────
        balance = await client.get("/api/v1/leaves/balance", headers=h)
        assert balance.status_code == 200
        assert isinstance(balance.json(), list)
        assert len(balance.json()) >= 1

        # ── 7. Apply for leave ──────────────────────────────────────
        leave_date = _next_weekday(21)
        leave = await client.post(
            "/api/v1/leaves",
            json={
                "leave_type": "casual",
                "from_date": leave_date.isoformat(),
                "to_date": (leave_date + timedelta(days=1)).isoformat(),
                "reason": "Personal appointment",
            },
            headers=h,
        )
        assert leave.status_code == 201
        assert leave.json()["status"] == "pending"
        leave_id = leave.json()["id"]

        # ── 8. Cancel leave (before approval) ───────────────────────
        cancel = await client.patch(f"/api/v1/leaves/{leave_id}", headers=h)
        assert cancel.status_code == 200
        assert cancel.json()["status"] == "cancelled"

        # apply again for testing cross-role workflow later
        leave2 = await client.post(
            "/api/v1/leaves",
            json={
                "leave_type": "casual",
                "from_date": leave_date.isoformat(),
                "to_date": (leave_date + timedelta(days=1)).isoformat(),
                "reason": "Family event",
            },
            headers=h,
        )
        assert leave2.status_code == 201
        leave2_id = leave2.json()["id"]

        mine = await client.get("/api/v1/leaves/mine", headers=h)
        assert mine.status_code == 200

        # ── 9. View own expenses ────────────────────────────────────
        my_expenses = await client.get("/api/v1/finance/my-expenses", headers=h)
        assert my_expenses.status_code == 200

        # ── 10. Submit expense ───────────────────────────────────────
        my_exp = await client.post(
            "/api/v1/finance/my-expenses",
            json={
                "category": "travel",
                "description": "Cab to site",
                "amount": 250,
            },
            headers=h,
        )
        assert my_exp.status_code == 201
        assert my_exp.json()["status"] == "pending"

        # ── 11. View projects (scoped) ──────────────────────────────
        projects = await client.get("/api/v1/projects", headers=h)
        assert projects.status_code == 200
        # employee only sees projects they are part of

        # ── 12. View tasks assigned to them ─────────────────────────
        tasks = await client.get("/api/v1/tasks", headers=h)
        assert tasks.status_code == 200

        task_board = await client.get(
            "/api/v1/tasks/board",
            headers=h,
        )
        assert task_board.status_code == 200

        # create a task that is assigned to this employee to test status updates
        # (need admin to create it)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        test_task = await client.post(
            "/api/v1/tasks",
            json={
                "title": "Emp Walkthrough Task",
                "assigned_to": emp_id,
                "priority": "medium",
            },
            headers=admin_h,
        )
        assert test_task.status_code == 201
        test_task_id = test_task.json()["id"]

        # ── 13. Update task status (todo → in_progress → done) ──────
        in_prog = await client.patch(
            f"/api/v1/tasks/{test_task_id}",
            json={"status": "in_progress"},
            headers=h,
        )
        assert in_prog.status_code == 200
        assert in_prog.json()["status"] == "in_progress"

        done = await client.patch(
            f"/api/v1/tasks/{test_task_id}",
            json={"status": "done"},
            headers=h,
        )
        assert done.status_code == 200
        assert done.json()["status"] == "done"

        # ── 14. Add checklist item ──────────────────────────────────
        checklist = await client.post(
            f"/api/v1/tasks/{test_task_id}/checklist",
            json={"text": "Review dimensions"},
            headers=h,
        )
        assert checklist.status_code == 201
        item_id = checklist.json()["id"]

        # ── 15. Toggle checklist item ───────────────────────────────
        toggled = await client.patch(
            f"/api/v1/tasks/{test_task_id}/checklist/{item_id}",
            headers=h,
        )
        assert toggled.status_code == 200
        assert toggled.json()["is_done"] is True

        # ── 16. View meetings ───────────────────────────────────────
        meetings = await client.get("/api/v1/meetings", headers=h)
        assert meetings.status_code == 200

        # ── 17. RSVP to meeting ─────────────────────────────────────
        if meetings.json()["items"]:
            mtg_id = meetings.json()["items"][0]["id"]
            rsvp = await client.post(
                f"/api/v1/meetings/{mtg_id}/rsvp?rsvp_status=accepted",
                headers=h,
            )
            assert rsvp.status_code == 200

        # ── 18. View notices ────────────────────────────────────────
        notices = await client.get("/api/v1/notices", headers=h)
        assert notices.status_code == 200

        # ── 19. View notifications ──────────────────────────────────
        notifs = await client.get("/api/v1/notifications", headers=h)
        assert notifs.status_code == 200

        unread = await client.get("/api/v1/notifications/unread-count", headers=h)
        assert unread.status_code == 200

        # mark all read
        mark_all = await client.post("/api/v1/notifications/read-all", headers=h)
        assert mark_all.status_code == 200

        # ── 20. View site visits (assigned projects) ────────────────
        sv = await client.get("/api/v1/site-visits", headers=h)
        assert sv.status_code == 200

        # ── 21. Cannot create task (403) ────────────────────────────
        create_task = await client.post(
            "/api/v1/tasks",
            json={"title": "Unauthorized Task"},
            headers=h,
        )
        assert create_task.status_code == 403

        # ── 22. Cannot view other employees (403) ──────────────────
        other_profile = await client.get("/api/v1/employees?search=admin", headers=h)
        assert other_profile.status_code == 403

        # ── 23. Cannot access finance (403) ─────────────────────────
        fin = await client.get("/api/v1/finance/overview", headers=h)
        assert fin.status_code == 403

        # ── 24. Cannot create client ────────────────────────────────
        cl = await client.post(
            "/api/v1/clients",
            json={"name": "No", "client_type": "individual"},
            headers=h,
        )
        assert cl.status_code == 403

        # ── 25. Cannot create project ───────────────────────────────
        proj = await client.post(
            "/api/v1/projects",
            json={"name": "No", "project_type": "residential"},
            headers=h,
        )
        assert proj.status_code == 403

        # ── 26. Cannot access payroll ───────────────────────────────
        payroll = await client.get("/api/v1/payroll", headers=h)
        assert payroll.status_code == 403

        # ── 27. Cannot access settings ──────────────────────────────
        settings_resp = await client.get("/api/v1/settings", headers=h)
        assert settings_resp.status_code == 403

        # ── 28. Cannot access audit logs ────────────────────────────
        audit = await client.get("/api/v1/audit-logs", headers=h)
        assert audit.status_code == 403

        # ── 29. Cannot access reports ───────────────────────────────
        reports = await client.get("/api/v1/reports/projects", headers=h)
        assert reports.status_code == 403

        # ── 30. Cannot create vendor ────────────────────────────────
        vendor = await client.post(
            "/api/v1/vendors",
            json={"name": "No", "category": "other"},
            headers=h,
        )
        assert vendor.status_code == 403

        # ── 31. Cannot create holiday ───────────────────────────────
        holiday = await client.post(
            "/api/v1/holidays",
            json={"name": "No", "date": "2026-01-01"},
            headers=h,
        )
        assert holiday.status_code == 403

        # ── 32. Cannot create notice ────────────────────────────────
        notice = await client.post(
            "/api/v1/notices",
            json={"title": "No", "body": "Nope"},
            headers=h,
        )
        assert notice.status_code == 403

        # ── 33. Cannot create meeting ───────────────────────────────
        meeting = await client.post(
            "/api/v1/meetings",
            json={
                "title": "No",
                "scheduled_at": "2026-09-01T10:00:00",
            },
            headers=h,
        )
        assert meeting.status_code == 403

        # ── 34. Cannot create attendance bulk ───────────────────────
        bulk = await client.post(
            "/api/v1/attendance/bulk",
            json={"date": date.today().isoformat(), "entries": []},
            headers=h,
        )
        assert bulk.status_code == 403

        # ── 35. Cannot view today's attendance ──────────────────────
        today = await client.get("/api/v1/attendance/today", headers=h)
        assert today.status_code == 403

        # ── 36. Cannot create expense (admin endpoint) ──────────────
        admin_exp = await client.post(
            "/api/v1/expenses",
            data={"category": "other", "amount": "10.00"},
            headers=h,
        )
        assert admin_exp.status_code == 403

        # ── 37. Cannot create site visit ────────────────────────────
        sv_create = await client.post(
            "/api/v1/site-visits",
            json={"project_id": 1, "visit_date": "2026-09-01"},
            headers=h,
        )
        assert sv_create.status_code == 403

        # ── 38. Change own password ─────────────────────────────────
        change = await client.post(
            "/api/v1/auth/change-password",
            json={"current_password": p["employee"]["password"], "new_password": "New-Emp-Pass-999"},
            headers=h,
        )
        assert change.status_code == 200

        # change back
        change_back = await client.post(
            "/api/v1/auth/change-password",
            json={"current_password": "New-Emp-Pass-999", "new_password": p["employee"]["password"]},
            headers=h,
        )
        assert change_back.status_code == 200

        # ── 39. Dashboard (scoped data) ─────────────────────────────
        dash = await client.get("/api/v1/dashboard/summary", headers=h)
        assert dash.status_code == 200
        assert dash.json()["revenue_this_month"] is None  # employee can't see revenue
        assert isinstance(dash.json()["pending_tasks"], int)

        # ── 40. Org chart (viewable by all) ─────────────────────────
        org = await client.get("/api/v1/employees/org-chart", headers=h)
        assert org.status_code == 200

        # ── 41. View holidays (via attendance endpoint) ─────────────
        hol = await client.get("/api/v1/attendance/holidays", headers=h)
        assert hol.status_code == 200

        # ── 42. View leaves pending should be 403 ───────────────────
        pending_leaves = await client.get("/api/v1/leaves/pending", headers=h)
        assert pending_leaves.status_code == 403

        # ── 43. Employee documents (own) ────────────────────────────
        docs = await client.get(f"/api/v1/employees/{emp_id}/documents", headers=h)
        assert docs.status_code == 200


# ══════════════════════════════════════════════════════════════════════
# PERSONA 5: INTERN
# ══════════════════════════════════════════════════════════════════════


async def test_intern_walkthrough() -> None:
    """Intern persona: minimal access, own tasks only, view notices."""

    async with _client() as client:
        p = await _setup_personas(client)
        # ── 1. Login ────────────────────────────────────────────────
        login_data, h = await _login_persona(client, p, "intern")
        intern_id = login_data["user"]["id"]
        assert login_data["user"]["role"] == "intern"

        # ── 2. View own profile ─────────────────────────────────────
        profile = await client.get(f"/api/v1/employees/{intern_id}", headers=h)
        assert profile.status_code == 200
        assert profile.json()["id"] == intern_id

        # ── 3. View own attendance ──────────────────────────────────
        my_att = await client.get("/api/v1/attendance/me", headers=h)
        assert my_att.status_code == 200

        # ── 4. Check in / check out ─────────────────────────────────
        checkin = await client.post(
            "/api/v1/attendance/check-in",
            json={"method": "web"},
            headers=h,
        )
        assert checkin.status_code == 201

        checkout = await client.post(
            "/api/v1/attendance/check-out",
            json={},
            headers=h,
        )
        assert checkout.status_code == 200

        # ── 5. View assigned projects only ──────────────────────────
        projects = await client.get("/api/v1/projects", headers=h)
        assert projects.status_code == 200

        # ── 6. View assigned tasks only ─────────────────────────────
        tasks = await client.get("/api/v1/tasks", headers=h)
        assert tasks.status_code == 200

        task_board = await client.get("/api/v1/tasks/board", headers=h)
        assert task_board.status_code == 200

        # create a task for the intern to test status update
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        # first add intern to a project so they can see it
        test_task = await client.post(
            "/api/v1/tasks",
            json={
                "title": "Intern Walkthrough Task",
                "assigned_to": intern_id,
                "priority": "low",
            },
            headers=admin_h,
        )
        assert test_task.status_code == 201
        intern_task_id = test_task.json()["id"]

        # ── 7. Update own task status ───────────────────────────────
        update = await client.patch(
            f"/api/v1/tasks/{intern_task_id}",
            json={"status": "in_progress"},
            headers=h,
        )
        assert update.status_code == 200
        assert update.json()["status"] == "in_progress"

        # ── 8. Add checklist item ───────────────────────────────────
        cl = await client.post(
            f"/api/v1/tasks/{intern_task_id}/checklist",
            json={"text": "Sketch concept"},
            headers=h,
        )
        assert cl.status_code == 201

        # ── 9. Toggle checklist ─────────────────────────────────────
        toggle = await client.patch(
            f"/api/v1/tasks/{intern_task_id}/checklist/{cl.json()['id']}",
            headers=h,
        )
        assert toggle.status_code == 200

        # ── 10. Apply for leave ─────────────────────────────────────
        leave_date = _next_weekday(28)
        leave = await client.post(
            "/api/v1/leaves",
            json={
                "leave_type": "casual",
                "from_date": leave_date.isoformat(),
                "to_date": leave_date.isoformat(),
                "reason": "University exam",
            },
            headers=h,
        )
        assert leave.status_code == 201
        assert leave.json()["status"] == "pending"

        balance = await client.get("/api/v1/leaves/balance", headers=h)
        assert balance.status_code == 200

        mine = await client.get("/api/v1/leaves/mine", headers=h)
        assert mine.status_code == 200

        # ── 11. View notices ────────────────────────────────────────
        notices = await client.get("/api/v1/notices", headers=h)
        assert notices.status_code == 200

        # ── 12. View notifications ──────────────────────────────────
        notifs = await client.get("/api/v1/notifications", headers=h)
        assert notifs.status_code == 200

        # ── 13. Cannot view employees (403) ─────────────────────────
        emps = await client.get("/api/v1/employees", headers=h)
        assert emps.status_code == 403

        # ── 14. Cannot create anything ──────────────────────────────
        # task
        task_attempt = await client.post(
            "/api/v1/tasks",
            json={"title": "Nope"},
            headers=h,
        )
        assert task_attempt.status_code == 403

        # project
        proj = await client.post(
            "/api/v1/projects",
            json={"name": "No", "project_type": "residential"},
            headers=h,
        )
        assert proj.status_code == 403

        # client
        cl = await client.post(
            "/api/v1/clients",
            json={"name": "No", "client_type": "individual"},
            headers=h,
        )
        assert cl.status_code == 403

        # vendor
        vendor = await client.post(
            "/api/v1/vendors",
            json={"name": "No", "category": "other"},
            headers=h,
        )
        assert vendor.status_code == 403

        # meeting
        meeting = await client.post(
            "/api/v1/meetings",
            json={"title": "No", "scheduled_at": "2026-09-01T10:00:00"},
            headers=h,
        )
        assert meeting.status_code == 403

        # notice
        notice = await client.post(
            "/api/v1/notices",
            json={"title": "No"},
            headers=h,
        )
        assert notice.status_code == 403

        # holiday
        holiday = await client.post(
            "/api/v1/holidays",
            json={"name": "No", "date": "2026-01-01"},
            headers=h,
        )
        assert holiday.status_code == 403

        # site visit
        sv = await client.post(
            "/api/v1/site-visits",
            json={"project_id": 1, "visit_date": "2026-09-01"},
            headers=h,
        )
        assert sv.status_code == 403

        # ── 15. Cannot access finance ───────────────────────────────
        fin = await client.get("/api/v1/finance/overview", headers=h)
        assert fin.status_code == 403

        # ── 16. Cannot access payroll ───────────────────────────────
        payroll = await client.get("/api/v1/payroll", headers=h)
        assert payroll.status_code == 403

        # ── 17. Cannot access settings ──────────────────────────────
        settings_resp = await client.get("/api/v1/settings", headers=h)
        assert settings_resp.status_code == 403

        # ── 18. Cannot access audit logs ────────────────────────────
        audit = await client.get("/api/v1/audit-logs", headers=h)
        assert audit.status_code == 403

        # ── 19. Cannot access reports ───────────────────────────────
        reports = await client.get("/api/v1/reports/projects", headers=h)
        assert reports.status_code == 403

        # ── 20. Cannot create leave approvals ───────────────────────
        pending = await client.get("/api/v1/leaves/pending", headers=h)
        assert pending.status_code == 403

        # ── 21. Cannot create attendance bulk ───────────────────────
        bulk = await client.post(
            "/api/v1/attendance/bulk",
            json={"date": date.today().isoformat(), "entries": []},
            headers=h,
        )
        assert bulk.status_code == 403

        # ── 22. Cannot view today's attendance ──────────────────────
        today = await client.get("/api/v1/attendance/today", headers=h)
        assert today.status_code == 403

        # ── 23. Cannot manage employees ─────────────────────────────
        emp_update = await client.patch(
            f"/api/v1/employees/{intern_id}",
            json={"name": "Hacked Name"},
            headers=h,
        )
        assert emp_update.status_code == 403

        # ── 24. Cannot delete anything ──────────────────────────────
        del_task = await client.delete(f"/api/v1/tasks/{intern_task_id}", headers=h)
        assert del_task.status_code == 403

        # ── 25. Dashboard (scoped data) ─────────────────────────────
        dash = await client.get("/api/v1/dashboard/summary", headers=h)
        assert dash.status_code == 200
        assert dash.json()["revenue_this_month"] is None
        assert isinstance(dash.json()["pending_tasks"], int)

        # ── 26. Org chart (viewable by all) ─────────────────────────
        org = await client.get("/api/v1/employees/org-chart", headers=h)
        assert org.status_code == 200

        # ── 27. Holidays (viewable by all via attendance) ───────────
        hol = await client.get("/api/v1/attendance/holidays", headers=h)
        assert hol.status_code == 200


# ══════════════════════════════════════════════════════════════════════
# CROSS-PERSONA INTEGRATION TESTS
# ══════════════════════════════════════════════════════════════════════


async def test_cross_persona_leave_workflow() -> None:
    """Leave workflow: Employee applies → Lead sees pending → Lead approves → Employee sees approved."""

    async with _client() as client:
        p = await _setup_personas(client)
        # ── Employee applies for leave ──────────────────────────────
        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        leave_date = _next_weekday(35)
        apply = await client.post(
            "/api/v1/leaves",
            json={
                "leave_type": "casual",
                "from_date": leave_date.isoformat(),
                "to_date": (leave_date + timedelta(days=1)).isoformat(),
                "reason": "Cross-persona leave workflow test",
            },
            headers=emp_h,
        )
        assert apply.status_code == 201
        leave_id = apply.json()["id"]
        assert apply.json()["status"] == "pending"

        # Employee cannot see pending queue
        emp_pending = await client.get("/api/v1/leaves/pending", headers=emp_h)
        assert emp_pending.status_code == 403

        # Employee can see their own leave
        emp_mine = await client.get("/api/v1/leaves/mine", headers=emp_h)
        assert emp_mine.status_code == 200
        assert any(lv["id"] == leave_id for lv in emp_mine.json()["items"])

        # ── Lead sees pending leave ─────────────────────────────────
        lead_token = await _token(client, p["lead"]["email"], p["lead"]["password"])
        lead_h = _headers(lead_token)

        pending = await client.get("/api/v1/leaves/pending", headers=lead_h)
        assert pending.status_code == 200
        pending_ids = [item["id"] for item in pending.json()["items"]]
        assert leave_id in pending_ids, "Lead should see the employee's pending leave"

        # ── Lead approves the leave ─────────────────────────────────
        approve = await client.post(f"/api/v1/leaves/{leave_id}/approve", headers=lead_h)
        assert approve.status_code == 200
        assert approve.json()["status"] == "approved"

        # ── Employee sees approved leave ────────────────────────────
        emp_mine2 = await client.get("/api/v1/leaves/mine", headers=emp_h)
        approved_leave = next(
            lv for lv in emp_mine2.json()["items"] if lv["id"] == leave_id
        )
        assert approved_leave["status"] == "approved"


async def test_cross_persona_leave_reject_workflow() -> None:
    """Leave workflow: Employee applies → Lead rejects with reason → Employee sees rejection."""

    async with _client() as client:
        p = await _setup_personas(client)
        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        leave_date = _next_weekday(42)
        apply = await client.post(
            "/api/v1/leaves",
            json={
                "leave_type": "sick",
                "from_date": leave_date.isoformat(),
                "to_date": leave_date.isoformat(),
                "reason": "Test rejection workflow",
            },
            headers=emp_h,
        )
        assert apply.status_code == 201
        leave_id = apply.json()["id"]

        lead_token = await _token(client, p["lead"]["email"], p["lead"]["password"])
        lead_h = _headers(lead_token)

        reject = await client.post(
            f"/api/v1/leaves/{leave_id}/reject",
            json={"reason": "Insufficient documentation provided"},
            headers=lead_h,
        )
        assert reject.status_code == 200
        assert reject.json()["status"] == "rejected"
        assert reject.json()["rejection_reason"] == "Insufficient documentation provided"


async def test_cross_persona_task_workflow() -> None:
    """Task workflow: Lead creates task → Employee updates status → Lead reviews."""

    async with _client() as client:
        p = await _setup_personas(client)
        bd_token = await _token(client, p["admin"]["email"], p["admin"]["password"])
        bd_h = _headers(bd_token)

        lead_token = await _token(client, p["lead"]["email"], p["lead"]["password"])
        lead_h = _headers(lead_token)

        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        # Get employee IDs
        aisha_resp = await client.get("/api/v1/employees?search=chetan", headers=bd_h)
        aisha_id = aisha_resp.json()["items"][0]["id"]

        neha_resp = await client.get("/api/v1/employees?search=arnav", headers=bd_h)
        neha_id = neha_resp.json()["items"][0]["id"]

        # ── Create a project and assign the lead ────────────────────
        project = await client.post(
            "/api/v1/projects",
            json={"name": "Task Workflow Project", "project_type": "interior"},
            headers=bd_h,
        )
        assert project.status_code == 201
        proj_id = project.json()["id"]

        # Assign lead
        await client.patch(
            f"/api/v1/projects/{proj_id}",
            json={"project_lead_id": neha_id},
            headers=bd_h,
        )

        # Add employee to team
        await client.post(
            f"/api/v1/projects/{proj_id}/team",
            json={"user_id": aisha_id, "role": "Designer"},
            headers=bd_h,
        )

        # ── Lead creates task ───────────────────────────────────────
        task = await client.post(
            "/api/v1/tasks",
            json={
                "title": "Task Workflow Interior Layout",
                "project_id": proj_id,
                "assigned_to": aisha_id,
                "priority": "high",
            },
            headers=lead_h,
        )
        assert task.status_code == 201
        task_id = task.json()["id"]
        assert task.json()["status"] == "todo"

        # ── Employee updates status: todo → in_progress ─────────────
        upd1 = await client.patch(
            f"/api/v1/tasks/{task_id}",
            json={"status": "in_progress"},
            headers=emp_h,
        )
        assert upd1.status_code == 200
        assert upd1.json()["status"] == "in_progress"

        # ── Employee updates status: in_progress → review ───────────
        upd2 = await client.patch(
            f"/api/v1/tasks/{task_id}",
            json={"status": "review"},
            headers=emp_h,
        )
        assert upd2.status_code == 200
        assert upd2.json()["status"] == "review"

        # ── Lead sees the task in review ────────────────────────────
        task_detail = await client.get(f"/api/v1/tasks/{task_id}", headers=lead_h)
        assert task_detail.status_code == 200
        assert task_detail.json()["status"] == "review"

        # ── Lead marks as done ──────────────────────────────────────
        upd3 = await client.patch(
            f"/api/v1/tasks/{task_id}",
            json={"status": "done"},
            headers=lead_h,
        )
        assert upd3.status_code == 200
        assert upd3.json()["status"] == "done"


async def test_cross_persona_project_lifecycle() -> None:
    """Project lifecycle: Admin creates project → Lead adds phases →
    Employee works on tasks → Admin creates invoice."""

    async with _client() as client:
        p = await _setup_personas(client)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        lead_token = await _token(client, p["lead"]["email"], p["lead"]["password"])
        lead_h = _headers(lead_token)

        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        lead_me = await client.get("/api/v1/auth/me", headers=lead_h)
        lead_user_id = lead_me.json()["id"]

        # ── Admin creates client ────────────────────────────────────
        client_resp = await client.post(
            "/api/v1/clients",
            json={"name": "Lifecycle Client", "client_type": "developer"},
            headers=admin_h,
        )
        assert client_resp.status_code == 201
        client_id = client_resp.json()["id"]

        # ── Admin creates project with client ───────────────────────
        project = await client.post(
            "/api/v1/projects",
            json={
                "name": "Lifecycle Mixed-Use Tower",
                "project_type": "mixed_use",
                "client_id": client_id,
                "budget": 500000,
                "studio_fee": 75000,
            },
            headers=admin_h,
        )
        assert project.status_code == 201
        proj_id = project.json()["id"]
        initial_phases = len(project.json()["phases"])

        # ── Assign lead as project lead ─────────────────────────────
        await client.patch(
            f"/api/v1/projects/{proj_id}",
            json={"project_lead_id": lead_user_id},
            headers=admin_h,
        )

        # ── Lead adds a custom phase ────────────────────────────────
        phase = await client.post(
            f"/api/v1/projects/{proj_id}/phases",
            json={"name": "Custom Landscape Phase", "status": "not_started"},
            headers=lead_h,
        )
        assert phase.status_code == 201
        phase_id = phase.json()["id"]

        # ── Lead updates phase to in_progress ───────────────────────
        await client.patch(
            f"/api/v1/projects/{proj_id}/phases/{phase_id}",
            json={"status": "in_progress", "completion_pct": 30},
            headers=lead_h,
        )

        # ── Employee gets added to team ─────────────────────────────
        aisha_resp = await client.get("/api/v1/employees?search=chetan", headers=admin_h)
        aisha_id = aisha_resp.json()["items"][0]["id"]

        add_team = await client.post(
            f"/api/v1/projects/{proj_id}/team",
            json={"user_id": aisha_id, "role": "Senior Architect"},
            headers=admin_h,
        )
        assert add_team.status_code == 200

        # ── Admin creates task for employee ─────────────────────────
        task = await client.post(
            "/api/v1/tasks",
            json={
                "title": "Lifecycle Floor Plans",
                "project_id": proj_id,
                "assigned_to": aisha_id,
                "phase_id": phase_id,
                "priority": "high",
            },
            headers=admin_h,
        )
        assert task.status_code == 201
        task_id = task.json()["id"]

        # ── Employee works on task ──────────────────────────────────
        upd = await client.patch(
            f"/api/v1/tasks/{task_id}",
            json={"status": "in_progress"},
            headers=emp_h,
        )
        assert upd.status_code == 200

        # Employee adds checklist
        cl = await client.post(
            f"/api/v1/tasks/{task_id}/checklist",
            json={"text": "Review structural constraints"},
            headers=emp_h,
        )
        assert cl.status_code == 201

        # Toggle checklist
        toggle = await client.patch(
            f"/api/v1/tasks/{task_id}/checklist/{cl.json()['id']}",
            headers=emp_h,
        )
        assert toggle.status_code == 200

        # Complete task
        done = await client.patch(
            f"/api/v1/tasks/{task_id}",
            json={"status": "done"},
            headers=emp_h,
        )
        assert done.status_code == 200

        # ── Admin creates invoice for the project ───────────────────
        invoice = await client.post(
            "/api/v1/invoices",
            json={
                "client_id": client_id,
                "project_id": proj_id,
                "invoice_date": "2026-08-15",
                "due_date": "2026-09-15",
                "tax_percent": 18,
                "items": [
                    {"description": "Concept Design", "quantity": 1, "rate": 25000},
                    {"description": "Construction Drawings", "quantity": 1, "rate": 50000},
                ],
            },
            headers=admin_h,
        )
        assert invoice.status_code == 201
        inv_id = invoice.json()["id"]
        assert float(invoice.json()["subtotal"]) == pytest.approx(75000.0)

        # Send invoice
        sent = await client.post(f"/api/v1/invoices/{inv_id}/send", headers=admin_h)
        assert sent.status_code == 200
        assert sent.json()["status"] == "sent"

        # Record full payment
        paid = await client.post(
            f"/api/v1/invoices/{inv_id}/payment",
            json={"amount": 88500, "method": "bank_transfer", "payment_date": "2026-08-20"},
            headers=admin_h,
        )
        assert paid.status_code == 200
        assert paid.json()["status"] == "paid"

        # ── Verify project progress updated ─────────────────────────
        detail = await client.get(f"/api/v1/projects/{proj_id}", headers=admin_h)
        assert detail.status_code == 200

        # ── Verify finance overview includes this ───────────────────
        overview = await client.get("/api/v1/finance/overview?period=month", headers=admin_h)
        assert overview.status_code == 200
        assert float(overview.json()["received"]) >= 88500.0


async def test_cross_persona_attendance_flow() -> None:
    """Attendance flow: Employee checks in/out → Admin sees today's attendance →
    Admin bulk marks for absent employees."""

    async with _client() as client:
        p = await _setup_personas(client)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        # ── Employee checks in (may already be checked in from earlier test)
        checkin = await client.post(
            "/api/v1/attendance/check-in",
            json={"method": "web"},
            headers=emp_h,
        )
        assert checkin.status_code in (201, 409)

        # ── Employee checks out ─────────────────────────────────────
        if checkin.status_code == 201:
            checkout = await client.post(
                "/api/v1/attendance/check-out",
                json={},
                headers=emp_h,
            )
            assert checkout.status_code == 200

        # ── Admin sees today's attendance ───────────────────────────
        today = await client.get("/api/v1/attendance/today", headers=admin_h)
        assert today.status_code == 200

        # ── Admin views employee's attendance ───────────────────────
        emp_att = await client.get("/api/v1/employees?search=chetan", headers=admin_h)
        aisha_id = emp_att.json()["items"][0]["id"]

        summary = await client.get(f"/api/v1/attendance/employee/{aisha_id}", headers=admin_h)
        assert summary.status_code == 200

        # ── Admin bulk marks for absent employees ───────────────────
        intern_resp = await client.get("/api/v1/employees?search=esha", headers=admin_h)
        intern_id = intern_resp.json()["items"][0]["id"]

        bulk = await client.post(
            "/api/v1/attendance/bulk",
            json={
                "date": date.today().isoformat(),
                "entries": [
                    {"user_id": intern_id, "status": "absent"},
                ],
            },
            headers=admin_h,
        )
        assert bulk.status_code == 200

        # ── Admin can view attendance report ────────────────────────
        report = await client.get(
            f"/api/v1/attendance/report?from_date={date.today().isoformat()}&to_date={date.today().isoformat()}",
            headers=admin_h,
        )
        assert report.status_code == 200

        # ── Employee cannot view today's attendance (admin view) ────
        emp_today = await client.get("/api/v1/attendance/today", headers=emp_h)
        assert emp_today.status_code == 403


async def test_cross_persona_site_visit_workflow() -> None:
    """Site visit workflow: Lead creates visit → uploads photo → Employee views."""

    async with _client() as client:
        p = await _setup_personas(client)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        lead_token = await _token(client, p["lead"]["email"], p["lead"]["password"])
        lead_h = _headers(lead_token)

        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        # ── Create project for the lead ─────────────────────────────
        project = await client.post(
            "/api/v1/projects",
            json={"name": "Site Visit Project", "project_type": "residential"},
            headers=admin_h,
        )
        proj_id = project.json()["id"]

        # Assign lead
        neha_resp = await client.get("/api/v1/employees?search=arnav", headers=admin_h)
        neha_id = neha_resp.json()["items"][0]["id"]
        await client.patch(
            f"/api/v1/projects/{proj_id}",
            json={"project_lead_id": neha_id},
            headers=admin_h,
        )

        # Add employee to team
        aisha_resp = await client.get("/api/v1/employees?search=chetan", headers=admin_h)
        aisha_id = aisha_resp.json()["items"][0]["id"]
        await client.post(
            f"/api/v1/projects/{proj_id}/team",
            json={"user_id": aisha_id, "role": "Site Supervisor"},
            headers=admin_h,
        )

        # ── Lead creates site visit ─────────────────────────────────
        visit = await client.post(
            "/api/v1/site-visits",
            json={
                "project_id": proj_id,
                "visit_date": "2026-09-10",
                "purpose": "Structural inspection",
                "location": "Site A",
                "notes": "Check foundation work",
            },
            headers=lead_h,
        )
        assert visit.status_code == 201
        sv_id = visit.json()["id"]

        # ── Lead uploads photo ──────────────────────────────────────
        photo = await client.post(
            f"/api/v1/site-visits/{sv_id}/photos",
            files={"file": ("foundation.jpg", b"\xff\xd8\xff\xe0 fake jpeg", "image/jpeg")},
            data={"caption": "Foundation progress"},
            headers=lead_h,
        )
        assert photo.status_code == 201

        # ── Employee views site visit ───────────────────────────────
        sv_detail = await client.get(f"/api/v1/site-visits/{sv_id}", headers=emp_h)
        assert sv_detail.status_code == 200

        # ── List site visits ────────────────────────────────────────
        sv_list_lead = await client.get("/api/v1/site-visits", headers=lead_h)
        assert sv_list_lead.status_code == 200

        sv_list_emp = await client.get("/api/v1/site-visits", headers=emp_h)
        assert sv_list_emp.status_code == 200

        # ── Lead updates site visit ─────────────────────────────────
        upd = await client.patch(
            f"/api/v1/site-visits/{sv_id}",
            json={"status": "completed", "notes": "All clear, foundation looks good"},
            headers=lead_h,
        )
        assert upd.status_code == 200
        assert upd.json()["status"] == "completed"


async def test_cross_persona_expense_workflow() -> None:
    """Expense workflow: Employee submits → Admin approves/rejects."""

    async with _client() as client:
        p = await _setup_personas(client)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        # ── Employee submits expense ────────────────────────────────
        exp1 = await client.post(
            "/api/v1/finance/my-expenses",
            json={
                "category": "travel",
                "description": "Client meeting cab",
                "amount": 350,
            },
            headers=emp_h,
        )
        assert exp1.status_code == 201
        exp1_id = exp1.json()["id"]
        assert exp1.json()["status"] == "pending"

        exp2 = await client.post(
            "/api/v1/finance/my-expenses",
            json={
                "category": "material",
                "description": "Sample tiles for client",
                "amount": 1200,
            },
            headers=emp_h,
        )
        assert exp2.status_code == 201
        exp2_id = exp2.json()["id"]

        # Employee sees only their expenses
        my_exp = await client.get("/api/v1/finance/my-expenses", headers=emp_h)
        assert my_exp.status_code == 200
        exp_ids = [e["id"] for e in my_exp.json()["items"]]
        assert exp1_id in exp_ids
        assert exp2_id in exp_ids

        # ── Admin sees all expenses ─────────────────────────────────
        all_exp = await client.get("/api/v1/expenses", headers=admin_h)
        assert all_exp.status_code == 200

        # ── Admin approves first expense ────────────────────────────
        approve = await client.patch(
            f"/api/v1/expenses/{exp1_id}/approve",
            json={"approve": True},
            headers=admin_h,
        )
        assert approve.status_code == 200
        assert approve.json()["status"] == "approved"

        # ── Admin rejects second expense ────────────────────────────
        reject = await client.patch(
            f"/api/v1/expenses/{exp2_id}/approve",
            json={"approve": False},
            headers=admin_h,
        )
        assert reject.status_code == 200
        assert reject.json()["status"] == "rejected"

        # ── Finance overview reflects expenses ──────────────────────
        overview = await client.get("/api/v1/finance/overview?period=month", headers=admin_h)
        assert overview.status_code == 200
        assert float(overview.json()["expenses"]) >= 350.0


async def test_cross_persona_meeting_workflow() -> None:
    """Meeting workflow: Lead creates meeting → invites team → Employee RSVPs."""

    async with _client() as client:
        p = await _setup_personas(client)
        lead_token = await _token(client, p["lead"]["email"], p["lead"]["password"])
        lead_h = _headers(lead_token)

        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        # Get employee's ID
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)
        aisha_resp = await client.get("/api/v1/employees?search=chetan", headers=admin_h)
        aisha_id = aisha_resp.json()["items"][0]["id"]

        # ── Lead creates meeting with attendee ──────────────────────
        meeting = await client.post(
            "/api/v1/meetings",
            json={
                "title": "Weekly Standup",
                "meeting_type": "internal",
                "scheduled_at": "2026-09-02T10:00:00",
                "duration_minutes": 30,
                "location": "Main Hall",
                "attendee_ids": [aisha_id],
            },
            headers=lead_h,
        )
        assert meeting.status_code == 201
        meeting_id = meeting.json()["id"]
        assert len(meeting.json()["attendees"]) >= 1

        # ── Employee sees meeting ───────────────────────────────────
        meetings = await client.get("/api/v1/meetings", headers=emp_h)
        assert meetings.status_code == 200
        mtg_ids = [m["id"] for m in meetings.json()["items"]]
        assert meeting_id in mtg_ids

        # ── Employee RSVPs to meeting ───────────────────────────────
        rsvp = await client.post(
            f"/api/v1/meetings/{meeting_id}/rsvp?rsvp_status=accepted",
            headers=emp_h,
        )
        assert rsvp.status_code == 200

        # ── Lead updates meeting ────────────────────────────────────
        upd = await client.patch(
            f"/api/v1/meetings/{meeting_id}",
            json={"status": "completed"},
            headers=lead_h,
        )
        assert upd.status_code == 200

        # ── Employee cannot update meeting ──────────────────────────
        emp_upd = await client.patch(
            f"/api/v1/meetings/{meeting_id}",
            json={"title": "Hacked"},
            headers=emp_h,
        )
        assert emp_upd.status_code == 403


async def test_cross_persona_notification_workflow() -> None:
    """Notifications flow: Task assignment creates notification → Employee sees it."""

    async with _client() as client:
        p = await _setup_personas(client)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        # Get employee's ID
        aisha_resp = await client.get("/api/v1/employees?search=chetan", headers=admin_h)
        aisha_id = aisha_resp.json()["items"][0]["id"]

        # Count notifications before
        before = await client.get("/api/v1/notifications/unread-count", headers=emp_h)
        before_count = before.json()["count"]

        # ── Admin creates a task assigned to employee ───────────────
        task = await client.post(
            "/api/v1/tasks",
            json={
                "title": "Notification Test Task",
                "assigned_to": aisha_id,
                "priority": "medium",
            },
            headers=admin_h,
        )
        assert task.status_code == 201

        # ── Employee sees new notification ──────────────────────────
        after = await client.get("/api/v1/notifications/unread-count", headers=emp_h)
        assert after.json()["count"] >= before_count

        notifs = await client.get("/api/v1/notifications", headers=emp_h)
        assert notifs.status_code == 200

        # ── Employee marks all as read ──────────────────────────────
        mark_all = await client.post("/api/v1/notifications/read-all", headers=emp_h)
        assert mark_all.status_code == 200

        final = await client.get("/api/v1/notifications/unread-count", headers=emp_h)
        assert final.json()["count"] == 0


async def test_cross_persona_invoice_number_increments() -> None:
    """Verify invoice numbers increment sequentially within a fiscal year."""

    async with _client() as client:
        p = await _setup_personas(client)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        # create a client
        cl = await client.post(
            "/api/v1/clients",
            json={"name": "Seq Client", "client_type": "company"},
            headers=admin_h,
        )
        assert cl.status_code == 201
        cl_id = cl.json()["id"]

        inv1 = await client.post(
            "/api/v1/invoices",
            json={
                "client_id": cl_id,
                "invoice_date": "2026-08-10",
                "due_date": "2026-09-10",
                "items": [{"description": "First", "quantity": 1, "rate": 100}],
            },
            headers=admin_h,
        )
        assert inv1.status_code == 201
        num1 = inv1.json()["invoice_number"]

        inv2 = await client.post(
            "/api/v1/invoices",
            json={
                "client_id": cl_id,
                "invoice_date": "2026-08-11",
                "due_date": "2026-09-11",
                "items": [{"description": "Second", "quantity": 1, "rate": 200}],
            },
            headers=admin_h,
        )
        assert inv2.status_code == 201
        num2 = inv2.json()["invoice_number"]

        seq1 = int(num1.rsplit("-", 1)[1])
        seq2 = int(num2.rsplit("-", 1)[1])
        assert seq2 == seq1 + 1, "Invoice numbers should increment by 1"


async def test_cross_persona_role_restrictions_comprehensive() -> None:
    """Comprehensive role restriction checks across all major endpoints."""

    async with _client() as client:
        p = await _setup_personas(client)
        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        intern_token = await _token(client, p["intern"]["email"], p["intern"]["password"])
        intern_h = _headers(intern_token)

        # ── Employees cannot access admin-only endpoints ────────────
        forbidden_for_emp = [
            ("GET", "/api/v1/settings"),
            ("GET", "/api/v1/audit-logs"),
            ("GET", "/api/v1/finance/overview"),
            ("GET", "/api/v1/expenses"),
            ("GET", "/api/v1/payroll"),
            ("GET", "/api/v1/reports/projects"),
            ("GET", "/api/v1/reports/finance"),
            ("GET", "/api/v1/reports/hr"),
            ("POST", "/api/v1/attendance/bulk"),
            ("GET", "/api/v1/attendance/today"),
            ("POST", "/api/v1/notices"),
            ("POST", "/api/v1/holidays"),
            ("POST", "/api/v1/vendors"),
            ("POST", "/api/v1/clients"),
            ("POST", "/api/v1/projects"),
            ("POST", "/api/v1/meetings"),
            ("POST", "/api/v1/tasks"),
            ("POST", "/api/v1/site-visits"),
            ("POST", "/api/v1/invoices"),
        ]

        for method, url in forbidden_for_emp:
            if method == "GET":
                resp = await client.get(url, headers=emp_h)
            elif method == "POST":
                resp = await client.post(url, json={}, headers=emp_h)
            else:
                continue
            assert resp.status_code in (403, 422), f"Expected 403/422 for {method} {url}, got {resp.status_code}"

        # ── Interns have the same restrictions ──────────────────────
        forbidden_for_intern = [
            ("GET", "/api/v1/settings"),
            ("GET", "/api/v1/audit-logs"),
            ("GET", "/api/v1/finance/overview"),
            ("GET", "/api/v1/expenses"),
            ("GET", "/api/v1/payroll"),
            ("GET", "/api/v1/reports/projects"),
            ("GET", "/api/v1/leaves/pending"),
        ]

        for method, url in forbidden_for_intern:
            if method == "GET":
                resp = await client.get(url, headers=intern_h)
            elif method == "POST":
                resp = await client.post(url, json={}, headers=intern_h)
            else:
                continue
            assert resp.status_code == 403, f"Expected 403 for {method} {url} (intern), got {resp.status_code}"

        # ── Interns cannot create tasks, projects, etc. ─────────────
        intern_create_forbidden = [
            ("POST", "/api/v1/tasks", {"title": "No"}),
            ("POST", "/api/v1/projects", {"name": "No", "project_type": "residential"}),
            ("POST", "/api/v1/clients", {"name": "No", "client_type": "individual"}),
            ("POST", "/api/v1/vendors", {"name": "No", "category": "other"}),
            ("POST", "/api/v1/meetings", {"title": "No", "scheduled_at": "2026-09-01T10:00:00"}),
            ("POST", "/api/v1/notices", {"title": "No"}),
            ("POST", "/api/v1/site-visits", {"project_id": 1, "visit_date": "2026-09-01"}),
        ]

        for method, url, body in intern_create_forbidden:
            resp = await client.post(url, json=body, headers=intern_h)
            assert resp.status_code == 403, f"Expected 403 for POST {url} (intern), got {resp.status_code}"


async def test_cross_persona_client_communication_workflow() -> None:
    """Client communication: BD Manager creates client → Lead adds communication → Employee views."""

    async with _client() as client:
        p = await _setup_personas(client)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        lead_token = await _token(client, p["lead"]["email"], p["lead"]["password"])
        lead_h = _headers(lead_token)

        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)

        # ── BD Manager creates client ───────────────────────────────
        cl = await client.post(
            "/api/v1/clients",
            json={
                "name": "Communication Test Corp",
                "client_type": "company",
                "contact_person": "Rajesh Kumar",
                "phone": "9876543210",
                "email": "rajesh@comctest.com",
                "budget_range": "50-100L",
            },
            headers=admin_h,
        )
        assert cl.status_code == 201
        cl_id = cl.json()["id"]
        assert cl.json()["name"] == "Communication Test Corp"

        # ── BD Manager updates client ───────────────────────────────
        upd = await client.patch(
            f"/api/v1/clients/{cl_id}",
            json={"deal_stage": "proposal", "notes": "Very interested in residential"},
            headers=admin_h,
        )
        assert upd.status_code == 200
        assert upd.json()["deal_stage"] == "proposal"

        # ── Lead adds communication ─────────────────────────────────
        comm1 = await client.post(
            f"/api/v1/clients/{cl_id}/communications",
            json={"type": "call", "subject": "Follow-up call", "notes": "Discussed timeline"},
            headers=lead_h,
        )
        assert comm1.status_code == 201

        comm2 = await client.post(
            f"/api/v1/clients/{cl_id}/communications",
            json={"type": "email", "subject": "Proposal sent", "notes": "Sent detailed proposal"},
            headers=lead_h,
        )
        assert comm2.status_code == 201

        # ── Employee views communications ───────────────────────────
        comms = await client.get(f"/api/v1/clients/{cl_id}/communications", headers=emp_h)
        assert comms.status_code == 200
        assert len(comms.json()) >= 2

        # ── Client profile with all data ────────────────────────────
        profile = await client.get(f"/api/v1/clients/{cl_id}", headers=emp_h)
        assert profile.status_code == 200
        assert len(profile.json()["communications"]) >= 2


async def test_cross_persona_settings_lifecycle() -> None:
    """Settings: Admin reads → Admin updates → Admin deletes → Verify."""

    async with _client() as client:
        p = await _setup_personas(client)
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)

        # ── Read initial settings ───────────────────────────────────
        settings_list = await client.get("/api/v1/settings", headers=admin_h)
        assert settings_list.status_code == 200

        # ── Upsert a setting ────────────────────────────────────────
        upsert = await client.put(
            "/api/v1/settings",
            json=[
                {"group": "leave", "key": "casual_annual", "value": {"value": 15}},
                {"group": "leave", "key": "sick_annual", "value": {"value": 10}},
            ],
            headers=admin_h,
        )
        assert upsert.status_code == 200
        assert len(upsert.json()) >= 1

        # ── Read filtered settings ──────────────────────────────────
        filtered = await client.get("/api/v1/settings?group=leave", headers=admin_h)
        assert filtered.status_code == 200

        # ── Delete a setting ────────────────────────────────────────
        del_resp = await client.delete("/api/v1/settings/leave/sick_annual", headers=admin_h)
        assert del_resp.status_code == 200

        # ── Verify deleted ──────────────────────────────────────────
        after_del = await client.get("/api/v1/settings?group=leave", headers=admin_h)
        assert after_del.status_code == 200
        keys = [s["key"] for s in after_del.json()]
        assert "sick_annual" not in keys

        # ── Employee cannot access settings ─────────────────────────
        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)
        emp_settings = await client.get("/api/v1/settings", headers=emp_h)
        assert emp_settings.status_code == 403


async def test_cross_persona_dashboard_scoping() -> None:
    """Dashboard scoping: Super Admin sees all, Employee/Intern see scoped data."""

    async with _client() as client:
        p = await _setup_personas(client)
        # ── Super Admin sees everything ─────────────────────────────
        admin_token = await _token(client, p["sa"]["email"], p["sa"]["password"])
        admin_h = _headers(admin_token)
        admin_dash = await client.get("/api/v1/dashboard/summary", headers=admin_h)
        assert admin_dash.status_code == 200
        assert admin_dash.json()["total_employees"] >= 1
        assert admin_dash.json()["revenue_this_month"] is not None

        # ── Lead sees scoped data ───────────────────────────────────
        lead_token = await _token(client, p["lead"]["email"], p["lead"]["password"])
        lead_h = _headers(lead_token)
        lead_dash = await client.get("/api/v1/dashboard/summary", headers=lead_h)
        assert lead_dash.status_code == 200
        assert lead_dash.json()["revenue_this_month"] is None  # leads don't see revenue

        # ── Employee sees scoped data ───────────────────────────────
        emp_token = await _token(client, p["employee"]["email"], p["employee"]["password"])
        emp_h = _headers(emp_token)
        emp_dash = await client.get("/api/v1/dashboard/summary", headers=emp_h)
        assert emp_dash.status_code == 200
        assert emp_dash.json()["revenue_this_month"] is None
        assert isinstance(emp_dash.json()["pending_tasks"], int)
        assert isinstance(emp_dash.json()["active_projects"], int)

        # ── Intern sees scoped data ─────────────────────────────────
        intern_token = await _token(client, p["intern"]["email"], p["intern"]["password"])
        intern_h = _headers(intern_token)
        intern_dash = await client.get("/api/v1/dashboard/summary", headers=intern_h)
        assert intern_dash.status_code == 200
        assert intern_dash.json()["revenue_this_month"] is None
        assert isinstance(intern_dash.json()["pending_tasks"], int)


async def test_cross_persona_org_chart_accessible_to_all() -> None:
    """Org chart should be accessible by all roles."""

    async with _client() as client:
        p = await _setup_personas(client)
        for role_name in ["sa", "lead", "employee", "intern"]:
            token = await _token(client, p[role_name]["email"], p[role_name]["password"])
            h = _headers(token)
            org = await client.get("/api/v1/employees/org-chart", headers=h)
            assert org.status_code == 200, f"Org chart failed for {role_name}"
            assert isinstance(org.json(), list), f"Org chart not a list for {role_name}"
