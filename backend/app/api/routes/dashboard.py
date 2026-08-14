from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import Attendance, User
from app.services.attendance_service import now_local

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary")
async def summary(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(get_current_user)],
) -> dict:
    total_employees = await db.scalar(select(func.count()).select_from(User))
    present_today = await db.scalar(
        select(func.count())
        .select_from(Attendance)
        .where(
            Attendance.date == now_local().date(),
            Attendance.check_in_time.isnot(None),
        )
    )
    return {
        "total_employees": total_employees or 0,
        "present_today": present_today or 0,
        "active_projects": 0,
        "revenue_this_month": 0,
        "pending_tasks": 0,
    }
