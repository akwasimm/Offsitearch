"""Report generation routes.

Endpoints: /reports — attendance, expense, and project reports with JSON/CSV/XLSX export. Admin roles only.
"""
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.db.session import get_db
from app.models import User
from app.services import reports_service
from app.utils.shared import AdminRoles, now_local

router = APIRouter(prefix="/reports", tags=["reports"])

_FORMAT_PATTERN = "^(json|csv|xlsx)$"


def _export_response(
    title: str, summary: dict, columns: list[str], rows: list[list], format: str
) -> Response:
    if format == "csv":
        content = reports_service._to_csv(columns, rows)
        return Response(
            content=content,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{title.replace(" ", "_").lower()}.csv"'},
        )
    content = reports_service._to_xlsx(title, summary, columns, rows)
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": f'attachment; filename="{title.replace(" ", "_").lower()}.xlsx"'
        },
    )


@router.get("/projects")
async def projects_report(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    status: str | None = Query(default=None),
    project_type: str | None = Query(default=None),
    format: str = Query(default="json", pattern=_FORMAT_PATTERN),
):
    report = await reports_service.projects_report(db, status, project_type)
    columns = [
        "project_code",
        "name",
        "client_name",
        "project_type",
        "status",
        "progress_pct",
        "budget",
        "studio_fee",
        "expenses",
        "hours_logged",
    ]
    rows = [[row[c] for c in columns] for row in report["rows"]]
    if format != "json":
        return _export_response(report["title"], report["summary"], columns, rows, format)
    return report


@router.get("/finance")
async def finance_report(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    period: str = Query(default="month", pattern="^(month|quarter|year|all)$"),
    format: str = Query(default="json", pattern=_FORMAT_PATTERN),
):
    report = await reports_service.finance_report(db, period)
    columns = [
        "invoice_number",
        "client_name",
        "invoice_date",
        "due_date",
        "total",
        "paid_amount",
        "outstanding",
        "status",
    ]
    rows = [[row[c] for c in columns] for row in report["rows"]]
    if format != "json":
        return _export_response(report["title"], report["summary"], columns, rows, format)
    return report


@router.get("/hr")
async def hr_report(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    month: int = Query(default_factory=lambda: now_local().date().month, ge=1, le=12),
    year: int = Query(default_factory=lambda: now_local().date().year, ge=2000, le=2100),
    format: str = Query(default="json", pattern=_FORMAT_PATTERN),
):
    report = await reports_service.hr_report(db, month, year)
    columns = [
        "employee_id",
        "name",
        "department",
        "designation",
        "role",
        "present_days",
        "absent_days",
        "attendance_pct",
        "leave_days_ytd",
    ]
    rows = [[row[c] for c in columns] for row in report["rows"]]
    if format != "json":
        return _export_response(report["title"], report["summary"], columns, rows, format)
    return report
