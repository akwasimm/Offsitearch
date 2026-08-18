"""Fix enum case: convert UPPERCASE DB values/constraints to lowercase to match Python enums.

Revision ID: 0010_fix_enum_case
Revises: 0009_contact_email
Create Date: 2026-08-18
"""
from alembic import op
import sqlalchemy as sa

revision = "0010_fix_enum_case"
down_revision = "0009_contact_email"
branch_labels = None
depends_on = None


ENUM_MAP = {
    "users": {
        "role": (
            ["SUPER_ADMIN", "ADMIN", "PROJECT_LEAD", "EMPLOYEE", "INTERN", "CLIENT"],
            ["super_admin", "admin", "project_lead", "employee", "intern", "client"],
        ),
        "employment_type": (
            ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"],
            ["full_time", "part_time", "contract", "internship"],
        ),
    },
    "attendance": {
        "status": (
            ["PRESENT", "ABSENT", "LATE", "HALF_DAY", "WORK_FROM_HOME", "ON_LEAVE"],
            ["present", "absent", "late", "half_day", "work_from_home", "on_leave"],
        ),
        "check_in_method": (
            ["WEB", "MANUAL", "QR", "GPS", "IP"],
            ["web", "manual", "qr", "gps", "ip"],
        ),
    },
    "leaves": {
        "leave_type": (
            ["CASUAL", "SICK", "EARNED", "COMPENSATORY", "MATERNITY", "PATERNITY", "WORK_FROM_HOME", "UNPAID"],
            ["casual", "sick", "earned", "compensatory", "maternity", "paternity", "work_from_home", "unpaid"],
        ),
        "status": (
            ["PENDING", "APPROVED", "REJECTED", "CANCELLED"],
            ["pending", "approved", "rejected", "cancelled"],
        ),
    },
    "leave_balance": {
        "leave_type": (
            ["CASUAL", "SICK", "EARNED", "COMPENSATORY", "MATERNITY", "PATERNITY", "WORK_FROM_HOME", "UNPAID"],
            ["casual", "sick", "earned", "compensatory", "maternity", "paternity", "work_from_home", "unpaid"],
        ),
    },
    "projects": {
        "status": (
            ["DRAFT", "CONCEPT", "DESIGN", "UNDER_REVIEW", "IN_CONSTRUCTION", "COMPLETED", "ON_HOLD", "CANCELLED"],
            ["draft", "concept", "design", "under_review", "in_construction", "completed", "on_hold", "cancelled"],
        ),
        "project_type": (
            ["RESIDENTIAL", "COMMERCIAL", "INTERIOR", "INSTITUTIONAL", "LANDSCAPE", "URBAN_PLANNING", "RENOVATION", "MIXED_USE"],
            ["residential", "commercial", "interior", "institutional", "landscape", "urban_planning", "renovation", "mixed_use"],
        ),
    },
    "project_phases": {
        "status": (
            ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "DELAYED"],
            ["not_started", "in_progress", "completed", "delayed"],
        ),
    },
    "tasks": {
        "priority": (
            ["LOW", "MEDIUM", "HIGH", "URGENT"],
            ["low", "medium", "high", "urgent"],
        ),
        "status": (
            ["TODO", "IN_PROGRESS", "REVIEW", "DONE", "BLOCKED"],
            ["todo", "in_progress", "review", "done", "blocked"],
        ),
    },
    "invoices": {
        "status": (
            ["DRAFT", "SENT", "PARTIAL", "PAID", "OVERDUE", "CANCELLED"],
            ["draft", "sent", "partial", "paid", "overdue", "cancelled"],
        ),
        "payment_method": (
            ["BANK_TRANSFER", "UPI", "CASH", "CHEQUE", "CARD"],
            ["bank_transfer", "upi", "cash", "cheque", "card"],
        ),
    },
    "expenses": {
        "status": (
            ["PENDING", "APPROVED", "REJECTED"],
            ["pending", "approved", "rejected"],
        ),
    },
    "payroll_runs": {
        "status": (
            ["DRAFT", "PROCESSED"],
            ["draft", "processed"],
        ),
    },
    "vendors": {
        "category": (
            ["CONTRACTOR", "MATERIAL_SUPPLIER", "CONSULTANT", "PRINTING", "PHOTOGRAPHER", "OTHER"],
            ["contractor", "material_supplier", "consultant", "printing", "photographer", "other"],
        ),
    },
    "meetings": {
        "status": (
            ["SCHEDULED", "COMPLETED", "CANCELLED"],
            ["scheduled", "completed", "cancelled"],
        ),
    },
    "meeting_attendees": {
        "rsvp_status": (
            ["PENDING", "ACCEPTED", "DECLINED"],
            ["pending", "accepted", "declined"],
        ),
    },
    "site_visits": {
        "status": (
            ["SCHEDULED", "COMPLETED", "CANCELLED"],
            ["scheduled", "completed", "cancelled"],
        ),
    },
    "notices": {
        "importance": (
            ["LOW", "MEDIUM", "HIGH"],
            ["low", "medium", "high"],
        ),
    },
    "client_communications": {
        "type": (
            ["CALL", "EMAIL", "MEETING", "SITE_VISIT"],
            ["call", "email", "meeting", "site_visit"],
        ),
    },
    "clients": {
        "client_type": (
            ["INDIVIDUAL", "COMPANY", "DEVELOPER", "GOVERNMENT"],
            ["individual", "company", "developer", "government"],
        ),
    },
}


def _drop_constraint(table: str, column: str) -> None:
    constraint_name = f"ck_{table}_{column}"
    op.execute(
        f"ALTER TABLE {table} DROP CONSTRAINT IF EXISTS {constraint_name}"
    )


def _create_constraint(table: str, column: str, values: list[str]) -> None:
    constraint_name = f"ck_{table}_{column}"
    vals_str = ", ".join(f"'{v}'" for v in values)
    op.execute(
        f"ALTER TABLE {table} ADD CONSTRAINT {constraint_name} "
        f"CHECK (({column})::text = ANY (ARRAY[{vals_str}]))"
    )


def upgrade() -> None:
    # Phase 1: Drop ALL existing CHECK constraints first
    for table, columns in ENUM_MAP.items():
        for column in columns:
            _drop_constraint(table, column)

    # Phase 2: Update all data from UPPERCASE to lowercase
    for table, columns in ENUM_MAP.items():
        for column, (old_vals, new_vals) in columns.items():
            for old, new in zip(old_vals, new_vals):
                op.execute(
                    f"UPDATE {table} SET {column} = '{new}' WHERE {column} = '{old}'"
                )

    # Phase 3: Create new CHECK constraints with lowercase values
    for table, columns in ENUM_MAP.items():
        for column, (_, new_vals) in columns.items():
            _create_constraint(table, column, new_vals)


def downgrade() -> None:
    # Phase 1: Drop ALL existing CHECK constraints first
    for table, columns in ENUM_MAP.items():
        for column in columns:
            _drop_constraint(table, column)

    # Phase 2: Update all data from lowercase to UPPERCASE
    for table, columns in ENUM_MAP.items():
        for column, (old_vals, new_vals) in columns.items():
            for old, new in zip(old_vals, new_vals):
                op.execute(
                    f"UPDATE {table} SET {column} = '{old}' WHERE {column} = '{new}'"
                )

    # Phase 3: Create new CHECK constraints with UPPERCASE values
    for table, columns in ENUM_MAP.items():
        for column, (old_vals, _) in columns.items():
            _create_constraint(table, column, old_vals)
