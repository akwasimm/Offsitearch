from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import Client, User
from app.schemas.client import (
    ClientCreate,
    ClientOut,
    ClientPage,
    ClientProfileOut,
    ClientUpdate,
    CommunicationIn,
    CommunicationOut,
)
from app.services import client_service
from app.services.audit_service import log_audit
from app.utils.enums import UserRole
from app.utils.errors import ClientError

router = APIRouter(
    prefix="/clients",
    tags=["clients"],
)

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)
ClientRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)


def _client_error(exc: ClientError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


async def _get_or_404(db: AsyncSession, client_id: int) -> Client:
    client = await db.get(Client, client_id)
    if client is None or not client.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    return client


@router.get("", response_model=ClientPage)
async def list_clients(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    search: str | None = Query(default=None, max_length=100),
    client_type: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> ClientPage:
    items, total = await client_service.list_clients(db, search, client_type, page, page_size)
    return ClientPage(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=ClientOut, status_code=status.HTTP_201_CREATED)
async def create_client(
    payload: ClientCreate,
    current_user: Annotated[User, Depends(require_roles(*ClientRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        client = await client_service.create_client(db, payload)
    except ClientError as exc:
        raise _client_error(exc) from exc
    await log_audit(db, current_user, "create", "client", entity_id=str(client.id))
    return client_service._client_dict(client)


@router.get("/{client_id}", response_model=ClientProfileOut)
async def get_client_profile(
    client_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        return await client_service.get_profile(db, client_id)
    except ClientError as exc:
        raise _client_error(exc) from exc


@router.patch("/{client_id}", response_model=ClientOut)
async def update_client(
    client_id: int,
    payload: ClientUpdate,
    current_user: Annotated[User, Depends(require_roles(*ClientRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    client = await _get_or_404(db, client_id)
    try:
        updated = await client_service.update_client(db, client, payload)
    except ClientError as exc:
        raise _client_error(exc) from exc
    await log_audit(db, current_user, "update", "client", entity_id=str(client_id))
    return client_service._client_dict(updated)


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_client(
    client_id: int,
    current_user: Annotated[User, Depends(require_roles(UserRole.SUPER_ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    client = await _get_or_404(db, client_id)
    await client_service.soft_delete(db, client)
    await log_audit(db, current_user, "delete", "client", entity_id=str(client_id))


@router.get("/{client_id}/communications", response_model=list[CommunicationOut])
async def list_communications(
    client_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[dict]:
    try:
        return await client_service.list_communications(db, client_id)
    except ClientError as exc:
        raise _client_error(exc) from exc


@router.post(
    "/{client_id}/communications",
    response_model=CommunicationOut,
    status_code=status.HTTP_201_CREATED,
)
async def add_communication(
    client_id: int,
    payload: CommunicationIn,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    try:
        result = await client_service.add_communication(db, client_id, current_user, payload)
    except ClientError as exc:
        raise _client_error(exc) from exc
    await log_audit(db, current_user, "create", "client_communication", entity_id=str(client_id))
    return result
