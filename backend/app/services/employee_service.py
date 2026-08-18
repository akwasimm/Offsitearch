from datetime import date
from decimal import Decimal
from pathlib import Path

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import generate_email, generate_numeric_password, hash_password
from app.models import Attendance, Department, SalaryComponent, User
from app.schemas.employee import EmployeeCreate, EmployeeUpdate, SalaryUpdate
from app.utils.errors import EmployeeError

_ZERO = Decimal("0.00")


async def list_employees(
    db: AsyncSession,
    search: str | None,
    department_id: int | None,
    role: str | None,
    skill: str | None,
    active_only: bool,
    inactive_only: bool,
    page: int,
    page_size: int,
) -> tuple[list[dict], int]:
    stmt = (
        select(User, Department.name)
        .outerjoin(Department, Department.id == User.department_id)
        .order_by(User.name)
    )
    count_stmt = select(func.count(User.id)).outerjoin(
        Department, Department.id == User.department_id
    )

    if search:
        like = f"%{search}%"
        cond = or_(
            User.name.ilike(like),
            User.email.ilike(like),
            User.employee_id.ilike(like),
            User.designation.ilike(like),
        )
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)
    if department_id is not None:
        stmt = stmt.where(User.department_id == department_id)
        count_stmt = count_stmt.where(User.department_id == department_id)
    if role:
        stmt = stmt.where(User.role == role)
        count_stmt = count_stmt.where(User.role == role)
    if skill:
        stmt = stmt.where(User.skills.any(skill))
        count_stmt = count_stmt.where(User.skills.any(skill))
    if inactive_only:
        stmt = stmt.where(User.is_active.is_(False))
        count_stmt = count_stmt.where(User.is_active.is_(False))
    elif active_only:
        stmt = stmt.where(User.is_active.is_(True))
        count_stmt = count_stmt.where(User.is_active.is_(True))

    total = (await db.execute(count_stmt)).scalar_one()
    result = await db.execute(stmt.offset((page - 1) * page_size).limit(page_size))
    items = [
        {
            "id": user.id,
            "employee_id": user.employee_id,
            "name": user.name,
            "email": user.email,
            "contact_email": user.contact_email,
            "role": user.role.value,
            "department": dept,
            "designation": user.designation,
            "employment_type": user.employment_type.value,
            "is_active": user.is_active,
        }
        for user, dept in result.all()
    ]
    return items, total


async def list_skills(db: AsyncSession) -> list[str]:
    rows = (await db.execute(select(User.skills).where(User.skills.is_not(None)))).all()
    skills: set[str] = set()
    for (row,) in rows:
        skills.update(row or [])
    return sorted(skills)


async def get_profile(db: AsyncSession, user_id: int) -> dict:
    stmt = (
        select(User, Department.name)
        .outerjoin(Department, Department.id == User.department_id)
        .where(User.id == user_id)
    )
    row = (await db.execute(stmt)).first()
    if row is None:
        raise EmployeeError("Employee not found", 404)
    user, dept_name = row
    return _profile_dict(user, dept_name)


def _profile_dict(user: User, dept_name: str | None) -> dict:
    return {
        "id": user.id,
        "employee_id": user.employee_id,
        "email": user.email,
        "contact_email": user.contact_email,
        "phone": user.phone,
        "name": user.name,
        "role": user.role.value,
        "department_id": user.department_id,
        "department": dept_name,
        "designation": user.designation,
        "reporting_to_id": user.reporting_to_id,
        "date_of_joining": user.date_of_joining,
        "date_of_birth": user.date_of_birth,
        "gender": user.gender,
        "blood_group": user.blood_group,
        "address": user.address,
        "emergency_contact_name": user.emergency_contact_name,
        "emergency_contact_phone": user.emergency_contact_phone,
        "skills": user.skills,
        "employment_type": user.employment_type.value,
        "is_active": user.is_active,
        "created_at": user.created_at,
    }


async def create_employee(db: AsyncSession, payload: EmployeeCreate) -> tuple[User, str]:
    from app.repositories.user_repository import user_repository

    joining_date = payload.date_of_joining
    email = generate_email(payload.name, joining_date)
    password = generate_numeric_password()

    existing = await user_repository.get_by_email(db, email)
    if existing:
        raise EmployeeError("Generated email conflicts with existing user. Try a different name or joining date.", 409)

    if payload.employee_id:
        exists = (
            await db.execute(select(User).where(User.employee_id == payload.employee_id))
        ).scalar_one_or_none()
        if exists:
            raise EmployeeError("Employee ID already in use", 409)

    user = User(
        name=payload.name,
        email=email,
        contact_email=payload.contact_email,
        password_hash=hash_password(password),
        employee_id=payload.employee_id,
        phone=payload.phone,
        role=payload.role,
        department_id=payload.department_id,
        designation=payload.designation,
        reporting_to_id=payload.reporting_to_id,
        date_of_joining=payload.date_of_joining,
        date_of_birth=payload.date_of_birth,
        gender=payload.gender,
        employment_type=payload.employment_type,
        is_active=payload.is_active,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user, password


async def update_employee(
    db: AsyncSession,
    target: User,
    payload: EmployeeUpdate,
    actor: User,
    allow_full: bool,
) -> User:
    from app.repositories.user_repository import user_repository

    data = payload.model_dump(exclude_unset=True)

    if not allow_full:
        allowed = {
            "phone",
            "contact_email",
            "emergency_contact_name",
            "emergency_contact_phone",
            "address",
            "skills",
        }
        data = {k: v for k, v in data.items() if k in allowed}

    if "employee_id" in data and data["employee_id"]:
        exists = (
            await db.execute(
                select(User).where(User.employee_id == data["employee_id"], User.id != target.id)
            )
        ).scalar_one_or_none()
        if exists:
            raise EmployeeError("Employee ID already in use", 409)
    if "role" in data and target.id == actor.id:
        raise EmployeeError("You cannot change your own role", 400)

    for field, value in data.items():
        if value is not None:
            setattr(target, field, value)

    await db.commit()
    await db.refresh(target)
    return target


async def soft_delete(db: AsyncSession, user: User) -> None:
    user.is_active = False
    await db.commit()


async def get_attendance_summary(db: AsyncSession, user_id: int, month: int, year: int) -> dict:
    first = date(year, month, 1)
    last = date(year, month + 1, 1) if month < 12 else date(year + 1, 1, 1)
    records = (
        (
            await db.execute(
                select(Attendance).where(
                    Attendance.user_id == user_id,
                    Attendance.date >= first,
                    Attendance.date < last,
                )
            )
        )
        .scalars()
        .all()
    )

    totals: dict[str, int] = {}
    total_hours = Decimal("0.00")
    for record in records:
        key = record.status.value
        totals[key] = totals.get(key, 0) + 1
        if record.total_hours:
            total_hours += Decimal(str(record.total_hours))
    return {
        "user_id": user_id,
        "month": month,
        "year": year,
        "totals": totals,
        "total_hours": total_hours,
        "days_worked": sum(totals.values()),
    }


async def get_salary(db: AsyncSession, user_id: int) -> SalaryComponent | None:
    result = await db.execute(select(SalaryComponent).where(SalaryComponent.user_id == user_id))
    return result.scalar_one_or_none()


async def upsert_salary(db: AsyncSession, user_id: int, payload: SalaryUpdate) -> SalaryComponent:
    salary = await get_salary(db, user_id)
    data = payload.model_dump(exclude_unset=True)
    if salary is None:
        values: dict = {
            "ctc_annual": _ZERO,
            "basic": _ZERO,
            "hra": _ZERO,
            "special_allowance": _ZERO,
            "pf_deduction": _ZERO,
        }
        values.update(data)
        salary = SalaryComponent(user_id=user_id, **values)
        db.add(salary)
    else:
        for field, value in data.items():
            if value is not None:
                setattr(salary, field, value)
    await db.commit()
    await db.refresh(salary)
    return salary


def _sanitize_filename(name: str) -> str:
    return Path(name).name.replace(" ", "_")


async def store_document(
    db: AsyncSession,
    user_id: int,
    uploader: User,
    doc_type: str,
    file_name: str,
    content: bytes,
) -> dict:
    from app.models import EmployeeDocument

    root = Path(settings.upload_dir)
    root.mkdir(parents=True, exist_ok=True)
    safe_name = _sanitize_filename(file_name)
    stored_name = f"user_{user_id}_{doc_type}_{safe_name}"
    path = root / stored_name
    path.write_bytes(content)

    doc = EmployeeDocument(
        user_id=user_id,
        doc_type=doc_type,
        file_name=safe_name,
        file_path=str(path),
        uploaded_by=uploader.id,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    return {
        "id": doc.id,
        "user_id": doc.user_id,
        "doc_type": doc.doc_type,
        "file_name": doc.file_name,
        "uploaded_by": doc.uploaded_by,
        "uploaded_at": doc.uploaded_at,
    }


async def list_documents(db: AsyncSession, user_id: int, page: int = 1, page_size: int = 20) -> tuple[list[dict], int]:
    from app.models import EmployeeDocument

    base = select(EmployeeDocument).where(EmployeeDocument.user_id == user_id)
    total = (await db.execute(select(func.count()).select_from(base.subquery()))).scalar_one()
    rows = (
        (
            await db.execute(
                base.order_by(EmployeeDocument.uploaded_at.desc())
                .offset((page - 1) * page_size).limit(page_size)
            )
        )
        .scalars()
        .all()
    )
    items = [
        {
            "id": doc.id,
            "user_id": doc.user_id,
            "doc_type": doc.doc_type,
            "file_name": doc.file_name,
            "uploaded_by": doc.uploaded_by,
            "uploaded_at": doc.uploaded_at,
        }
        for doc in rows
    ]
    return items, total


async def delete_document(db: AsyncSession, doc) -> None:
    """Delete document file from disk and DB record."""
    try:
        path = document_path(doc)
        if path and path.is_file():
            path.unlink()
    except Exception:
        pass
    await db.delete(doc)
    await db.commit()


def document_path(doc) -> Path:
    path = Path(doc.file_path)
    if not path.is_absolute():
        path = Path(settings.upload_dir) / path
    return path


async def list_departments(db: AsyncSession) -> list[dict]:
    from app.models import Department

    rows = (
        await db.execute(
            select(Department, func.count(User.id))
            .outerjoin(User, User.department_id == Department.id)
            .group_by(Department.id)
            .order_by(Department.name)
        )
    ).all()
    result = []
    for dept, count in rows:
        result.append(
            {
                "id": dept.id,
                "name": dept.name,
                "head_id": dept.head_id,
                "description": dept.description,
                "is_active": dept.is_active,
                "member_count": count,
            }
        )
    return result


async def org_chart(db: AsyncSession) -> list[dict]:
    users = (await db.execute(select(User).order_by(User.name))).scalars().all()
    by_id = {
        u.id: {
            "user_id": u.id,
            "name": u.name,
            "employee_id": u.employee_id,
            "designation": u.designation,
            "role": u.role.value,
            "reports_to_id": u.reporting_to_id,
            "children": [],
        }
        for u in users
    }
    roots: list[dict] = []
    for user in users:
        node = by_id[user.id]
        if user.reporting_to_id and user.reporting_to_id in by_id:
            by_id[user.reporting_to_id]["children"].append(node)
        else:
            roots.append(node)
    return roots
