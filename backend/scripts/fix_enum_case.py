"""Fix enum case - V3: Query actual constraint names from DB, drop them, update data, recreate."""
import asyncio
import os
import sys
import re

sys.path.insert(0, os.path.dirname(__file__))
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '..', '.env'))
import asyncpg

# Map: table -> column -> (old UPPERCASE values, new lowercase values)
COLUMN_MAP = {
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


async def main():
    url = os.environ['DATABASE_URL'].replace('postgresql+asyncpg://', 'postgresql://')

    # Step 1: Discover ALL CHECK constraints on target tables
    print("Step 1: Discovering existing CHECK constraints...")
    conn = await asyncpg.connect(url)
    target_tables = list(COLUMN_MAP.keys())
    placeholders = ", ".join(f"'{t}'" for t in target_tables)
    rows = await conn.fetch(f"""
        SELECT
            t.relname AS table_name,
            c.conname AS constraint_name,
            pg_get_constraintdef(c.oid) AS defn
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE c.contype = 'c'
          AND t.relname IN ({placeholders})
        ORDER BY t.relname
    """)
    await conn.close()

    # Build map: table -> [(constraint_name, defn)]
    existing_constraints = {}
    for r in rows:
        table = r['table_name']
        if table not in existing_constraints:
            existing_constraints[table] = []
        existing_constraints[table].append((r['constraint_name'], r['defn']))
        print(f"  Found: {table}.{r['constraint_name']}")

    # Step 2: Drop all discovered constraints (fresh connection)
    print("\nStep 2: Dropping all discovered constraints...")
    conn2 = await asyncpg.connect(url)
    for table, cons_list in existing_constraints.items():
        for constraint_name, _ in cons_list:
            await conn2.execute(f"ALTER TABLE {table} DROP CONSTRAINT IF EXISTS {constraint_name}")
            print(f"  Dropped: {table}.{constraint_name}")
    await conn2.close()

    # Step 3: Update data (fresh connection to avoid prepared statement cache)
    print("\nStep 3: Updating data from UPPERCASE to lowercase...")
    conn3 = await asyncpg.connect(url)
    for table, columns in COLUMN_MAP.items():
        for column, (old_vals, new_vals) in columns.items():
            for old, new in zip(old_vals, new_vals):
                result = await conn3.execute(
                    f"UPDATE {table} SET {column} = '{new}' WHERE {column} = '{old}'"
                )
                count = int(result.split()[-1])
                if count > 0:
                    print(f"  {table}.{column}: {old} -> {new} ({count} rows)")
    await conn3.close()

    # Step 4: Create new constraints with lowercase values (fresh connection)
    print("\nStep 4: Creating new CHECK constraints with lowercase values...")
    conn4 = await asyncpg.connect(url)
    for table, columns in COLUMN_MAP.items():
        for column, (_, new_vals) in columns.items():
            # Use a consistent naming convention for new constraints
            constraint_name = f"ck_{table}_{column}"
            vals_str = ", ".join(f"'{v}'" for v in new_vals)
            await conn4.execute(
                f"ALTER TABLE {table} ADD CONSTRAINT {constraint_name} "
                f"CHECK (({column})::text = ANY (ARRAY[{vals_str}]))"
            )
            print(f"  Created: {constraint_name}")

    # Update alembic version
    await conn4.execute("DELETE FROM alembic_version")
    await conn4.execute("INSERT INTO alembic_version (version_num) VALUES ('0010_fix_enum_case')")
    print("\n  Alembic version set to 0010_fix_enum_case")
    await conn4.close()

    # Step 5: Verify (fresh connection)
    print("\nStep 5: Verification...")
    conn5 = await asyncpg.connect(url)
    for table, columns in COLUMN_MAP.items():
        for column in columns:
            try:
                rows = await conn5.fetch(f"SELECT DISTINCT {column} FROM {table}")
                vals = sorted([r[column] for r in rows])
                all_lower = all(v == v.lower() for v in vals)
                status = "OK" if all_lower else "FAIL"
                print(f"  {table}.{column}: {vals} [{status}]")
            except Exception as e:
                print(f"  {table}.{column}: ERROR - {e}")

    # Verify constraints
    print("\nNew constraints:")
    rows = await conn5.fetch(f"""
        SELECT t.relname, c.conname, pg_get_constraintdef(c.oid)
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE c.contype = 'c' AND t.relname IN ({placeholders})
        ORDER BY t.relname
    """)
    for r in rows:
        print(f"  {r['relname']}.{r['conname']}")
    await conn5.close()

    print("\nDone!")


if __name__ == "__main__":
    asyncio.run(main())
