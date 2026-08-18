"""Idempotent demo data for Sprint 1 (attendance) — run manually:

    docker compose exec -T backend python /app/app/scripts/seed_demo.py

Creates a handful of employees across seeded departments plus two weeks of
realistic attendance records ending today.
"""

import asyncio
import sys
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

sys.path.insert(0, "/app")

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models import Attendance, Department, User
from app.services.attendance_service import compute_total_hours
from app.utils.enums import AttendanceMethod, AttendanceStatus, UserRole

IST = ZoneInfo("Asia/Kolkata")

DEMO_EMPLOYEES = [
    {
        "email": "demo.designer@studioerp.dev",
        "name": "Aisha Verma",
        "employee_id": "EMP-002",
        "department": "Design Team",
        "designation": "Junior Architect",
        "role": UserRole.EMPLOYEE,
    },
    {
        "email": "demo.tech@studioerp.dev",
        "name": "Rohan Mehta",
        "employee_id": "EMP-003",
        "department": "Technical / Drafting Team",
        "designation": "BIM Coordinator",
        "role": UserRole.EMPLOYEE,
    },
    {
        "email": "demo.visual@studioerp.dev",
        "name": "Priya Nair",
        "employee_id": "EMP-004",
        "department": "Visualization / 3D Team",
        "designation": "3D Visualizer",
        "role": UserRole.EMPLOYEE,
    },
    {
        "email": "demo.pm@studioerp.dev",
        "name": "Karan Singh",
        "employee_id": "EMP-005",
        "department": "Project Management",
        "designation": "Project Coordinator",
        "role": UserRole.EMPLOYEE,
    },
]

DEMO_PASSWORD = "demo-pass-123"


async def seed_employees(db) -> list[tuple[User, str]]:
    created: list[tuple[User, str]] = []
    for spec in DEMO_EMPLOYEES:
        dept_result = await db.execute(
            select(Department).where(Department.name == spec["department"])
        )
        dept = dept_result.scalar_one_or_none()
        existing = await db.execute(select(User).where(User.email == spec["email"]))
        user = existing.scalar_one_or_none()
        if user is None:
            user = User(
                email=spec["email"],
                name=spec["name"],
                employee_id=spec["employee_id"],
                department_id=dept.id if dept else None,
                designation=spec["designation"],
                role=spec["role"],
                password_hash=hash_password(DEMO_PASSWORD),
            )
            db.add(user)
            await db.flush()
        created.append((user, spec["department"]))
    await db.commit()
    return created


async def seed_attendance(db, users: list[tuple[User, str]]) -> None:
    today = datetime.now(IST).date()
    work_hours = {"start": "09:00", "end": "18:00", "break_minutes": 60, "min_hours": 8}

    patterns = [
        (AttendanceStatus.PRESENT, "09:00"),
        (AttendanceStatus.LATE, "09:20"),
        (AttendanceStatus.PRESENT, "08:50"),
        (AttendanceStatus.HALF_DAY, "11:05"),
        (AttendanceStatus.WORK_FROM_HOME, "08:45"),
    ]

    for index, (user, _dept) in enumerate(users):
        for offset in range(14, -1, -1):
            day = today - timedelta(days=offset)
            if day.weekday() >= 5:
                continue
            existing = await db.execute(
                select(Attendance).where(Attendance.user_id == user.id, Attendance.date == day)
            )
            if existing.scalar_one_or_none() is not None:
                continue

            if day == today and index < 3:
                check_in_local = datetime(day.year, day.month, day.day, 9, index * 3, tzinfo=IST)
                record = Attendance(
                    user_id=user.id,
                    date=day,
                    check_in_time=check_in_local.astimezone(timezone.utc),
                    status=AttendanceStatus.LATE if index % 2 else AttendanceStatus.PRESENT,
                    late_minutes=index * 3,
                    check_in_method=AttendanceMethod.WEB,
                )
                db.add(record)
                continue

            status, check_in = patterns[(index + offset) % len(patterns)]
            late_minutes = 0
            if status == AttendanceStatus.LATE:
                check_in = "09:20"
                late_minutes = 20
            elif status == AttendanceStatus.HALF_DAY:
                check_in = "11:05"
                late_minutes = 125
            elif status == AttendanceStatus.ABSENT:
                continue

            hour, minute = (int(part) for part in check_in.split(":"))
            check_in_local = datetime(day.year, day.month, day.day, hour, minute, tzinfo=IST)
            check_out_local = datetime(day.year, day.month, day.day, 18, 0, tzinfo=IST)
            if status == AttendanceStatus.HALF_DAY:
                check_out_local = datetime(day.year, day.month, day.day, 14, 0, tzinfo=IST)

            db.add(
                Attendance(
                    user_id=user.id,
                    date=day,
                    check_in_time=check_in_local.astimezone(timezone.utc),
                    check_out_time=check_out_local.astimezone(timezone.utc),
                    status=status,
                    late_minutes=late_minutes,
                    total_hours=compute_total_hours(
                        check_in_local.astimezone(timezone.utc),
                        check_out_local.astimezone(timezone.utc),
                        work_hours,
                    ),
                    check_in_method=AttendanceMethod.WEB,
                )
            )
        await db.commit()


async def main() -> None:
    async with AsyncSessionLocal() as db:
        users = await seed_employees(db)
        await seed_attendance(db, users)
    print(f"Seeded {len(users)} demo employees with attendance records.")


asyncio.run(main())
