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

**Sprint 5 complete — Finance, Vendors & Payroll are live.** (Sprints 1–4 — Attendance, Leave, Employees/HR, Projects, Clients, Tasks, Timesheets, Documents — also complete.)

Backend (FastAPI, layered api → services → repositories → models):
- **Invoices**: `Invoice`, `InvoiceItem` models in migration `0006`. Numbered `INV-{year}-{NNN}`, line items with quantity/rate, subtotal + tax (0–100%) → total. `POST /invoices` (admin+), `GET /invoices` (search/client/status filters), `PATCH /invoices/{id}`, `POST /invoices/{id}/send` (marks sent), `POST /invoices/{id}/payment` (records amount/method/date; overpayment blocked with "Payment exceeds the outstanding balance"), `GET /invoices/{id}/pdf` (server-generated PDF, pure-Python writer — no new dependency). Effective status: CANCELLED → PAID → PARTIAL → OVERDUE → SENT → DRAFT; overdue computed when due date passes.
- **Expenses**: `Expense` model (9 categories). `POST /expenses` (admin+), `GET /expenses` (status/category filters), `PATCH /expenses/{id}/approve` (approve/reject with optional note), receipt upload (`POST /expenses/{id}/receipt`) + download (`GET /expenses/{id}/receipt`). Only approved expenses count toward overview.
- **Payroll**: monthly computation from attendance + salary components. `GET /payroll?month=&year=` returns preview or processed run; `POST /payroll/process` locks the month (re-process → 409, draft run replaced). Working days count PRESENT/LATE/HALF_DAY/WORK_FROM_HOME/ON_LEAVE; payable = Mon–Fri weekdays minus weekday holidays (weekend holidays not subtracted); pro-rated gross/deductions from `basic + hra + special_allowance` and `pf_deduction`; only salaried, non-client users included. Payslips: `GET /payroll/{month}/{year}/payslips/{user_id}` (PDF).
- **Vendors**: `Vendor` model (6 categories, rating, GST, bank details, active flag, project links). CRUD admin+, delete super-admin-only (soft). `GET /vendors` filters by category/search/rating.
- **Finance overview**: `GET /finance/overview?period=month|quarter|year|all` — invoiced / received / outstanding / approved expenses / profit plus invoice & expense counts.
- RBAC: entire finance module admin+ (SUPER_ADMIN, ADMIN). All finance enums stored as uppercase names with CHECK constraints; API returns lowercase.
- Verified: `pytest` 62/62 passing, ruff clean, live API smoke tests OK (invoice create → send → partial/full payment → PDF; expense upload → approve; payroll process with correct holiday math; vendor create; overview consistent).

Frontend (React + TS + Tailwind):
- `/finance/overview` — KPI cards (invoiced / received / outstanding / expenses) with period switcher, CSS bar chart of collections vs expenses, invoice-health summary.
- `/finance/invoices` — status-filtered table, "New Invoice" modal (client/project/dates/tax + dynamic line items with live totals), detail modal with items, send, record-payment (overpayment validation surfaced), PDF download.
- `/finance/expenses` — category badges, totals summary, add-expense modal with optional receipt upload, inline approve/reject for pending, receipt download.
- `/finance/payroll` — month picker, preview vs processed run, employee table (days/gross/deductions/net), one-click process with confirmation, per-employee payslip download.
- `/vendors` — card grid with category filters + search, rating stars, add/edit modal (projects multi-select), profile modal with linked projects and deactivate.
- Sidebar now routes `/vendors`; `/finance` routes to the new dashboard (no longer a placeholder).

Verified: `npm run build` passes, all new page modules compile in the dev server.

```bash
# Local dev credentials
email:    admin@studioerp.dev
password: change-me

# Demo employee accounts (seeded by backend/app/scripts/seed_demo.py)
email:    demo.designer@studioerp.dev
password: demo-pass-123
```

Next: **Sprint 6 — Reports & Analytics** (attendance, project, financial reports with PDF/Excel export), per [docs/SPRINT_PLAN.md](./docs/SPRINT_PLAN.md).
