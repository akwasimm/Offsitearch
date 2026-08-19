"""Vendor management routes.

Endpoints: /vendors — CRUD for vendors. Admin roles; delete requires Super Admin.
"""
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.db.session import get_db
from app.models import Vendor, User
from app.schemas.common import PaginatedResponse
from app.schemas.vendor import VendorCreate, VendorListItem, VendorOut, VendorUpdate
from app.services import vendor_service
from app.services.audit_service import log_audit
from app.utils.enums import UserRole
from app.utils.errors import VendorError
from app.utils.shared import AdminRoles, domain_error, get_or_404

router = APIRouter(prefix="/vendors", tags=["vendors"])


@router.get("", response_model=PaginatedResponse[VendorListItem])
async def list_vendors(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    rating: float | None = Query(default=None, ge=0, le=5),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict:
    items, total = await vendor_service.list_vendors(db, category, search, rating, page=page, page_size=page_size)
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=VendorOut, status_code=status.HTTP_201_CREATED)
async def create_vendor(
    payload: VendorCreate,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        result = await vendor_service.create_vendor(db, payload)
    except VendorError as exc:
        raise domain_error(exc) from exc
    await log_audit(db, current_user, "create", "vendor", entity_id=str(result["id"]))
    return result


@router.get("/{vendor_id}", response_model=VendorOut)
async def get_vendor(
    vendor_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        return await vendor_service.get_vendor(db, vendor_id)
    except VendorError as exc:
        raise domain_error(exc) from exc


@router.patch("/{vendor_id}", response_model=VendorOut)
async def update_vendor(
    vendor_id: int,
    payload: VendorUpdate,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    vendor = await get_or_404(db, Vendor, vendor_id)
    try:
        result = await vendor_service.update_vendor(db, vendor, payload)
    except VendorError as exc:
        raise domain_error(exc) from exc
    await log_audit(db, current_user, "update", "vendor", entity_id=str(vendor_id))
    return result


@router.delete("/{vendor_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_vendor(
    vendor_id: int,
    current_user: Annotated[User, Depends(require_roles(UserRole.SUPER_ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    vendor = await get_or_404(db, Vendor, vendor_id)
    await vendor_service.soft_delete(db, vendor)
    await log_audit(db, current_user, "delete", "vendor", entity_id=str(vendor_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
