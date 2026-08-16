import hashlib
import hmac
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import ColumnElement, and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models import Document, DocumentFolder, DocumentVersion, Project, User
from app.schemas.document import DocumentUpdate, FolderCreate
from app.utils.errors import DocumentError

_SHARE_LIFETIME_DAYS = 7


def _safe_name(name: str) -> str:
    return Path(name).name.replace(" ", "_")


def project_folder_subq(project_ids: list[int]) -> select:
    return select(DocumentFolder.id).where(DocumentFolder.project_id.in_(project_ids))


def _global_doc_cond() -> ColumnElement:
    return and_(
        Document.project_id.is_(None),
        or_(
            Document.folder_id.is_(None),
            Document.folder_id.notin_(select(DocumentFolder.id).where(DocumentFolder.project_id.isnot(None))),
        ),
    )


def scoped_doc_cond(scope_project_ids: list[int]) -> ColumnElement:
    return or_(
        Document.project_id.in_(scope_project_ids),
        and_(Document.project_id.is_(None), Document.folder_id.in_(project_folder_subq(scope_project_ids))),
    )


def visible_doc_cond(scope_project_ids: list[int]) -> ColumnElement:
    return or_(scoped_doc_cond(scope_project_ids), _global_doc_cond())


def _store_file(content: bytes, suffix: str) -> str:
    root = Path(settings.upload_dir) / "documents"
    root.mkdir(parents=True, exist_ok=True)
    stored = f"doc_{uuid.uuid4().hex}{suffix}"
    path = root / stored
    path.write_bytes(content)
    return str(path)


def document_path(doc: Document) -> Path:
    path = Path(doc.file_path)
    if not path.is_absolute():
        path = Path(settings.upload_dir) / path
    return path


def _folder_tree(folders: list[DocumentFolder], parent_id: int | None) -> list[dict]:
    return [
        {
            "id": folder.id,
            "parent_id": folder.parent_id,
            "name": folder.name,
            "project_id": folder.project_id,
            "children": _folder_tree(folders, folder.id),
        }
        for folder in folders
        if folder.parent_id == parent_id
    ]


async def get_tree(db: AsyncSession, project_id: int | None) -> list[dict]:
    stmt = select(DocumentFolder)
    if project_id is not None:
        stmt = stmt.where(DocumentFolder.project_id == project_id)
    else:
        stmt = stmt.where(DocumentFolder.project_id.is_(None))
    folders = (await db.execute(stmt.order_by(DocumentFolder.name))).scalars().all()
    return _folder_tree(folders, None)


async def create_folder(db: AsyncSession, payload: FolderCreate) -> DocumentFolder:
    if payload.parent_id is not None:
        parent = await db.get(DocumentFolder, payload.parent_id)
        if parent is None:
            raise DocumentError("Parent folder not found", 404)
    folder = DocumentFolder(
        name=payload.name,
        parent_id=payload.parent_id,
        project_id=payload.project_id,
    )
    db.add(folder)
    await db.commit()
    await db.refresh(folder)
    return folder


def _doc_dict(
    doc: Document, project_name: str | None = None, uploader_name: str | None = None
) -> dict:
    return {
        "id": doc.id,
        "name": doc.name,
        "file_type": doc.file_type,
        "file_size": doc.file_size,
        "folder_id": doc.folder_id,
        "project_id": doc.project_id,
        "project_name": project_name,
        "phase_id": doc.phase_id,
        "uploaded_by": doc.uploaded_by,
        "uploader_name": uploader_name,
        "version": doc.version,
        "description": doc.description,
        "tags": doc.tags,
        "access_level": doc.access_level,
        "is_shared": doc.is_shared,
        "shared_with_client": doc.shared_with_client,
        "created_at": doc.created_at,
        "updated_at": doc.updated_at,
    }


async def doc_with_names(db: AsyncSession, doc: Document) -> dict:
    project_name = None
    if doc.project_id is not None:
        project = await db.get(Project, doc.project_id)
        project_name = project.name if project else None
    uploader_name = None
    if doc.uploaded_by is not None:
        uploader = await db.get(User, doc.uploaded_by)
        uploader_name = uploader.name if uploader else None
    return _doc_dict(doc, project_name, uploader_name)


async def upload_document(
    db: AsyncSession,
    current_user: User,
    file: UploadFile,
    folder_id: int | None,
    project_id: int | None,
    phase_id: int | None,
    description: str | None,
    tags: list[str] | None,
) -> Document:
    content = await file.read()
    if not content:
        raise DocumentError("Empty file upload", 422)
    safe_name = _safe_name(file.filename or "untitled")
    suffix = Path(safe_name).suffix
    file_type = suffix.lstrip(".").lower()[:10] if suffix else None
    path = _store_file(content, suffix)

    if folder_id is not None and (await db.get(DocumentFolder, folder_id)) is None:
        raise DocumentError("Folder not found", 404)

    doc = Document(
        name=safe_name,
        file_path=path,
        file_type=file_type,
        file_size=len(content),
        folder_id=folder_id,
        project_id=project_id,
        phase_id=phase_id,
        uploaded_by=current_user.id,
        version=1,
        description=description,
        tags=tags,
    )
    db.add(doc)
    await db.flush()
    db.add(
        DocumentVersion(
            document_id=doc.id,
            version=1,
            file_path=path,
            uploaded_by=current_user.id,
            uploaded_at=datetime.now(timezone.utc),
        )
    )
    await db.commit()
    await db.refresh(doc)
    return doc


async def upload_version(
    db: AsyncSession, doc: Document, current_user: User, file: UploadFile, notes: str | None
) -> Document:
    content = await file.read()
    if not content:
        raise DocumentError("Empty file upload", 422)
    safe_name = _safe_name(file.filename or doc.name)
    suffix = Path(safe_name).suffix or Path(doc.name).suffix
    path = _store_file(content, suffix)

    next_version = (doc.version or 1) + 1
    doc.name = safe_name
    doc.file_path = path
    doc.file_size = len(content)
    if suffix:
        doc.file_type = suffix.lstrip(".").lower()[:10]
    doc.version = next_version
    db.add(
        DocumentVersion(
            document_id=doc.id,
            version=next_version,
            file_path=path,
            notes=notes,
            uploaded_by=current_user.id,
            uploaded_at=datetime.now(timezone.utc),
        )
    )
    await db.commit()
    await db.refresh(doc)
    return doc


async def get_document(db: AsyncSession, document_id: int) -> dict:
    doc = await db.get(Document, document_id)
    if doc is None or not doc.is_active:
        raise DocumentError("Document not found", 404)
    data = await doc_with_names(db, doc)
    versions = (
        (
            await db.execute(
                select(DocumentVersion)
                .where(DocumentVersion.document_id == doc.id)
                .order_by(DocumentVersion.version)
            )
        )
        .scalars()
        .all()
    )
    data["versions"] = [
        {
            "id": v.id,
            "document_id": v.document_id,
            "version": v.version,
            "file_path": v.file_path,
            "notes": v.notes,
            "uploaded_by": v.uploaded_by,
            "uploaded_at": v.uploaded_at,
        }
        for v in versions
    ]
    return data


def current_version_path(doc: Document) -> Path:
    return document_path(doc)


async def doc_is_visible(db: AsyncSession, doc: Document, scope_project_ids: list[int]) -> bool:
    stmt = select(func.count(Document.id)).where(
        Document.id == doc.id, visible_doc_cond(scope_project_ids)
    )
    return (await db.execute(stmt)).scalar_one() > 0


async def list_documents(
    db: AsyncSession,
    folder_id: int | None,
    project_id: int | None,
    search: str | None,
    page: int,
    page_size: int,
    scope_project_ids: list[int] | None = None,
) -> tuple[list[dict], int]:
    base = select(Document).where(Document.is_active.is_(True))
    count_stmt = select(func.count(Document.id)).where(Document.is_active.is_(True))

    if scope_project_ids:
        cond = visible_doc_cond(scope_project_ids)
        base = base.where(cond)
        count_stmt = count_stmt.where(cond)
    if folder_id is not None:
        base = base.where(Document.folder_id == folder_id)
        count_stmt = count_stmt.where(Document.folder_id == folder_id)
    if project_id is not None:
        base = base.where(Document.project_id == project_id)
        count_stmt = count_stmt.where(Document.project_id == project_id)
    if search:
        like = f"%{search}%"
        cond = or_(
            Document.name.ilike(like),
            Document.description.ilike(like),
            Document.tags.any(search),
        )
        base = base.where(cond)
        count_stmt = count_stmt.where(cond)

    total = (await db.execute(count_stmt)).scalar_one()
    docs = (
        (
            await db.execute(
                base.order_by(Document.updated_at.desc())
                .offset((page - 1) * page_size)
                .limit(page_size)
            )
        )
        .scalars()
        .all()
    )
    items = [await doc_with_names(db, doc) for doc in docs]
    return items, total


async def update_metadata(db: AsyncSession, doc: Document, payload: DocumentUpdate) -> dict:
    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        if value is not None:
            setattr(doc, field, value)
    await db.commit()
    await db.refresh(doc)
    return await doc_with_names(db, doc)


async def soft_delete(db: AsyncSession, doc: Document) -> None:
    doc.is_active = False
    await db.commit()


def _sign_share_token(document_id: int, expires: datetime) -> str:
    payload = f"{document_id}.{expires.timestamp()}"
    digest = hmac.new(settings.secret_key.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}.{digest}"


def verify_share_token(token: str) -> int | None:
    try:
        payload, digest = token.rsplit(".", 1)
        document_id_str, expires_str = payload.split(".", 1)
        expected = hmac.new(
            settings.secret_key.encode(), payload.encode(), hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(digest, expected):
            return None
        if float(expires_str) < datetime.now(timezone.utc).timestamp():
            return None
        return int(document_id_str)
    except (ValueError, AttributeError):
        return None


async def create_share_link(db: AsyncSession, doc: Document, current_user: User) -> dict:
    expires = datetime.now(timezone.utc) + timedelta(days=_SHARE_LIFETIME_DAYS)
    token = _sign_share_token(doc.id, expires)
    doc.is_shared = True
    await db.commit()
    return {
        "share_link": f"/documents/shared/{token}",
        "token": token,
        "expires_at": expires,
    }
