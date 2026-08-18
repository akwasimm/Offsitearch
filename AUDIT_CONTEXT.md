# AUDIT_CONTEXT.md — Offsite ERP (StudioERP)

## Tech Stack
- **Backend**: FastAPI + SQLAlchemy 2.0 (async, AsyncSession + asyncpg) + Alembic + Supabase PostgreSQL
- **Frontend**: React 18 + TypeScript 5 + Tailwind CSS 3 + Zustand + React Query 5 + Axios + Lucide React
- **Auth**: Custom JWT (HS256, 30min access / 7-day refresh), bcrypt password hashing, no Supabase Auth
- **RLS**: NOT configured — Supabase used purely as managed PostgreSQL; all auth at application layer
- **Deployment**: Docker multi-stage (nginx serve for frontend, uvicorn for backend)
- **Testing**: 20 pytest files (backend), Playwright E2E (frontend), no frontend unit tests

## ERP Modules Present
1. **Auth/Users** — Login, refresh, logout, password change, user CRUD (5 roles)
2. **Employees** — Profiles, org chart, salary components, documents, department management
3. **Attendance** — Check-in/out, bulk marking, holidays, reports (JSON/CSV/XLSX)
4. **Leaves** — Apply, approve/reject, balances, team availability
5. **Projects** — CRUD, phases, team assignment, kanban board, timeline/Gantt
6. **Tasks** — CRUD, board view, checklist, assignee management
7. **Clients** — CRUD, CRM pipeline (deal stages), communications log
8. **Finance** — Invoices (create, send, payment, PDF), expenses (CRUD, approval), finance overview
9. **Payroll** — Monthly payroll runs, entry computation, payslip PDF
10. **Vendors** — CRUD, project linking, category filtering
11. **Site Visits** — CRUD, photo upload, PDF reports
12. **Meetings** — CRUD, attendee management, RSVP
13. **Notices** — Board with importance levels, pinning
14. **Notifications** — In-app notification system, unread count
15. **Reports** — Project, finance, HR reports (JSON/CSV/XLSX)
16. **Settings** — Grouped key-value store, holiday management, user admin
17. **Audit Logs** — Entity-level action tracking

## Role Hierarchy (5 levels)
`super_admin` > `admin` > `project_lead` > `employee` > `intern`

## Database
- 37 tables via 11 Alembic migrations (0001–0011)
- Enums stored as VARCHAR with CHECK constraints (lowercase values)
- Supabase session pooler at `aws-0-ap-south-1.pooler.supabase.com:5432`
- Seed data: 16 users, 6 clients, 8 projects, 100+ attendance records, tasks, invoices, etc.

## Key Architecture Decisions
- SQLAlchemy models in `app/models/` (21 files, 33 model classes)
- Pydantic schemas in `app/schemas/` (17 files)
- Services layer in `app/services/` (17 files) — business logic separated from routes
- Routes in `app/api/routes/` (25 files) — thin controllers, delegate to services
- Dependencies in `app/api/deps.py` — JWT auth + role checking
- Frontend features in `src/features/` (15+ feature modules, all lazy-loaded)
- Frontend API layer in `src/api/` (16 files) — one per domain
- All monetary values use `Numeric(14,2)` (Decimal) — NOT float ✓

## Audit State
- Previous audit (session) fixed: enum case mismatch, cascade deletes, 401 interceptor, logout cache clear, Modal accessibility, 20 FK indexes
- This is a fresh comprehensive audit — all findings should be independent
