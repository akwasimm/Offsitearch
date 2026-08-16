# 🏛️ StudioERP — Architecture Studio ERP

A full-featured Enterprise Resource Planning (ERP) system built for architecture / design studios. It manages **attendance & leave**, **employees (HR)**, **projects**, **clients (CRM)**, **documents (DMS)**, **finance & accounting**, **tasks & timesheets**, **vendors**, **site visits**, **reports & analytics**, and **internal communication**.

> This repository was born from a client requirement ("we need an attendance system") that grew into a complete studio-management platform. The original design blueprint lives in [`Project overview.txt`](./Project%20overview.txt).

---

## 🚀 Quick Start (Docker)

```bash
# 1. Configure environment
copy .env.example .env

# 2. Start the full stack (db + backend + frontend)
docker compose up --build
```

| Service  | URL                     | Notes                              |
|----------|-------------------------|------------------------------------|
| Frontend | http://localhost:5173  | Vite dev server (HMR)             |
| Backend  | http://localhost:8000  | FastAPI                            |
| API Docs | http://localhost:8000/docs | Swagger UI (auto-generated)   |
| Database | `localhost:5432`       | PostgreSQL 16                      |

> See [docs/DOCKER.md](./docs/DOCKER.md) for production setup and troubleshooting.

---

## 🧱 Tech Stack (Chosen)

| Layer      | Technology                                   |
|------------|----------------------------------------------|
| Backend    | Python 3.12 · FastAPI · SQLAlchemy 2.0 · Alembic · Pydantic v2 |
| Database   | PostgreSQL 16 (local, via Docker or installed) |
| Frontend   | React 18 + TypeScript · Vite · Tailwind CSS  |
| Data layer | TanStack Query (server state) · Axios        |
| Auth       | JWT (access + refresh) · OAuth2 password flow, RBAC |
| Infra      | Docker & Docker Compose · Nginx (prod)       |

Full rationale and versions: [docs/TECH_STACK.md](./docs/TECH_STACK.md)

---

## 📚 Documentation

| Doc | What it covers |
|-----|----------------|
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | System architecture, monorepo layout, layered backend, data flow |
| [docs/TECH_STACK.md](./docs/TECH_STACK.md) | Every library chosen, version, and *why* |
| [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) | Full relational schema, enums, indexes, ERD |
| [docs/API_DESIGN.md](./docs/API_DESIGN.md) | REST API reference organized by module |
| [docs/FRONTEND.md](./docs/FRONTEND.md) | React app structure, routing, components, state management |
| [docs/DOCKER.md](./docs/DOCKER.md) | Docker dev/prod setup, Dockerfiles, commands |
| [docs/SPRINT_PLAN.md](./docs/SPRINT_PLAN.md) | 2-week sprint plan mapped to the whole build |
| [docs/ENHANCEMENTS.md](./docs/ENHANCEMENTS.md) | Value-add features to wow the client, prioritized |

---

## 📦 Project Structure

```
studio-erp/
├── backend/                  # FastAPI application
│   ├── app/
│   │   ├── main.py           # App entrypoint, router mounting
│   │   ├── core/             # Config, security, deps
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/         # Business logic layer
│   │   ├── repositories/     # Data-access layer
│   │   ├── api/              # Routers, one per module
│   │   └── db/               # Session, base, init/seed
│   ├── alembic/              # DB migrations
│   ├── tests/
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                 # React + Vite + Tailwind
│   ├── src/
│   │   ├── features/         # Page/feature modules
│   │   ├── components/       # Shared UI components
│   │   ├── hooks/            # Query/mutation hooks
│   │   ├── api/              # Axios client
│   │   ├── routes/           # Route definitions
│   │   └── store/            # Client-side state
│   └── Dockerfile
├── docs/                     # This documentation set
├── docker-compose.yml        # Dev stack (db + backend + frontend)
├── docker-compose.prod.yml   # Production stack (Nginx)
└── .env.example              # Environment template
```

---

## 🗺️ Modules

1. **Dashboard** — role-aware home with KPIs, charts, deadlines, notifications
2. **Attendance & Leave** — check-in/out, calendar view, bulk entry, leave workflow *(primary client requirement)*
3. **Employee / HR** — directory, profiles, departments, org chart, payroll data
4. **Project Management** — projects, phases/milestones, kanban board, Gantt timeline
5. **Client Management (CRM)** — client profiles, communication log, financial summary
6. **Document Management** — folder tree, versioning, sharing & permissions
7. **Finance & Accounting** — invoices, expenses, basic payroll, financial reports
8. **Tasks & Timesheets** — kanban task board, weekly timesheet, approvals
9. **Vendors & Procurement** — vendor directory & profiles
10. **Reports & Analytics** — attendance, project, financial, HR reports; export (PDF/Excel)
11. **Settings & Admin** — company profile, attendance config, leave policy, users, roles
12. **Communication** — notice board, announcements, meeting scheduler, events

---

## ✅ Current Status

**Sprint 6 complete — Reports & Analytics, Settings/Admin, Communication (notices, meetings, notifications), Site Visits & Audit Log are live.** (Sprints 1–5 — Attendance, Leave, Employees/HR, Projects, Clients, Tasks, Timesheets, Documents, Finance, Vendors, Payroll — also complete.)

Backend (FastAPI, layered api → services → repositories → models):
- **Reports**: `GET /reports/projects?status=&project_type=&format=json|csv|xlsx`, `GET /reports/finance?period=month|quarter|year|all&format=`, `GET /reports/hr?month=&year=&format=` — admin+; `GET /attendance/report?from_date=&to_date=&department_id=&format=json|csv|xlsx`. CSV and XLSX export via a dependency-free in-house writer (valid zip / correct MIME, verified). Admin access.
- **Settings**: `GET/POST/PUT /settings` (admin+) — flat `{group, key, value}` rows (e.g. `company/profile`, `attendance/working_hours`, `attendance/late_policy`, `leave/policy`). Company details (`name/tagline/address/phone/email/gstin/website`) seeded on startup. `PUT` accepts a list of `{group, key, value}`.
- **Holidays**: full CRUD admin+ on `Holiday`; recurring yearly flag; `GET /holidays` lists in-year + next-year for everyone.
- **Notices**: `GET /notices` (everyone; `include_inactive=true` for admins), create/edit/delete admin+; importance (low/medium/high) + pinning; publish/expiry dates respected.
- **Meetings**: `POST /meetings` (lead+), `PATCH`/`DELETE` (organizer or admin), `POST /meetings/{id}/rsvp` for attendees; types internal/client/site/video; attendee RSVP flow.
- **Notifications**: per-user inbox `GET /notifications`, `GET /unread-count`, `PATCH /{id}/read`, `POST /read-all`. Auto-generated on leave approval/rejection, task assignment, meeting invites.
- **Site visits**: `POST /site-visits` (lead+), list/filter for all, organizer-or-admin update/delete, photo upload (`POST /{id}/photos`, stored + served via `/uploads`), `GET /{id}/report` PDF (pure-Python writer). Visit includes project link, date/time, purpose, notes, location, status.
- **User management**: `GET /users` (admin+), create/update (super-admin only) — name, email, role, designation, department, employee ID, phone, password reset, active toggle. `UserBriefOut` used for attendee/assignee pickers.
- **Audit log**: `GET /audit-logs?user_id=&entity_type=` (admin+) — records notice/meeting/site-visit/user/setting/holiday changes with actor + details.
- RBAC verified: users create/update = SUPER_ADMIN only; settings/holidays/notices create + audit/reports = admin+; meetings + site visits create = lead+; edit = organizer or admin.
- Verified: `pytest` 84/84 passing, ruff clean, migration `0007_reports_settings_comm` applied, live smoke tests on every new endpoint (incl. CSV/XLSX zip integrity, PDF 200, photo upload 201).

Frontend (React + TS + Tailwind):
- `/reports` (admin) — Attendance / Projects / Finance / HR tabs with KPI summary cards and CSV/Excel downloads; HR report has month/year pickers.
- `/settings` (admin) — tabbed Settings & Admin: Company profile, Attendance policy, Leave policy, Holidays (CRUD + delete confirm), Users (super-admin user table, add/edit modal with role/designation/department, deactivate toggle).
- `/notices` — notice board with pinned + importance badges, admin post/edit/delete/activate controls.
- `/meetings` — upcoming meeting cards with RSVP accept/decline; lead+ can schedule (attendee multi-select for admins), organizer/admin can mark complete or cancel.
- `/notifications` — inbox with unread highlighting, single + mark-all read.
- `/site-visits` — status-filtered card grid; lead+ logs visits (project picker), photo upload, PDF download, mark-complete/delete.
- `/audit` (admin) — searchable audit log table with entity filter and action labels.
- Sidebar routes added for all of the above; app wrapped in a new ToastProvider (shared toast/confirm components used across new flows).
- Verified: `npm run build` passes, all new page modules compile in the dev server.

```bash
# Local dev credentials
email:    admin@studioerp.dev
password: change-me

# Demo employee accounts (seeded by backend/app/scripts/seed_demo.py)
email:    demo.designer@studioerp.dev
password: demo-pass-123
```

Next: **Sprint 7 — Testing, Security & Launch** (RBAC hardening, rate limiting, backups), per [docs/SPRINT_PLAN.md](./docs/SPRINT_PLAN.md).
