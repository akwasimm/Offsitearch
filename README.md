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

**Sprint 2 complete — Leave Management & Employees/HR are live.** (Sprint 1 — Attendance — also complete.)

Backend (FastAPI, layered api → services → repositories → models):
- **Leaves**: `Leave` & `LeaveBalance` models + Alembic migration `0003` (CHECK constraints for leave type/status). Annual balances auto-seeded from the `leave` settings policy (casual 12, sick 8, earned 15, maternity 90, etc.) and auto-created for new users on first access.
- Leave lifecycle: apply (working-day count excludes weekends/holidays, overlap check, insufficient-balance → `409`), cancel own pending request, approve (deducts balance **and** writes `ON_LEAVE` attendance rows for each working day), reject with reason.
- Admin/lead: pending approvals queue, team-availability overview for a date range, per-employee leave history.
- **Employees/HR**: paginated directory with search + department/role/status filters, employee profile (personal/professional/emergency contact/skills), create employee with user account + temporary password, self-edit limited to own contact fields, soft-delete by super_admin, org chart built from `reporting_to_id`, salary components (admin CRUD), document upload/download (stored in the `uploads` volume), monthly attendance summary per employee (for payroll prep), department management.
- RBAC: employees self-service (balance/mine/apply/cancel); project_lead+ approve/reject; admin+ directory/HR; super_admin deletes/departments.

Frontend (React + TS + Tailwind):
- `/leaves/my` — balance cards with usage bars + full history table (cancel pending).
- `/leaves/apply` — type/dates/half-day/reason form with live remaining-balance hint.
- `/leaves/approvals` — pending queue with inline approve/reject (+ required reason) and team-availability panel (lead+).
- `/employees` — directory with search/filters/pagination + "Add Employee" modal (admin+).
- `/employees/:id` — profile with Overview / Salary / Documents tabs (attendance summary, salary editor, doc upload/download).
- `/employees/org-chart` — reporting tree (admin+).
- `/departments` — team cards with headcount (super_admin can add).

Verified: `npm run build` passes, `pytest` 33/33 passing, ruff clean, full leave + employee API smoke tests OK (apply → approve → balance deduction → `ON_LEAVE` attendance, salary, org chart, documents).

```bash
# Local dev credentials
email:    admin@studioerp.dev
password: change-me

# Demo employee accounts (seeded by backend/app/scripts/seed_demo.py)
email:    demo.designer@studioerp.dev
password: demo-pass-123
```

Next: **Sprint 3 — Project & Client management**, per [docs/SPRINT_PLAN.md](./docs/SPRINT_PLAN.md).
