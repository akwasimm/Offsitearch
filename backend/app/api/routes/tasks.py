from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import Task, User
from app.schemas.task import (
    ChecklistItemIn,
    ChecklistItemOut,
    TaskBoardOut,
    TaskCreate,
    TaskOut,
    TaskPage,
    TaskUpdate,
)
from app.services import task_service
from app.utils.enums import UserRole
from app.utils.errors import TaskError

router = APIRouter(prefix="/tasks", tags=["tasks"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)
LeadRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)


def _task_error(exc: TaskError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


async def _get_or_404(db: AsyncSession, task_id: int) -> Task:
    task = await db.get(Task, task_id)
    if task is None or not task.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


@router.get("/board", response_model=TaskBoardOut)
async def task_board(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    project_id: int | None = Query(default=None),
) -> dict:
    return await task_service.get_board(db, project_id)


@router.get("", response_model=TaskPage)
async def list_tasks(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    search: str | None = Query(default=None, max_length=100),
    project_id: int | None = None,
    assignee: int | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> TaskPage:
    items, total = await task_service.list_tasks(
        db, search, project_id, assignee, status, page, page_size
    )
    return TaskPage(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        task = await task_service.create_task(db, payload, current_user)
    except TaskError as exc:
        raise _task_error(exc) from exc
    await _notify_assignment(db, task, current_user)
    return await task_service.get_task(db, task.id)


async def _notify_assignment(db: AsyncSession, task, current_user: User) -> None:
    from app.services.notification_service import notify

    if task.assigned_to and task.assigned_to != current_user.id:
        await notify(
            db,
            task.assigned_to,
            "New task assigned",
            f"'{task.title}' was assigned to you",
            "task",
            f"/tasks/{task.id}",
        )
        await db.commit()


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(
    task_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        return await task_service.get_task(db, task_id)
    except TaskError as exc:
        raise _task_error(exc) from exc


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: int,
    payload: TaskUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    task = await _get_or_404(db, task_id)
    if (
        current_user.role not in LeadRoles
        and task.assigned_to != current_user.id
        and task.assigned_by != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the assignee, creator, or a lead can update this task",
        )
    try:
        updated = await task_service.update_task(db, task, payload)
    except TaskError as exc:
        raise _task_error(exc) from exc
    return await task_service.get_task(db, updated.id)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: int,
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    task = await _get_or_404(db, task_id)
    await task_service.soft_delete(db, task)


@router.post(
    "/{task_id}/checklist", response_model=ChecklistItemOut, status_code=status.HTTP_201_CREATED
)
async def add_checklist_item(
    task_id: int,
    payload: ChecklistItemIn,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    task = await _get_or_404(db, task_id)
    item = await task_service.add_checklist_item(db, task, payload)
    return {
        "id": item.id,
        "task_id": item.task_id,
        "text": item.text,
        "is_done": item.is_done,
    }


@router.patch("/{task_id}/checklist/{item_id}", response_model=ChecklistItemOut)
async def toggle_checklist_item(
    task_id: int,
    item_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    task = await _get_or_404(db, task_id)
    try:
        item = await task_service.toggle_checklist_item(db, task, item_id, None)
    except TaskError as exc:
        raise _task_error(exc) from exc
    return {
        "id": item.id,
        "task_id": item.task_id,
        "text": item.text,
        "is_done": item.is_done,
    }
