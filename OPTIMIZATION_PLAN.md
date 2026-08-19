# Enterprise Optimization Plan — Offsite ERP

## Anchor Commit
- `b4426d9` — Snapshot of completed project before optimization

---

## Phase 1: Backend DRY Cleanup (Highest Impact, Lowest Risk)
**Goal**: Remove all duplicated code across backend routes/services

### 1A. Centralize role tuples + helpers → `app/api/deps.py`
- Move `AdminRoles`, `SuperAdminRoles`, `LeadRoles` from 12+ route files into deps.py
- Replace ALL local `_get_or_404()` (10+ copies) with shared `get_or_404()` from deps.py
- Replace ALL local `_error()` wrappers (8+ copies) with single `domain_error()` from deps.py
- Files: every route file in `app/api/routes/`

### 1B. Fix state machine bug
- `state_machines.py:78` — LeaveStatus transitions map to FinanceError, should be LeaveError

### 1C. Fix commit inconsistency
- Decide: services commit OR routes commit (not both)
- Standardize on services committing, routes calling `await db.flush()` only

### 1D. Remove in-function imports
- `attendance.py:122`, `projects.py:156` — move to module-level

### 1E. Add docstrings to all service functions
- Every service function gets a one-line docstring explaining what it does

---

## Phase 2: Backend Performance
**Goal**: Fix N+1 queries, consolidate DB calls

### 2A. Invoice list optimization
- `finance_service.list_invoices()` loads ALL invoices into memory, filters by computed status in Python
- Fix: add `effective_status` column or filter at SQL level

### 2B. Dashboard query consolidation
- `dashboard.py` runs 4 separate COUNT queries
- Fix: single query with UNION ALL or multiple subqueries

### 2C. Rate limit tracker
- Replace `list.pop(0)` O(n) with `collections.deque` O(1)

### 2D. Request ID propagation
- Pass request_id from middleware into `log_audit()` calls
- Add `request_id` field to AuditLog model (migration)

### 2E. Consolidate CSV/XLSX export
- Extract shared `export_csv()` and `export_xlsx()` utilities
- Reuse across reports, attendance, audit_logs routes

---

## Phase 3: Frontend DRY Cleanup
**Goal**: Extract all repeated patterns into shared modules

### 3A. Shared CSS classes → `src/lib/styles.ts`
- Extract `inputClass`, `primaryBtnClass`, `secondaryBtnClass`, `modalLabelClass`, `selectClass` (duplicated in 27+ files)

### 3B. Shared components → `src/components/ui/`
- `PageHeader` — title + subtitle + action button (used in 20+ pages)
- `FormField` — label + input wrapper (used in 15+ forms)
- `DataTable` — table with header, empty state, loading (used in 10+ pages)
- `ConfirmDialog` — delete confirmation modal (duplicated in 8+ pages)
- `Badge` — status badge component (duplicated in 10+ pages)

### 3C. Shared hooks → `src/hooks/`
- `useConfirmDelete()` — confirm modal + delete mutation
- `usePaginatedList()` — page state + query + filter logic
- `useCopyToClipboard()` — copy + copied state

### 3D. Consistent error handling
- Create `handleApiError()` utility for consistent toast error display

---

## Phase 4: Frontend Performance
**Goal**: Optimize rendering, reduce bundle size

### 4A. React.lazy code splitting
- Lazy-load all feature pages in App.tsx
- Add Suspense boundaries with loading fallbacks

### 4B. Memoization
- Wrap expensive computations in useMemo
- Wrap callback props in useCallback
- Memoize pure components with React.memo

### 4C. Vite build optimization
- Configure `build.rollupOptions.output.manualChunks` to split vendor chunks
- Set `build.chunkSizeWarningLimit` to 500

---

## Phase 5: Enterprise Comments & Documentation
**Goal**: Make codebase maintainable for future developers

### 5A. Module-level docstrings
- Every service module: what domain it covers, key functions
- Every route module: what endpoints it exposes, RBAC requirements
- Every model: what entity it represents, key relationships

### 5B. Inline comments for complex logic
- State machine transitions
- Invoice status computation
- Attendance late/half-day logic
- Leave balance calculation with proration
- Org chart tree building

### 5C. TypeScript JSDoc
- All API functions get JSDoc comments
- All shared components get prop documentation
- All custom hooks get usage examples

### 5D. Configuration documentation
- `.env.example` — complete with all variables and descriptions
- Docker setup instructions
- CI/CD pipeline documentation

---

## Phase 6: Infrastructure Hardening
**Goal**: Production-ready DevOps

### 6A. Split requirements.txt
- `requirements.txt` (prod-only)
- `requirements-dev.txt` (test/lint tools)
- Update Dockerfile to use prod-only

### 6B. Add ESLint + Prettier to frontend
- Configure eslint.config.js with TypeScript + React rules
- Add .prettierrc
- Wire into package.json scripts

### 6C. Entrypoint script for backend Docker
- Proper `entrypoint.sh` with `set -e` for migration safety

### 6D. Docker resource limits
- Add deploy.resources.limits to docker-compose.prod.yml

---

## Execution Order
1. Phase 1 → commit → Phase 2 → commit → Phase 3 → commit → Phase 4 → commit → Phase 5 → commit → Phase 6 → commit
2. Each phase is independently testable
3. Run `ruff check` after backend phases, `npm run build` after frontend phases
4. Rebuild Docker after infra changes
