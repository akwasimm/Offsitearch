from datetime import date, datetime, timezone, timedelta
from decimal import Decimal

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Project, Task, Timesheet, TimesheetEntry, User
from app.schemas.timesheet import TimesheetSubmitIn
from app.utils.enums import TimesheetStatus
from app.utils.errors import TimesheetError


def week_start_for(value: date) -> date:
    return value - timedelta(days=value.weekday())


def _entry_dict(
    entry: TimesheetEntry, project_name: str | None = None, task_title: str | None = None
) -> dict:
    return {
        "id": entry.id,
        "timesheet_id": entry.timesheet_id,
        "project_id": entry.project_id,
        "project_name": project_name,
        "task_id": entry.task_id,
        "task_title": task_title,
        "date": entry.date,
        "hours": entry.hours,
        "description": entry.description,
    }


def _timesheet_dict(
    timesheet: Timesheet,
    user_name: str | None = None,
    entries: list[tuple[TimesheetEntry, str | None, str | None]] | None = None,
) -> dict:
    total = sum((entry.hours for entry, _, _ in (entries or [])), Decimal("0"))
    return {
        "id": timesheet.id,
        "user_id": timesheet.user_id,
        "user_name": user_name,
        "week_start": timesheet.week_start,
        "status": timesheet.status.value,
        "submitted_at": timesheet.submitted_at,
        "approved_by": timesheet.approved_by,
        "approved_at": timesheet.approved_at,
        "rejection_reason": timesheet.rejection_reason,
        "total_hours": total,
        "entries": [
            _entry_dict(entry, project_name, task_title)
            for entry, project_name, task_title in (entries or [])
        ],
    }


async def _entries_for(
    db: AsyncSession, timesheet_id: int
) -> list[tuple[TimesheetEntry, str | None, str | None]]:
    rows = (
        await db.execute(
            select(TimesheetEntry, Project.name, Task.title)
            .outerjoin(Project, Project.id == TimesheetEntry.project_id)
            .outerjoin(Task, Task.id == TimesheetEntry.task_id)
            .where(TimesheetEntry.timesheet_id == timesheet_id)
            .order_by(TimesheetEntry.date)
        )
    ).all()
    return [(entry, project_name, task_title) for entry, project_name, task_title in rows]


async def get_timesheet(db: AsyncSession, timesheet_id: int) -> dict:
    row = (
        await db.execute(
            select(Timesheet, User.name)
            .join(User, User.id == Timesheet.user_id)
            .where(Timesheet.id == timesheet_id)
        )
    ).first()
    if row is None:
        raise TimesheetError("Timesheet not found", 404)
    timesheet, user_name = row
    entries = await _entries_for(db, timesheet.id)
    return _timesheet_dict(timesheet, user_name, entries)


async def get_mine(db: AsyncSession, user_id: int, week_start: date) -> dict:
    week = week_start_for(week_start)
    timesheet = (
        await db.execute(
            select(Timesheet).where(Timesheet.user_id == user_id, Timesheet.week_start == week)
        )
    ).scalar_one_or_none()
    if timesheet is None:
        timesheet = Timesheet(user_id=user_id, week_start=week, status=TimesheetStatus.DRAFT)
        db.add(timesheet)
        await db.commit()
        await db.refresh(timesheet)
    user = await db.get(User, user_id)
    entries = await _entries_for(db, timesheet.id)
    return _timesheet_dict(timesheet, user.name if user else None, entries)


async def _validate_entries(
    db: AsyncSession, entries, allowed_project_ids: list[int] | None = None
) -> None:
    for entry in entries:
        if entry.project_id is not None:
            project = await db.get(Project, entry.project_id)
            if project is None or not project.is_active:
                raise TimesheetError(f"Project {entry.project_id} not found", 404)
            if allowed_project_ids is not None and entry.project_id not in allowed_project_ids:
                raise TimesheetError(
                    "You can only log time against projects you are part of", 403
                )
        if entry.task_id is not None:
            task = await db.get(Task, entry.task_id)
            if task is None or not task.is_active:
                raise TimesheetError(f"Task {entry.task_id} not found", 404)


async def save_or_submit(
    db: AsyncSession,
    user_id: int,
    week_start: date,
    payload: TimesheetSubmitIn,
    allowed_project_ids: list[int] | None = None,
) -> dict:
    week = week_start_for(week_start)
    timesheet = (
        await db.execute(
            select(Timesheet).where(Timesheet.user_id == user_id, Timesheet.week_start == week)
        )
    ).scalar_one_or_none()
    if timesheet is None:
        timesheet = Timesheet(user_id=user_id, week_start=week, status=TimesheetStatus.DRAFT)
        db.add(timesheet)
        await db.flush()

    if timesheet.status in (TimesheetStatus.APPROVED, TimesheetStatus.SUBMITTED):
        raise TimesheetError(
            f"Cannot edit a timesheet that is already {timesheet.status.value}", 409
        )

    await _validate_entries(db, payload.entries, allowed_project_ids)

    if payload.entries:
        existing = {entry.id: entry for entry, _, _ in (await _entries_for(db, timesheet.id))}
        for item in payload.entries:
            entry = existing.pop(item.id, None) if item.id else None
            if entry is None:
                entry = TimesheetEntry(timesheet_id=timesheet.id)
                db.add(entry)
            entry.project_id = item.project_id
            entry.task_id = item.task_id
            entry.date = item.date
            entry.hours = item.hours
            entry.description = item.description
        for stale in existing.values():
            await db.delete(stale)

    if payload.submit:
        entries = await _entries_for(db, timesheet.id)
        if not entries:
            raise TimesheetError("Add at least one entry before submitting", 409)
        timesheet.status = TimesheetStatus.SUBMITTED
        timesheet.submitted_at = datetime.now(timezone.utc)
        timesheet.rejection_reason = None

    await db.commit()
    await db.refresh(timesheet)
    return await get_timesheet(db, timesheet.id)


async def _lead_scope_cond(db: AsyncSession, lead_user_id: int):
    subq = (
        select(TimesheetEntry.timesheet_id)
        .join(Project, Project.id == TimesheetEntry.project_id)
        .where(Project.project_lead_id == lead_user_id)
        .distinct()
    )
    return and_(
        Timesheet.user_id != lead_user_id,
        Timesheet.id.in_(subq),
    )


async def list_pending(
    db: AsyncSession, page: int, page_size: int, scope_user_id: int | None = None
) -> tuple[list[dict], int]:
    base_cond = Timesheet.status == TimesheetStatus.SUBMITTED
    count_stmt = select(func.count(Timesheet.id)).where(base_cond)
    if scope_user_id is not None:
        cond = await _lead_scope_cond(db, scope_user_id)
        count_stmt = count_stmt.where(cond)
    total = (await db.execute(count_stmt)).scalar_one()
    rows_stmt = (
        select(Timesheet, User.name)
        .join(User, User.id == Timesheet.user_id)
        .where(base_cond)
        .order_by(Timesheet.submitted_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    if scope_user_id is not None:
        rows_stmt = rows_stmt.where(await _lead_scope_cond(db, scope_user_id))
    rows = (await db.execute(rows_stmt)).all()
    items = []
    for timesheet, user_name in rows:
        entries = await _entries_for(db, timesheet.id)
        items.append(_timesheet_dict(timesheet, user_name, entries))
    return items, total


async def _recompute_project_hours(db: AsyncSession) -> None:
    rows = (
        await db.execute(
            select(
                TimesheetEntry.project_id,
                func.coalesce(func.sum(TimesheetEntry.hours), 0),
            )
            .join(Timesheet, Timesheet.id == TimesheetEntry.timesheet_id)
            .where(Timesheet.status == TimesheetStatus.APPROVED)
            .where(TimesheetEntry.project_id.is_not(None))
            .group_by(TimesheetEntry.project_id)
        )
    ).all()
    totals = {project_id: hours for project_id, hours in rows}
    projects = (await db.execute(select(Project))).scalars().all()
    for project in projects:
        project.hours_logged = totals.get(project.id, Decimal("0"))
    await db.flush()


async def lead_can_approve(db: AsyncSession, timesheet: Timesheet, lead_user_id: int) -> bool:
    if timesheet.user_id == lead_user_id:
        return False
    exists = (
        await db.execute(
            select(TimesheetEntry.id)
            .join(Project, Project.id == TimesheetEntry.project_id)
            .where(
                TimesheetEntry.timesheet_id == timesheet.id,
                Project.project_lead_id == lead_user_id,
            )
            .limit(1)
        )
    ).scalar_one_or_none()
    return exists is not None


async def approve(db: AsyncSession, timesheet: Timesheet, approver: User) -> dict:
    if timesheet.status != TimesheetStatus.SUBMITTED:
        raise TimesheetError("Only submitted timesheets can be approved", 409)
    timesheet.status = TimesheetStatus.APPROVED
    timesheet.approved_by = approver.id
    timesheet.approved_at = datetime.now(timezone.utc)
    timesheet.rejection_reason = None
    await _recompute_project_hours(db)
    await db.commit()
    await db.refresh(timesheet)
    return await get_timesheet(db, timesheet.id)


async def reject(db: AsyncSession, timesheet: Timesheet, approver: User, reason: str) -> dict:
    if not reason:
        raise TimesheetError("Rejection reason is required", 422)
    if timesheet.status != TimesheetStatus.SUBMITTED:
        raise TimesheetError("Only submitted timesheets can be rejected", 409)
    timesheet.status = TimesheetStatus.REJECTED
    timesheet.approved_by = approver.id
    timesheet.approved_at = datetime.now(timezone.utc)
    timesheet.rejection_reason = reason
    await db.commit()
    await db.refresh(timesheet)
    return await get_timesheet(db, timesheet.id)
