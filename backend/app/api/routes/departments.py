from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import User
from app.schemas.employee import (
    DepartmentCreate,
    DepartmentOut,
    DepartmentUpdate,
)
from app.services import employee_service
from app.services.audit_service import log_audit
from app.utils.enums import UserRole

router = APIRouter(prefix="/departments", tags=["departments"])


@router.get("", response_model=list[DepartmentOut])
async def list_departments(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[dict]:
    return await employee_service.list_departments(db)


@router.post("", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
async def create_department(
    payload: DepartmentCreate,
    current_user: Annotated[User, Depends(require_roles(UserRole.SUPER_ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from app.models import Department

    exists = await db.execute(Department.__table__.select().where(Department.name == payload.name))
    if exists.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Department already exists"
        )
    dept = Department(**payload.model_dump())
    db.add(dept)
    await db.commit()
    await db.refresh(dept)
    await log_audit(db, current_user, "create", "department", entity_id=str(dept.id))
    return dept


@router.patch("/{department_id}", response_model=DepartmentOut)
async def update_department(
    department_id: int,
    payload: DepartmentUpdate,
    current_user: Annotated[User, Depends(require_roles(UserRole.SUPER_ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from app.models import Department

    dept = await db.get(Department, department_id)
    if dept is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(dept, field, value)
    await db.commit()
    await db.refresh(dept)
    await log_audit(db, current_user, "update", "department", entity_id=str(department_id))
    return dept


@router.delete("/{department_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_department(
    department_id: int,
    current_user: Annotated[User, Depends(require_roles(UserRole.SUPER_ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from sqlalchemy import func, select

    from app.models import Department, User

    dept = await db.get(Department, department_id)
    if dept is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    member_count = (
        await db.execute(select(func.count(User.id)).where(User.department_id == department_id))
    ).scalar()
    if member_count and member_count > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete department — {member_count} employee{'s' if member_count != 1 else ''} still assigned. Reassign them first.",
        )
    await db.delete(dept)
    await db.commit()
    await log_audit(db, current_user, "delete", "department", entity_id=str(department_id))
