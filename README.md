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

**Sprint 4 complete — Tasks, Timesheets & Documents (DMS) are live.** (Sprints 1–3 — Attendance, Leave, Employees/HR, Projects & Clients — also complete.)

Backend (FastAPI, layered api → services → repositories → models):
- **Tasks**: `Task`, `TaskChecklist` models in migration `0005` (priority low/medium/high/urgent, status todo/in_progress/review/done/blocked, tags, estimated/actual hours, parent task). `GET /tasks/board` returns all columns for a project (or all), `GET /tasks` list + search/filter, POST/PATCH/DELETE with RBAC (create/delete = admin/lead+; update = assignee, creator or lead), checklist add/toggle.
- **Timesheets**: `Timesheet`, `TimesheetEntry` models in migration `0005` (status draft/submitted/approved/rejected). Weekly full-save `POST /timesheets/mine?week_start=` upserts entries by id (empty `entries` payload preserves existing — submit checks there is ≥1 entry), submit locks editing (409 otherwise), `GET /timesheets/pending` for approvers, approve/reject (reject requires reason, 422 otherwise). Approved hours roll up into `Project.hours_logged` (recomputed on approve and on every save, `hours_logged` also exposed in project detail/list).
- **Documents (DMS)**: `DocumentFolder`, `Document`, `DocumentVersion` models in migration `0005`. Folder tree (`GET /documents/tree`), upload with folder/project/description/tags, auto-versioning on re-upload (`POST /documents/{id}/versions`, version counter + full history), metadata PATCH (name/description/tags/access_level/shared_with_client), search across name/tags/description, download latest version. Share links (`POST /documents/{id}/share`, admin/lead+) are HMAC-signed tokens valid 7 days; `GET /documents/shared/{token}` is public (no auth) so clients can download without logging in. Delete = admin+ (soft).
- RBAC: task board/list/detail and timesheet mine = all authenticated; timesheet approvals = admin/lead+; document create/share = lead+; document delete = admin.
- Verified: `pytest` 56/56 passing, ruff clean, live API smoke tests OK (task create → checklist → advance; timesheet save → submit → approve → project `hours_logged` updated; upload → version → share token → public download).

Frontend (React + TS + Tailwind):
- `/tasks` — kanban board (all 5 statuses), project filter, "New Task" modal, task detail modal with checklist add/toggle, status advance, delete (lead+).
- `/timesheets` — weekly grid (Mon–Sun × active projects) with week navigation, auto-populated from saved entries, save-draft / submit buttons, status banner (draft/submitted/approved/rejected + rejection reason); "Approvals" tab (lead+) lists pending weeks with per-project totals and approve / reject-with-reason.
- `/documents` — folder tree sidebar, search, project filter, upload modal, table with type/version/tags, download, delete; detail modal with full version history, upload-new-version, and share-link creation + copy (public client link).
- Sidebar now also routes `/timesheets`; `/tasks` and `/documents` no longer placeholders.

Verified: `npm run build` passes, all new page modules compile in the dev server.

```bash
# Local dev credentials
email:    admin@studioerp.dev
password: change-me

# Demo employee accounts (seeded by backend/app/scripts/seed_demo.py)
email:    demo.designer@studioerp.dev
password: demo-pass-123
```

Next: **Sprint 5 — Finance & Accounting** (invoices, expenses, payroll), per [docs/SPRINT_PLAN.md](./docs/SPRINT_PLAN.md).
