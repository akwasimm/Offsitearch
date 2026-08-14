from datetime import date

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.models import Department, Holiday, LeaveBalance, Setting, User
from app.utils.enums import LeaveType, UserRole

DEPARTMENTS = [
    {"name": "Design Team", "description": "Conceptual, schematic and detail design"},
    {
        "name": "Technical / Drafting Team",
        "description": "CAD/BIM operators, structural & MEP coordination",
    },
    {"name": "Visualization / 3D Team", "description": "3D modelling, rendering and animation"},
    {"name": "Project Management", "description": "Project coordinators and site supervisors"},
    {"name": "Site Team", "description": "Site engineers and supervisors"},
    {"name": "Business Development", "description": "Client relations and marketing"},
    {"name": "Administration", "description": "HR, finance/accounts, office management"},
    {"name": "Interns", "description": "Design and technical interns"},
]

ATTENDANCE_SETTINGS = {
    "working_hours": {
        "start": "09:00",
        "end": "18:00",
        "break_minutes": 60,
        "min_hours": 8,
    },
    "late_policy": {
        "grace_minutes": 15,
        "late_threshold": "09:15",
        "half_day_threshold": "11:00",
        "three_late_equals_one_leave": True,
    },
    "working_days": {
        "monday_friday": "full",
        "saturday": "half",
        "sunday": "off",
    },
    "checkin_methods": {
        "web": True,
        "manual": True,
        "qr": False,
        "gps": False,
    },
}

LEAVE_SETTINGS = {
    "policy": {
        "casual": 12,
        "sick": 8,
        "earned": 15,
        "compensatory": 0,
        "maternity": 90,
        "paternity": 15,
        "work_from_home": 48,
        "unpaid": 0,
        "carry_forward": 5,
    }
}

HOLIDAYS = [
    {"name": "Republic Day", "date": date(2026, 1, 26)},
    {"name": "Holi", "date": date(2026, 3, 4)},
    {"name": "Independence Day", "date": date(2026, 8, 15)},
    {"name": "Gandhi Jayanti", "date": date(2026, 10, 2)},
    {"name": "Diwali", "date": date(2026, 11, 8)},
    {"name": "Christmas", "date": date(2026, 12, 25)},
]


async def seed_departments(db) -> None:
    for dept in DEPARTMENTS:
        exists = await db.execute(select(Department).where(Department.name == dept["name"]))
        if exists.scalar_one_or_none():
            continue
        db.add(Department(**dept))
    await db.commit()


async def seed_settings(db) -> None:
    for group, group_settings in {
        "attendance": ATTENDANCE_SETTINGS,
        "leave": LEAVE_SETTINGS,
    }.items():
        for key, value in group_settings.items():
            exists = await db.execute(
                select(Setting).where(Setting.group == group, Setting.key == key)
            )
            if exists.scalar_one_or_none():
                continue
            db.add(Setting(group=group, key=key, value=value))
    await db.commit()


async def seed_superuser(db) -> None:
    email = settings.first_superuser_email.lower()
    exists = await db.execute(select(User).where(User.email == email))
    if exists.scalar_one_or_none():
        return
    db.add(
        User(
            email=email,
            name="Studio Owner",
            role=UserRole.SUPER_ADMIN,
            designation="Principal Architect",
            password_hash=hash_password(settings.first_superuser_password),
        )
    )
    await db.commit()


async def seed_holidays(db) -> None:
    for holiday in HOLIDAYS:
        exists = await db.execute(select(Holiday).where(Holiday.date == holiday["date"]))
        if exists.scalar_one_or_none():
            continue
        db.add(Holiday(**holiday))
    await db.commit()


async def seed_leave_balances(db, year: int | None = None) -> None:
    """Create default annual leave balances for all active users."""
    year = year or date.today().year
    policy = LEAVE_SETTINGS["policy"]
    users = (await db.execute(select(User).where(User.is_active.is_(True)))).scalars().all()
    for user in users:
        for leave_type, allocated in policy.items():
            if leave_type == "carry_forward":
                continue
            exists = await db.execute(
                select(LeaveBalance).where(
                    LeaveBalance.user_id == user.id,
                    LeaveBalance.leave_type == LeaveType(leave_type),
                    LeaveBalance.year == year,
                )
            )
            if exists.scalar_one_or_none():
                continue
            db.add(
                LeaveBalance(
                    user_id=user.id,
                    leave_type=LeaveType(leave_type),
                    year=year,
                    allocated=allocated,
                    used=0,
                )
            )
    await db.commit()
