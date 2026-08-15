# OFFSITE Studio ERP — Employees User Guide

**File:** `usage/employees.md`\
**Routes:** `/employees` · `/employees/:id` · `/employees/org-chart` · `/departments`\
**Sidebar:** People → Employees\
**Access:** All sub-pages are `admin` only (no employee self-service)

---

## 1. What this page is for

Employees is the HR directory for studio administrators: maintain the roster,
view each person's profile and salary, browse the org chart, and manage
departments. It is deliberately **admin-only** — employees do not manage
themselves here.

---

## 2. Routes & access

| Route                 | Access  | What it is                             |
|-----------------------|---------|----------------------------------------|
| `/employees`          | `admin` | Searchable roster with add/create      |
| `/employees/:id`      | `admin` | Single employee profile                |
| `/employees/org-chart`| `admin` | Studio hierarchy                        |
| `/departments`        | `admin` | Department cards + create/edit         |

---

## 3. What it provides

### Directory (`/employees`)
- **Search** by name/email and a **department filter** with a count chip.
- **Roster cards/rows** — initials avatar with role-based tint, name, role chip, department, status (Active / Inactive badge).
- **Pagination** for large rosters.
- **Add Employee modal** — name, email, phone, role, department, joining date, employment type, salary basics.

### Profile (`/employees/:id`)
- **Header** — avatar, name, role, department, employee status.
- **Section tabs — Overview / Salary / Documents.**
- **Overview** — professional & personal info cards (phone, email, location, join date, employment type).
- **This-month attendance summary card** — quick read of the person's month.
- **Salary** — current package summary + salary form (update), with history where applicable.
- **Documents** — upload and table of the person's files (offer letter, ID, etc.).

### Org Chart (`/employees/org-chart`)
- Hierarchical nodes with initials avatars, name, and role chips; connectors between levels.

### Departments (`/departments`)
- **Cards** — icon tile, department name, member-count badge, department head with role dot.
- **New / Edit Department modal** — name, head, description.

---

## 4. How to use it

1. **Find someone** — use search or the department filter; open a card to see the profile.
2. **Add a hire** — click **Add Employee**, complete the modal, save; the person appears immediately with Active status.
3. **Update salary** — on the profile, open the Salary tab, adjust the current package, save; a summary reflects the change.
4. **Upload HR documents** — in the Documents tab, choose the file and upload; it is listed under the person.
5. **Explore structure** — open Org Chart for the hierarchy, or Departments to see groups and heads.
6. **Restructure** — create/edit a department (name, head) from the Departments page.

---

## 5. What it can do

- Create and view employee records with roles, departments, and status.
- Edit core profile fields and record salary changes.
- Upload and list per-employee documents.
- Show a per-employee attendance summary for the current month.
- Render the studio org chart and manage departments with heads.

---

## 6. What it cannot do

- **No employee self-service** — a regular employee cannot view or edit their own profile from this module (admin-only routes).
- **No bulk import/export** of the roster.
- **No attendance editing from the profile** — the attendance summary is read-only; edits happen via Attendance bulk entry.
- **No full salary-history table in the UI** — only the current package summary is shown.
- **No deactivation from the profile page** — roster removal/deactivation is not surfaced here.

---

## 7. What it should have been doing (gaps)

- **Attendance corrections per employee** — the spec's attendance correction flow belongs on the profile, so an admin can fix a single day; it is missing.
- **Leave balances per employee** — the profile should show the person's leave balance at a glance; it is not present.
- **Deactivate/restore flow** — the roster should allow deactivating a leaver with a confirmation; not currently exposed.
- **Salary history** — showing the record of past changes alongside the current package would aid payroll.
- **Document management depth** — no download/edit/delete controls are guaranteed for all roles; upload-only limits maintenance.

---

## 8. Ground rules

- **Admin-only surface** — never expose HR/salary data to non-admins through this module.
- **Real roster data** — no seeded or placeholder employees.
- **Department consistency** — a department head must be a valid studio employee.
- **Backend as source of truth** — attendance summaries and salary figures come from the API, never computed in the UI.

---

## 9. Backend capabilities not used in the UI

- **`GET /employees/{id}/leaves`** — per-employee leave history (lead+). The frontend helper `getEmployeeLeaves()` exists but no page calls it; the profile should show a person's leave record next to their attendance.
- **`PATCH /departments` / `DELETE /departments`** — update (including `is_active`) and soft-delete a department are implemented in the backend and the frontend API, but the Departments page only uses create + list.
- **`GET /departments` is open to every authenticated user** — the backend uses `get_current_user` (not admin-only), while the frontend treats Departments as admin-only. The route/sidebar gate can be relaxed if desired.
- **`EmployeeUpdate.skills`** — skills are stored and editable on the backend but never surfaced or searched in the directory.
- Salary, attendance-summary, documents, and org-chart endpoints — all already used.

## 10. How to get more out of it

**Direct (frontend-only):**
- Add per-employee leave history + "remaining days" to the profile via `getEmployeeLeaves()`.
- Add department edit/deactivate actions to the Departments page (endpoints ready).
- Expose `skills` on the profile and add a skill filter to the directory.

**Indirect:**
- `GET /employees/{id}/attendance-summary` + Payroll runs enable a "this month cost" card on the profile (payroll already computes from attendance/salary).
- Org-chart `reports_to_id` data can drive "who covers whom while on leave".
- `reporting_to` is editable but unused — wiring it makes the org chart and coverage logic real.
