"""Finance summary routes.

Endpoints: /finance — expense aggregates and financial overviews. Admin roles only.
"""
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import User
from app.schemas.common import PaginatedResponse
from app.schemas.finance import ExpenseCreate, ExpenseOut
from app.services import finance_service
from app.utils.shared import AdminRoles

router = APIRouter(prefix="/finance", tags=["finance"])


@router.get("/overview")
async def finance_overview(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    period: str = Query(default="month", pattern="^(month|quarter|year|all)$"),
    compare: bool = Query(default=False),
) -> dict:
    return await finance_service.finance_overview(db, period, compare=compare)


@router.get("/my-expenses", response_model=PaginatedResponse[ExpenseOut])
async def list_my_expenses(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    category: str | None = Query(default=None),
    project_id: int | None = Query(default=None),
    status_: str | None = Query(default=None, alias="status"),
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict:
    items, total = await finance_service.list_expenses(
        db, category, project_id, status_, month, year, paid_by=current_user.name, page=page, page_size=page_size
    )
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("/my-expenses", response_model=ExpenseOut, status_code=201)
async def create_my_expense(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    payload: ExpenseCreate,
) -> dict:
    payload.paid_by = current_user.name
    return await finance_service.create_expense(db, payload)
