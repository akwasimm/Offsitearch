from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import User
from app.services.audit_service import log_audit
from app.schemas.common import PaginatedResponse
from app.schemas.employee import (
    DocumentOut,
    EmployeeCreate,
    EmployeeCreateOut,
    EmployeePage,
    EmployeeUpdate,
    OrgChartNode,
    ProfileOut,
    SalaryOut,
    SalaryUpdate,
)
from app.schemas.leave import LeaveOut
from app.services import employee_service, leave_service
from app.utils.enums import UserRole
from app.utils.errors import EmployeeError

router = APIRouter(prefix="/employees", tags=["employees"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)
LeadRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)


def _employee_error(exc: EmployeeError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


async def _get_or_404(db: AsyncSession, user_id: int) -> User:
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    return user


@router.get("", response_model=EmployeePage)
async def list_employees(
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    search: str | None = Query(default=None, max_length=100),
    department_id: int | None = None,
    role: str | None = None,
    skill: str | None = Query(default=None, max_length=50),
    active_only: bool = True,
    inactive_only: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> EmployeePage:
    items, total = await employee_service.list_employees(
        db, search, department_id, role, skill, active_only, inactive_only, page, page_size
    )
    return EmployeePage(items=items, total=total, page=page, page_size=page_size)


@router.get("/skills", response_model=list[str])
async def list_skills(
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[str]:
    return await employee_service.list_skills(db)


@router.get("/org-chart", response_model=list[OrgChartNode])
async def org_chart(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[dict]:
    return await employee_service.org_chart(db)


@router.post("", response_model=EmployeeCreateOut, status_code=status.HTTP_201_CREATED)
async def create_employee(
    payload: EmployeeCreate,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> EmployeeCreateOut:
    if payload.role == UserRole.SUPER_ADMIN and current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a super admin can create super admin users",
        )
    try:
        user, password = await employee_service.create_employee(db, payload)
    except EmployeeError as exc:
        raise _employee_error(exc) from exc
    await log_audit(db, current_user, "create", "employee", entity_id=str(user.id))
    from app.services.email_service import send_welcome_email
    await send_welcome_email(user.email, user.name, password)
    profile = await employee_service.get_profile(db, user.id)
    return EmployeeCreateOut(**profile, generated_password=password)


@router.get("/{user_id}", response_model=ProfileOut)
async def get_employee(
    user_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    if current_user.role not in LeadRoles and current_user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )
    try:
        return await employee_service.get_profile(db, user_id)
    except EmployeeError as exc:
        raise _employee_error(exc) from exc


@router.patch("/{user_id}", response_model=ProfileOut)
async def update_employee(
    user_id: int,
    payload: EmployeeUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ProfileOut:
    is_admin = current_user.role in AdminRoles
    is_lead = current_user.role == UserRole.PROJECT_LEAD
    if not (is_admin or is_lead or (current_user.id == user_id and current_user.role != UserRole.INTERN)):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )
    target = await _get_or_404(db, user_id)
    if "is_active" in payload.model_dump(exclude_unset=True) and current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a super admin can activate or deactivate an employee",
        )
    if "role" in payload.model_dump(exclude_unset=True) and current_user.role not in AdminRoles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a super admin or admin can change an employee's role",
        )
    if payload.role == UserRole.SUPER_ADMIN and current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a super admin can assign the super admin role",
        )
    try:
        updated = await employee_service.update_employee(
            db, target, payload, current_user, allow_full=(is_admin or is_lead)
        )
    except EmployeeError as exc:
        raise _employee_error(exc) from exc
    await log_audit(db, current_user, "update", "employee", entity_id=str(user_id))
    return ProfileOut.model_validate(await employee_service.get_profile(db, updated.id))


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_employee(
    user_id: int,
    current_user: Annotated[User, Depends(require_roles(UserRole.SUPER_ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    target = await _get_or_404(db, user_id)
    await employee_service.soft_delete(db, target)
    await log_audit(db, current_user, "delete", "employee", entity_id=str(user_id))


@router.get("/{user_id}/attendance-summary")
async def attendance_summary(
    user_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None, ge=2000, le=2100),
) -> dict:
    ref = leave_service.now_local()
    month = month or ref.month
    year = year or ref.year
    return await employee_service.get_attendance_summary(db, user_id, month, year)


@router.get("/{user_id}/salary", response_model=SalaryOut)
async def get_salary(
    user_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    salary = await employee_service.get_salary(db, user_id)
    if salary is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No salary record yet")
    return salary


@router.put("/{user_id}/salary", response_model=SalaryOut)
async def put_salary(
    user_id: int,
    payload: SalaryUpdate,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await employee_service.upsert_salary(db, user_id, payload)
    await log_audit(db, current_user, "upsert", "salary", entity_id=str(user_id))
    return result


@router.get("/{user_id}/documents", response_model=PaginatedResponse[DocumentOut])
async def list_documents(
    user_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict:
    if current_user.role not in LeadRoles and current_user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )
    items, total = await employee_service.list_documents(db, user_id, page, page_size)
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post(
    "/{user_id}/documents", response_model=DocumentOut, status_code=status.HTTP_201_CREATED
)
async def upload_document(
    user_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    file: UploadFile,
    doc_type: str = Query(default="other", max_length=40),
) -> dict:
    content = await file.read()
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty file")
    from app.utils.upload import ALLOWED_DOCUMENT_EXTENSIONS, validate_upload
    validate_upload(file, content, allowed=ALLOWED_DOCUMENT_EXTENSIONS, label="document")
    result = await employee_service.store_document(
        db, user_id, current_user, doc_type, file.filename or "document", content
    )
    await log_audit(db, current_user, "create", "employee_document", entity_id=str(user_id))
    return result


@router.get("/{user_id}/documents/{doc_id}/download")
async def download_document(
    user_id: int,
    doc_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from app.models import EmployeeDocument

    if current_user.role not in LeadRoles and current_user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )
    doc = (
        (
            await db.execute(
                select(EmployeeDocument).where(
                    EmployeeDocument.id == doc_id, EmployeeDocument.user_id == user_id
                )
            )
        )
        .scalars()
        .first()
    )
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    from app.core.storage import get_storage

    storage = get_storage()
    try:
        content = await storage.download(doc.file_path)
    except Exception:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File missing from storage")
    return Response(
        content=content,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{doc.file_name}"'},
    )


@router.delete(
    "/{user_id}/documents/{doc_id}", status_code=status.HTTP_200_OK
)
async def delete_document(
    user_id: int,
    doc_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from app.models import EmployeeDocument

    doc = (
        (
            await db.execute(
                select(EmployeeDocument).where(
                    EmployeeDocument.id == doc_id, EmployeeDocument.user_id == user_id
                )
            )
        )
        .scalars()
        .first()
    )
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    await employee_service.delete_document(db, doc)
    await log_audit(db, current_user, "delete", "employee_document", entity_id=str(doc_id))
    return {"message": "Document deleted"}


@router.get("/{user_id}/leaves", response_model=PaginatedResponse[LeaveOut])
async def employee_leaves(
    user_id: int,
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict:
    await _get_or_404(db, user_id)
    items, total = await leave_service.list_mine(db, user_id, page, page_size)
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)
