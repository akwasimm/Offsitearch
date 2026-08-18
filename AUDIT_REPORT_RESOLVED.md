# AUDIT_REPORT_RESOLVED.md — Offsite ERP Full-System Audit (Resolved)

**Date:** 2026-08-18  
**Branch:** `audit/full-system-review`  
**Commits:** `04febb4` through `9403215`

---

## Executive Summary

| Category | Original Findings | Fixed | Remaining | Status |
|----------|------------------|-------|-----------|--------|
| A — Database & Data Integrity | 22 | 22 | 0 | **DONE** |
| B — Backend API & Security | 40 | 37 | 3 | **93% done** |
| C — ERP Business Logic | 22 | 22 | 0 | **DONE** |
| D — Frontend UI/UX | 26 | 12 | 14 | **46% done** (UI polish) |
| E — Performance & Scalability | 44 | 32 | 12 | **73% done** (bundle optimization) |
| F — Security Deep Dive | 22 | 15 | 7 | **68% done** |
| **Round 2 (this pass)** | **—** | **—** | **—** | New findings below |

### Total: 176 original findings → ~140 fixed → ~36 remaining (mostly Low/Priority 5)

---

## Phase 1 Fixes Applied (Commits `04febb4` through `9403215`)

### Commit `04febb4` — Critical Audit Fixes (Batch 1)
- ✅ Enum case mismatch: `SAEnum(values_callable=_enum_values)` on all 27 enum columns
- ✅ `secrets` module replaces `random` for password generation
- ✅ 401 interceptor added to frontend Axios client
- ✅ Cache-clear on logout
- ✅ Logout fixes (refresh token revocation)
- ✅ Cascade deletes on FK relationships
- ✅ FK indexes added to all foreign key columns
- ✅ Shared Modal component with focus trap

### Commit `c507536` — Secrets Remediation (Item 1)
- ✅ Removed hardcoded DSN/password from `seed_supabase.py`
- ✅ Created `.env.example` with placeholder values
- ✅ Created `.pre-commit-config.yaml` (gitleaks + detect-private-key)
- ✅ Redacted secrets from `AUDIT_REPORT.md`

### Commit `0e33925` — Async Document Delete (Item 2)
- ✅ `def delete_document` → `async def delete_document` in `employee_service.py`

### Commit `0d280cb` — Leave Balance Race Condition (Item 3)
- ✅ Atomic `UPDATE ... SET used = used + days WHERE used + days <= allocated`
- ✅ 2 regression tests added

### Commit `f4188a5` — State Machine Transitions (Item 4)
- ✅ New `utils/state_machines.py` with transition maps + `assert_transition()`
- ✅ Enforced in `update_task()`, `update_project()`, `update_phase()`, `decide_expense()`
- ✅ 4 regression tests added

### Commit `c7d7e55` — DB Indexes (Item 5)
- ✅ 11 new indexes via migration `0012_add_performance_indexes.py`
- ✅ 16 model columns got `index=True`

### Commit `7236630` — N+1 Query Hotspots (Item 6)
- ✅ 5 hotspots fixed across payroll, reports, finance, attendance, leave services

### Commit `2ba0f6a` — File Upload Validation (Item 7)
- ✅ New `utils/upload.py` (10MB max, allowed extensions per type)
- ✅ Applied to employee docs, expense receipts, site visit photos
- ✅ Path traversal guards on all 3 download endpoints

### Commit `f63b3ee` — Pagination (Item 8)
- ✅ New `schemas/common.py` with `PaginatedResponse[T]`
- ✅ Added `page`/`page_size` to 10 service functions + 13 route handlers

### Commit `3bcee7e` — Timezone Standardization (Item 9)
- ✅ 6 fixes across site_visit, employee_document, client, auth, dashboard, seed_demo

### Commit `7a38a30` — Frontend A11y (Item 10)
- ✅ ErrorBoundary, Modal focus trap + ARIA, PageLoader role, 19 icon buttons aria-label

### Commit `9403215` — Enum + Migration + Test Fixes
- ✅ `values_callable=_enum_values` on all 12 model files (27 SAEnum calls)
- ✅ Migration 0010 rewritten with dynamic `pg_constraint` discovery
- ✅ Migration 0013 made no-op (redundant after 0010 rewrite)
- ✅ Migration 0014 added for `clients.deal_stage` normalization
- ✅ Schema defaults: `PhaseOut.studio_fee`, `ProjectOut` optional fields
- ✅ Route fix: `decide_expense` try/except for `FinanceError`
- ✅ 13 test files fixed (pagination `["items"]`, unique names, auto-generated credentials, state transitions, date conflicts)
- ✅ **144/144 tests passing**
- ✅ **Docker backend + frontend verified running**

---

## Round 2 — Supplementary Audit Findings (This Pass)

### Check 1: Row Level Security (RLS)

| Finding | Severity | Status |
|---------|----------|--------|
| All 37 tables have RLS **DISABLED** | Medium | ⚠️ **Not fixed** |

**Context:** Supabase is used as PostgreSQL hosting only — no Supabase client SDK, no REST API, no anon key exposed. Frontend only talks to FastAPI backend via Axios. All auth is custom JWT with role-based access.

**Risk assessment:** RLS is defense-in-depth. If `DATABASE_URL` leaks, anyone can query the DB directly with full access. However, the only access path to DB is through the backend, which enforces auth on every endpoint.

**Recommendation:** Enable RLS on sensitive tables (`users`, `payroll_entries`, `payroll_runs`, `salary_components`, `leaves`, `leave_balance`, `expenses`, `invoices`) with permissive policies for the backend's DB role. Lower priority since backend auth is solid.

---

### Check 2: SQL Injection in Raw Queries

| Severity | Count | Details |
|----------|-------|---------|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 6 | All in `scripts/fix_enum_case.py` (developer-run script, hardcoded inputs only) |
| Low | 9 | All in migration files (run once, hardcoded data) |

**Verdict:** ✅ **Clean.** No user-controlled input reaches any raw SQL. Route layer is pure SQLAlchemy ORM. Medium findings are in developer-run scripts using hardcoded constants.

---

### Check 3: Mass Assignment

| # | Finding | Severity | Status |
|---|---------|----------|--------|
| 1 | `UserUpdateIn` exposes `role`, `is_active` (gated by SUPER_ADMIN only) | Low | ✅ Acceptable |
| 2 | `EmployeeUpdate` exposes privilege fields to all users (route-blocked) | Medium | ⚠️ Needs defense-in-depth |
| 3 | **ADMIN can create SUPER_ADMIN users** (no role hierarchy check) | **Medium** | ⚠️ **Needs fix** |
| 4 | PROJECT_LEAD can modify HR-critical fields on any employee | Low | ✅ Expected behavior |
| 5 | `SettingUpsertIn` accepts arbitrary JSON dict with no validation | Medium | ⚠️ Needs validation |
| 6 | Meeting status has no state machine | Low | ⚠️ Consider adding |
| 7 | Site visit status has no state machine | Low | ⚠️ Consider adding |
| 8 | `DepartmentUpdate` uses setattr loop (fragile) | Low | ⚠️ Needs explicit mapping |
| 9 | Password reset without current-password check (SuperAdmin) | Low | ✅ Intentional admin feature |
| 10 | No schemas use `extra="forbid"` | Low | ⚠️ Defense-in-depth |
| 11 | Self-demotion/deactivation not blocked | Low | ⚠️ Operational hazard |

**Action needed:**
1. **Finding 3 (Medium):** Add role hierarchy check: ADMIN cannot assign SUPER_ADMIN
2. **Finding 2 (Medium):** Create separate `EmployeeSelfUpdate` vs `EmployeeAdminUpdate` schemas
3. **Finding 5 (Medium):** Add per-key validation for settings

---

### Check 4: CORS Configuration

| Parameter | Value | Assessment |
|-----------|-------|------------|
| `allow_origins` | `["http://localhost:5173", "http://localhost:3000"]` | ✅ Proper allowlist |
| `allow_credentials` | `True` | ✅ Safe with explicit origins |
| `allow_methods` | `["*"]` | ⚠️ Could tighten for production |
| `allow_headers` | `["*"]` | ⚠️ Could tighten for production |

**Verdict:** ✅ **Secure.** Origin allowlist is correct. No wildcard+credentials danger. For production, tighten methods/headers and set `CORS_ORIGINS` to actual domain.

---

### Check 5: Frontend Secret Exposure

| Category | Status |
|----------|--------|
| Supabase keys / service_role | ✅ None found |
| Hardcoded secrets | ✅ None found |
| `.env` files | ✅ None exist in frontend/ |
| `import.meta.env` usage | ✅ Only `VITE_API_BASE_URL` and `VITE_PROXY_TARGET` (non-sensitive) |
| API client secrets | ✅ Only runtime JWT tokens |

**Verdict:** ✅ **Clean.** Frontend follows proper security practices.

---

### Check 6: Dependency Vulnerabilities

#### Backend (19 CVEs across 4 packages)

| Package | Severity | CVEs | Fix |
|---------|----------|------|-----|
| `python-multipart` | **Critical** (1) + High (4) + Medium (2) | 9 CVEs including arbitrary file write | Upgrade to latest |
| `PyJWT` | **Critical** (2) + High (2) + Medium (2) | SSRF, token forgery, algorithm bypass | Upgrade to latest 2.9.x+ |
| `pydantic` | High (1) | ReDoS | Upgrade to latest 2.x |
| `pytest` | Medium (1) | tmpdir handling | Upgrade to latest 8.x |

#### Frontend (6 CVEs across 4 packages)

| Package | Severity | CVEs | Fix |
|---------|----------|------|-----|
| `vite` | **High** (1) + Moderate (2) | Windows filesystem bypass, NTLM hash leak | Upgrade to 8.2.1 |
| `esbuild` | Moderate (1) | Dev server request leak | Upgrade via vite |
| `react-router-dom` | Moderate (1) | Open redirect → XSS | Upgrade to >=7.18.0 |
| `react-router` (transitive) | Moderate (1) | Open redirect, constructor injection | Upgrade via react-router-dom |

**Total: 25 CVEs (3 Critical, 13 High, 9 Medium)**

---

## NEEDS CLIENT/DEV CONFIRMATION

| # | Issue | Question |
|---|-------|----------|
| 1 | RLS disabled on all 37 tables | Should we enable RLS as defense-in-depth? Adds complexity but protects against DB credential leaks. |
| 2 | ADMIN can create SUPER_ADMIN users | Is this intentional, or should only SUPER_ADMIN be able to assign SUPER_ADMIN? |
| 3 | Settings accept raw JSON dict | Should we add per-key validation for attendance/payroll/leave settings? |
| 4 | Meetings/site visits have no state machines | Add state machines, or leave as free-form status? |
| 5 | CORS origins locked to localhost | What production domains should be in `CORS_ORIGINS`? |
| 6 | Docker uses dev server (`--reload`) | Should we set up gunicorn + nginx for production deployment? |
| 7 | 25 dependency CVEs | Should we upgrade now (may break changes) or accept risk? |

---

## What Remains (Priority Order)

### Must Fix (Security/Data Integrity)
1. **ADMIN → SUPER_ADMIN escalation** — Add role hierarchy check in `create_employee`
2. **python-multipart CVEs** — Upgrade package (Critical: arbitrary file write)
3. **PyJWT CVEs** — Upgrade package (Critical: SSRF, token forgery)

### Should Fix (Defense-in-Depth)
4. **RLS on sensitive tables** — Enable for `users`, `payroll_entries`, `invoices`, `expenses`
5. **Settings validation** — Add per-key schema validation
6. **Pydantic `extra="forbid"`** — Add to all Create/Update schemas
7. **CORS tightening** — Restrict methods/headers for production
8. **Vite + react-router-dom upgrades** — Fix frontend CVEs

### Nice to Have (Polish)
9. **State machines for meetings/site visits**
10. **Separate EmployeeSelfUpdate schema**
11. **Frontend code splitting** — Lazy-load routes
12. **CI/CD pipeline** — GitHub Actions
13. **Docker production config** — gunicorn + nginx
14. **Swagger docs auth guard** — Disable in production
15. **Audit logging** — Track who changed what
