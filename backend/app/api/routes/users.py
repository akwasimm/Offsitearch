from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.core.security import generate_email, generate_numeric_password, hash_password
from app.db.session import get_db
from app.models import Department, User
from app.schemas.users import UserAdminCreateOut, UserAdminOut, UserBriefOut, UserCreateIn, UserUpdateIn
from app.services.audit_service import log_audit
from app.utils.enums import UserRole

router = APIRouter(prefix="/users", tags=["users"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)
SuperAdminRoles = (UserRole.SUPER_ADMIN,)
LeadRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)

_ROLE_RANK = {
    UserRole.SUPER_ADMIN: 0,
    UserRole.ADMIN: 1,
    UserRole.PROJECT_LEAD: 2,
    UserRole.EMPLOYEE: 3,
    UserRole.INTERN: 4,
}


@router.get("", response_model=list[UserBriefOut])
async def list_users(
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    department_id: int | None = None,
    active_only: bool = True,
) -> list[UserBriefOut]:
    stmt = select(User, Department.name).outerjoin(Department, Department.id == User.department_id)
    if department_id is not None:
        stmt = stmt.where(User.department_id == department_id)
    if active_only:
        stmt = stmt.where(User.is_active.is_(True))
    stmt = stmt.order_by(User.name)
    result = await db.execute(stmt)

    rows: list[UserBriefOut] = []
    for user, department_name in result.all():
        rows.append(
            UserBriefOut(
                id=user.id,
                employee_id=user.employee_id,
                name=user.name,
                email=user.email,
                role=user.role,
                department_id=user.department_id,
                department=department_name,
                designation=user.designation,
                is_active=user.is_active,
            )
        )
    return rows


@router.post("", response_model=UserAdminCreateOut, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: UserCreateIn,
    current_user: Annotated[User, Depends(require_roles(*SuperAdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> UserAdminCreateOut:
    email = generate_email(payload.name, payload.date_of_joining)
    password = payload.password or generate_numeric_password()

    existing = await db.execute(select(User).where(User.email == email))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Generated email {email} already exists. Try a different name or date.",
        )
    if payload.employee_id:
        emp_exists = await db.execute(
            select(User).where(User.employee_id == payload.employee_id)
        )
        if emp_exists.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="Employee ID already in use"
            )
    if payload.department_id is not None:
        department = await db.get(Department, payload.department_id)
        if department is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    user = User(
        name=payload.name,
        email=email,
        contact_email=payload.contact_email,
        password_hash=hash_password(password),
        password_plain=password,
        role=payload.role,
        department_id=payload.department_id,
        designation=payload.designation,
        employee_id=payload.employee_id,
        phone=payload.phone,
        date_of_joining=payload.date_of_joining,
    )
    db.add(user)
    await db.flush()
    await log_audit(
        db,
        current_user,
        "create",
        "user",
        entity_id=str(user.id),
        details={"email": user.email, "role": user.role.value},
    )
    await db.commit()
    await db.refresh(user)
    admin_out = await _to_admin_out(db, user)
    return UserAdminCreateOut(**admin_out.model_dump(), generated_password=password)


async def _to_admin_out(db: AsyncSession, user: User) -> UserAdminOut:
    department_name = None
    if user.department_id is not None:
        department = await db.get(Department, user.department_id)
        department_name = department.name if department else None
    return UserAdminOut(
        id=user.id,
        employee_id=user.employee_id,
        name=user.name,
        email=user.email,
        contact_email=user.contact_email,
        role=user.role.value,
        department_id=user.department_id,
        department=department_name,
        designation=user.designation,
        is_active=user.is_active,
        phone=user.phone,
        date_of_joining=user.date_of_joining,
    )


@router.patch("/{user_id}", response_model=UserAdminOut)
async def update_user(
    user_id: int,
    payload: UserUpdateIn,
    current_user: Annotated[User, Depends(require_roles(*SuperAdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> UserAdminOut:
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if payload.name is not None:
        user.name = payload.name
    if payload.contact_email is not None:
        user.contact_email = payload.contact_email
    if payload.employee_id is not None and payload.employee_id != user.employee_id:
        emp_exists = await db.execute(
            select(User).where(User.employee_id == payload.employee_id)
        )
        if emp_exists.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="Employee ID already in use"
            )
        user.employee_id = payload.employee_id
    if payload.role is not None:
        user.role = payload.role
    if payload.department_id is not None:
        if payload.department_id == 0:
            user.department_id = None
        else:
            department = await db.get(Department, payload.department_id)
            if department is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND, detail="Department not found"
                )
            user.department_id = payload.department_id
    if payload.designation is not None:
        user.designation = payload.designation
    if payload.phone is not None:
        user.phone = payload.phone
    if payload.password is not None:
        user.password_hash = hash_password(payload.password)
        user.password_plain = payload.password
    if payload.is_active is not None:
        user.is_active = payload.is_active
    await log_audit(
        db,
        current_user,
        "update",
        "user",
        entity_id=str(user.id),
        details={
            "email": user.email,
            "role": user.role.value,
            "is_active": user.is_active,
            "password_reset": payload.password is not None,
        },
    )
    await db.commit()
    await db.refresh(user)
    return await _to_admin_out(db, user)


@router.get("/{user_id}/credentials")
async def get_user_credentials(
    user_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    target = await db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if target.id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot view your own credentials this way")
    if _ROLE_RANK[target.role] <= _ROLE_RANK[current_user.role]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot view credentials of users at or above your level")
    return {"user_id": target.id, "name": target.name, "email": target.email, "password": target.password_plain}
