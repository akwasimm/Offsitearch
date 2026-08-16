from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.db.session import get_db
from app.models import User
from app.services import finance_service
from app.utils.enums import UserRole

router = APIRouter(prefix="/finance", tags=["finance"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)


@router.get("/overview")
async def finance_overview(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    period: str = Query(default="month", pattern="^(month|quarter|year|all)$"),
    compare: bool = Query(default=False),
) -> dict:
    return await finance_service.finance_overview(db, period, compare=compare)
