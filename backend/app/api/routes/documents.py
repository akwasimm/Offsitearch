from typing import Annotated

from fastapi import APIRouter, Depends, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import Document, User
from app.schemas.document import (
    DocumentDetail,
    DocumentOut,
    DocumentSearchOut,
    DocumentShareOut,
    DocumentUpdate,
    FolderCreate,
    FolderOut,
)
from app.services import document_service, project_service
from app.utils.enums import UserRole
from app.utils.errors import DocumentError

router = APIRouter(prefix="/documents", tags=["documents"])

AdminRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN)
LeadRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)
StaffRoles = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.PROJECT_LEAD)


def _document_error(exc: DocumentError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


async def _get_or_404(db: AsyncSession, document_id: int) -> Document:
    doc = await db.get(Document, document_id)
    if doc is None or not doc.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return doc


def _can_edit(user: User, doc: Document) -> bool:
    if user.role in StaffRoles:
        return True
    return doc.uploaded_by == user.id


async def _scoped_project_ids(db: AsyncSession, user: User) -> list[int] | None:
    if user.role in StaffRoles:
        return None
    return await project_service.user_project_ids(db, user.id)


def _can_edit(user: User, doc: Document) -> bool:
    if user.role in StaffRoles:
        return True
    return doc.uploaded_by == user.id


@router.get("/tree")
async def folder_tree(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    project_id: int | None = Query(default=None),
) -> list[dict]:
    if project_id is not None:
        scope = await _scoped_project_ids(db, current_user)
        if scope is not None and project_id not in scope:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    return await document_service.get_tree(db, project_id)


@router.post("/folders", response_model=FolderOut, status_code=status.HTTP_201_CREATED)
async def create_folder(
    payload: FolderCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    if payload.project_id is not None:
        scope = await _scoped_project_ids(db, current_user)
        if scope is not None and payload.project_id not in scope:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    try:
        folder = await document_service.create_folder(db, payload)
    except DocumentError as exc:
        raise _document_error(exc) from exc
    return {
        "id": folder.id,
        "parent_id": folder.parent_id,
        "name": folder.name,
        "project_id": folder.project_id,
    }


@router.get("", response_model=DocumentSearchOut)
async def list_documents(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    folder_id: int | None = Query(default=None),
    project_id: int | None = Query(default=None),
    q: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
) -> DocumentSearchOut:
    scope = await _scoped_project_ids(db, current_user)
    items, total = await document_service.list_documents(
        db, folder_id, project_id, q, page, page_size, scope_project_ids=scope
    )
    return DocumentSearchOut(items=items, total=total)


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    file: UploadFile,
    folder_id: int | None = Form(default=None),
    project_id: int | None = Form(default=None),
    phase_id: int | None = Form(default=None),
    description: str | None = Form(default=None),
    tags: str | None = Form(default=None, max_length=400),
) -> dict:
    if project_id is not None:
        scope = await _scoped_project_ids(db, current_user)
        if scope is not None and project_id not in scope:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    tag_list = [t.strip() for t in (tags or "").split(",") if t.strip()] or None
    try:
        doc = await document_service.upload_document(
            db, current_user, file, folder_id, project_id, phase_id, description, tag_list
        )
    except DocumentError as exc:
        raise _document_error(exc) from exc
    return await document_service.doc_with_names(db, doc)


@router.get("/{document_id}", response_model=DocumentDetail)
async def get_document(
    document_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    doc = await _get_or_404(db, document_id)
    scope = await _scoped_project_ids(db, current_user)
    if scope is not None and not await document_service.doc_is_visible(db, doc, scope):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    try:
        return await document_service.get_document(db, document_id)
    except DocumentError as exc:
        raise _document_error(exc) from exc


@router.get("/{document_id}/download")
async def download_document(
    document_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    doc = await _get_or_404(db, document_id)
    scope = await _scoped_project_ids(db, current_user)
    if scope is not None and not await document_service.doc_is_visible(db, doc, scope):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    path = document_service.current_version_path(doc)
    if not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File missing")
    return FileResponse(path, filename=doc.name)


@router.post("/{document_id}/versions", response_model=DocumentDetail)
async def upload_version(
    document_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    file: UploadFile,
    notes: str | None = Form(default=None),
) -> dict:
    doc = await _get_or_404(db, document_id)
    if not _can_edit(current_user, doc):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    try:
        updated = await document_service.upload_version(db, doc, current_user, file, notes)
    except DocumentError as exc:
        raise _document_error(exc) from exc
    return await document_service.get_document(db, updated.id)


@router.patch("/{document_id}", response_model=DocumentOut)
async def update_document(
    document_id: int,
    payload: DocumentUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    doc = await _get_or_404(db, document_id)
    if not _can_edit(current_user, doc):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    return await document_service.update_metadata(db, doc, payload)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: int,
    current_user: Annotated[User, Depends(require_roles(*AdminRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    doc = await _get_or_404(db, document_id)
    await document_service.soft_delete(db, doc)


@router.post("/{document_id}/share", response_model=DocumentShareOut)
async def share_document(
    document_id: int,
    current_user: Annotated[User, Depends(require_roles(*LeadRoles))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    doc = await _get_or_404(db, document_id)
    return await document_service.create_share_link(db, doc, current_user)


@router.get("/shared/{token}")
async def download_shared(
    token: str,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    document_id = document_service.verify_share_token(token)
    if document_id is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid or expired link")
    doc = await db.get(Document, document_id)
    if doc is None or not doc.is_active or not doc.is_shared:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    path = document_service.current_version_path(doc)
    if not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File missing")
    return FileResponse(path, filename=doc.name)
