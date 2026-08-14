# ⚛️ Frontend Architecture (React)

React 18 + TypeScript + Vite + Tailwind CSS. Feature-first organization so each ERP module is self-contained and removable.

---

## 1. Routing & Layout

```
/                       → redirect to /dashboard
/login                  → Login page
/forgot-password        → Forgot / reset password
/                       → (protected, AppLayout = Sidebar + Header)
  dashboard
  attendance
    /attendance/today            admin: today's list
    /attendance/calendar         admin: monthly calendar view
    /attendance/bulk             admin: bulk entry
    /attendance/my               employee: check-in/out + history
  leaves
    /leaves/my
    /leaves/apply
    /leaves/approvals            admin/lead
    /leaves/balances
  employees
    /employees
    /employees/:id
    /employees/org-chart
    /departments
  projects
    /projects
    /projects/board
    /projects/new
    /projects/:id                (tabs: overview/phases/tasks/team/docs/finance/timeline)
  clients
    /clients
    /clients/:id
    /clients/new
  documents
    /documents?project=:id
  finance
    /finance/overview
    /finance/invoices
    /finance/invoices/new
    /finance/invoices/:id
    /finance/expenses
    /finance/payroll
  tasks
    /tasks/board
    /tasks/:id
  timesheets
    /timesheets
    /timesheets/pending           admin/lead
  vendors
    /vendors
    /vendors/:id
  site-visits
    /site-visits
  reports
    /reports/attendance
    /reports/projects
    /reports/finance
    /reports/hr
  notices
    /notices
  meetings
    /meetings
  settings
    /settings/company
    /settings/attendance
    /settings/leaves
    /settings/users
    /settings/roles
/profile
```

**Route guards**: `RequireAuth` wrapper + `RequireRole(minRole)` wrapper. Roles: `super_admin > admin > project_lead > employee > intern > client`. The sidebar renders nav items filtered by the user's role.

---

## 2. Folder Structure

```
src/
├── main.tsx                  # QueryClientProvider, RouterProvider
├── App.tsx                   # Router config
├── api/
│   ├── client.ts             # Axios instance + token refresh interceptor
│   ├── auth.ts               # login/logout/me
│   └── endpoints.ts          # typed endpoint helpers per module
├── features/                 # ONE folder per module
│   ├── attendance/
│   │   ├── AttendanceToday.tsx
│   │   ├── AttendanceCalendar.tsx
│   │   ├── CheckInCard.tsx        # employee check-in/out
│   │   ├── BulkAttendance.tsx
│   │   ├── attendance.api.ts      # API calls (TanStack Query)
│   │   ├── useAttendance.ts       # hooks: useTodayAttendance, useMonthly
│   │   └── types.ts               # Zod schemas / TS types
│   ├── leaves/  projects/  clients/  documents/
│   ├── finance/  tasks/  timesheets/  vendors/
│   ├── reports/  notices/  meetings/  settings/
│   ├── employees/  dashboard/  site-visits/
│   └── auth/
├── components/               # shared UI
│   ├── layout/
│   │   ├── AppLayout.tsx     # Sidebar + Topbar + Outlet
│   │   ├── Sidebar.tsx
│   │   └── Header.tsx
│   ├── ui/                   # shadcn/ui primitives: button, card, dialog...
│   ├── DataTable.tsx         # TanStack Table wrapper (sort/filter/page/export)
│   ├── Modal.tsx
│   ├── StatCard.tsx
│   ├── charts/               # Recharts wrappers: LineChart, DonutChart, BarChart
│   ├── CalendarGrid.tsx      # reusable month calendar (attendance)
│   ├── KanbanBoard.tsx       # dnd-kit board
│   ├── StatusBadge.tsx
│   ├── EmptyState.tsx
│   └── Avatar.tsx
├── hooks/                    # cross-cutting: useAuth, useDebounce, useLocalStorage
├── store/                    # Zustand
│   ├── authStore.ts          # user, tokens, role
│   └── uiStore.ts            # sidebar collapsed, theme, toasts
├── lib/
│   ├── formatters.ts         # INR currency, dates, hours
│   ├── constants.ts          # role names, status colors, module list
│   └── types.ts              # shared types
└── styles/
    ├── index.css             # tailwind directives
    └── theme.ts              # design tokens (see palette below)
```

---

## 3. State Management Strategy

| Kind of state | Tool | Example |
|---------------|------|---------|
| Server data | TanStack Query | today's attendance, project list |
| Mutations | TanStack Query mutations | check-in, create invoice |
| Auth/session | Zustand | user object, role, token |
| UI ephemeral | local state / Zustand uiStore | sidebar collapsed, open modal |

Rule: **server state never lives in client stores.** Every fetch is a `useQuery` keyed by module + params; every write is a `useMutation` that invalidates the relevant keys.

```ts
// Example — attendance module hook
export function useTodayAttendance() {
  return useQuery({ queryKey: ['attendance', 'today'], queryFn: fetchToday });
}
export function useCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: checkIn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
```

---

## 4. Design System

Taken directly from the blueprint's UI guidelines (`Project overview.txt` → "UI/UX Design Guidelines"):

```ts
// tailwind.config.js theme extensions
colors: {
  primary:   '#2C3E50',   // dark blue-gray — architecture feel
  secondary: '#E67E22',   // warm orange — CTAs
  success:   '#27AE60',   // present / approved
  warning:   '#F39C12',   // late / pending / in-progress
  danger:    '#E74C3C',   // absent / overdue
  info:      '#3498DB',   // links / info
  background:'#F8F9FA',
  card:      '#FFFFFF',
  text:      { DEFAULT:'#2C3E50', secondary:'#7F8C8D' },
}
```

- Fonts: **Inter** (headings + body), **JetBrains Mono** for codes/IDs (employee id, invoice numbers)
- Spacing: 8px grid · Cards with subtle elevation · Rounded corners
- Icons: `lucide-react` · Charts: `recharts` · Tables: `tanstack/table`

---

## 5. Shared Components Checklist

| Component | Used for |
|-----------|----------|
| `DataTable` | Every list page (employees, clients, invoices, vendors) |
| `KanbanBoard` | Project board + task board |
| `CalendarGrid` | Monthly attendance view |
| `StatCard` | All dashboard + module KPI cards |
| `StatusBadge` | attendance/leave/invoice status chips |
| `EmptyState` | "No records" screens with illustration + CTA |
| `ChartCard` | Dashboards and reports |

---

## 6. Key Interactions

- **Check-in**: `CheckInCard` polls `GET /attendance/today` (for the current user) on mount + refetch on window focus; shows live running-hours timer computed from `check_in_time`.
- **Kanban drag**: drag a task card → `useMutation` PATCH task status → optimistic update → invalidate board query.
- **Document upload**: `POST /documents` multipart; progress bar via Axios `onUploadProgress`; after success invalidate folder tree.
- **Invoice builder**: line-item table with live subtotal/GST/total (recomputed client-side, re-validated server-side).

---

## 7. Vite Config (essentials)

```ts
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': { target: 'http://backend:8000', changeOrigin: true },
    },
  },
});
```

In Docker dev, the proxy target is the `backend` service name; locally it would be `http://localhost:8000`. Use an env var so both work.

---

## 8. Accessibility & Responsiveness

- Desktop-first (studio staff use desktops), but all key flows (check-in, leave apply, task update) must work on mobile — the PWA upgrade (Sprint 6) relies on this.
- Semantic HTML + Radix primitives for dialogs/popovers (focus trap, escape key).
- Color-blind-safe status differentiation (icon + text label, never color alone).
