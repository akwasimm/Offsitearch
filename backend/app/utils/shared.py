"""Shared utilities used across services and routes.

Centralises role tuples, ORM helpers, error mapping and timezone
constants so that individual route / service modules never need to
re-declare them.
"""

from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.utils.enums import UserRole

# ── Timezone ────────────────────────────────────────────────────────
APP_TZ = ZoneInfo("Asia/Kolkata")
_PENNY = Decimal("0.01")


def utc_now() -> datetime:
    """Current UTC datetime."""
    return datetime.now(timezone.utc)


def now_local() -> datetime:
    """Current datetime in the studio's business timezone (Asia/Kolkata)."""
    return datetime.now(APP_TZ)


def to_local(dt: datetime) -> datetime:
    """Convert a UTC (or naive) datetime to Asia/Kolkata."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(APP_TZ)


# ── Decimal helpers ─────────────────────────────────────────────────
def q(value: Any) -> Decimal:
    """Quantize a value to 2 decimal places (currency penny)."""
    return Decimal(value or 0).quantize(_PENNY)


# ── Role tuples ─────────────────────────────────────────────────────
# Single source of truth for role groupings used in route-level RBAC.
SuperAdminRoles = (UserRole.SUPER_ADMIN,)
AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)
LeadRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)

ROLE_RANK: dict[UserRole, int] = {
    UserRole.SUPER_ADMIN: 0,
    UserRole.ADMIN: 1,
    UserRole.PROJECT_LEAD: 2,
    UserRole.EMPLOYEE: 3,
    UserRole.INTERN: 4,
}


# ── Route helpers ───────────────────────────────────────────────────
async def get_or_404(db: AsyncSession, model: type, record_id: int) -> Any:
    """Fetch a record by PK or raise 404.

    Caller must also check ``is_active`` if soft-delete semantics apply.
    """
    record = await db.get(model, record_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{model.__name__} not found")
    return record


async def soft_delete(db: AsyncSession, record: Any) -> None:
    """Set ``is_active=False`` and commit."""
    record.is_active = False
    await db.commit()


def domain_error(exc: Exception) -> HTTPException:
    """Convert a DomainError subclass into an ``HTTPException``.

    Every domain error carries ``status_code`` and ``message`` attributes;
    this helper bridges them into FastAPI's error model so route handlers
    can simply ``raise _error(exc)`` instead of duplicating the mapping.
    """
    status_code = getattr(exc, "status_code", 400)
    message = getattr(exc, "message", str(exc))
    return HTTPException(status_code=status_code, detail=message)
