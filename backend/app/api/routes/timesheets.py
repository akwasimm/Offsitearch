from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import Timesheet, User
from app.schemas.timesheet import TimesheetOut, TimesheetSubmitIn
from app.services import timesheet_service
from app.utils.enums import UserRole
from app.utils.errors import TimesheetError

router = APIRouter(prefix="/timesheets", tags=["timesheets"])

ApproverRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)


def _timesheet_error(exc: TimesheetError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


async def _get_or_404(db: AsyncSession, timesheet_id: int) -> Timesheet:
    timesheet = await db.get(Timesheet, timesheet_id)
    if timesheet is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Timesheet not found")
    return timesheet


class RejectIn(BaseModel):
    reason: str = Field(min_length=1, max_length=500)


@router.get("/mine", response_model=TimesheetOut)
async def my_timesheet(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    week_start: date = Query(default_factory=lambda: date.today()),
) -> dict:
    try:
        return await timesheet_service.get_mine(db, current_user.id, week_start)
    except TimesheetError as exc:
        raise _timesheet_error(exc) from exc


@router.post("/mine", response_model=TimesheetOut)
async def save_my_timesheet(
    payload: TimesheetSubmitIn,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    week_start: date = Query(default_factory=lambda: date.today()),
) -> dict:
    try:
        return await timesheet_service.save_or_submit(db, current_user.id, week_start, payload)
    except TimesheetError as exc:
        raise _timesheet_error(exc) from exc


@router.get("/pending")
async def pending_timesheets(
    current_user: Annotated[User, Depends(require_roles(*ApproverRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict:
    items, total = await timesheet_service.list_pending(db, page, page_size)
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/{timesheet_id}", response_model=TimesheetOut)
async def get_timesheet(
    timesheet_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    timesheet = await _get_or_404(db, timesheet_id)
    if timesheet.user_id != current_user.id and current_user.role not in ApproverRoles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed")
    try:
        return await timesheet_service.get_timesheet(db, timesheet_id)
    except TimesheetError as exc:
        raise _timesheet_error(exc) from exc


@router.post("/{timesheet_id}/approve", response_model=TimesheetOut)
async def approve_timesheet(
    timesheet_id: int,
    current_user: Annotated[User, Depends(require_roles(*ApproverRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    timesheet = await _get_or_404(db, timesheet_id)
    try:
        return await timesheet_service.approve(db, timesheet, current_user)
    except TimesheetError as exc:
        raise _timesheet_error(exc) from exc


@router.post("/{timesheet_id}/reject", response_model=TimesheetOut)
async def reject_timesheet(
    timesheet_id: int,
    payload: RejectIn,
    current_user: Annotated[User, Depends(require_roles(*ApproverRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    timesheet = await _get_or_404(db, timesheet_id)
    try:
        return await timesheet_service.reject(db, timesheet, current_user, payload.reason)
    except TimesheetError as exc:
        raise _timesheet_error(exc) from exc
