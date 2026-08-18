"""Shared utilities used across services and routes.

Consolidates duplicated helpers that were previously copy-pasted in multiple files.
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


# ── Route helpers ───────────────────────────────────────────────────
AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)


async def get_or_404(db: AsyncSession, model: type, record_id: int) -> Any:
    """Fetch a record by PK or raise 404. Caller must also check is_active if needed."""
    record = await db.get(model, record_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{model.__name__} not found")
    return record


async def soft_delete(db: AsyncSession, record: Any) -> None:
    """Set is_active=False and commit."""
    record.is_active = False
    await db.commit()


def finance_error(exc: Exception) -> HTTPException:
    """Wrap a domain error as an HTTPException."""
    status_code = getattr(exc, "status_code", 400)
    message = getattr(exc, "message", str(exc))
    return HTTPException(status_code=status_code, detail=message)
