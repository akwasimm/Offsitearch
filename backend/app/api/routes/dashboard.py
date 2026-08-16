from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import Attendance, Invoice, Project, Task, User
from app.services import project_service
from app.services.attendance_service import now_local
from app.utils.enums import (
    InvoiceStatus,
    ProjectStatus,
    STAFF_ROLES,
    TaskStatus,
    UserRole,
)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

_MONEY_ROLES = (UserRole.SUPER_ADMIN, UserRole.ADMIN)
_SELF_SERVICE_ROLES = (UserRole.EMPLOYEE, UserRole.INTERN)
_ACTIVE_PROJECT_STATUSES = (
    ProjectStatus.DRAFT,
    ProjectStatus.CONCEPT,
    ProjectStatus.DESIGN,
    ProjectStatus.UNDER_REVIEW,
    ProjectStatus.IN_CONSTRUCTION,
)
_OPEN_TASK_STATUSES = (
    TaskStatus.TODO,
    TaskStatus.IN_PROGRESS,
    TaskStatus.REVIEW,
    TaskStatus.BLOCKED,
)


@router.get("/summary")
async def summary(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> dict:
    staff_filter = [User.is_active.is_(True), User.role.in_(STAFF_ROLES)]

    total_employees = await db.scalar(
        select(func.count()).select_from(User).where(*staff_filter)
    )
    present_today = await db.scalar(
        select(func.count())
        .select_from(Attendance)
        .join(User, User.id == Attendance.user_id)
        .where(
            *staff_filter,
            Attendance.date == now_local().date(),
            Attendance.check_in_time.isnot(None),
        )
    )

    scope_user_id = current_user.id if current_user.role in _SELF_SERVICE_ROLES else None

    active_projects_stmt = select(func.count(Project.id)).where(
        Project.is_active.is_(True),
        Project.status.in_(_ACTIVE_PROJECT_STATUSES),
    )
    if scope_user_id is not None:
        active_projects_stmt = active_projects_stmt.where(
            project_service.scope_condition(scope_user_id)
        )
    active_projects = await db.scalar(active_projects_stmt)

    pending_tasks_stmt = select(func.count(Task.id)).where(
        Task.is_active.is_(True),
        Task.status.in_(_OPEN_TASK_STATUSES),
    )
    if scope_user_id is not None:
        pending_tasks_stmt = pending_tasks_stmt.where(Task.assigned_to == scope_user_id)
    pending_tasks = await db.scalar(pending_tasks_stmt)

    revenue_this_month = None
    if current_user.role in _MONEY_ROLES:
        month_start = now_local().date().replace(day=1)
        revenue_this_month = await db.scalar(
            select(func.coalesce(func.sum(Invoice.paid_amount), 0)).where(
                Invoice.invoice_date >= month_start,
                Invoice.status != InvoiceStatus.CANCELLED,
            )
        )

    return {
        "total_employees": total_employees or 0,
        "present_today": present_today or 0,
        "active_projects": active_projects or 0,
        "revenue_this_month": revenue_this_month,
        "pending_tasks": pending_tasks or 0,
    }
