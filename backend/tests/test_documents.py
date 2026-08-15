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

EMP_EMAIL = "doc.emp@studioerp.dev"
EMP_PASSWORD = "doc-emp-pass-123"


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
async def doc_employee():
    return await _create_user(EMP_EMAIL, EMP_PASSWORD, "Doc Employee", UserRole.EMPLOYEE)


async def test_folder_and_versioned_upload(doc_employee: User) -> None:
    async with _client() as client:
        token = await _login(client, EMP_EMAIL, EMP_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}

        folder = await client.post(
            "/api/v1/documents/folders",
            json={"name": "Permits"},
            headers=headers,
        )
        assert folder.status_code == 201
        folder_id = folder.json()["id"]

        upload = await client.post(
            "/api/v1/documents",
            headers=headers,
            files={"file": ("permit-drawing.pdf", b"PDF-CONTENT-V1", "application/pdf")},
            data={"folder_id": str(folder_id), "description": "Ground floor permit"},
        )
        assert upload.status_code == 201
        body = upload.json()
        doc_id = body["id"]
        assert body["name"] == "permit-drawing.pdf"
        assert body["file_type"] == "pdf"
        assert body["version"] == 1

        tree = await client.get("/api/v1/documents/tree", headers=headers)
        assert tree.status_code == 200
        assert any(
            node["name"] == "Permits" and node["id"] == folder_id for node in tree.json()
        )

        v2 = await client.post(
            f"/api/v1/documents/{doc_id}/versions",
            headers=headers,
            files={"file": ("permit-drawing.pdf", b"PDF-CONTENT-V2", "application/pdf")},
            data={"notes": "Revised after comments"},
        )
        assert v2.status_code == 200
        assert v2.json()["version"] == 2

        detail = await client.get(f"/api/v1/documents/{doc_id}", headers=headers)
        assert detail.status_code == 200
        versions = detail.json()["versions"]
        assert [v["version"] for v in versions] == [1, 2]
        assert versions[1]["notes"] == "Revised after comments"

        download = await client.get(f"/api/v1/documents/{doc_id}/download", headers=headers)
        assert download.status_code == 200
        assert download.content == b"PDF-CONTENT-V2"


async def test_search_metadata_and_share(doc_employee: User) -> None:
    async with _client() as client:
        token = await _login(client, EMP_EMAIL, EMP_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}

        upload = await client.post(
            "/api/v1/documents",
            headers=headers,
            files={"file": ("tower-elevation.pdf", b"ELEVATION", "application/pdf")},
            data={"tags": "facade,elevation"},
        )
        doc_id = upload.json()["id"]

        search = await client.get(
            "/api/v1/documents?q=tower", headers=headers
        )
        assert search.status_code == 200
        assert any(item["id"] == doc_id for item in search.json()["items"])

        patched = await client.patch(
            f"/api/v1/documents/{doc_id}",
            json={"description": "South elevation sheet", "access_level": "client"},
            headers=headers,
        )
        assert patched.status_code == 200
        assert patched.json()["description"] == "South elevation sheet"
        assert patched.json()["access_level"] == "client"

        share = await client.post(
            f"/api/v1/documents/{doc_id}/share",
            headers={"Authorization": f"Bearer {await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)}"},
        )
        assert share.status_code == 200
        token_link = share.json()["token"]

        shared_download = await client.get(f"/api/v1/documents/shared/{token_link}")
        assert shared_download.status_code == 200
        assert shared_download.content == b"ELEVATION"

        bad = await client.get("/api/v1/documents/shared/not-a-valid-token")
        assert bad.status_code == 403


async def test_document_delete_404(doc_employee: User) -> None:
    async with _client() as client:
        token = await _login(client, EMP_EMAIL, EMP_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}

        upload = await client.post(
            "/api/v1/documents",
            headers=headers,
            files={"file": ("temp-file.txt", b"TEMP", "text/plain")},
        )
        doc_id = upload.json()["id"]

        super_token = await _login(client, SUPERUSER_EMAIL, SUPERUSER_PASSWORD)
        admin_headers = {"Authorization": f"Bearer {super_token}"}
        deleted = await client.delete(f"/api/v1/documents/{doc_id}", headers=admin_headers)
        assert deleted.status_code == 204

        gone = await client.get(f"/api/v1/documents/{doc_id}", headers=headers)
        assert gone.status_code == 404
