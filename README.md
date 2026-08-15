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

**Sprint 3 complete — Project & Client Management are live.** (Sprints 1–2 — Attendance, Leave, Employees/HR — also complete.)

Backend (FastAPI, layered api → services → repositories → models):
- **Projects**: `Project`, `ProjectTeam`, `ProjectPhase` models + Alembic migration `0004` (uppercase CHECK constraints for project type/status, phase status). Auto `ARC-{year}-{NNN}` code generation. Phases auto-created from per-type templates (8 types × 6 phases, in `seeds/data.py`) with dates auto-distributed across the project timeline. Overall progress computed as the average phase completion. Soft-delete by super_admin; deleted projects are excluded everywhere (404 on direct access).
- Boards & timeline: `GET /projects/{id}/board` (phases grouped by status) and `GET /projects/{id}/timeline` (Gantt rows) — used by the frontend kanban and CSS Gantt. Phase PATCH updates status/completion and recomputes project progress.
- RBAC: list/detail/board/timeline/templates = all authenticated; create = admin+; update/team/phases = admin/lead+; delete = super_admin.
- **Clients (CRM)**: `Client` + `ClientCommunication` models in migration `0004`. Client profile aggregates their projects + financial summary (total budget, studio fee, invoiced/received/outstanding). Communication log with type (call/email/meeting/site_visit), subject, notes, timestamp.
- RBAC: clients list/create/comms = all authenticated; update = admin+; delete = super_admin.
- Demo seeds: 3 clients (Sharma, Skyline Developers, Kaveri Art Gallery) + 3 projects (ARC-2026-001/002/003) created idempotently at startup.

Frontend (React + TS + Tailwind):
- `/projects` — card grid with search + type/status filters, "New Project" modal (auto-creates phases from the type template, shows phase count).
- `/projects/:id` — tabs: Overview, Phases (mark complete / reset / add phase), Team (add/remove members), Timeline (pure-CSS Gantt with month axis).
- `/projects/board` — phase kanban; click a card to advance Not Started → In Progress → Completed (lead+), reset on completed.
- `/clients` — card grid with search + type filters, "Add Client" modal.
- `/clients/:id` — profile: financial summary cards, projects table, communication log with "Log Communication" form.

Verified: `npm run build` passes, `pytest` 46/46 passing, ruff clean, full project + client API smoke tests OK (create → phases auto-generated with distributed dates → phase complete → progress recomputed; board/timeline/templates; client profile + communication log).

```bash
# Local dev credentials
email:    admin@studioerp.dev
password: change-me

# Demo employee accounts (seeded by backend/app/scripts/seed_demo.py)
email:    demo.designer@studioerp.dev
password: demo-pass-123
```

Next: **Sprint 4 — Documents (DMS) & Tasks/Timesheets**, per [docs/SPRINT_PLAN.md](./docs/SPRINT_PLAN.md).
