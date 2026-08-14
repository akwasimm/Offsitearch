from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary")
async def summary(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(get_current_user)],
) -> dict:
    total_employees = await db.scalar(select(func.count()).select_from(User))
    return {
        "total_employees": total_employees or 0,
        "present_today": 0,
        "active_projects": 0,
        "revenue_this_month": 0,
        "pending_tasks": 0,
    }
