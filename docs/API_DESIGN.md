# 🔌 API Design

Base URL: `/api/v1` · JSON · OpenAPI auto-generated at `http://localhost:8000/docs`

**Conventions**
- List responses: `{ "items": [...], "total": int, "page": int, "page_size": int }`
- Errors: `{ "detail": "message" }` (FastAPI default); validation errors use `422` shape
- Auth: `Authorization: Bearer <access_token>` on all endpoints except auth + health
- Status codes: `200` OK · `201` Created · `204` No Content · `400` Bad request · `401` Unauthorized · `403` Forbidden · `404` Not found · `409` Conflict · `422` Validation

---

## 1. Auth

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| POST | `/auth/login` | public | Returns `{access_token, refresh_token, user}` |
| POST | `/auth/refresh` | public | Rotate access token via refresh token |
| POST | `/auth/logout` | auth | Revoke refresh token |
| POST | `/auth/forgot-password` | public | Sends reset link (email) |
| POST | `/auth/reset-password` | public | Sets new password with token |
| POST | `/auth/change-password` | auth | Change own password |
| GET  | `/auth/me` | auth | Current user + permissions |

---

## 2. Dashboard

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/dashboard/summary` | all | KPI cards: employees, present today, active projects, revenue this month |
| GET | `/dashboard/attendance-trend?days=30` | all | Series for line chart |
| GET | `/dashboard/project-status` | all | Distribution for donut chart |
| GET | `/dashboard/upcoming-deadlines` | all | Tasks/projects due soon |
| GET | `/dashboard/activities` | all | Recent activity feed |
| GET | `/dashboard/revenue-expenses?months=6` | admin+ | Bar chart data |

---

## 3. Attendance

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| POST | `/attendance/check-in` | employee+ | Check in (validates unique day) |
| POST | `/attendance/check-out` | employee+ | Check out, computes hours + status |
| GET | `/attendance/me?month=&year=` | employee+ | Own monthly calendar data |
| GET | `/attendance/today` | admin+ | Today's attendance list (filter dept/status) |
| GET | `/attendance/date/{date}` | admin+ | Attendance for a given date |
| POST | `/attendance/bulk` | admin+ | Bulk mark attendance |
| PATCH | `/attendance/{id}` | admin+ | Correct a record (audit-logged) |
| GET | `/attendance/employee/{user_id}?month=&year=` | admin/lead | Per-employee monthly summary |
| GET | `/attendance/report?from=&to=&department=` | admin+ | CSV/JSON export |

---

## 4. Leave

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/leaves/balance` | employee+ | Own balances by type/year |
| GET | `/leaves/mine` | employee+ | Own leave history |
| POST | `/leaves` | employee+ | Apply for leave (validates balance) |
| PATCH | `/leaves/{id}` | employee+ | Cancel pending leave |
| GET | `/leaves/pending` | admin/lead | Pending approvals queue |
| POST | `/leaves/{id}/approve` | admin/lead | Approve (checks team availability) |
| POST | `/leaves/{id}/reject` | admin/lead | Reject with reason |
| GET | `/leaves/team-availability?from=&to=` | admin/lead | Who is available on dates |

---

## 5. Employees / HR

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/employees` | admin+ | Directory (search, filter dept/role/status, paginated) |
| POST | `/employees` | admin+ | Create employee (+ user account) |
| GET | `/employees/{id}` | admin / self | Profile |
| PATCH | `/employees/{id}` | admin / self(limited) | Update |
| DELETE | `/employees/{id}` | super_admin | Soft-delete |
| POST | `/employees/{id}/documents` | admin | Upload document |
| GET | `/employees/org-chart` | admin+ | Org tree |
| GET | `/employees/{id}/attendance-summary?month=` | admin | Attendance stats for payroll |
| GET | `/departments` | all | Department list |
| POST/PATCH/DELETE | `/departments` | super_admin | Manage departments |

---

## 6. Projects

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/projects` | all | List (filter type/status/client, sort) |
| POST | `/projects` | admin+ | Create (+ auto-create phases from template) |
| GET | `/projects/{id}` | team/admin | Detail with phases, tasks, team, metrics |
| PATCH | `/projects/{id}` | admin/lead | Update |
| DELETE | `/projects/{id}` | super_admin | Soft-delete |
| POST | `/projects/{id}/team` | admin/lead | Add team member |
| DELETE | `/projects/{id}/team/{user_id}` | admin/lead | Remove team member |
| GET | `/projects/{id}/board` | team | Kanban data (phases + progress) |
| GET | `/projects/{id}/timeline` | team | Gantt data (phases/tasks + dates) |
| POST | `/projects/{id}/phases` | admin/lead | Add phase |
| PATCH | `/projects/{id}/phases/{phase_id}` | admin/lead | Update phase status/progress |
| GET | `/projects/templates` | all | Phase templates per project type |

---

## 7. Clients (CRM)

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/clients` | all | List (search, type filter) |
| POST | `/clients` | all | Add client |
| GET | `/clients/{id}` | all | Profile (projects, comms, financial summary) |
| PATCH | `/clients/{id}` | admin+ | Update |
| DELETE | `/clients/{id}` | super_admin | Soft-delete |
| GET | `/clients/{id}/communications` | team | Communication log |
| POST | `/clients/{id}/communications` | team | Log communication |

---

## 8. Documents (DMS)

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/documents/tree` | team | Folder tree for a project / company |
| POST | `/documents/folders` | team | Create folder |
| POST | `/documents` | team | Upload file (multipart) → creates v1 |
| POST | `/documents/{id}/versions` | team | Upload new version (auto-increment) |
| GET | `/documents/{id}` | team | Metadata + versions |
| GET | `/documents/{id}/download` | team | Download current version |
| PATCH | `/documents/{id}` | team | Edit metadata, tags, access_level |
| DELETE | `/documents/{id}` | admin+ | Delete |
| POST | `/documents/{id}/share` | admin/lead | Generate share link (expiring, client-accessible) |
| GET | `/documents/search?q=` | team | Full-text/tag search |

---

## 9. Finance

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/finance/overview?period=` | admin+ | Revenue, expenses, profit, outstanding |
| GET | `/invoices` | admin+ | List (filter status/client) |
| POST | `/invoices` | admin+ | Create with line items |
| GET | `/invoices/{id}` | admin+ | Detail + items |
| PATCH | `/invoices/{id}` | admin+ | Update draft |
| POST | `/invoices/{id}/send` | admin+ | Mark sent (email optional) |
| POST | `/invoices/{id}/payment` | admin+ | Record payment → status paid/partial |
| GET | `/invoices/{id}/pdf` | admin+ | Download PDF |
| GET | `/expenses` | admin+ | List (filter category/project) |
| POST | `/expenses` | admin+ | Add expense (+ receipt upload) |
| PATCH | `/expenses/{id}/approve` | admin+ | Approve/reject |
| GET | `/payroll?month=&year=` | admin+ | Payroll run + entries |
| POST | `/payroll/process` | admin+ | Generate payroll from attendance + salary data |

---

## 10. Tasks & Timesheets

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/tasks?project_id=&assignee=&status=` | team | List |
| POST | `/tasks` | admin/lead | Create task |
| GET | `/tasks/{id}` | team | Detail |
| PATCH | `/tasks/{id}` | assignee/admin/lead | Update status/progress |
| DELETE | `/tasks/{id}` | admin/lead | Delete |
| POST | `/tasks/{id}/checklist` | team | Add checklist item |
| GET | `/tasks/board?project_id=` | team | Kanban columns data |
| GET | `/timesheets/mine?week_start=` | employee+ | Own weekly timesheet |
| POST | `/timesheets/mine` | employee+ | Save/submit weekly timesheet |
| PATCH | `/timesheets/mine/{entry_id}` | employee+ | Edit entry (draft only) |
| GET | `/timesheets/pending` | admin/lead | Approval queue |
| POST | `/timesheets/{id}/approve` | admin/lead | Approve |
| POST | `/timesheets/{id}/reject` | admin/lead | Reject |

---

## 11. Vendors

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/vendors` | admin+ | List (filter category/rating) |
| POST | `/vendors` | admin+ | Add vendor |
| GET | `/vendors/{id}` | admin+ | Profile |
| PATCH | `/vendors/{id}` | admin+ | Update |
| DELETE | `/vendors/{id}` | super_admin | Soft-delete |

---

## 12. Site Visits

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/site-visits?project_id=` | team | List |
| POST | `/site-visits` | team | Log visit (+ photos) |
| GET | `/site-visits/{id}` | team | Detail |
| PATCH | `/site-visits/{id}` | team | Update |
| GET | `/site-visits/{id}/pdf` | team | Generate report PDF |

---

## 13. Reports

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/reports/attendance?from=&to=&department=&format=` | admin+ | Attendance report (json/csv/xlsx/pdf) |
| GET | `/reports/projects?status=` | admin+ | Project status report |
| GET | `/reports/project-profitability` | admin+ | Per-project revenue vs cost |
| GET | `/reports/finance/pnl?from=&to=` | admin+ | P&L statement |
| GET | `/reports/finance/aging` | admin+ | Outstanding invoice aging |
| GET | `/reports/hr/headcount` | admin+ | Department headcount |
| GET | `/reports/hr/utilization?from=&to=` | admin+ | Employee utilization % |
| GET | `/reports/leaves?from=&to=` | admin+ | Leave summary |

---

## 14. Notices, Meetings & Settings

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/notices` | all | Notice board (pinned first) |
| POST | `/notices` | admin+ | Post notice/announcement |
| PATCH/DELETE | `/notices/{id}` | admin+ | Update/remove |
| GET | `/meetings` | team | List meetings |
| POST | `/meetings` | team | Schedule meeting |
| GET | `/notifications` | all | Own notifications |
| PATCH | `/notifications/{id}/read` | all | Mark read |
| GET | `/settings/{group}` | admin+ | Settings by group |
| PUT | `/settings/{group}` | admin+ | Update settings group |
| GET | `/users` | super_admin | User accounts |
| POST | `/users` | super_admin | Create user + role |
| PATCH | `/users/{id}/role` | super_admin | Change role |
| POST | `/users/{id}/deactivate` | super_admin | Deactivate |
| GET | `/system/health` | public | Liveness + DB check |

---

## 15. Example Payloads

### Check-in

```json
POST /api/v1/attendance/check-in
{
  "date": "2026-08-14",
  "method": "web",
  "location": "Studio Office (192.168.1.10)",
  "note": "On time"
}
```
→ `201`
```json
{
  "id": 482,
  "user_id": 12,
  "date": "2026-08-14",
  "check_in_time": "2026-08-14T09:02:00Z",
  "status": "late",
  "late_minutes": 2
}
```

### Apply for leave

```json
POST /api/v1/leaves
{
  "leave_type": "casual",
  "from_date": "2026-08-20",
  "to_date": "2026-08-22",
  "reason": "Family function",
  "notify_user_id": 5
}
```
→ `201` (with `status: "pending"`, `total_days: 3`). `409` if insufficient balance.

### Paginated list

```json
GET /api/v1/projects?status=design&page=1&page_size=10
{
  "items": [ { ... } ],
  "total": 7,
  "page": 1,
  "page_size": 10
}
```

---

## 16. Auth Flow Detail

1. `POST /auth/login` → `{ access_token, refresh_token, user }`
2. Store access in memory (Zustand), refresh in httpOnly cookie or localStorage (dev).
3. Axios interceptor adds `Authorization` header.
4. On `401` → `POST /auth/refresh` → retry original request once.
5. On refresh failure → redirect to `/login`.

> Production note: use httpOnly, `Secure`, `SameSite=Lax` cookies for the refresh token.
