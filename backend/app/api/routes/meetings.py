from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import Meeting, User
from app.schemas.auth import MessageResponse
from app.schemas.common import PaginatedResponse
from app.schemas.meetings import MeetingCreate, MeetingOut, MeetingUpdate
from app.services import meeting_service
from app.services.audit_service import log_audit
from app.utils.enums import RsvpStatus, UserRole
from app.utils.errors import MeetingError

router = APIRouter(prefix="/meetings", tags=["meetings"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)
LeadRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)


async def _get_or_404(db: AsyncSession, meeting_id: int) -> Meeting:
    meeting = await db.get(Meeting, meeting_id)
    if meeting is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")
    return meeting


def _can_manage(meeting: Meeting, user: User) -> bool:
    return user.role in AdminRoles or meeting.organizer_id == user.id


@router.get("", response_model=PaginatedResponse[MeetingOut])
async def list_meetings(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict:
    include_all = current_user.role in LeadRoles
    items, total = await meeting_service.list_meetings(db, current_user, include_all, page, page_size)
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=MeetingOut, status_code=status.HTTP_201_CREATED)
async def create_meeting(
    payload: MeetingCreate,
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    result = await meeting_service.create_meeting(db, payload, current_user)
    await log_audit(
        db,
        current_user,
        "create",
        "meeting",
        entity_id=str(result["id"]),
        details={"title": result["title"]},
    )
    await db.commit()
    return result


@router.patch("/{meeting_id}", response_model=MeetingOut)
async def update_meeting(
    meeting_id: int,
    payload: MeetingUpdate,
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    meeting = await _get_or_404(db, meeting_id)
    if not _can_manage(meeting, current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not the organizer")
    result = await meeting_service.update_meeting(db, meeting, payload, current_user)
    await log_audit(db, current_user, "update", "meeting", entity_id=str(meeting_id))
    await db.commit()
    return result


@router.delete("/{meeting_id}", response_model=MessageResponse)
async def delete_meeting(
    meeting_id: int,
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    meeting = await _get_or_404(db, meeting_id)
    if not _can_manage(meeting, current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not the organizer")
    await log_audit(db, current_user, "delete", "meeting", entity_id=str(meeting_id))
    await meeting_service.delete_meeting(db, meeting)
    await db.commit()
    return MessageResponse(message="Meeting deleted")


@router.post("/{meeting_id}/rsvp", response_model=MeetingOut)
async def rsvp_meeting(
    meeting_id: int,
    rsvp_status: RsvpStatus,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    meeting = await _get_or_404(db, meeting_id)
    try:
        result = await meeting_service.rsvp(db, meeting, current_user, rsvp_status)
    except MeetingError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    await db.commit()
    return result
