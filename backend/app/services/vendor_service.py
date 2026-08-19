"""Vendor/procurement CRUD and project linking."""

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Project, Vendor, VendorProject
from app.schemas.vendor import VendorCreate, VendorUpdate
from app.utils.enums import VendorCategory
from app.utils.errors import VendorError


def _parse_category(value: str) -> VendorCategory:
    try:
        return VendorCategory(value)
    except ValueError as exc:
        raise VendorError("Invalid vendor category") from exc


async def list_vendors(
    db: AsyncSession,
    category: str | None = None,
    search: str | None = None,
    rating: float | None = None,
    include_inactive: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[dict], int]:
    count_rows = await db.execute(
        select(VendorProject.vendor_id, func.count(VendorProject.id)).group_by(
            VendorProject.vendor_id
        )
    )
    counts = dict(count_rows.all())
    stmt = select(Vendor)
    if not include_inactive:
        stmt = stmt.where(Vendor.is_active.is_(True))
    if category:
        stmt = stmt.where(Vendor.category == _parse_category(category))
    if rating is not None:
        stmt = stmt.where(Vendor.rating >= rating)
    if search:
        like = f"%{search}%"
        stmt = stmt.where(Vendor.name.ilike(like))
    stmt = stmt.order_by(Vendor.name)
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await db.execute(count_stmt)).scalar_one()
    rows = (await db.execute(stmt.offset((page - 1) * page_size).limit(page_size))).scalars().all()
    items = [
        {
            "id": vendor.id,
            "name": vendor.name,
            "category": vendor.category.value,
            "contact_person": vendor.contact_person,
            "phone": vendor.phone,
            "email": vendor.email,
            "gst_number": vendor.gst_number,
            "rating": vendor.rating,
            "bank_details": vendor.bank_details,
            "notes": vendor.notes,
            "is_active": vendor.is_active,
            "project_count": counts.get(vendor.id, 0),
        }
        for vendor in rows
    ]
    return items, total


async def _sync_projects(db: AsyncSession, vendor: Vendor, project_ids: list[int]) -> None:
    if project_ids is None:
        return
    existing = (
        await db.execute(
            select(VendorProject).where(VendorProject.vendor_id == vendor.id)
        )
    ).scalars().all()
    for link in existing:
        await db.delete(link)
    seen: set[int] = set()
    for project_id in project_ids:
        project = await db.get(Project, project_id)
        if project is None:
            raise VendorError(f"Project {project_id} not found", 404)
        if project_id in seen:
            continue
        seen.add(project_id)
        db.add(VendorProject(vendor_id=vendor.id, project_id=project_id))


async def _profile(db: AsyncSession, vendor: Vendor) -> dict:
    link_rows = (
        await db.execute(
            select(VendorProject, Project.project_code, Project.name)
            .join(Project, Project.id == VendorProject.project_id)
            .where(VendorProject.vendor_id == vendor.id)
            .order_by(Project.project_code)
        )
    ).all()
    return {
        "id": vendor.id,
        "name": vendor.name,
        "category": vendor.category.value,
        "contact_person": vendor.contact_person,
        "phone": vendor.phone,
        "email": vendor.email,
        "address": vendor.address,
        "gst_number": vendor.gst_number,
        "bank_details": vendor.bank_details,
        "rating": vendor.rating,
        "notes": vendor.notes,
        "is_active": vendor.is_active,
        "projects": [
            {
                "id": link.id,
                "project_id": link.project_id,
                "project_code": project_code,
                "project_name": project_name,
            }
            for link, project_code, project_name in link_rows
        ],
    }


async def create_vendor(db: AsyncSession, payload: VendorCreate) -> dict:
    category = _parse_category(payload.category)
    vendor = Vendor(
        name=payload.name,
        category=category,
        contact_person=payload.contact_person,
        phone=payload.phone,
        email=payload.email,
        address=payload.address,
        gst_number=payload.gst_number,
        bank_details=payload.bank_details,
        rating=payload.rating,
        notes=payload.notes,
    )
    db.add(vendor)
    await db.flush()
    await _sync_projects(db, vendor, payload.project_ids)
    await db.commit()
    await db.refresh(vendor)
    return await _profile(db, vendor)


async def get_vendor(db: AsyncSession, vendor_id: int) -> dict:
    vendor = await db.get(Vendor, vendor_id)
    if vendor is None:
        raise VendorError("Vendor not found", 404)
    return await _profile(db, vendor)


async def update_vendor(db: AsyncSession, vendor: Vendor, payload: VendorUpdate) -> dict:
    if payload.name is not None:
        vendor.name = payload.name
    if payload.category is not None:
        vendor.category = _parse_category(payload.category)
    if payload.contact_person is not None:
        vendor.contact_person = payload.contact_person
    if payload.phone is not None:
        vendor.phone = payload.phone
    if payload.email is not None:
        vendor.email = payload.email
    if payload.address is not None:
        vendor.address = payload.address
    if payload.gst_number is not None:
        vendor.gst_number = payload.gst_number
    if payload.bank_details is not None:
        vendor.bank_details = payload.bank_details
    if payload.rating is not None:
        vendor.rating = payload.rating
    if payload.notes is not None:
        vendor.notes = payload.notes
    await _sync_projects(db, vendor, payload.project_ids)
    await db.commit()
    await db.refresh(vendor)
    return await _profile(db, vendor)


async def soft_delete(db: AsyncSession, vendor: Vendor) -> None:
    vendor.is_active = False
    await db.commit()
