# OFFSITE Studio ERP — Attendance User Guide

**File:** `usage/attendance.md`\
**Routes:** `/attendance/my` · `/attendance/today` · `/attendance/calendar` · `/attendance/bulk`\
**Sidebar:** People → Attendance\
**Access:** `/attendance/my` = everyone; Today, Calendar, Bulk = `admin` only

---

## 1. What this page is for

Attendance is one of the core reasons the studio uses OFFSITE. The module must
make daily check-in/check-out fast for employees while giving administrators a
studio-wide view and bulk entry for a date.

---

## 2. Routes & access

| Route                  | Access    | What it is                          |
|------------------------|-----------|-------------------------------------|
| `/attendance/my`       | everyone  | Personal today card, month record   |
| `/attendance/today`    | `admin`   | Studio-wide today status            |
| `/attendance/calendar` | `admin`   | Team month calendar                 |
| `/attendance/bulk`     | `admin`   | Record attendance for a date en masse |

`/attendance` redirects to `/attendance/my`.

---

## 3. What it provides

### My Attendance (`/attendance/my`)
- **Today card** — status (not checked in / working / day complete), check-in & check-out times, worked hours, and the primary **Check In / Check Out** action.
- **Month totals** — Present, Late, Half Day, WFH, On Leave, Absent with semantic icons.
- **Monthly calendar** — per-day status indicators; TODAY is highlighted with an orange marker; weekends subtle; holidays shown when the backend provides them.
- **History table** — day-by-day record with status badges and human-readable times.

### Today (`/attendance/today`, admin)
- Studio-wide snapshot: who is present / late / on leave / absent for today, with check-in times.

### Calendar (`/attendance/calendar`, admin)
- Month calendar across the team with the same status indicator system.

### Bulk (`/attendance/bulk`, admin)
- Pick a date and mark attendance for multiple employees at once (present/late/WFH/leave/etc.).

---

## 4. How to use it

1. **Daily check-in** — open My Attendance, click **Check In**. The card flips to "Working" with your check-in time; **Check Out** ends the day.
2. **Review your month** — read the month-total tiles, then click calendar days to inspect individual records.
3. **Admin: see the studio today** — open **Today** to see who is late or missing.
4. **Admin: backfill a date** — open **Bulk**, choose the date, set each employee's status, and save.
5. **Navigate history** — use the month arrows to move between months.

---

## 5. What it can do

- Record check-in / check-out quickly (no modal, one click).
- Show a truthful status state derived from the server (never "Day complete" right after check-in).
- Display month totals and a per-day calendar with consistent status colors.
- Let admins see the whole team for a day and bulk-record attendance.
- Distinguish Present / Late / Half Day / WFH / On Leave / Absent visually.
- Show holidays distinctly from absence when the backend provides them.

---

## 6. What it cannot do

- **No self-service corrections** — there is no employee "forgot to check out" request flow; admins can fix a record from the Today page (edit status / times / note), and bulk entry still works for whole teams.
- **No location/GPS/QR/geofence methods** — the UI does not capture method metadata.
- **No notes per day** — you cannot attach a reason/note to a single attendance record.
- **No WFH switching mid-day** — status is set by backend rules, not toggled by the employee.
- **No admin editing of a single employee's historical day** from their profile — only bulk entry writes attendance.

---

## 7. What it should have been doing (gaps)

Referenced against `pages/attendance.md`:

- **Correction workflow** (§34) — "Forgot to check out? Request correction" is specified but not implemented.
- **Admin quick lists** (§35) — a dedicated "Late / On Leave / Absent" employee list view is only partially covered by the Today tab.
- **Per-day detail view** (§27) — clicking a day should open times/status/notes; currently the calendar mainly shows status at a glance.
- **Bulk entry safety** (§37) — validate, prevent accidental overwrite, and report partial failures; today's flow is a single save with no such safeguards.
- **Timezone/work-calendar awareness** — the UI follows the browser clock; the studio's configured work calendar should drive weekend/holiday logic (backend-led).

---

## 8. Ground rules

- **Backend decides status** — the frontend never computes late, half-day, absence, WFH, or worked hours from display strings.
- **Truthful states** — check-out is `—` until it happens; "Day complete" only after real checkout.
- **Real data only** — no seeded-looking or fake records in production.
- **Permission-aware** — Today/Calendar/Bulk are admin-gated at the route level.
- **Design** — warm cream base, restrained semantic colors, no imagery.

---

## 9. Backend capabilities not used in the UI

- **`PATCH /attendance/{record_id}`** — admin correction of a single record (`status`, `check_in_time`, `check_out_time`, `notes`). The frontend API already has `updateAttendance()`, but **no page calls it**. This is exactly the "forgot to check out / wrong status" fix the spec wanted — **the backend is ready; only the UI is missing**.
- **`GET /attendance/employee/{user_id}`** — a lead can view *any* employee's month summary. The API helper `getEmployeeSummary()` is unused (the Employees profile uses the separate `/employees/{id}/attendance-summary` instead).
- **Check-in metadata** — `CheckInRequest` accepts `method`, `location`, `notes`; `AttendanceRecordOut` returns `check_in_method`, `check_in_location`, `notes`, `marked_by`. My Attendance sends only `method: 'web'` — no location or notes are captured.
- **Bulk entry detail** — `BulkEntryItem` accepts per-employee `check_in_time`, `check_out_time`, `notes`, not just a status; the bulk UI uses status only.
- **Report & holidays** — `/attendance/report` (JSON/CSV) and `/holidays` are already used by Today/Calendar pages.

## 10. How to get more out of it

**Direct (frontend-only):**
- Add an "Edit record" action (admin) on Today/Calendar rows wired to `PATCH /attendance/{id}` — closes the corrections gap with zero backend work. **Done (Today page):** the pencil button on each row opens a modal to edit status, check-in/check-out times, and a note.
- Send `location`/`notes` on check-in and surface `check_in_method`/`check_in_location` in the history table (proves WFH / field days). **Done:** My Attendance has an optional location + note with check-in, and both the Today table and the My-history day detail show method / location / note.

**Deferred (enhancement, not a gap):**
- Extend the Bulk page with per-employee times + notes (the API accepts `check_in_time`, `check_out_time`, `notes` per `BulkEntryItem`) — useful for backfilling a whole day, but adds two columns per row.

**Indirect:**
- `late_minutes` + `total_hours` (already returned) can feed an admin lateness report and payroll variable-pay logic.
- `marked_by` gives an audit trail of who corrected what (the backend stores it; the UI does not display it yet).
- `/attendance/employee/{user_id}` lets the Employees profile show a full monthly view, not just a summary.
