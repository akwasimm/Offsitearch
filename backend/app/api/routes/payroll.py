from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.db.session import get_db
from app.models import User
from app.schemas.payroll import PayrollRunOut
from app.services import payroll_service
from app.utils.enums import UserRole
from app.utils.errors import PayrollError
from app.utils.shared import now_local

router = APIRouter(prefix="/payroll", tags=["payroll"])

SuperAdminRoles = (UserRole.SUPER_ADMIN,)


def _payroll_error(exc: PayrollError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


class ProcessPayrollIn(BaseModel):
    month: int = Field(ge=1, le=12)
    year: int = Field(ge=2020, le=2100)


@router.get("", response_model=PayrollRunOut)
async def get_payroll(
    current_user: Annotated[User, Depends(require_roles(*SuperAdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    month: int = Query(default_factory=lambda: now_local().date().month, ge=1, le=12),
    year: int = Query(default_factory=lambda: now_local().date().year, ge=2020, le=2100),
) -> dict:
    return await payroll_service.get_run(db, month, year)


@router.post("/process", response_model=PayrollRunOut)
async def process_payroll(
    payload: ProcessPayrollIn,
    current_user: Annotated[User, Depends(require_roles(*SuperAdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        return await payroll_service.process_run(db, payload.month, payload.year, current_user)
    except PayrollError as exc:
        raise _payroll_error(exc) from exc


@router.get("/{month}/{year}/payslips/{user_id}")
async def download_payslip(
    month: int,
    year: int,
    user_id: int,
    current_user: Annotated[User, Depends(require_roles(*SuperAdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    try:
        content, filename = await payroll_service.get_payslip(db, month, year, user_id)
    except PayrollError as exc:
        raise _payroll_error(exc) from exc
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
