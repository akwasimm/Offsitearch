from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class FolderCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    parent_id: int | None = None
    project_id: int | None = None


class FolderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    parent_id: int | None
    name: str
    project_id: int | None


class FolderNode(FolderOut):
    children: list["FolderNode"] = []


class DocumentVersionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    document_id: int
    version: int
    file_path: str | None
    notes: str | None
    uploaded_by: int | None
    uploaded_at: datetime | None


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    file_type: str | None
    file_size: int | None
    folder_id: int | None
    project_id: int | None
    project_name: str | None = None
    phase_id: int | None
    uploaded_by: int | None
    uploader_name: str | None = None
    version: int
    description: str | None
    tags: list[str] | None
    access_level: str
    is_shared: bool
    shared_with_client: bool
    created_at: datetime
    updated_at: datetime


class DocumentDetail(DocumentOut):
    versions: list[DocumentVersionOut] = []


class DocumentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    tags: list[str] | None = None
    access_level: str | None = None
    shared_with_client: bool | None = None


class DocumentSearchOut(BaseModel):
    items: list[DocumentOut]
    total: int


class DocumentShareOut(BaseModel):
    share_link: str
    token: str
    expires_at: datetime | None
