# OFFSITE Studio ERP — Timesheets User Guide

**File:** `usage/timesheets.md`\
**Routes:** `/timesheets`\
**Sidebar:** Operations → Timesheets\
**Access:** My Timesheet = everyone; Approvals = `project_lead` and above

---

## 1. What this page is for

Timesheets capture the studio's billable effort week by week: employees log
hours per day per project, submit the week, and leads approve or reject it.
The data feeds project progress and finance.

---

## 2. Routes & access

| Route      | Access  | What it is                        |
|------------|---------|-----------------------------------|
| `/timesheets` | all  | Weekly logging + approvals tabs   |

- **My Timesheet** — everyone.
- **Approvals** — `project_lead` and above (both routes on one page via tabs).

---

## 3. What it provides

### My Timesheet
- **Week navigation** — arrows to move week by week, with the current week labeled.
- **Grid** — days × projects; per-day hour entry (0.25-hour increments), live total row.
- **Save draft / Submit** — draft saves quietly; submit sends the week for approval.
- **Status awareness** — badge for Draft / Submitted / Approved / Rejected.
- **Rejected state** — a banner shows the rejection reason and the grid unlocks for editing (then re-submit).
- **Locked state** — submitted and approved weeks are read-only.
- **Totals** — weekly total displayed.

### Approvals (lead+)
- **Pending cards** — each submitted week with per-project chips and the entry list (date / project / hours / description).
- **Approve** — one click.
- **Reject with reason** — required; goes back to the employee as an unlocked, editable week.

---

## 4. How to use it

1. **Log hours** — open the current week, fill hours per day/project in the grid, and watch the total update. Increments are 15 minutes.
2. **Save or submit** — **Save draft** keeps it private; **Submit** sends it to leads. A submitted week is locked.
3. **Handle a rejection** — read the reason banner, adjust the hours, and **Submit** again.
4. **Approve (lead)** — open Approvals, open a pending card, review the entries (dates, projects, hours, description), then **Approve** or **Reject** with a reason.
5. **Navigate weeks** — use the arrows to check past weeks; past submitted weeks remain viewable.

---

## 5. What it can do

- Log weekly hours per day per project at 15-minute granularity.
- Draft, submit, and re-submit a week cleanly.
- Show truthful status (draft / submitted / approved / rejected) with a reason banner after rejection.
- Lock submitted/approved weeks against accidental edits.
- Let leads approve or reject with a mandatory reason.
- Display per-project breakdown in the approvals view.

---

## 6. What it cannot do

- **No per-entry notes in the editor** — the backend supports a `description`, and it is shown in approvals, but the logging grid does not capture it.
- **No task-level logging** — the model accepts a `task_id`, but the grid only offers day × project cells.
- **No month/summary history view** — you cannot see "hours per project this month" as a summary.
- **No export** — no CSV/PDF export of logged hours.
- **No reminders** — no nudges for unsent weeks.
- **No weekend/holiday awareness in the grid** — all days are shown as loggable cells.

---

## 7. What it should have been doing (gaps)

- **Entry descriptions** — since the model supports them (and approvals shows them), the logging grid should let employees annotate what they did.
- **Task linkage** — hours against specific tasks (`task_id`) would tie timesheets to the Tasks board.
- **Month/period summary** — a per-project monthly total would answer "how much did we spend on client X".
- **Export** — a printable/CSV summary for clients and payroll is expected of a timesheet module.
- **Submission polish** — a clear empty state when a week has no entries, and a confirmation that Submit really happened.

---

## 8. Ground rules

- **Backend is the source of truth** for status transitions; the UI must never unlock a submitted week.
- **Lock rules are strict** — submitted and approved weeks are read-only; only rejected weeks unlock.
- **Rejection requires a reason** — enforced.
- **Real hours only** — no zero-filled weeks pretending to be complete.
- **Lead-gated approvals** — an employee cannot approve their own or others' weeks.

---

## 9. Backend capabilities not used in the UI

- **`description` on entries** — `TimesheetEntryIn` accepts it and the approvals view already displays it (`entry.description`); the weekly grid now collects it via the **Entry details** editor, and `buildEntries()` sends it back.
- **`task_id` on entries** — the backend accepts it and returns `task_title` on every entry; the grid now offers a per-entry **task picker** (filtered to the project's tasks via `getTasks()`).
- **`GET /timesheets/{timesheet_id}`** — a single-timesheet view exists, but there is no frontend API function for it. Not wired (audit view of a specific week is a future addition).
- **Review metadata** — `submitted_at`, `approved_at` are shown on the My Timesheet banners (submitted/approved dates). `approved_by` is returned as an id only, so the approver *name* can't be resolved without an admin-only `/users` call — documented as a backend-round item.
- Pending list pagination is already used.

## 10. How to get more out of it

**Direct (frontend-only):**
- ~~Add a per-entry description field to the grid~~ — done (Entry details editor).
- ~~Allow picking a task per entry~~ — done (task picker filtered by project).
- ~~Show approved_at on approved weeks~~ — done (approval date on the banner).
- **Approver name on approved weeks** — `TimesheetOut.approved_by` is an id; returning the name (e.g. `approved_by_name`) on the backend would complete the audit trail.

**Indirect (cross-module):**
- Logged hours feed `ProjectListItem.hours_logged` — better logging directly improves project health and budget tracking.
- Task-linked hours enable auto `actual_hours` on the Tasks board.
- Payroll consumes salary + attendance; approved hours can feed variable-pay later without new tables.
