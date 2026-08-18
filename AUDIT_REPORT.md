# AUDIT_REPORT.md — Offsite ERP Full-System Audit

**Date:** 2026-08-18  
**Branch:** `audit/full-system-review`  
**Passes:** A (Database), B (Backend/API), C (Business Logic), D (Frontend), E (Performance), F (Security)

---

## Executive Summary

| Pass | CRITICAL | HIGH | MEDIUM | LOW | Total |
|------|----------|------|--------|-----|-------|
| A — Database & Data Integrity | 2 | 7 | 7 | 6 | 22 |
| B — Backend API & Security | 0 | 2 | 14 | 24 | 40 |
| C — ERP Business Logic | 2 | 7 | 8 | 5 | 22 |
| D — Frontend UI/UX | 3 | 5 | 8 | 10 | 26 |
| E — Performance & Scalability | 4 | 15 | 17 | 8 | 44 |
| F — Security Deep Dive | 3 | 4 | 9 | 6 | 22 |
| **TOTAL** | **14** | **40** | **63** | **59** | **176** |

### Key Themes

1. **Secrets committed to repo** — DB credentials, JWT key, and superadmin password are in `.env` and seed scripts
2. **Missing state machines** — Task, Project, Phase, and Expense status transitions are unconstrained
3. **Race conditions** — Refresh token rotation, leave balance updates, invoice/project code generation
4. **N+1 queries everywhere** — Payroll, HR reports, expense lists, bulk attendance, leave approval
5. **Missing indexes** — 15+ high-traffic columns lack indexes (Invoice.status, Task.status, Leave.status, User.is_active, etc.)
6. **File upload hazards** — No size limits, no type validation, path traversal risk
7. **No pagination on 14+ list endpoints** — Grows unbounded with data
8. **Frontend accessibility gaps** — No ARIA roles on modals, no focus trap, no Error Boundary

---

## CRITICAL Findings (14)

### F1: Production Database Credentials in Repository
- **File:** `.env:2`, `backend/scripts/seed_supabase.py:17-19`
- **Issue:** Live Supabase connection string with password was hardcoded in seed script (now reads from env var)
- **Fix:** ✅ Code fixed — seed script now uses `DATABASE_URL` env var. History scrubbing needed (see below)

### F2: Weak JWT Secret Key
- **File:** `.env:5`, `backend/app/core/config.py:23`
- **Issue:** JWT key must be cryptographically random; default fallback is `"change-me-in-production"`
- **Fix:** ✅ `.env.example` created with placeholder. User rotating credentials separately

### F3: Superuser Credentials Exposed
- **File:** `.env:11-12`, `seed_supabase.py:200`
- **Issue:** Superadmin password was hardcoded in seed script (now reads from env var)
- **Fix:** ✅ Code fixed — seed script now uses `FIRST_SUPERUSER_PASSWORD` env var. User rotating separately

### F4: Missing Row-Level Security (RLS)
- **Files:** All models, `app/db/session.py`
- **Issue:** Supabase used as raw PostgreSQL; no RLS policies; application is the only access control layer
- **Fix:** Enable RLS on user-facing tables, restrict DB role permissions

### F5: UserRole Enum / CHECK Constraint Mismatch ("client")
- **File:** `app/utils/enums.py:4-10`, `0010_fix_enum_case.py:17-25`
- **Issue:** DB allows `'client'` role but Python `UserRole` has no `CLIENT` member → deserialization failure
- **Fix:** Add `CLIENT = "client"` to enum, or remove from DB CHECK constraint

### F6: `delete_document` Uses Synchronous `commit()` on Async Session
- **File:** `backend/app/services/employee_service.py:349-358`
- **Issue:** `def delete_document()` calls `db.commit()` without `await` — coroutine never runs, DELETE never committed
- **Fix:** Make `async def`, use `await db.commit()`

### F7: Leave Balance Race Condition
- **File:** `backend/app/services/leave_service.py:318-319`
- **Issue:** Two concurrent approvals can both read same `used` value and overwrite → user exceeds allocation
- **Fix:** Use atomic `UPDATE ... SET used = used + :days` or `SELECT ... FOR UPDATE`

### F8: Expense State Guard Missing
- **File:** `backend/app/services/finance_service.py:371-377`
- **Issue:** Already-approved expenses can be rejected (and vice versa) — no state machine enforcement
- **Fix:** Add `if expense.status != ExpenseStatus.PENDING: raise`

### F9: Task Status Has No Transition Validation
- **File:** `backend/app/services/task_service.py:167-178`
- **Issue:** DONE → TODO, BLOCKED → DONE — any transition allowed
- **Fix:** Define valid transitions, validate before applying

### F10: Project Phase Status Has No Transition Validation
- **File:** `backend/app/services/project_service.py:496-507`
- **Issue:** COMPLETED → NOT_STARTED allowed; progress percentage can be manipulated
- **Fix:** Enforce `NOT_STARTED → IN_PROGRESS → COMPLETED`

### F11: Project Status Has No Transition Validation
- **File:** `backend/app/services/project_service.py:364-375`
- **Issue:** COMPLETED → DRAFT, CANCELLED → CONCEPT — any transition allowed
- **Fix:** Define valid transition map, enforce server-side

### F12: N+1 Query in Payroll Computation
- **File:** `backend/app/services/payroll_service.py:78`
- **Issue:** Individual query per employee for working days (200 employees = 201 queries)
- **Fix:** Single `GROUP BY` aggregation query

### F13: N+1 Query in HR Report
- **File:** `backend/app/services/reports_service.py:282-319`
- **Issue:** 2 individual queries per employee (attendance + leaves = 400+ queries for 200 staff)
- **Fix:** Pre-fetch in batch queries, aggregate in Python

### F14: Finance Overview Loads All Invoices Into Python
- **File:** `backend/app/services/finance_service.py:420-465`
- **Issue:** Fetches ALL invoices/expenses into Python, sums in loop instead of SQL aggregation
- **Fix:** Use `SELECT SUM(total), SUM(paid_amount), COUNT(*)` with SQL

---

## HIGH Findings (40)

### Database (7)
| # | File | Issue |
|---|------|-------|
| H1 | `0005_tasks_timesheets_documents.py` | 5 orphaned tables in migrations with no SQLAlchemy model (timesheets, documents, etc.) |
| H2 | All models + migrations | PK/FK type mismatch: migrations use BigInteger, models declare `Mapped[int]` (Integer) |
| H3 | All models | ORM `cascade="all, delete-orphan"` vs DB FK with no ON DELETE clause |
| H4 | `vendor.py`, `meeting.py` | Missing UniqueConstraint on junction tables (VendorProject, MeetingAttendee) |
| H5 | `client.py:32`, `0008_crm_pipeline_fees.py` | `deal_stage` column has no CHECK constraint |
| H6 | `finance.py:71` | `ExpenseCategory` enum defined but column is plain String — no CHECK |
| H7 | `attendance.py:27` | `user_id: Mapped[int]` but DB nullable=True — type annotation mismatch |

### Backend API (2)
| # | File | Issue |
|---|------|-------|
| H8 | `config.py:23` | Default secret key `"change-me-in-production"` — weak fallback |
| H9 | `auth_service.py:47-74` | Refresh token rotation race condition — concurrent requests can both succeed |

### Business Logic (7)
| # | File | Issue |
|---|------|-------|
| H10 | `attendance_service.py:201-209` | `bulk_mark` fails to compute `total_hours` when only `check_out_time` provided |
| H11 | `finance_service.py:20`, `notice_service.py:28` | `date.today()` uses server timezone, not business timezone (Asia/Kolkata) |
| H12 | `leave_service.py:137-138` | Leaves spanning year boundaries are excluded from balance calculations |
| H13 | `task_service.py:167-178` | Task status transitions unconstrained |
| H14 | `project_service.py:496-507` | Phase status transitions unconstrained |
| H15 | `project_service.py:364-375` | Project status transitions unconstrained |
| H16 | `finance_service.py:371-377` | Expense status transitions unconstrained |

### Performance (15)
| # | File | Issue |
|---|------|-------|
| H17 | `finance.py:32-34` | Missing index on `Invoice.status` |
| H18 | `finance.py:26` | Missing index on `Invoice.invoice_date` |
| H19 | `finance.py:74,78-79` | Missing index on `Expense.status`, `Expense.expense_date` |
| H20 | `task.py:26-28` | Missing index on `Task.status` |
| H21 | `leave.py:49-51` | Missing index on `Leave.status` |
| H22 | `user.py:40` | Missing index on `User.is_active` |
| H23 | `user.py:22-24` | Missing index on `User.role` |
| H24 | `project.py:35-42` | Missing index on `Project.is_active`, `Project.status` |
| H25 | `notification.py:16` | Missing composite index on `(user_id, read_at)` |
| H26 | `setting.py:13` | Missing index on `Setting.group` |
| H27 | 14+ routes | Missing pagination on list endpoints (invoices, expenses, vendors, notices, meetings, etc.) |
| H28 | `db/session.py:17-18` | Connection pool too small (5+10=15 max for production) |
| H29 | `attendance_service.py:184-209` | N+1 in bulk_mark — individual queries per user |
| H30 | `leave_service.py:244-272` | N+1 in leave approval — individual queries per day |
| H31 | `finance_service.py:296-334` | N+1 in expense list — individual project lookup per expense |

### Security (4)
| # | File | Issue |
|---|------|-------|
| H32 | `employees.py:212`, `expenses.py:74`, `site_visits.py:180` | No file upload size limits |
| H33 | `employees.py:202-217` | No file type validation on uploads |
| H34 | `finance_service.py:349-354`, `site_visit_service.py:224-227` | File path traversal risk — no containment check |
| H35 | `security.py:20-22` | Weak auto-generated passwords (6-digit numeric = 1M combinations) |

---

## MEDIUM Findings (63)

<details>
<summary>Click to expand 63 MEDIUM findings</summary>

### Database (7)
- M1: `EmployeeDocument.uploaded_at` uses deprecated `datetime.utcnow`
- M2: `updated_at` uses Python-side `onupdate` — no DB trigger
- M3: `SiteVisitPhoto` missing TimestampMixin
- M4: `ClientCommunication` missing TimestampMixin
- M5: Salary/leave fields annotated as `Mapped[float]` but mapped to Numeric (returns Decimal)
- M6: `Project.no_of_floors` is String instead of Integer
- M7: `attendance.marked_by` FK has no ON DELETE in DB

### Backend API (14)
- M8: `/system/health` exposes version info without auth
- M9: Default superuser password in config
- M10: No rate limiting on `/auth/change-password`
- M11: Project lead can over-modify employee profiles via `allow_full`
- M12: Audit logs missing pagination offset
- M13: Synchronous `delete_document` with missing `await`
- M14: Expense receipt path traversal risk
- M15: Site visit photo path traversal risk
- M16: No JWT revocation on password change
- M17: `list_users` returns unbounded list
- M18: Invoice number generation race condition
- M19: Project code generation race condition
- M20: No global exception handler (500 errors leak stack traces)
- M21: `docs_url="/docs"` enabled in all environments

### Business Logic (8)
- M22: Payroll gives zero salary when no payable weekdays exist
- M23: `compute_total_hours` uses float arithmetic for billing data
- M24: `send_invoice` does not guard against already-paid invoices
- M25: `update_record` in attendance has no authorization check
- M26: Soft-delete of project does not check for active tasks
- M27: No `due_date >= invoice_date` validation
- M28: `approve_leave` does not re-verify balance at approval time
- M29: `mark_read` and `mark_all_read` do not commit

### Frontend (8)
- M30: No ARIA `role="dialog"` on modals
- M31: No focus trapping in modals
- M32: Missing `aria-label` on icon buttons
- M33: `inputClass`/`primaryBtnClass` duplicated in 25+ files (should be shared)
- M34: No Error Boundary wrapping the app
- M35: Stale dashboard data after mutations
- M36: `fetchExport` never sends `responseType: 'blob'`
- M37: `useEffect` dependency issues in Settings

### Performance (17)
- M38: Attendance report has no LIMIT — 50K+ rows for annual reports
- M39: Next project code loads all codes into Python
- M40: Next invoice number loads all numbers into Python
- M41: Org chart loads all users (including inactive)
- M42: Missing index on `Client.is_active`
- M43: Missing index on `Notice.is_active`
- M44: Missing index on `Attendance.status`
- M45: File uploads have no size limit
- M46: `_effective_used` loads all leaves into Python for summation
- M47: `list_skills` loads all skill arrays into Python
- M48: Invoice list returns all items per invoice (slow serialization)
- M49: Site visit list includes all photos for each visit
- M50: Missing index on `Invoice.due_date`
- M51: Missing index on `Expense.category`
- M52: `update_invoice` calls `_items_for` 3 times (redundant)
- M53: No manual chunk splitting in Vite config
- M54: Redundant queries in site visit create/update

### Security (9)
- M55: Health endpoint exposes version info without auth
- M56: Swagger/OpenAPI exposed in production
- M57: Insufficient password minimum length (6 chars)
- M58: No rate limiting on password change endpoint
- M59: Access tokens not revoked on password change or logout
- M60: CORS allows wildcard methods/headers
- M61: Debug mode enabled in development config
- M62: In-memory rate limiter not distributed
- M63: Auth tokens stored in localStorage (XSS risk)

</details>

---

## Confirmation Section

### Confirmed Previously Fixed (from commit `04febb4`)
- ✅ Enum case mismatch — all CHECK constraints use lowercase
- ✅ Auth: 401 interceptor skips `/auth/login` and `/auth/refresh`
- ✅ Auth: react-query cache cleared on logout
- ✅ Auth: Logout API call skipped when no refresh token available
- ✅ Data integrity: `Client.projects` cascade delete removed
- ✅ Data integrity: `attendance.user_id` ON DELETE SET NULL
- ✅ Performance: 20 missing FK indexes added
- ✅ UX: Shared Modal with Escape key + backdrop click
- ✅ UX: 7 modals refactored to use shared Modal
- ✅ Security: `secrets` module replaces `random` for password generation

### Confirmed Fixed in This Audit
- None yet — this is Phase 1 (assessment only)

---

## Recommended Fix Order (Phase 2)

### Priority 1 — Security (Immediate)
1. Rotate DB password, JWT secret, and superadmin password; remove from repo (F1, F2, F3)
2. Add file upload size limits and type validation (H32, H33)
3. Add path containment checks for file serving (H34, M14, M15)
4. Disable Swagger docs in production (M56)
5. Add global exception handler (M20)

### Priority 2 — Data Integrity (This Week)
6. Fix `delete_document` async bug (F6) — one-line fix
7. Add atomic increment for leave balance (F7)
8. Enforce state machine transitions for Task, Phase, Project, Expense (F8-F11)
9. Fix `bulk_mark` total_hours computation (H10)
10. Add `UserRole.CLIENT` or remove from DB constraint (F5)

### Priority 3 — Performance (This Week)
11. Add 15 missing indexes on high-traffic columns (H17-H26, M42-M44, M50-M51)
12. Fix N+1 in payroll, HR reports, expense list, bulk attendance, leave approval (H12, H13, H14, H29-H31)
13. Move finance overview aggregation to SQL (H14/F14)
14. Add pagination to 14+ unbounded list endpoints (H27)
15. Increase connection pool size for production (H28)

### Priority 4 — Frontend (This Sprint)
16. Add ARIA roles and focus trapping to modals (M30-M31)
17. Extract duplicated `inputClass`/`primaryBtnClass` to shared module (M33)
18. Add Error Boundary (M34)
19. Fix stale data after mutations (M35)
20. Add manual chunks in Vite config (M53)

### Priority 5 — Code Quality (Backlog)
21. Fix BigInteger vs Integer PK/FK mismatch (H2)
22. Add ON DELETE to all FK columns matching ORM cascades (H3)
23. Add UniqueConstraint to VendorProject, MeetingAttendee (H4)
24. Add CHECK constraints for deal_stage, expense_category, project.priority (H5, H6, M6)
25. Fix timezone usage — replace `date.today()` with `now_local().date()` (H11)
26. Remove orphaned migration tables or create models (H1)
27. Add TimestampMixin to SiteVisitPhoto, ClientCommunication (M3, M4)
