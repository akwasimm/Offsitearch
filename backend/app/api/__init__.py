from fastapi import APIRouter

from app.api.routes import (
    attendance,
    audit_logs,
    auth,
    clients,
    dashboard,
    departments,
    documents,
    employees,
    expenses,
    finance,
    holidays,
    invoices,
    leaves,
    meetings,
    notices,
    notifications,
    payroll,
    projects,
    reports,
    settings,
    site_visits,
    system,
    tasks,
    timesheets,
    users,
    vendors,
)

api_router = APIRouter()
api_router.include_router(system.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(dashboard.router)
api_router.include_router(attendance.router)
api_router.include_router(leaves.router)
api_router.include_router(employees.router)
api_router.include_router(departments.router)
api_router.include_router(projects.router)
api_router.include_router(clients.router)
api_router.include_router(tasks.router)
api_router.include_router(timesheets.router)
api_router.include_router(documents.router)
api_router.include_router(finance.router)
api_router.include_router(invoices.router)
api_router.include_router(expenses.router)
api_router.include_router(payroll.router)
api_router.include_router(vendors.router)
api_router.include_router(settings.router)
api_router.include_router(holidays.router)
api_router.include_router(notices.router)
api_router.include_router(meetings.router)
api_router.include_router(notifications.router)
api_router.include_router(site_visits.router)
api_router.include_router(audit_logs.router)
api_router.include_router(reports.router)
