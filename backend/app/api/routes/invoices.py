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
from app.services.audit_service import log_audit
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
        result = await finance_service.create_invoice(db, payload)
    except FinanceError as exc:
        raise _finance_error(exc) from exc
    await log_audit(db, current_user, "create", "invoice", entity_id=str(result["id"]))
    return result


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
        result = await finance_service.update_invoice(db, invoice, payload)
    except FinanceError as exc:
        raise _finance_error(exc) from exc
    await log_audit(db, current_user, "update", "invoice", entity_id=str(invoice_id))
    return result


@router.post("/{invoice_id}/send", response_model=InvoiceOut)
async def send_invoice(
    invoice_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    invoice = await _get_invoice_or_404(db, invoice_id)
    try:
        result = await finance_service.send_invoice(db, invoice)
    except FinanceError as exc:
        raise _finance_error(exc) from exc
    await log_audit(db, current_user, "send", "invoice", entity_id=str(invoice_id))
    from app.services.email_service import send_invoice_email
    from app.core.config import settings as _cfg
    if _cfg.email_enabled and invoice.client and invoice.client.email:
        await send_invoice_email(
            invoice.client.email, invoice.client.name,
            result.get("invoice_number", ""), str(result.get("total", "")),
            str(result.get("due_date", "")),
        )
    return result


@router.post("/{invoice_id}/payment", response_model=InvoiceOut)
async def record_payment(
    invoice_id: int,
    payload: InvoicePaymentIn,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    invoice = await _get_invoice_or_404(db, invoice_id)
    try:
        result = await finance_service.record_payment(
            db, invoice, payload.amount, payload.method, payload.payment_date
        )
    except FinanceError as exc:
        raise _finance_error(exc) from exc
    await log_audit(db, current_user, "payment", "invoice", entity_id=str(invoice_id))
    return result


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
    content = await finance_service.build_invoice_pdf(db, data)
    filename = f"{data['invoice_number']}.pdf"
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
