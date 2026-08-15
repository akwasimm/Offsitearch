# OFFSITE Studio ERP — Tasks User Guide

**File:** `usage/tasks.md`\
**Routes:** `/tasks`\
**Sidebar:** Operations → Tasks\
**Access:** All employees; create/edit/delete/manage = `project_lead` and above

---

## 1. What this page is for

Tasks is the studio's execution surface: a kanban board where work items live,
move, and get done. It answers "what is on each person's plate and where is it
stuck".

---

## 2. Routes & access

| Route   | Access   | What it is                    |
|---------|----------|-------------------------------|
| `/tasks`| all      | Kanban board of all tasks     |

Manage actions (`canManage` = `project_lead` +): create, advance, delete.

---

## 3. What it provides

- **Project filter** — narrow the board to a single project's tasks.
- **Four columns** — To Do / In Progress / Review / Done, each with a live count, using dot indicators.
- **Task cards** — title, priority badge (High/Medium/Low), project name, due date, estimated hours, checklist progress, and the assignee's avatar.
- **New Task modal (lead+)** — title, project, assignee, priority, due date, estimated hours.
- **Task detail modal** — the card's details with **Advance to next status**, a **checklist** (add + toggle items), and **Delete** (lead+).
- Per-user awareness of who can manage which tasks.

---

## 4. How to use it

1. **Pick a scope** — choose a project from the filter to see only its tasks.
2. **Read the board** — columns show what's waiting (To Do), being worked (In Progress), in review, and finished (Done).
3. **Create a task (lead+)** — click **New Task**, set title/project/assignee/priority/due/estimate, save; the card lands in To Do.
4. **Advance work** — open a task and click **Advance to next status**; it moves one column (To Do → In Progress → Review → Done).
5. **Manage checklist** — inside the task, add items and tick them off to track sub-work.
6. **Clean up (lead+)** — delete a task when it is obsolete.

---

## 5. What it can do

- Show the full task flow across four status columns with counts.
- Filter by project.
- Create tasks with assignment, priority, due date, and estimate.
- Advance a task through statuses with one click.
- Track sub-work via checklists.
- Delete obsolete tasks (lead+).
- Resolve who can manage based on role.

---

## 6. What it cannot do

- **No drag-and-drop** — cards advance by click, never by dragging.
- **No `blocked` column** — the backend has a `blocked` task status, but the board only surfaces the four main statuses.
- **No editing after creation** — title, project, assignee, priority, due date, and estimate cannot be changed; only status and checklist are mutable.
- **No description field in the create modal** — only title and the dropdowns are captured.
- **No tag editing** — tags exist on tasks in the data model but are not editable in the UI.
- **No pagination / "load all"** — the board pulls a large batch and renders all of it.
- **No filters beyond project** — no assignee, priority, or due-date filters.

---

## 7. What it should have been doing (gaps)

- **Drag-and-drop** — the kanban should allow moving cards between columns; today only click-to-advance exists.
- **`blocked` visibility** — with a backend `blocked` status, the board should surface stuck tasks so they are not silently invisible.
- **Full task editing** — updating title/assignee/dates/priority after creation is a basic expectation; today only status + checklist are mutable.
- **Description** — the create modal omits the description field entirely.
- **Timesheet linkage** — hours should be loggable against a task (`task_id` exists in the timesheet model); no such link is exposed here.
- **Board health** — overdue and high-priority tasks should be visually flagged on the cards.

---

## 8. Ground rules

- **Backend is the source of truth** for tasks, statuses, and assignees.
- **Statuses are constrained** — the UI only moves a task forward through the four displayed statuses.
- **Manage-gated mutations** — create/advance/delete are role-gated; an employee without manage rights is read-only.
- **Real data only** — no placeholder tasks; loading/empty/error states are explicit.

---

## 9. Backend capabilities not used in the UI

- **`PATCH /tasks/{task_id}`** — full edit: title, description, project, `phase_id`, assignee, priority, status, start/due dates, estimated + **actual hours**, tags. The board only uses it to change `status`.
- **`TaskCreate` fields the modal omits** — `description`, `phase_id`, `start_date`, `tags`, and `priority: urgent` are all supported, but New Task collects only title/project/assignee/priority/due/estimate.
- **`GET /tasks`** — full list with `search`, `assignee`, `status`, `project_id`, pagination; only the Dashboard uses it (assignee filter). There is no tasks list/table page.
- **`actual_hours`** — tracked by the backend and present in the frontend type, but never shown or entered.
- **`parent_task_id`** — sub-task support exists in the data model; no UI for it.
- **`GET /tasks/{task_id}`** — used for the detail modal; no issue.

## 10. How to get more out of it

**Direct (frontend-only):**
- Extend New Task with description, tags, start date, and phase link (all backend-ready).
- Add an Edit mode to the task detail modal (title, assignee, due, priority, description, tags) via the existing `updateTask()`.
- Log `actual_hours` when a task reaches Done — closes the estimate-vs-actual loop.
- Surface `urgent` tasks with the red dot already supported by `TASK_PRIORITY_META`.

**Indirect (cross-module):**
- Link tasks ↔ timesheets — `TimesheetEntryIn.task_id` and `task_title` are returned, so approved hours could auto-fill `actual_hours`.
- Use `GET /tasks` (assignee + status) for a Dashboard "My work / overdue" list.
