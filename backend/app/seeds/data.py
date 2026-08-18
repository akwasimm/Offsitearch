from datetime import date

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.models import Department, Holiday, LeaveBalance, Setting, User
from app.utils.enums import LeaveType, UserRole
from app.utils.shared import now_local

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

COMPANY_SETTINGS = {
    "profile": {
        "name": "StudioERP Architecture Studio",
        "tagline": "Designing spaces that inspire",
        "address": "42 Studio Lane, Block C, Bengaluru, Karnataka 560001",
        "phone": "+91 80 4123 4567",
        "email": "hello@studioerp.dev",
        "gstin": "29AAAAA0000A1Z5",
        "website": "https://studioerp.dev",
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

PROJECT_TYPE_TEMPLATES = {
    "residential": {
        "label": "Residential",
        "phases": [
            "Concept",
            "Schematic Design",
            "Design Development",
            "Construction Drawings",
            "Approvals",
            "Construction Administration",
        ],
    },
    "commercial": {
        "label": "Commercial",
        "phases": [
            "Concept",
            "Schematic Design",
            "Design Development",
            "Construction Drawings",
            "Approvals",
            "Construction Administration",
        ],
    },
    "interior": {
        "label": "Interior",
        "phases": [
            "Client Brief & Programme",
            "Concept Design",
            "Design Development",
            "Tender & Costing",
            "Execution & Site Works",
            "Handover & Aftercare",
        ],
    },
    "institutional": {
        "label": "Institutional",
        "phases": [
            "Concept",
            "Schematic Design",
            "Design Development",
            "Construction Drawings",
            "Approvals",
            "Construction Administration",
        ],
    },
    "landscape": {
        "label": "Landscape",
        "phases": [
            "Site Analysis",
            "Concept Design",
            "Design Development",
            "Planting & Material Specification",
            "Construction Documents",
            "Construction Administration",
        ],
    },
    "urban_planning": {
        "label": "Urban Planning",
        "phases": [
            "Context Analysis",
            "Vision & Framework",
            "Master Plan Concept",
            "Detailed Master Plan",
            "Guidelines & Policies",
            "Final Deliverables",
        ],
    },
    "renovation": {
        "label": "Renovation",
        "phases": [
            "Site Audit & Survey",
            "Concept Design",
            "Design Development",
            "Construction Drawings",
            "Approvals",
            "Construction Administration",
        ],
    },
    "mixed_use": {
        "label": "Mixed-Use",
        "phases": [
            "Concept",
            "Schematic Design",
            "Design Development",
            "Construction Drawings",
            "Approvals",
            "Construction Administration",
        ],
    },
}

DEMO_CLIENTS = [
    {
        "name": "Meera & Rajesh Sharma",
        "client_type": "individual",
        "phone": "9822012345",
        "email": "sharma.family@example.com",
        "source": "referral",
        "budget_range": "1.5 - 2.5 Cr",
        "interest": "Residential villa",
    },
    {
        "name": "Skyline Developers",
        "client_type": "developer",
        "company_name": "Skyline Developers Pvt. Ltd.",
        "contact_person": "Anand Kulkarni",
        "phone": "9822098765",
        "email": "anand@skyline.in",
        "source": "website",
        "budget_range": "20 Cr+",
        "interest": "Mixed-use + commercial towers",
    },
    {
        "name": "Kaveri Art Gallery",
        "client_type": "company",
        "company_name": "Kaveri Arts",
        "contact_person": "Ritika Bose",
        "phone": "9822011223",
        "email": "ritika@kaveriarts.in",
        "source": "social",
        "budget_range": "80L - 1.2 Cr",
        "interest": "Interior fit-out for gallery + cafe",
    },
]

DEMO_PROJECTS = [
    {
        "name": "Sharma Residence - Villa",
        "project_type": "residential",
        "category": "Villa",
        "location": "Kothrud, Pune",
        "plot_area": 4200,
        "built_up_area": 6800,
        "no_of_floors": "G+1",
        "budget": 21000000,
        "studio_fee": 1575000,
        "fee_type": "percent",
        "fee_percent": 7.5,
        "status": "in_construction",
        "priority": "high",
    },
    {
        "name": "Skyline Commercial Tower B",
        "project_type": "commercial",
        "category": "Office Tower",
        "location": "Baner, Pune",
        "plot_area": 18500,
        "built_up_area": 62000,
        "no_of_floors": "G+14",
        "budget": 145000000,
        "studio_fee": 8700000,
        "fee_type": "percent",
        "fee_percent": 6,
        "status": "under_review",
        "priority": "high",
    },
    {
        "name": "Kaveri Gallery Interiors",
        "project_type": "interior",
        "category": "Cultural Interior",
        "location": "Koregaon Park, Pune",
        "built_up_area": 4600,
        "no_of_floors": "G",
        "budget": 9800000,
        "studio_fee": 882000,
        "fee_type": "percent",
        "fee_percent": 9,
        "status": "design",
        "priority": "medium",
    },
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
        "company": COMPANY_SETTINGS,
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
    year = year or now_local().date().year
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


async def seed_clients(db) -> None:
    from app.models import Client
    from app.utils.enums import ClientType

    for item in DEMO_CLIENTS:
        email = item["email"]
        if email:
            exists = await db.execute(select(Client).where(Client.email == email))
            if exists.scalar_one_or_none():
                continue
        else:
            exists = await db.execute(select(Client).where(Client.name == item["name"]))
            if exists.scalar_one_or_none():
                continue
        db.add(
            Client(
                name=item["name"],
                client_type=ClientType(item["client_type"]),
                **{k: v for k, v in item.items() if k not in ("name", "client_type")},
            )
        )
    await db.commit()


async def seed_projects(db) -> None:
    from app.models import Client, Project, ProjectPhase
    from app.services.project_service import _compute_progress, next_project_code
    from app.utils.enums import PhaseStatus, ProjectStatus, ProjectType

    lead = (
        (
            await db.execute(
                select(User).where(User.role == UserRole.SUPER_ADMIN, User.is_active.is_(True))
            )
        )
        .scalars()
        .first()
    )

    for index, item in enumerate(DEMO_PROJECTS):
        exists = await db.execute(select(Project).where(Project.name == item["name"]))
        if exists.scalar_one_or_none():
            continue
        client = (
            await db.execute(
                select(Client).where(Client.name == DEMO_CLIENTS[index % len(DEMO_CLIENTS)]["name"])
            )
        ).scalar_one_or_none()
        code = await next_project_code(db, now_local().date().year)
        project = Project(
            project_code=code,
            name=item["name"],
            project_type=ProjectType(item["project_type"]),
            category=item.get("category"),
            location=item.get("location"),
            plot_area=item.get("plot_area"),
            built_up_area=item.get("built_up_area"),
            no_of_floors=item.get("no_of_floors"),
            budget=item.get("budget"),
            studio_fee=item.get("studio_fee"),
            fee_type=item.get("fee_type"),
            fee_percent=item.get("fee_percent"),
            status=ProjectStatus(item["status"]),
            priority=item.get("priority", "medium"),
            client_id=client.id if client else None,
            project_lead_id=lead.id if lead else None,
        )
        db.add(project)
        await db.flush()

        template = PROJECT_TYPE_TEMPLATES[item["project_type"]]
        phases = [
            ProjectPhase(
                project_id=project.id,
                name=name,
                order_index=phase_index,
                status=PhaseStatus.NOT_STARTED,
                completion_pct=0,
            )
            for phase_index, name in enumerate(template["phases"])
        ]
        db.add_all(phases)
        await db.flush()
        project.progress_pct = _compute_progress(phases)
    await db.commit()
