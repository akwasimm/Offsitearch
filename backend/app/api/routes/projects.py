from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import can_manage_project, get_current_user, require_roles
from app.db.session import get_db
from app.models import Project, ProjectPhase, User
from app.schemas.project import (
    BoardOut,
    PhaseCreate,
    PhaseOut,
    PhaseTemplateOut,
    PhaseUpdate,
    ProjectCreate,
    ProjectOut,
    ProjectPage,
    ProjectTeamIn,
    ProjectTeamOut,
    ProjectUpdate,
    TimelineOut,
)
from app.services import project_service
from app.services.audit_service import log_audit
from app.utils.enums import UserRole
from app.utils.errors import ProjectError

router = APIRouter(prefix="/projects", tags=["projects"])


def _project_error(exc: ProjectError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


async def _get_or_404(db: AsyncSession, project_id: int) -> Project:
    project = await db.get(Project, project_id)
    if project is None or not project.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


@router.get("/templates", response_model=list[PhaseTemplateOut])
async def phase_templates(
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[dict]:
    return project_service.list_templates()


@router.get("", response_model=ProjectPage)
async def list_projects(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    search: str | None = Query(default=None, max_length=100),
    project_type: str | None = None,
    status: str | None = None,
    client_id: int | None = None,
    lead_id: int | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> ProjectPage:
    scope_user_id = None
    if current_user.role in (UserRole.EMPLOYEE, UserRole.INTERN):
        scope_user_id = current_user.id
    items, total = await project_service.list_projects(
        db, search, project_type, status, client_id, lead_id, page, page_size, scope_user_id
    )
    return ProjectPage(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    if current_user.role not in (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    if current_user.role == UserRole.PROJECT_LEAD:
        payload = payload.model_copy(update={"project_lead_id": current_user.id})
    try:
        project = await project_service.create_project(db, payload)
    except ProjectError as exc:
        raise _project_error(exc) from exc
    await log_audit(db, current_user, "create", "project", entity_id=str(project.id))
    return await project_service.get_project(db, project.id)


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(
    project_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    if current_user.role in (UserRole.EMPLOYEE, UserRole.INTERN):
        await _get_or_404(db, project_id)
        if not await project_service.user_in_project(db, project_id, current_user.id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    try:
        return await project_service.get_project(db, project_id)
    except ProjectError as exc:
        raise _project_error(exc) from exc


@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: int,
    payload: ProjectUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    project = await _get_or_404(db, project_id)
    if not await can_manage_project(project, current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    if (
        payload.project_lead_id is not None
        and payload.project_lead_id != project.project_lead_id
        and current_user.role not in (UserRole.SUPER_ADMIN, UserRole.ADMIN)
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners and managers can reassign a project lead",
        )
    try:
        updated = await project_service.update_project(db, project, payload)
    except ProjectError as exc:
        raise _project_error(exc) from exc
    await log_audit(db, current_user, "update", "project", entity_id=str(project_id))
    return await project_service.get_project(db, updated.id)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: int,
    current_user: Annotated[User, Depends(require_roles(UserRole.SUPER_ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    project = await _get_or_404(db, project_id)
    await project_service.soft_delete(db, project)
    await log_audit(db, current_user, "delete", "project", entity_id=str(project_id))


@router.post("/{project_id}/team", response_model=ProjectTeamOut)
async def add_team_member(
    project_id: int,
    payload: ProjectTeamIn,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    project = await _get_or_404(db, project_id)
    if not await can_manage_project(project, current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    try:
        await project_service.add_team_member(db, project, payload.user_id, payload.role)
    except ProjectError as exc:
        raise _project_error(exc) from exc
    from app.models import User

    user = await db.get(User, payload.user_id)
    await log_audit(db, current_user, "add", "project_team", entity_id=str(project_id))
    return {
        "id": payload.user_id,
        "user_id": user.id,
        "name": user.name,
        "designation": user.designation,
        "role": payload.role,
    }


@router.delete("/{project_id}/team/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_team_member(
    project_id: int,
    user_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    project = await _get_or_404(db, project_id)
    if not await can_manage_project(project, current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    try:
        await project_service.remove_team_member(db, project, user_id)
    except ProjectError as exc:
        raise _project_error(exc) from exc
    await log_audit(db, current_user, "remove", "project_team", entity_id=str(project_id))


@router.get("/{project_id}/board", response_model=BoardOut)
async def project_board(
    project_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    project = await _get_or_404(db, project_id)
    return await project_service.get_board(db, project)


@router.get("/{project_id}/timeline", response_model=TimelineOut)
async def project_timeline(
    project_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    project = await _get_or_404(db, project_id)
    return await project_service.get_timeline(db, project)


@router.post("/{project_id}/phases", response_model=PhaseOut, status_code=status.HTTP_201_CREATED)
async def add_phase(
    project_id: int,
    payload: PhaseCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    project = await _get_or_404(db, project_id)
    if not await can_manage_project(project, current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    try:
        phase = await project_service.add_phase(db, project, payload)
    except ProjectError as exc:
        raise _project_error(exc) from exc
    await log_audit(db, current_user, "create", "project_phase", entity_id=str(phase.id))
    return {
        "id": phase.id,
        "project_id": phase.project_id,
        "name": phase.name,
        "order_index": phase.order_index,
        "start_date": phase.start_date,
        "end_date": phase.end_date,
        "status": phase.status.value,
        "completion_pct": phase.completion_pct,
    }


@router.patch("/{project_id}/phases/{phase_id}", response_model=PhaseOut)
async def update_phase(
    project_id: int,
    phase_id: int,
    payload: PhaseUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    project = await _get_or_404(db, project_id)
    if not await can_manage_project(project, current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    phase = await db.get(ProjectPhase, phase_id)
    if phase is None or phase.project_id != project_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Phase not found")
    try:
        updated = await project_service.update_phase(db, project, phase, payload)
    except ProjectError as exc:
        raise _project_error(exc) from exc
    await log_audit(db, current_user, "update", "project_phase", entity_id=str(phase_id))
    return {
        "id": updated.id,
        "project_id": updated.project_id,
        "name": updated.name,
        "order_index": updated.order_index,
        "start_date": updated.start_date,
        "end_date": updated.end_date,
        "status": updated.status.value,
        "completion_pct": updated.completion_pct,
    }


@router.delete("/{project_id}/phases/{phase_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_phase(
    project_id: int,
    phase_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    project = await _get_or_404(db, project_id)
    if not await can_manage_project(project, current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    phase = await db.get(ProjectPhase, phase_id)
    if phase is None or phase.project_id != project_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Phase not found")
    await project_service.delete_phase(db, project, phase)
    await log_audit(db, current_user, "delete", "project_phase", entity_id=str(phase_id))
