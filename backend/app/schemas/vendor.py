from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class VendorProjectLink(BaseModel):
    id: int
    project_id: int
    project_code: str | None = None
    project_name: str | None = None


class VendorCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=200)
    category: str = Field(default="other", min_length=1, max_length=30)
    contact_person: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=20)
    email: str | None = Field(default=None, max_length=255)
    address: str | None = None
    gst_number: str | None = Field(default=None, max_length=20)
    bank_details: str | None = None
    rating: Decimal = Field(default=0, ge=0, le=5)
    notes: str | None = None
    project_ids: list[int] = []


class VendorUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, max_length=200)
    category: str | None = Field(default=None, max_length=30)
    contact_person: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=20)
    email: str | None = Field(default=None, max_length=255)
    address: str | None = None
    gst_number: str | None = Field(default=None, max_length=20)
    bank_details: str | None = None
    rating: Decimal | None = Field(default=None, ge=0, le=5)
    notes: str | None = None
    project_ids: list[int] | None = None


class VendorOut(BaseModel):
    id: int
    name: str
    category: str
    contact_person: str | None
    phone: str | None
    email: str | None
    address: str | None
    gst_number: str | None
    bank_details: str | None
    rating: Decimal
    notes: str | None
    is_active: bool
    projects: list[VendorProjectLink] = []


class VendorListItem(BaseModel):
    id: int
    name: str
    category: str
    contact_person: str | None
    phone: str | None
    email: str | None
    gst_number: str | None
    rating: Decimal
    bank_details: str | None
    notes: str | None
    is_active: bool
    project_count: int = 0
