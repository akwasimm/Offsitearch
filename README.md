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

**Sprint 0 complete.** Foundations are built and verified end-to-end:

- FastAPI backend with layered architecture (api → services → repositories → models), JWT auth with rotating refresh tokens, RBAC (`RequireRole`), Alembic migrations, idempotent seed data (departments, attendance/leave settings, superuser).
- Full dev stack runs in Docker with hot reload: PostgreSQL 16 + backend (uvicorn `--reload`) + frontend (Vite HMR).
- Frontend React + TypeScript + Tailwind shell: login, protected routing, app layout, dashboard, module placeholders.
- Verified: `npm run build` (tsc + vite) passes, `pytest` 8/8 passing, ruff clean, health/login/dashboard/refresh smoke tests OK.

```bash
# Local dev credentials
email:    admin@studioerp.dev
password: change-me
```

Next: **Sprint 1 — Attendance & Leave module** (the client's core requirement), per [docs/SPRINT_PLAN.md](./docs/SPRINT_PLAN.md).
