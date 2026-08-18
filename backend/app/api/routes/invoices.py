from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.db.session import get_db
from app.models import Invoice, User
from app.schemas.common import PaginatedResponse
from app.schemas.finance import (
    InvoiceCreate,
    InvoiceOut,
    InvoicePaymentIn,
    InvoiceUpdate,
)
from app.services import finance_service
from app.utils.enums import UserRole
from app.utils.errors import FinanceError

router = APIRouter(prefix="/invoices", tags=["invoices"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)


def _finance_error(exc: FinanceError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


async def _get_invoice_or_404(db: AsyncSession, invoice_id: int) -> Invoice:
    invoice = await db.get(Invoice, invoice_id)
    if invoice is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")
    return invoice


@router.get("", response_model=PaginatedResponse[InvoiceOut])
async def list_invoices(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    status_: str | None = Query(default=None, alias="status"),
    client_id: int | None = Query(default=None),
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict:
    items, total = await finance_service.list_invoices(db, status_, client_id, search, page, page_size)
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
async def create_invoice(
    payload: InvoiceCreate,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        return await finance_service.create_invoice(db, payload)
    except FinanceError as exc:
        raise _finance_error(exc) from exc


@router.get("/{invoice_id}", response_model=InvoiceOut)
async def get_invoice(
    invoice_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        return await finance_service.get_invoice(db, invoice_id)
    except FinanceError as exc:
        raise _finance_error(exc) from exc


@router.patch("/{invoice_id}", response_model=InvoiceOut)
async def update_invoice(
    invoice_id: int,
    payload: InvoiceUpdate,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    invoice = await _get_invoice_or_404(db, invoice_id)
    try:
        return await finance_service.update_invoice(db, invoice, payload)
    except FinanceError as exc:
        raise _finance_error(exc) from exc


@router.post("/{invoice_id}/send", response_model=InvoiceOut)
async def send_invoice(
    invoice_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    invoice = await _get_invoice_or_404(db, invoice_id)
    try:
        return await finance_service.send_invoice(db, invoice)
    except FinanceError as exc:
        raise _finance_error(exc) from exc


@router.post("/{invoice_id}/payment", response_model=InvoiceOut)
async def record_payment(
    invoice_id: int,
    payload: InvoicePaymentIn,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    invoice = await _get_invoice_or_404(db, invoice_id)
    try:
        return await finance_service.record_payment(
            db, invoice, payload.amount, payload.method, payload.payment_date
        )
    except FinanceError as exc:
        raise _finance_error(exc) from exc


@router.get("/{invoice_id}/pdf")
async def download_invoice_pdf(
    invoice_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    try:
        data = await finance_service.get_invoice(db, invoice_id)
    except FinanceError as exc:
        raise _finance_error(exc) from exc
    content = finance_service.build_invoice_pdf(data)
    filename = f"{data['invoice_number']}.pdf"
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
