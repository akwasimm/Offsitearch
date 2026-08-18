"""Add missing indexes on foreign key columns."""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '..', '.env'))
import asyncpg

INDEXES = [
    ("users", "department_id", "ix_users_department_id"),
    ("users", "reporting_to_id", "ix_users_reporting_to_id"),
    ("tasks", "phase_id", "ix_tasks_phase_id"),
    ("tasks", "assigned_by", "ix_tasks_assigned_by"),
    ("tasks", "parent_task_id", "ix_tasks_parent_task_id"),
    ("refresh_tokens", "user_id", "ix_refresh_tokens_user_id"),
    ("attendance", "user_id", "ix_attendance_user_id"),
    ("attendance", "marked_by", "ix_attendance_marked_by"),
    ("client_communications", "user_id", "ix_client_communications_user_id"),
    ("projects", "project_lead_id", "ix_projects_project_lead_id"),
    ("payroll_runs", "processed_by", "ix_payroll_runs_processed_by"),
    ("departments", "head_id", "ix_departments_head_id"),
    ("notices", "created_by", "ix_notices_created_by"),
    ("meetings", "organizer_id", "ix_meetings_organizer_id"),
    ("expenses", "approved_by", "ix_expenses_approved_by"),
    ("clients", "referred_by", "ix_clients_referred_by"),
    ("leaves", "approved_by", "ix_leaves_approved_by"),
    ("site_visits", "created_by", "ix_site_visits_created_by"),
    ("site_visit_photos", "uploaded_by", "ix_site_visit_photos_uploaded_by"),
    ("employee_documents", "uploaded_by", "ix_employee_documents_uploaded_by"),
]


async def main():
    url = os.environ['DATABASE_URL'].replace('postgresql+asyncpg://', 'postgresql://')
    conn = await asyncpg.connect(url)
    for table, column, index_name in INDEXES:
        try:
            await conn.execute(
                f"CREATE INDEX IF NOT EXISTS {index_name} ON {table} ({column})"
            )
            print(f"  Created index {index_name} on {table}({column})")
        except Exception as e:
            print(f"  Skipped {index_name}: {e}")
    await conn.close()
    print("\nDone!")


if __name__ == "__main__":
    asyncio.run(main())
