from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Response,
    UploadFile,
    status,
)
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.db.session import get_db
from app.models import Expense, User
from app.schemas.common import PaginatedResponse
from app.schemas.finance import ExpenseCreate, ExpenseDecisionIn, ExpenseOut
from app.services import finance_service
from app.services.audit_service import log_audit
from app.utils.enums import UserRole
from app.utils.errors import FinanceError

router = APIRouter(prefix="/expenses", tags=["expenses"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)


def _finance_error(exc: FinanceError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


async def _get_expense_or_404(db: AsyncSession, expense_id: int) -> Expense:
    expense = await db.get(Expense, expense_id)
    if expense is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
    return expense


@router.get("", response_model=PaginatedResponse[ExpenseOut])
async def list_expenses(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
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
        db, category, project_id, status_, month, year, page=page, page_size=page_size
    )
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
async def create_expense(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    category: Annotated[str, Form(min_length=1, max_length=80)],
    amount: Annotated[Decimal, Form(gt=0)],
    description: Annotated[str | None, Form()] = None,
    expense_date: Annotated[date | None, Form()] = None,
    project_id: Annotated[int | None, Form()] = None,
    paid_by: Annotated[str | None, Form()] = None,
    file: Annotated[UploadFile | None, File()] = None,
) -> dict:
    receipt_content = None
    receipt_suffix = ""
    if file is not None:
        receipt_content = await file.read()
        from app.utils.upload import ALLOWED_RECEIPT_EXTENSIONS, validate_upload
        receipt_suffix = validate_upload(file, receipt_content, allowed=ALLOWED_RECEIPT_EXTENSIONS, label="receipt")
    payload = ExpenseCreate(
        category=category,
        description=description,
        amount=amount,
        expense_date=expense_date,
        project_id=project_id,
        paid_by=paid_by,
    )
    try:
        result = await finance_service.create_expense(
            db, payload, receipt_content, receipt_suffix
        )
    except FinanceError as exc:
        raise _finance_error(exc) from exc
    await log_audit(db, current_user, "create", "expense", entity_id=str(result["id"]))
    return result


@router.patch("/{expense_id}/approve", response_model=ExpenseOut)
async def decide_expense(
    expense_id: int,
    payload: ExpenseDecisionIn,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    expense = await _get_expense_or_404(db, expense_id)
    try:
        result = await finance_service.decide_expense(db, expense, payload.approve, current_user)
    except FinanceError as exc:
        raise _finance_error(exc) from exc
    action = "approve" if payload.approve else "reject"
    await log_audit(db, current_user, action, "expense", entity_id=str(expense_id))
    return result


@router.get("/{expense_id}/receipt")
async def download_receipt(
    expense_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    expense = await _get_expense_or_404(db, expense_id)
    if not expense.receipt_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No receipt uploaded")
    from app.core.storage import get_storage

    storage = get_storage()
    try:
        content = await storage.download(expense.receipt_path)
    except Exception:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Receipt file missing from storage")
    filename = Path(expense.receipt_path).name
    return Response(
        content=content,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
