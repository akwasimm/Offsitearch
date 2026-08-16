# OFFSITE Studio ERP — Leaves User Guide

**File:** `usage/leaves.md`\
**Routes:** `/leaves/my` · `/leaves/apply` · `/leaves/approvals`\
**Sidebar:** People → Leaves\
**Access:** My/Apply = everyone; Approvals = `project_lead` and above

---

## 1. What this page is for

Leaves handles the complete leave lifecycle: employees see their balances and
history, apply for leave, cancel pending future requests, and leads approve or
reject with a reason.

---

## 2. Routes & access

| Route             | Access              | What it is                    |
|-------------------|---------------------|-------------------------------|
| `/leaves/my`      | everyone            | Balances + my history         |
| `/leaves/apply`   | everyone            | Apply for leave               |
| `/leaves/approvals` | `project_lead` +  | Approve / reject requests     |

`/leaves` redirects to `/leaves/my`.

---

## 3. What it provides

### My Leaves (`/leaves/my`)
- **Balance hierarchy** — four primary leave types as prominent cards (e.g. Annual, Sick, Casual, and a fourth), plus an expandable "Other leave types" section for the rest.
- **Human-readable balance** — `3 of 10 days` with remaining-day emphasis; empty state ("No days remaining") shown honestly.
- **Date formatting** — dates like `14 Aug 2026`, with day counts (`1 day` / `0.5 day`) for full/half days.
- **History table** — status badges (Pending / Approved / Rejected / Cancelled), reason shown under rejected requests.
- **Cancel action** — only for **Pending future** requests; Cancel is hidden once a request is approved, rejected, or started.
- **Success notice** — a green banner confirms a successful apply and invites you to review balances.

### Apply (`/leaves/apply`)
- Leave type select with **balance hint** (`You have 5 days remaining`).
- From / To dates with start-half and end-half (Full / First Half / Second Half) radios.
- Reason field; submit creates the request.

### Approvals (`/leaves/approvals`, lead+)
- Pending queue of requests with requester, type, dates, reason.
- Team availability context.
- **Approve** (one click) and **Reject with a required reason**.

---

## 4. How to use it

1. **Check balances** — open My Leaves; primary cards give today's numbers; expand "Other leave types" for the rest.
2. **Apply** — go to Apply, pick type, choose From/To, set half-days, write a reason, submit. Return to My Leaves for confirmation and to Cancel if plans change (while still pending & in the future).
3. **Approve/Reject (lead)** — open Approvals, review the request, click Approve, or Reject and type why (required). The queue updates immediately.
4. **Track history** — use the history table; rejected rows show the rejection reason inline.

---

## 5. What it can do

- Show live, role-accurate leave balances for the signed-in user.
- Create full-day and half-day (first/second half) requests with a required reason.
- Cancel a pending future request cleanly (status moves to Cancelled).
- Approve/reject with a mandatory rejection reason from leads.
- Distinguish statuses visually and keep dates/absence counts human-readable.
- Deduct correctly for half-day requests in the day-count column.

---

## 6. What it cannot do

- **No withdrawal of approved or rejected requests** — Cancel is deliberately restricted to pending-future.
- **No dedicated leave detail view** — the history shows submission date, review date, and rejection reason, but not the approver's *name* (the backend only returns `approved_by` as an id, so the name can't be resolved frontend-only).
- **No admin balance editing** — admins cannot grant/adjust annual leave in the UI.
- **No date-range filtering** in the history table for large histories.
- **No leave carry-over explanation** — balances are shown as numbers only.

---

## 7. What it should have been doing (gaps)

Referenced against `pages/leave.md`:

- **Leave detail view** (§20–21) — reviewer name, reviewed date, and the review context should be visible; currently only a status badge exists. **Partially closed:** the history now shows submission + review dates and the rejection reason; the approver's *name* is still missing (backend-only gap).
- **Admin balance management** (§36) — a UI for leads/admins to adjust annual/sick leave balances is specified but absent.
- **Apply again after rejection** (§23) — after a rejection the UI should make re-applying easy; today the user must start a fresh request manually. **Done:** rejected rows now offer an "Apply again" action pre-filled from the request.
- **Empty/“all good” states** — an approvals queue with no pending items should show a reassuring empty message; today it may render as an empty list.
- **Balance breakdown clarity** — showing how many days remain *and* the allocation period would prevent confusion.

---

## 8. Ground rules

- **Backend is the source of truth** for balances, status, and allowed cancel eligibility.
- **Rejection requires a reason** — enforced in the UI.
- **Cancel only when pending & future** — never allow canceling approved, rejected, or in-progress leave.
- **Real data only** — no fabricated balance numbers.
- **Semantic clarity** — statuses must never be ambiguous (badge + color).

---

## 9. Backend capabilities not used in the UI

- **`attachment` on applications** — `LeaveApplyRequest` accepts an `attachment` (e.g. medical certificate), but the Apply form has no file field.
- **Full review metadata already returned** — every `LeaveOut` carries `approved_by`, `approved_at`, `rejection_reason`, `created_at`. The history table shows a reason under rejected rows but not *who approved / when*. The "leave detail view" gap in §7 is mostly data that's already available.
- **`GET /employees/{id}/leaves`** — per-employee leave history (lead+); the frontend helper `getEmployeeLeaves()` exists but nothing calls it.
- **`/leaves/team-availability`** — already used by Approvals to power the "who's around" badges.
- **Note:** admin *balance editing* has **no backend endpoint** — that gap needs backend work, not just UI.

## 10. How to get more out of it

**Direct (frontend-only):**
- Show `approved_by` + `approved_at` and `created_at` in My Leaves history — closes most of the leave-detail gap with data already in hand. **Done:** the history has a "Submitted" column and a "Reviewed" line on approved/rejected rows.
- After a rejection, offer "Apply again" pre-filled from the rejected request (type, dates, reason are all returned). **Done:** rejected rows show an "Apply again" button that pre-fills the Apply form.

**Backend (next round):**
- Add an approver *name* to `LeaveOut` (e.g. `approver_name` filled from the `Leave.approver` relationship) so the history can say who reviewed — today only the reviewer id is returned.
- The `attachment` field on `LeaveApplyRequest` is a plain `str` that is never returned by `LeaveOut` and has no file storage behind it — a real medical-certificate upload needs backend work, not just a UI field.

**Indirect:**
- Use `getEmployeeLeaves()` on the Employees profile so a lead sees a person's leave history next to their attendance.
- `team-availability` over a date range can power a "Who's out" strip on the Dashboard (already done on the Dashboard).
