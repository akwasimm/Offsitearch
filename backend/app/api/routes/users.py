from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.db.session import get_db
from app.models import Department, User
from app.schemas.users import UserBriefOut
from app.utils.enums import UserRole

router = APIRouter(prefix="/users", tags=["users"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)


@router.get("", response_model=list[UserBriefOut])
async def list_users(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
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
        row = UserBriefOut.model_validate(user)
        rows.append(row.model_copy(update={"department": department_name}))
    return rows
