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

FIN_ADMIN_EMAIL = "fin.admin@studioerp.dev"
FIN_ADMIN_PASSWORD = "fin-admin-pass-123"
FIN_EMP_EMAIL = "fin.emp@studioerp.dev"
FIN_EMP_PASSWORD = "fin-emp-pass-123"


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
async def fin_admin():
    return await _create_user(FIN_ADMIN_EMAIL, FIN_ADMIN_PASSWORD, "Finance Admin", UserRole.ADMIN)


@pytest.fixture(scope="session")
async def fin_employee():
    return await _create_user(FIN_EMP_EMAIL, FIN_EMP_PASSWORD, "Finance Employee", UserRole.EMPLOYEE)


async def _make_client(headers: dict) -> int:
    async with _client() as client:
        created = await client.post(
            "/api/v1/clients",
            json={"name": "Finance Client Ltd", "client_type": "company"},
            headers=headers,
        )
        assert created.status_code == 201
        return created.json()["id"]


async def _make_project(headers: dict, client_id: int) -> int:
    async with _client() as client:
        created = await client.post(
            "/api/v1/projects",
            json={
                "name": "Finance Test Tower",
                "project_type": "commercial",
                "client_id": client_id,
                "status": "draft",
            },
            headers=headers,
        )
        assert created.status_code == 201
        return created.json()["id"]


async def test_invoice_workflow_and_overview(fin_admin: User) -> None:
    async with _client() as client:
        token = await _login(client, FIN_ADMIN_EMAIL, FIN_ADMIN_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}

        client_id = await _make_client(headers)
        project_id = await _make_project(headers, client_id)

        created = await client.post(
            "/api/v1/invoices",
            json={
                "client_id": client_id,
                "project_id": project_id,
                "invoice_date": "2026-08-10",
                "due_date": "2026-09-10",
                "tax_percent": 18,
                "items": [
                    {"description": "Concept design", "quantity": 2, "rate": 500},
                    {"description": "Permit drawings", "quantity": 1, "rate": 500},
                ],
                "terms": "Net 30 days",
            },
            headers=headers,
        )
        assert created.status_code == 201
        body = created.json()
        assert body["invoice_number"].startswith("INV-2026-")
        assert float(body["subtotal"]) == pytest.approx(1500.0)
        assert float(body["tax_amount"]) == pytest.approx(270.0)
        assert float(body["total"]) == pytest.approx(1770.0)
        assert body["status"] == "draft"
        assert body["client_name"] == "Finance Client Ltd"
        invoice_id = body["id"]

        sent = await client.post(f"/api/v1/invoices/{invoice_id}/send", headers=headers)
        assert sent.status_code == 200
        assert sent.json()["status"] == "sent"

        partial = await client.post(
            f"/api/v1/invoices/{invoice_id}/payment",
            json={"amount": 1000, "method": "bank_transfer", "payment_date": "2026-08-12"},
            headers=headers,
        )
        assert partial.status_code == 200
        assert partial.json()["status"] == "partial"
        assert float(partial.json()["paid_amount"]) == pytest.approx(1000.0)

        paid = await client.post(
            f"/api/v1/invoices/{invoice_id}/payment",
            json={"amount": 770, "method": "upi"},
            headers=headers,
        )
        assert paid.status_code == 200
        assert paid.json()["status"] == "paid"

        pdf = await client.get(f"/api/v1/invoices/{invoice_id}/pdf", headers=headers)
        assert pdf.status_code == 200
        assert pdf.headers["content-type"].startswith("application/pdf")
        assert pdf.content.startswith(b"%PDF")

        detail = await client.get(f"/api/v1/invoices/{invoice_id}", headers=headers)
        assert detail.status_code == 200
        assert len(detail.json()["items"]) == 2

        overview = await client.get("/api/v1/finance/overview?period=month", headers=headers)
        assert overview.status_code == 200
        data = overview.json()
        assert float(data["invoiced"]) >= 1770.0
        assert float(data["received"]) >= 1770.0
        assert float(data["profit"]) == pytest.approx(
            float(data["received"]) - float(data["expenses"])
        )


async def test_employee_cannot_access_finance(fin_employee: User) -> None:
    async with _client() as client:
        token = await _login(client, FIN_EMP_EMAIL, FIN_EMP_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.post(
            "/api/v1/invoices",
            json={
                "client_id": 1,
                "invoice_date": "2026-08-10",
                "due_date": "2026-09-10",
                "items": [{"description": "Nope", "quantity": 1, "rate": 10}],
            },
            headers=headers,
        )
        assert response.status_code == 403
        overview = await client.get("/api/v1/finance/overview", headers=headers)
        assert overview.status_code == 403


async def test_expenses_and_overview(fin_admin: User) -> None:
    async with _client() as client:
        token = await _login(client, FIN_ADMIN_EMAIL, FIN_ADMIN_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}

        approved = await client.post(
            "/api/v1/expenses",
            data={
                "category": "material",
                "description": "HPL sheets",
                "amount": "250.50",
                "paid_by": "A. Rao",
            },
            files={"file": ("receipt.pdf", b"%PDF-1.4 sample receipt", "application/pdf")},
            headers=headers,
        )
        assert approved.status_code == 201
        approved_id = approved.json()["id"]
        assert approved.json()["status"] == "pending"
        assert approved.json()["receipt_path"] is not None

        decision = await client.patch(
            f"/api/v1/expenses/{approved_id}/approve",
            json={"approve": True},
            headers=headers,
        )
        assert decision.status_code == 200
        assert decision.json()["status"] == "approved"

        rejected = await client.post(
            "/api/v1/expenses",
            data={"category": "travel", "description": "Site cab", "amount": "100.00"},
            headers=headers,
        )
        assert rejected.status_code == 201
        rejected_id = rejected.json()["id"]
        rejected_decision = await client.patch(
            f"/api/v1/expenses/{rejected_id}/approve",
            json={"approve": False},
            headers=headers,
        )
        assert rejected_decision.json()["status"] == "rejected"

        listing = await client.get("/api/v1/expenses", headers=headers)
        assert listing.status_code == 200
        assert len(listing.json()) >= 2

        overview = await client.get("/api/v1/finance/overview?period=month", headers=headers)
        data = overview.json()
        assert float(data["expenses"]) >= 250.50
        assert data["expense_count"] >= 1
