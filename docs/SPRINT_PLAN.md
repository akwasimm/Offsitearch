# 🏁 Sprint Plan

A **2-week sprint** cadence building the ERP bottom-up. **The client's core requirement — Attendance — lands first (Sprint 1)** so there is a demonstrable win in the first month.

Estimate basis: solo developer (or small team). Every sprint ends with a **demo-able deliverable**.

---

## Legend

- **BE** backend (FastAPI) · **FE** frontend (React) · **DB** migrations/schema
- Each deliverable has a **Definition of Done (DoD)**: reviewed, tested, deployable, demoable.

---

## Sprint 0 — Foundations & Project Setup (2 weeks)

> Goal: standing project, running in Docker, auth + first screen.

### Scope
- [ ] Initialize monorepo (backend, frontend, docs) and git
- [ ] Backend skeleton: FastAPI app, config (pydantic-settings), CORS, health endpoint
- [ ] SQLAlchemy + Alembic wired to Postgres in Docker; `alembic upgrade head` runs on container start
- [ ] Docker compose (dev) working: `db` + `backend` + `frontend` with hot reload
- [ ] Frontend skeleton: Vite + React + TS + Tailwind, AppLayout (sidebar + header), routing
- [ ] Auth: login endpoint, JWT access + refresh, bcrypt hashing; login page + `RequireAuth` guard
- [ ] RBAC role dictionary + `RequireRole` helper (backend + frontend)
- [ ] Core enums & settings seed data (departments, leave policy, attendance config)
- [ ] CI: ruff + pytest on PR (once in a git host)

### DoD
- `docker compose up` → login page on localhost:5173, Swagger on localhost:8000/docs
- Logging in as seeded super admin lands on a placeholder dashboard
- `alembic upgrade head`/`downgrade` works cleanly

---

## Sprint 1 — Attendance Module 🎯 (Core Requirement)

> Goal: the client's primary ask — a working, demoable attendance system.

### Scope
- **DB**: `attendance`, `holidays`, attendance settings (JSONB)
- **BE**:
  - `POST /attendance/check-in`, `POST /attendance/check-out` (idempotent, late/half-day rules from settings)
  - `GET /attendance/today` (admin), `GET /attendance/date/{date}` (admin)
  - `POST /attendance/bulk` (admin manual entry)
  - `GET /attendance/me` (employee), `GET /attendance/employee/{id}` monthly summary
  - `GET /attendance/report` → CSV/JSON
- **FE**:
  - Employee: `CheckInCard` (check-in/out, running timer, today's log)
  - Admin: today's attendance table (filters: department/status), bulk-entry screen
  - Monthly calendar view (per employee) with status colors + legend
  - CSV export button

### DoD
- Employee checks in → record appears in admin's "today" list
- Grace period/late logic matches configured settings
- Duplicate check-in for the same day returns `409`
- Bulk entry for a full department works; calendar renders correctly

---

## Sprint 2 — Leave Management + Employee/HR

> Goal: leave workflow end-to-end + HR master data.

### Scope
- **DB**: `leaves`, `leave_balance`, `salary_components`, `employee_documents`, `departments`
- **BE**:
  - Leave apply (balance validation), cancel, approve/reject with reason, team-availability check
  - Leave balances auto-init at year start (seed + management command)
  - Employee CRUD + directory search (pg_trgm), department CRUD, org chart endpoint
  - Employee documents upload
- **FE**:
  - Leave balance cards, apply form, history, approval queue (with team availability warning)
  - Employee directory (list/grid), profile page (tabs), add/edit form, org chart view
  - Department management

### DoD
- Apply → approval → balance deduction flow works; insufficient balance blocked with `409`
- Employee profile shows personal/professional/docs/salary tabs (salary admin-only)
- Org chart renders from reporting relationships

---

## Sprint 3 — Project & Client Management

> Goal: projects + phases + clients; foundation for everything downstream.

### Scope
- **DB**: `projects`, `project_team`, `project_phases`, `clients`, `client_communications`
- **BE**:
  - Project CRUD, auto phase creation from type templates, team assignment
  - Project board + timeline (Gantt) endpoints
  - Client CRUD, communication log
- **FE**:
  - Project list (cards), detail page (tabs: overview/phases/tasks/team/docs/finance/timeline)
  - Project kanban board + Gantt view
  - Client list, profile (projects, financial summary, comms), add form

### DoD
- New project auto-generates phases by type (e.g., Residential → Concept/Schematic/DD/CD/Approvals/Construction Admin)
- Project progress % computed from phases; timeline renders phases on a date axis
- Client profile aggregates projects + invoices (even before invoices module exists)

---

## Sprint 4 — Tasks, Timesheets & Documents (DMS)

> Goal: day-to-day productivity tools.

### Scope
- **DB**: `tasks`, `task_checklist`, `timesheets`, `timesheet_entries`, `document_folders`, `documents`, `document_versions`
- **BE**:
  - Task CRUD + kanban status transitions + subtasks/checklist
  - Weekly timesheet save/submit/approve; hours roll into project totals
  - Document upload with auto-versioning, folder tree, tags, search, permissions, share links
- **FE**:
  - Task board (drag & drop) + task detail with checklist
  - Weekly timesheet grid (project × day), submit flow, admin approval list
  - File manager (folder tree + breadcrumb), upload with progress, version history, search

### DoD
- Drag task across kanban columns persists status
- Timesheet hours accumulate into project "hours logged" KPI
- Upload v1 → upload again → version becomes v2, history preserved

---

## Sprint 5 — Finance, Vendors & Payroll

> Goal: money in/out visibility + vendor directory + basic payroll.

### Scope
- **DB**: `invoices`, `invoice_items`, `expenses`, `payroll_runs`, `payroll_entries`, `vendors`, `vendor_projects`
- **BE**:
  - Invoice create (line items, GST calc), send, record payment, overdue computation, PDF
  - Expense add/approve with receipt upload
  - Payroll run: compute working days from attendance → gross/deductions/net → payslips
  - Vendor CRUD + project linkage
  - Finance overview endpoint (revenue/expenses/profit/outstanding)
- **FE**:
  - Invoices list + builder + PDF preview
  - Expenses list + add form
  - Payroll monthly view (admin) + employee payslip view
  - Vendor directory + profile
  - Finance dashboard (charts)

### DoD
- Creating invoice → PDF downloads with studio branding
- Payroll run for a month produces correct net pay from attendance data
- Finance overview matches sum of invoices/expenses

---

## Sprint 6 — Reports, Settings, Communication & Polish

> Goal: analytics, admin config, notices, meetings, and hardening.

### Scope
- **BE**:
  - Reports endpoints (attendance, projects, finance P&L, aging, HR utilization) with xlsx/pdf export
  - Settings groups CRUD (company, attendance, leave, finance)
  - User management (super admin): create, roles, deactivate
  - Notices, meetings, notifications + audit log capture
  - Site visits module (log + photos + PDF report)
- **FE**:
  - Reports center (filters + chart preview + export buttons)
  - Settings pages (company, attendance config, leave policy, holiday calendar, users/roles)
  - Notice board + announcement composer, meeting scheduler, notifications panel
  - Site visit form + list
- **Cross-cutting**: audit-log on key mutations, role-based menu visibility, empty states, toasts, loading skeletons, responsiveness pass

### DoD
- All 12 modules reachable and functional in a full demo
- Admin can configure working hours/leave policy → attendance rules respond immediately
- Super admin can create user with role → that role's menu reflects permissions

---

## Sprint 7 — Testing, Security & Launch

> Goal: production-ready delivery.

### Scope
- [ ] pytest coverage pass: auth, attendance rules, leave workflow, invoice totals, payroll calc
- [ ] Playwright smoke E2E: login → check-in → create project → create invoice
- [ ] Security audit: secrets, password policy, rate limiting on login, JWT expiry, CORS, SQL injection checks
- [ ] Performance: pagination/index review, GZip, N+1 fixes
- [ ] Data migration plan + seed for real studio data (import CSV)
- [ ] UAT with the client: walkthrough + feedback loop
- [ ] Production deployment + TLS + backups + monitoring (healthchecks, logs)
- [ ] User manual + admin training session

### DoD
- Green test suite, no high-severity findings
- Client signs off on UAT; production stack running with backups

---

## Timeline Summary

| Sprint | Weeks | Theme | Business value delivered |
|--------|-------|-------|--------------------------|
| 0 | 1–2 | Foundations | Stand-up + auth |
| 1 | 3–4 | **Attendance** 🎯 | Core requirement done |
| 2 | 5–6 | Leave + HR | HR operations |
| 3 | 7–8 | Projects + Clients | Studio core work |
| 4 | 9–10 | Tasks, Timesheets, Documents | Daily productivity |
| 5 | 11–12 | Finance + Vendors + Payroll | Money visibility |
| 6 | 13–14 | Reports, Settings, Communication | Full platform |
| 7 | 15–16 | Testing, Security, Launch | Production ERP |

**Total: ~16 weeks (8 × 2-week sprints)** for the full platform. If the client wants a tighter timeline, Sprint 0+1 (attendance MVP) can ship independently in ~4 weeks, then the rest rolls out incrementally.

---

## Working Agreement (recommended)

- Demo at the end of every sprint to the client (30 min)
- Product backlog maintained alongside this plan; client feedback reprioritizes
- Definition of Ready: story has acceptance criteria; Definition of Done: tested + demoable
- Fix forward over long-lived branches; small PRs; code review by second pair of eyes
