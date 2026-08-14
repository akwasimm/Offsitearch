# 🏗️ System Architecture

## 1. High-Level View

```
┌──────────────────────────────────────────────────────────────┐
│                        BROWSER                                │
│   React SPA (Vite) · TypeScript · Tailwind CSS                │
│   TanStack Query · React Router · Zustand                     │
└───────────────────────────┬──────────────────────────────────┘
                            │  HTTPS / HTTP (REST + JSON)
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                    NGINX (production only)                    │
│   Serves built frontend · reverse-proxies /api → backend      │
└───────────────────────────┬──────────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                 FASTAPI (Python 3.12)                         │
│   ┌────────────┐  ┌────────────┐  ┌───────────────────────┐  │
│   │ api/routers│→ │ services   │→ │ repositories          │  │
│   │ (HTTP)     │  │ (business  │  │ (SQLAlchemy 2.0)      │  │
│   │            │  │  logic)    │  │                       │  │
│   └────────────┘  └────────────┘  └───────────┬───────────┘  │
│   ┌────────────┐  ┌────────────┐              │              │
│   │ core/      │  │ schemas    │  ┌───────────▼───────────┐  │
│   │ security   │  │ (Pydantic) │  │  PostgreSQL 16        │  │
│   │ config     │  │            │  │  + Alembic migrations │  │
│   └────────────┘  └────────────┘  └───────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

- **REST API**: stateless, versioned under `/api/v1`, JSON in/out, OpenAPI auto-generated at `/docs`.
- **Auth**: JWT access token (short-lived) + refresh token, OAuth2 password flow, role-based access control (RBAC).
- **File storage**: local volume (`/uploads`) mounted in both dev and prod; swap to S3-compatible storage later without changing the API contract.
- **Background jobs** (optional, later sprints): Celery + Redis for report generation, email notifications, and scheduled reminders.

---

## 2. Monorepo Layout

```
studio-erp/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI instance, CORS, router registration
│   │   ├── api/                   # HTTP layer — thin, no business logic
│   │   │   ├── deps.py            # get_db, get_current_user, get_current_admin
│   │   │   └── routes/
│   │   │       ├── auth.py
│   │   │       ├── attendance.py
│   │   │       ├── leaves.py
│   │   │       ├── employees.py
│   │   │       ├── departments.py
│   │   │       ├── projects.py
│   │   │       ├── clients.py
│   │   │       ├── documents.py
│   │   │       ├── finance.py     # invoices, expenses, payroll
│   │   │       ├── tasks.py
│   │   │       ├── timesheets.py
│   │   │       ├── vendors.py
│   │   │       ├── reports.py
│   │   │       ├── notices.py
│   │   │       ├── settings.py
│   │   │       ├── site_visits.py
│   │   │       └── dashboard.py
│   │   ├── core/                  # config.py, security.py, permissions.py
│   │   ├── models/                # SQLAlchemy ORM models (one per table)
│   │   ├── schemas/               # Pydantic v2 schemas (request/response)
│   │   ├── services/              # Business logic (one per module)
│   │   ├── repositories/          # Data access (queries)
│   │   ├── db/                    # base.py, session.py, init_db.py (seed)
│   │   ├── utils/                 # file storage, csv/pdf helpers, enums
│   │   └── seeds/                 # seed data (departments, roles, demo users)
│   ├── alembic/                   # migration scripts + env.py
│   ├── tests/                     # pytest: unit + integration
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── main.tsx               # React root
│   │   ├── App.tsx                # Router setup
│   │   ├── api/                   # axios instance, interceptors (token refresh)
│   │   ├── features/              # one folder per module/page
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── attendance/
│   │   │   ├── leaves/
│   │   │   ├── employees/
│   │   │   ├── projects/
│   │   │   ├── clients/
│   │   │   ├── documents/
│   │   │   ├── finance/
│   │   │   ├── tasks/
│   │   │   ├── timesheets/
│   │   │   ├── vendors/
│   │   │   ├── reports/
│   │   │   ├── notices/
│   │   │   ├── settings/
│   │   │   └── site-visits/
│   │   ├── components/            # shared: DataTable, Modal, Sidebar, Charts...
│   │   ├── hooks/                 # useAuth, useAttendance, etc. (TanStack Query)
│   │   ├── layouts/               # AppLayout (sidebar + header)
│   │   ├── store/                 # Zustand: auth state, ui state
│   │   ├── lib/                   # constants, formatters, types
│   │   └── styles/                # Tailwind entry + design tokens
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── Dockerfile
├── docker-compose.yml
├── docker-compose.prod.yml
├── .env.example
└── docs/
```

---

## 3. Backend Layering Rules

The backend is organized in a **route → service → repository** pattern. The rule of thumb:

| Layer          | Responsibility                                          | Must NOT do                       |
|----------------|---------------------------------------------------------|-----------------------------------|
| `api/routes`   | HTTP verbs, status codes, request validation via schemas | contain business rules            |
| `services`     | Business logic, workflows, cross-entity rules           | know about HTTP / request objects |
| `repositories` | SQLAlchemy queries, pagination, filtering               | contain business rules            |
| `models`       | Table definitions + relationships                       | anything else                     |
| `schemas`      | Pydantic v2 input/output contracts                      | touch the database                |

This keeps the attendance rules, leave-approval workflow, and invoice totals testable in isolation — and lets you swap the DB or the HTTP layer later without a rewrite.

### Dependency flow

```
route ──→ service ──→ repository ──→ SQLAlchemy session
   │            │
   └─→ schema   └─→ other services (e.g., notification service)
```

---

## 4. Authentication & Authorization

```
┌────────┐   POST /api/v1/auth/login   ┌──────────────┐
│ Client │ ───────────────────────────► │ /auth        │
│  React │                              │  validates   │
│        │ ◄─────────────────────────── │  credentials │
│        │ {access, refresh, user, role}│  returns JWT │
└────────┘                              └──────────────┘
```

- **Login** returns a short-lived **access token** (15–30 min) and a **refresh token** (7 days, httpOnly cookie or body).
- Every protected endpoint requires `Authorization: Bearer <access>`.
- Axios interceptor silently refreshes the access token on `401`, then retries the request.
- **RBAC roles** (from the blueprint):

| Role            | Scope                                                                 |
|-----------------|-----------------------------------------------------------------------|
| `super_admin`   | Studio owner/principal: everything, user management, financial data    |
| `admin`         | Office manager: attendance, HR, project overview, basic finance        |
| `project_lead`  | Senior architect: own projects, task assignment, team attendance view  |
| `employee`      | Architect/draftsman: own attendance, tasks, timesheets, leave          |
| `intern`        | Assigned tasks only, limited docs                                     |
| `client`        | (future portal) project progress, shared docs, invoices, payments      |

**Permissions are enforced in the service layer** via a small `require_role()` helper plus per-record checks (e.g., an employee may only edit their own timesheet).

---

## 5. Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Route/Service/Repository split** | Testable business logic; endpoints stay thin |
| **Pydantic v2 schemas** | Single source of truth for request/response; auto OpenAPI docs |
| **Alembic migrations** | Schema evolves sprint-by-sprint without destructive changes |
| **Enum-backed statuses** | Data integrity for attendance/leave/invoice states |
| **UTC timestamps in DB** | Store UTC, format for the client's timezone (Asia/Kolkata) at the UI |
| **Soft-delete (`is_active`/`deleted_at`) for master data** | Employees/clients/projects can be restored, history preserved |
| **Idempotent attendance** | Unique `(user_id, date)` prevents duplicate check-ins |
| **Local file storage behind an interface** | Easy swap to S3/MinIO without API changes |
| **Frontend feature folders** | Each module owns its components/hooks; easy to delete a module |

---

## 6. Data Flow — Attendance Check-In (Example)

```
1. Employee clicks [Check In]
2. React: POST /api/v1/attendance/check-in  {date, method: "web"}
3. FastAPI: deps.get_current_user → resolves employee
4. route: validates schema → calls attendance_service.check_in(user, payload)
5. service: enforces business rules
   - no existing record for (user, today) → else 409 Conflict
   - applies grace period / late logic using settings
   - computes status = present | late | half-day
6. repository: inserts Attendance row (check_in_time, status, method)
7. response: 201 + attendance record
8. TanStack Query invalidates ["attendance", "today"] → UI re-renders
```

---

## 7. Performance & Scaling Notes

- Pagination (`limit`/`offset` with default 25) on every list endpoint; Cursor-based later if needed.
- Composite indexes on all foreign-key + status columns (see DATABASE_SCHEMA.md).
- `selectinload`/`joinedload` to avoid N+1 on list views.
- TanStack Query caching + staleTime avoids hammering the API.
- GZip middleware enabled; assets built with Vite (code-split, tree-shaken).
- Connection pooling via SQLAlchemy `Pool` (defaults tuned for the stack in prod compose).

---

## 8. Deployment Topologies

| Environment | Topology |
|-------------|----------|
| **Dev** | `docker compose up` — Postgres, backend (uvicorn --reload), frontend (Vite HMR) |
| **Prod** | `docker compose -f docker-compose.prod.yml up -d` — Postgres, backend (uvicorn), frontend (Nginx serving static build + proxying `/api`) |
| **Future** | Add Traefik/Caddy for auto-HTTPS; Celery workers for async; object storage for uploads |
