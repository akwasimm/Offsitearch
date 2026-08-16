from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.db.session import get_db
from app.models import AuditLog, User
from app.schemas.audit_logs import AuditLogOut
from app.utils.enums import UserRole

router = APIRouter(prefix="/audit-logs", tags=["audit-logs"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)


@router.get("", response_model=list[AuditLogOut])
async def list_audit_logs(
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
    user_id: int | None = None,
    entity_type: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
) -> list[dict]:
    stmt = (
        select(AuditLog, User.name)
        .outerjoin(User, User.id == AuditLog.user_id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    )
    if user_id is not None:
        stmt = stmt.where(AuditLog.user_id == user_id)
    if entity_type:
        stmt = stmt.where(AuditLog.entity_type == entity_type)
    rows = (await db.execute(stmt)).all()
    return [
        {
            "id": log.id,
            "user_id": log.user_id,
            "user_name": user_name,
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "details": log.details,
            "created_at": log.created_at,
        }
        for log, user_name in rows
    ]
