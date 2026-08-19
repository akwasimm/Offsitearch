"""Audit logging service.

Records audit trails for all write operations across the application.
"""

from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AuditLog, User


async def log_audit(
    db: AsyncSession,
    user: User | None,
    action: str,
    entity_type: str,
    *,
    entity_id: str | None = None,
    details: dict | None = None,
    request_id: str | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None,
) -> None:
    db.add(
        AuditLog(
            user_id=user.id if user else None,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id is not None else None,
            details=details,
            request_id=request_id,
            ip_address=ip_address,
            user_agent=user_agent,
        )
    )
