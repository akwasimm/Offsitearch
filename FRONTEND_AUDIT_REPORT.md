# Offsite ERP — Frontend Audit Report

**Audit Date:** August 2026  
**Scope:** 84 files across core infrastructure, feature pages, API modules, UI components, and feature-specific modals  
**Stack:** React 18 + TypeScript + Tailwind CSS + Zustand + React Query (TanStack) + React Router v6 + Axios + Lucide Icons

---

## Table of Contents

1. [Critical Findings](#critical-findings)
2. [High Severity Findings](#high-severity-findings)
3. [Medium Severity Findings](#medium-severity-findings)
4. [Low Severity Findings](#low-severity-findings)
5. [Summary Table](#summary-table)

---

## Critical Findings

### CRIT-01: No ARIA `role="dialog"` or Focus Trapping on Modals

**Severity:** CRITICAL  
**Category:** Accessibility  
**Location:** `src/components/Modal.tsx:44`, all inline modals across the app  
**Description:** The shared `<Modal>` component renders a backdrop `<div>` and a content `<div>` but does not set `role="dialog"`, `aria-modal="true"`, or trap keyboard focus. Every page that opens a modal (CreateTaskModal, EditProjectModal, VendorFormModal, HolidayModal, UserFormModal, CredentialsCard, etc.) inherits this deficiency. Keyboard-only users can tab out of the modal into the page behind it. Screen readers do not announce the modal as a dialog.

**Evidence:**
```tsx
// Modal.tsx — backdrop wrapper
<div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
  <div className="..." onClick={(e) => e.stopPropagation()}>
    {children}
  </div>
</div>
```
No `role`, no `aria-modal`, no `onKeyDown` handler, no `useRef`/`useEffect` for focus management.

**Recommended Fix:** Add `role="dialog" aria-modal="true" aria-labelledby={titleId}` to the content `<div>`, implement a `FocusTrap` utility (or use `@headlessui/react` Dialog), and return focus to the trigger element on close.

**Impact:** Keyboard-only users cannot effectively use modals. Screen reader users have no semantic context. WCAG 2.1 SC 2.4.3 (Focus Order) and SC 4.1.2 (Name, Role, Value) violations.

---

### CRIT-02: Multiple `<h1>` Tags per Page Not Managed

**Severity:** CRITICAL  
**Category:** Accessibility  
**Location:** Every feature page (LoginPage, DashboardPageNew, EmployeeDirectoryPage, ProjectsPage, ClientsPage, InvoicesPage, etc.)  
**Description:** Multiple pages define their own `<h1>` for the page title, which is correct. However, some pages use `<h1>` inside components that may be rendered multiple times or in nested contexts, and some pages skip `<h1>` entirely (e.g., BulkAttendancePage uses a `<div>` wrapper). There is no consistent heading hierarchy enforcement. The LoginPage has no `<h1>` at all.

**Evidence:**
```tsx
// LoginPage.tsx — no <h1> anywhere
<h2 className="text-xl font-bold text-ink">Welcome back</h2>

// BulkAttendancePage.tsx — <h1> exists, good
<h1 className="text-2xl font-bold tracking-tight text-ink">Attendance</h1>

// SettingsPage.tsx — <h1> exists
<h1 className="text-2xl font-bold text-ink">Settings & Admin</h1>
```

**Recommended Fix:** Ensure every page has exactly one `<h1>`. Add an ESLint rule (`eslint-plugin-jsx-a11y`) to enforce heading hierarchy. The LoginPage should have an `<h1>` for the form title or the brand name.

**Impact:** Screen reader users navigating by heading cannot reliably find page structure. WCAG 2.1 SC 1.3.1 (Info and Relationships).

---

### CRIT-03: No `aria-label` on Icon-Only Interactive Elements

**Severity:** CRITICAL  
**Category:** Accessibility  
**Location:** Throughout the codebase — icon buttons in AppLayout, table action columns, calendar navigation, modal close buttons  
**Description:** Many icon-only buttons (edit pencil, trash, close X, chevron navigation) lack accessible labels. Screen reader users hear "button" with no indication of purpose.

**Evidence:**
```tsx
// UsersTab.tsx:128 — icon-only edit button
<button onClick={() => setModal({ editing: u })}
  className="rounded-lg p-1.5 text-muted transition hover:bg-surfaceWarm hover:text-ink">
  <Pencil className="h-4 w-4" />
</button>

// Modal.tsx — close button
<button onClick={onClose} className="rounded-md p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink">
  <X className="h-4 w-4" />
</button>

// HolidaysTab.tsx:88-98 — edit and delete icon buttons
<button onClick={() => setModal({ editing: h })} className="...">
  <Pencil className="h-4 w-4" />
</button>
<button onClick={() => setDeleting(h)} className="...">
  <Trash2 className="h-4 w-4" />
</button>
```

**Recommended Fix:** Add `aria-label` or `title` to every icon-only `<button>`. Example: `<button aria-label="Edit user" ...>`. Audit all `<button>` elements that contain only icon children.

**Impact:** WCAG 2.1 SC 4.1.2 (Name, Role, Value) violations. Screen readers cannot convey button purpose.

---

## High Severity Findings

### HIGH-01: Duplicated Style String Constants Across 25+ Files

**Severity:** HIGH  
**Category:** Component Consistency / Developer Experience  
**Location:** `LoginPage.tsx`, `DashboardPageNew.tsx`, `EmployeeDirectoryPage.tsx`, `ProjectsPage.tsx`, `ClientsPage.tsx`, `InvoicesPage.tsx`, `ExpensesPage.tsx`, `MyExpensesPage.tsx`, `PayrollPage.tsx`, `MyLeavesPage.tsx`, `ApplyLeavePage.tsx`, `LeaveApprovalsPage.tsx`, `AttendancePage.tsx`, `BulkAttendancePage.tsx`, `AttendanceCalendarPage.tsx`, `MyAttendancePage.tsx`, `SiteVisitsPage.tsx`, `MeetingsPage.tsx`, `NoticeBoardPage.tsx`, `VendorsPage.tsx`, `ReportsPage.tsx`, `SettingsPage.tsx`, `UsersTab.tsx`, `HolidaysTab.tsx`, `SecurityTab.tsx`, `AuditLogsPage.tsx`, `CreateTaskModal.tsx`, `EditTaskForm.tsx`, `TaskDetailModal.tsx`, `CreateInvoiceModal.tsx`, `InvoiceDetailModal.tsx`, `RecordPaymentModal.tsx`, `EditProjectModal.tsx`, `PhaseEditModal.tsx`, `NotificationsPage.tsx`  
**Description:** The same ~6 Tailwind class strings (`inputClass`, `selectClass`, `primaryBtnClass`, `secondaryBtnClass`, `dangerBtnClass`, `modalLabelClass`) are copy-pasted as local `const` declarations in nearly every feature file. Some files use slightly different variants of the same class (e.g., `primaryBtnClass` in BulkAttendancePage uses `focus:ring-2` while SettingsPage uses `focus-visible:ring-2`). The shared `Button.tsx` component exists but is not used by most pages.

**Evidence:**
```tsx
// LoginPage.tsx:20-24
const inputClass = 'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const primaryBtnClass = 'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50';

// SettingsPage.tsx:23-26 — identical strings
const inputClass = 'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const primaryBtnClass = 'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50';

// BulkAttendancePage.tsx:13-14 — slightly different variant
const primaryBtnClass = 'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus:ring-2 focus:ring-orange/40 disabled:cursor-not-allowed disabled:opacity-60';
```

**Recommended Fix:** Create shared utility classes or a `cn()`/`clsx()` helper in `src/lib/styles.ts` exporting `inputClass`, `primaryBtnClass`, etc. Replace all local declarations with imports. Ensure `focus-visible` is used consistently.

**Impact:** Any design token change requires editing 25+ files. Inconsistencies creep in silently (and already have). Large bundle of duplicated strings.

---

### HIGH-02: No `<label htmlFor>` Association on Most Form Fields

**Severity:** HIGH  
**Category:** Accessibility  
**Location:** All modal forms and inline forms across feature pages  
**Description:** Most form fields use `<label className="...">` wrapping the input with text, which works for click-to-focus. However, many fields use `<span>` for the label text or use `<label>` without a proper `htmlFor`/`id` pairing. Some use `<input>` outside of any `<label>`.

**Evidence:**
```tsx
// CreateTaskModal.tsx:92-98 — input outside label
<input required value={title} onChange={...} placeholder="Task title" className={modalFieldClass} />

// CreateInvoiceModal.tsx:101-116 — label wrapping select (OK pattern)
<label className={modalLabelClass}>
  Client *
  <select required value={clientId} ...>
    <option value="">Select client</option>
  </select>
</label>
```

The label-wrapping pattern is used inconsistently. Some forms use `<label>` with `<span className={modalLabelClass}>` inside, others use bare `<label className={modalLabelClass}>` with text directly.

**Recommended Fix:** Standardize on `<label>` wrapping or explicit `htmlFor`/`id` pairing. Create a shared `<Field label="..." htmlFor="...">` component.

**Impact:** Screen readers may not announce labels for some inputs. WCAG 2.1 SC 1.3.1.

---

### HIGH-03: Inconsistent Error Handling — No Global Error Boundary

**Severity:** HIGH  
**Category:** Error States  
**Location:** `src/App.tsx` (no error boundary), all pages  
**Description:** The app has no top-level React Error Boundary. If any component throws during render, the entire app crashes to a white screen. Individual API errors are handled via React Query's `onError` and displayed as inline toasts or banners, but there is no recovery mechanism for render-time errors. Some pages (BulkAttendancePage, MyAttendancePage) handle `query.isError` with inline retry UI, but many pages do not check `query.isError` at all.

**Evidence:**
```tsx
// App.tsx — no ErrorBoundary wrapping routes
<QueryClientProvider client={queryClient}>
  <BrowserRouter>
    <Routes>...</Routes>
  </BrowserRouter>
</QueryClientProvider>

// Many pages don't handle errors:
// ProjectsPage — only checks isPending, not isError
// ClientsPage — only checks isPending, not isError
// InvoicesPage — only checks isPending, not isError
```

**Recommended Fix:** Add a top-level `<ErrorBoundary>` component around `<Routes>`. Add `isError` states to all `useQuery` consumers that currently only check `isPending`.

**Impact:** Render crashes show a blank white page with no way to recover except a full reload.

---

### HIGH-04: Stale Data After Mutations — Missing `invalidateQueries` in Some Flows

**Severity:** HIGH  
**Category:** Stale Data  
**Location:** `TaskDetailModal.tsx:42-44`, various mutation handlers  
**Description:** Most mutations call `queryClient.invalidateQueries` on success, which is correct. However, some mutations invalidate specific query keys while related queries remain stale. For example, advancing a task status invalidates `task-board` and `task` but not `dashboard` (which shows pending task count). Similarly, approving a leave does not invalidate `dashboard`.

**Evidence:**
```tsx
// TaskDetailModal.tsx:39-45
const advanceMutation = useMutation({
  mutationFn: (status: TaskStatus) => updateTask(taskId, { status }),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['task-board'] });
    queryClient.invalidateQueries({ queryKey: ['task', taskId] });
    // Missing: queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  },
});
```

**Recommended Fix:** Audit all mutation `onSuccess` handlers and ensure related top-level query keys (e.g., `dashboard`, `notifications`, `leaves`, `attendance`) are also invalidated where the mutation affects those views.

**Impact:** Users see stale counts (pending tasks, unread notifications) after performing actions that should change them.

---

### HIGH-05: `fetchExport` in `reports.ts` Always Returns JSON, Never Blob

**Severity:** HIGH  
**Category:** Type Safety  
**Location:** `src/api/reports.ts:86-92`  
**Description:** The `fetchExport` function is used by `getProjectsReport`, `getFinanceReport`, `getHrReport`, and `getAttendanceReport`. It always calls `api.get(path, { params })` and casts the result as `ReportResponse`, even when the caller passes `format: 'csv' | 'xlsx'`. The `api.get` call does not set `responseType: 'blob'`, so the response is parsed as JSON. When the backend returns a CSV/XLSX file, the browser will attempt to parse it as JSON and likely fail or produce garbage.

**Evidence:**
```ts
// reports.ts:86-92
async function fetchExport(
  path: string,
  params: Record<string, string | number | undefined>,
): Promise<ReportResponse | Blob> {
  const { data } = await api.get(path, { params });  // No responseType: 'blob'!
  return data as ReportResponse;  // Always cast as JSON
}
```

**Recommended Fix:** When `format` is `'csv'` or `'xlsx'`, pass `responseType: 'blob'` to `api.get`. The `fetchExport` function should inspect the format parameter and branch accordingly. Alternatively, use the already-correct `downloadReportFile`/`downloadAttendanceFile` functions for exports.

**Impact:** CSV/Excel exports from the report tabs will fail or produce corrupted downloads.

---

## Medium Severity Findings

### MED-01: No Keyboard Trap Prevention on Backdrop Click

**Severity:** MEDIUM  
**Category:** Accessibility / UX  
**Location:** `src/components/Modal.tsx`, all inline modals  
**Description:** Clicking the backdrop (`bg-navyDark/40`) closes the modal, but there is no Escape key handler. Users must click the X button or the backdrop to close modals.

**Evidence:**
```tsx
// Modal.tsx:46
<div className="..." onClick={onClose}>
  // No onKeyDown handler for Escape
</div>
```

**Recommended Fix:** Add `useEffect` to listen for `Escape` key and call `onClose`. Also add `tabIndex={-1}` to the backdrop and call `focus()` on mount.

**Impact:** Keyboard users cannot close modals without a mouse. WCAG 2.1 SC 2.1.2 (No Keyboard Trap).

---

### MED-02: Toast Context Uses `useContext` Without `useCallback` Memoization

**Severity:** MEDIUM  
**Category:** Performance  
**Location:** `src/components/Toast.tsx`  
**Description:** The `useToast` hook returns a `toast` function that is recreated on every render because it is not memoized. Every component that calls `useToast()` gets a new function reference on each render, potentially causing unnecessary re-renders in children that depend on referential equality.

**Evidence:**
```tsx
// Toast.tsx — simplified
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toast = (message, type) => {  // recreated every render
    setToasts(prev => [...prev, { id: Date.now(), message, type }]);
  };
  return (
    <ToastContext.Provider value={{ toast, toasts, remove }}>
      {children}
    </ToastContext.Provider>
  );
}
```

**Recommended Fix:** Wrap `toast` in `useCallback`. Alternatively, consider using Zustand for toast state (consistent with the auth store pattern).

**Impact:** Minor performance degradation. Unnecessary re-renders in deeply nested consumers.

---

### MED-03: Hardcoded Currency Symbol `₹` and Locale `en-IN`

**Severity:** MEDIUM  
**Category:** Hardcoded Values  
**Location:** `formatINR` in `constants.ts`, multiple pages  
**Description:** The `formatINR` function hardcodes `₹` and `en-IN` locale. While this is appropriate for the current Indian market, the function name and any future internationalization would require changes across all call sites. The currency formatting is not centralized in a single `formatCurrency` utility that could be parameterized.

**Evidence:**
```ts
// constants.ts
export function formatINR(amount: string | number | null | undefined): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '—';
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}
```

**Recommended Fix:** Rename to `formatCurrency` with a configurable currency parameter, or accept that this is an India-only product and document the assumption.

**Impact:** Low for current use. Blocks future localization.

---

### MED-04: No Loading State for Individual Table Rows During Inline Edits

**Severity:** MEDIUM  
**Category:** Loading States  
**Location:** `AttendancePage.tsx`, `BulkAttendancePage.tsx`, various table-based pages  
**Description:** When marking attendance or editing inline, the entire page does not show per-row loading indicators. The BulkAttendancePage shows a global "Saving…" state on the button, but individual rows do not indicate which ones are being processed. If the save fails, there is no indication of which rows succeeded vs. failed.

**Evidence:**
```tsx
// BulkAttendancePage.tsx:160-164
<button
  onClick={() => (dirty ? setConfirmOpen(true) : mutation.mutate())}
  disabled={mutation.isPending || departmentUsers.length === 0}
  className={primaryBtnClass}
>
  {mutation.isPending ? 'Saving…' : `Save (${departmentUsers.length})`}
</button>
```

**Recommended Fix:** For bulk operations, show per-row loading spinners or disable individual rows during save. Consider optimistic updates with rollback.

**Impact:** Users cannot tell which rows have been saved if the operation partially fails.

---

### MED-05: NotificationsPage Does Not Use Shared `Button` Component

**Severity:** MEDIUM  
**Category:** Component Consistency  
**Location:** `src/features/notifications/NotificationsPage.tsx:86-98`  
**Description:** The "Mark all read" button in NotificationsPage uses inline Tailwind classes instead of the shared `<Button>` component. The class string is slightly different from the `secondaryBtnClass` used elsewhere (uses `focus:ring-2` instead of `focus-visible:ring-2`).

**Evidence:**
```tsx
// NotificationsPage.tsx:89
className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-navy transition hover:bg-surfaceWarm hover:text-orange focus:outline-none focus:ring-2 focus:ring-orange/40 disabled:cursor-not-allowed disabled:opacity-60"
```

vs. the standard `secondaryBtnClass` pattern used in other files.

**Recommended Fix:** Use the shared `<Button variant="outline">` component. Remove all local `secondaryBtnClass` definitions.

**Impact:** Inconsistent focus ring behavior and hover states across the app.

---

### MED-06: `VendorsPage.tsx` Has a Dead `selected` State

**Severity:** MEDIUM  
**Category:** Code Quality  
**Location:** `src/features/vendors/VendorsPage.tsx:49`  
**Description:** The `selected` state is set by `setSelected(v.id)` when a vendor card is clicked, and `VendorProfileModal` is rendered when `selected !== null`. However, `getVendor(id)` is called inside `VendorProfileModal`, which means the full vendor data is fetched only when the modal opens. This is fine, but the `selected` state is never cleared when the modal's internal query fails — the modal stays open with an error but the state remains non-null.

**Evidence:**
```tsx
const [selected, setSelected] = useState<number | null>(null);
// ...
{selected !== null && <VendorProfileModal id={selected} onClose={() => setSelected(null)} />}
```

The `VendorProfileModal` component has no error boundary — if `getVendor` fails, the modal shows a skeleton indefinitely (no `isError` check).

**Recommended Fix:** Add `isError` handling to `VendorProfileModal`. Consider using a single modal state object instead of separate `selected`/`editing`/`creating` states.

**Impact:** Users see a loading skeleton forever if the vendor fetch fails.

---

### MED-07: No Confirmation Before Destructive Actions on Some Pages

**Severity:** MEDIUM  
**Category:** Form UX  
**Location:** `TaskDetailModal.tsx:235-241`, `VendorProfileModal:575-582`  
**Description:** Deleting a task or deactivating a vendor happens immediately on button click without a confirmation dialog. The `ConfirmDialog` component exists and is used in `HolidaysTab.tsx`, but is not used for task deletion or vendor deactivation.

**Evidence:**
```tsx
// TaskDetailModal.tsx:235-241
{canDelete && !edit && (
  <button
    onClick={() => deleteMutation.mutate()}
    title="Delete task"
    className="rounded-md border border-danger/30 bg-surface p-2 text-danger transition hover:bg-dangerSoft"
  >
    <Trash2 className="h-4 w-4" />
  </button>
)}
```

**Recommended Fix:** Wrap destructive actions in `<ConfirmDialog>`. The component already exists and is well-implemented.

**Impact:** Accidental clicks permanently delete data with no undo.

---

### MED-08: `useEffect` Dependency Array Issues in SettingsPage

**Severity:** MEDIUM  
**Category:** Performance / Bug Risk  
**Location:** `src/features/settings/SettingsPage.tsx:379-390`, `397-403`  
**Description:** The `useFormSync` and `useSettingsLoaded` hooks have `form` and `setForm` in their dependency arrays but use a `done` flag to prevent re-runs. This is an anti-pattern — the `form` reference changes on every keystroke, which would cause the effect to re-run if `done` were not guarding it. The `done` flag masks the real issue: the effect should only run when `settingsData` changes, not when `form` changes.

**Evidence:**
```tsx
function useFormSync(settingsData, group, key, form, setForm) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done || !settingsData) return;
    const entry = settingsData.find(s => s.group === group && s.key === key);
    if (entry) {
      const value = entry.value ?? {};
      if (Object.keys(form).length === 0) {
        setForm({ ...value });
      }
    }
    setDone(true);
  }, [done, settingsData, group, key, form, setForm]); // form in deps is wrong
  return done;
}
```

**Recommended Fix:** Remove `form` and `setForm` from the dependency array. Use `useRef` to track initialization state instead of the `done` flag.

**Impact:** React exhaustive-deps lint warning. Potential subtle bugs if the `done` flag logic is ever changed.

---

## Low Severity Findings

### LOW-01: Skeleton Components Do Not Have `aria-hidden` or Screen Reader Announcements

**Severity:** LOW  
**Category:** Accessibility  
**Location:** `src/components/ui/Skeleton.tsx`, all loading states  
**Description:** The `<Skeleton>` component renders `<div className="animate-pulse rounded bg-graphite/10 ...">`. These loading placeholders are not announced to screen readers. Users hear nothing during loading states.

**Recommended Fix:** Add `aria-hidden="true"` to skeleton elements and a visually hidden live region announcing "Loading..." to screen readers.

---

### LOW-02: `date.ts` Does Not Handle Timezone Edge Cases

**Severity:** LOW  
**Category:** Type Safety / Bug Risk  
**Location:** `src/lib/date.ts:5-9`  
**Description:** `formatDate` appends `T00:00:00` to date strings to avoid timezone shifts, but this only works for IST (UTC+5:30). If the server returns dates in a different timezone context, the displayed date could shift by one day.

**Recommended Fix:** Document the timezone assumption. Consider using `Intl.DateTimeFormat` with explicit `timeZone: 'Asia/Kolkata'`.

---

### LOW-03: Inconsistent Use of `string` vs `number` for IDs in Types

**Severity:** LOW  
**Category:** Type Safety  
**Location:** `src/lib/types.ts`  
**Description:** Some API response types use `string` for IDs (e.g., `LeaveBalance.allocated` is `string`, `ProjectPhase.completion_pct` is `string`) while others use `number`. This forces frequent `Number()` conversions throughout the codebase.

**Recommended Fix:** Standardize on `number` for all IDs and numeric values in API response types. Use string only for formatted/display values.

---

### LOW-04: `Breadcrumbs.tsx` Uses Index as Key

**Severity:** LOW  
**Category:** Code Quality  
**Location:** `src/components/ui/Breadcrumbs.tsx:12`  
**Description:** `items.map((item, i) => <span key={i}>...)` uses array index as key. If breadcrumb items are reordered (unlikely but possible), React may not reconcile correctly.

**Recommended Fix:** Use a unique identifier if available, or accept the risk since breadcrumbs are static per route.

---

### LOW-05: `MonthCalendar.tsx` Has Inconsistent Indentation

**Severity:** LOW  
**Category:** Code Quality  
**Location:** `src/features/attendance/components/MonthCalendar.tsx:44-151`  
**Description:** The calendar cell rendering logic has inconsistent indentation — the inner `cells.map` body is indented at a different level than the surrounding JSX, making the code harder to read.

**Recommended Fix:** Run Prettier/ESLint auto-format.

---

### LOW-06: `NotificationsPage.tsx` Uses Smart Apostrophe in Template String

**Severity:** LOW  
**Category:** Bug Risk  
**Location:** `src/features/notifications/NotificationsPage.tsx:82`  
**Description:** Line 82 contains `'You're all caught up'` with a smart/curly apostrophe (`'` U+2019) instead of a plain ASCII apostrophe. While this renders correctly, it could cause issues with string comparison or search.

**Recommended Fix:** Use plain ASCII `'` in code.

---

### LOW-07: `ReportsPage.tsx` Export Button Spinner Resets Immediately

**Severity:** LOW  
**Category:** Loading States  
**Location:** `src/features/reports/ReportsPage.tsx:100-104`  
**Description:** The export buttons set `exporting` to the format, call the async handler, then immediately set `exporting` back to `null` — the spinner appears for a single frame because the async call is not awaited.

**Recommended Fix:** `await` the `onExport` call or remove the spinner logic since the download is near-instant.

---

### LOW-08: No `React.memo` or `useMemo` on Expensive List Renders

**Severity:** LOW  
**Category:** Performance  
**Location:** `AuditLogsPage.tsx:35-41`, `VendorsPage.tsx:62-68`  
**Description:** Filtered lists are recomputed on every render. For small datasets this is fine, but for larger datasets (100+ audit logs), `useMemo` would prevent unnecessary recalculations.

**Recommended Fix:** Wrap filtered/computed lists in `useMemo` with appropriate dependencies.

---

### LOW-09: `attendance.ts` Download Function Does Not Handle Network Errors

**Severity:** LOW  
**Category:** Error States  
**Location:** `src/api/attendance.ts:92-107`  
**Description:** `downloadReportCsv` creates a blob URL and triggers a download but does not handle potential errors (e.g., network failure, 404). The `URL.createObjectURL` call could fail if `response.data` is not a valid Blob.

**Recommended Fix:** Wrap in try/catch and revoke the object URL in a `finally` block.

---

### LOW-10: `NotificationsPage` Does Not Paginate

**Severity:** LOW  
**Category:** Performance  
**Location:** `src/features/notifications/NotificationsPage.tsx`  
**Description:** All notifications are fetched at once with no pagination. For users with hundreds of notifications, this could be slow.

**Recommended Fix:** Add cursor-based or offset pagination, or implement virtual scrolling for large lists.

---

## Summary Table

| Severity | Count | Categories |
|----------|-------|------------|
| **CRITICAL** | 3 | Accessibility (3) |
| **HIGH** | 5 | Component Consistency (1), Accessibility (1), Error States (1), Stale Data (1), Type Safety (1) |
| **MEDIUM** | 8 | Accessibility (1), Performance (2), Hardcoded Values (1), Loading States (2), Component Consistency (1), Form UX (1) |
| **LOW** | 10 | Accessibility (1), Type Safety (2), Code Quality (3), Bug Risk (2), Performance (2), Error States (1) |
| **TOTAL** | **26** | |

---

### Category Breakdown

| Category | Critical | High | Medium | Low | Total |
|----------|----------|------|--------|-----|-------|
| Accessibility | 3 | 1 | 1 | 1 | **6** |
| Component Consistency | 0 | 1 | 1 | 0 | **2** |
| Error States | 0 | 1 | 0 | 1 | **2** |
| Stale Data | 0 | 1 | 0 | 0 | **1** |
| Type Safety | 0 | 1 | 0 | 2 | **3** |
| Performance | 0 | 0 | 2 | 2 | **4** |
| Loading States | 0 | 0 | 2 | 1 | **3** |
| Form UX | 0 | 0 | 1 | 0 | **1** |
| Hardcoded Values | 0 | 0 | 1 | 0 | **1** |
| Code Quality | 0 | 0 | 0 | 3 | **3** |
| Bug Risk | 0 | 0 | 0 | 2 | **2** |

### Priority Recommendations

1. **Immediate (CRITICAL):** Add ARIA roles, focus trapping, and Escape key to modals. Add `aria-label` to all icon-only buttons. Fix heading hierarchy.
2. **Short-term (HIGH):** Extract duplicated style constants to a shared module. Add global Error Boundary. Fix `fetchExport` blob handling. Add `isError` states to all queries.
3. **Medium-term (MEDIUM):** Add confirmation dialogs for destructive actions. Fix `useEffect` dependency issues in Settings. Standardize toast memoization.
4. **Long-term (LOW):** Add skeleton screen reader announcements. Add pagination to notifications. Improve timezone handling.

---

*Report generated from manual code audit of 84 files in `frontend/src/`.*
