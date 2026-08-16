# OFFSITE Studio ERP — Dashboard User Guide

**File:** `usage/dashboard.md`\
**Routes:** `/dashboard`\
**Sidebar:** Studio → Dashboard\
**Access:** All authenticated employees and above (role-gated sections inside)

---

## 1. What this page is for

The Dashboard is the first screen after login. Its job is to answer, within a
few seconds: *What is happening in the studio? What needs my attention today?
How are projects doing?*

It is a command center and summary surface, not the place to do detailed work.

---

## 2. Routes & access

| Route    | Access                     |
|----------|----------------------------|
| `/dashboard` | All signed-in users (`employee` and above) |

Sub-sections adapt by role:

- Every user: greeting, date, metric row (team/projects only where permitted), "My day" check-in/out card, tasks due.
- `project_lead` +: pending leave approvals, team tasks.
- `admin`: today's attendance, revenue/finance metrics.

---

## 3. What it provides

- Time-of-day greeting ("Good morning/afternoon/evening") plus the live date.
- **Metric row** — compact cards: Total Employees, Present Today, Active Projects, Revenue This Month (admin only; revenue uses the backend finance definition).
- **My day card** — today's check-in/out state for the signed-in user with an inline **Check In / Check Out** action and worked-hours display.
- **Needs Attention** — actionable links, role-gated: pending leave requests, employees not checked in (admin), tasks due today / overdue.
- **Project health** — up to 5 active projects sorted by lowest progress, with progress + status.
- **Today's attendance** (admin) — team presence snapshot.
- **Recent documents** — the most recent uploads, linking to the Documents page.
- Everything links into its owning module (Projects, Attendance, Leaves, Tasks, Documents, Finance).

---

## 4. How to use it

1. **Check in / out** — on the "My day" card click **Check In** when you arrive, **Check Out** when you leave. The card updates immediately from the confirmed server response.
2. **Scan the metric row** — click a metric to jump to its module (e.g. Revenue → Finance, Active Projects → Projects).
3. **Clear "Needs Attention"** — click any item to go directly to the pending list (e.g. a leave request opens the Approvals page).
4. **Review project health** — click a project row to open its detail page.
5. **Open recent documents** — click a file name to open Documents (or the document itself where supported).

---

## 5. What it can do

- Show real, live backend data for every section (no placeholder values).
- Perform quick attendance actions without leaving the page.
- Adapt visible sections to the signed-in user's role.
- Act as a navigation hub into every module.
- Update automatically (30s clock, short cache lifetimes on dashboard queries).

---

## 6. What it cannot do

- It cannot create, edit, or delete any business record (projects, tasks, leaves, etc.) — it only links to the module that does.
- It cannot show the full lists — it deliberately shows 5-row summaries.
- It cannot compute or redefine business metrics; it displays what the backend supplies (e.g. Revenue This Month follows the backend financial definition).
- Non-admins never see a misleading `₹0` revenue card; the card is hidden, not zeroed.
- No cross-user private data is exposed to normal employees.

---

## 7. What it should have been doing (gaps)

Referenced against `pages/dashboard.md` (the approved redesign specification):

- **Attendance distribution snapshot** — a "Present / On Leave / Late / Absent" breakdown for admins (spec §29–30) is only partially present; today's attendance shows presence but not a full category breakdown.
- **Richer activity feed** — the spec (§26–28) wants meaningful studio events (document uploaded, phase completed, task done); today the page only surfaces recent documents.
- **Project thumbnails** — the spec (§24) allows small 56–72px project visuals; none are shown (no photography per project anyway).
- **"All caught up" empty state** for Needs Attention (§21) — currently an empty list has no positive message.
- **Role-specific hierarchy** (§33–35) is only partially implemented via visibility toggles; a genuinely role-shaped layout (owner vs employee) is not done.

---

## 8. Ground rules

- **Real data only** — never render placeholder, test, or fabricated values; no invented trends.
- **No development information** — no sprint numbers, API status, or auth details (already removed).
- **Backend is the source of truth** — the dashboard never computes late status, revenue, or progress itself.
- **Permission-aware** — hide (never zero) sections the user cannot access.
- **Visual identity** — warm cream base, navy text, orange actions, restrained semantics; no photography, gradients, or decorative widgets.

---

## 9. Backend capabilities not used in the UI

- **`GET /dashboard/summary`** (`backend/app/api/routes/dashboard.py`) returns `total_employees`, `present_today`, `active_projects`, `revenue_this_month`, `pending_tasks`. The frontend calls it (`fetchDashboardSummary`) and uses `total_employees` + `present_today`; the other three fields are still hard-coded to `0` in the backend, so the Dashboard builds its metrics from separate module queries instead (active projects from `/projects`, revenue from `/finance/overview`).
- **`GET /finance/overview?period=month|quarter|year|all`** (admin) — real revenue/outstanding figures computed server-side for the Finance page; the Revenue This Month metric card already reads `received` from it. No gap.
- **`ProjectListItem.hours_logged`** — the projects list API already returns logged hours per project; the Dashboard's project-health rows now show it next to the studio fee (see §10).

## 10. How to get more out of it

**Direct (frontend-only):**
- Show hours-logged + studio fee on project-health rows to expose "high effort, low fee" projects. **Done.**
- Add a "Who's Out This Week" strip for leads using `/leaves/team-availability` (approved leaves only). **Done.**

**Backend (next round):**
- Finish `active_projects`/`revenue_this_month`/`pending_tasks` on `/dashboard/summary`, then point the metric row at it — one request instead of five (revenue can keep using `/finance/overview` as the source of truth).

**Indirect (already used):**
- Today's attendance distribution (`/attendance/today`) powers the Attendance Today snapshot for admins.
- `getTasks({ assignee, status })` powers the "Overdue" / "Due today" / "Done this week" chips on Needs Attention.
- Team availability (`/leaves/team-availability`) now powers the "Who's out this week" strip.
