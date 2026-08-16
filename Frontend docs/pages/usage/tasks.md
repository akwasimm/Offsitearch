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
- **Task cards** — title, priority badge (Low/Medium/High/Urgent), project name, due date (red + "overdue" when late), estimated hours, checklist progress, and the assignee's avatar; **urgent** tasks get a red dot and red left accent.
- **New Task modal (lead+)** — title, description, project, **phase** (populated from the selected project), assignee, priority (incl. Urgent), start/due dates, estimated hours, and comma-separated tags.
- **Task detail modal** — the card's details with **Advance to next status**, a **checklist** (add + toggle items), **Edit** (full detail edit: title, description, assignee, priority, dates, est./actual hours, tags), and **Delete** (lead+).
- Per-user awareness of who can manage which tasks.

---

## 4. How to use it

1. **Pick a scope** — choose a project from the filter to see only its tasks.
2. **Read the board** — columns show what's waiting (To Do), being worked (In Progress), in review, and finished (Done); overdue due dates show red.
3. **Create a task (lead+)** — click **New Task**, set title/project/phase/assignee/priority/due/estimate/description/tags, save; the card lands in To Do.
4. **Advance work** — open a task and click **Advance to next status**; it moves one column (To Do → In Progress → Review → Done).
5. **Edit details** — open a task, click **Edit** to change title, description, assignee, priority, dates, hours, or tags; log **actual hours** there to close the estimate loop.
6. **Manage checklist** — inside the task, add items and tick them off to track sub-work.
7. **Clean up (lead+)** — delete a task when it is obsolete.

---

## 5. What it can do

- Show the full task flow across four status columns with counts.
- Filter by project.
- Create tasks with assignment, priority (incl. urgent), phase, description, dates, estimate, and tags.
- Advance a task through statuses with one click.
- Edit task details after creation, including **actual hours**.
- Track sub-work via checklists.
- Visually flag urgent and overdue tasks on the board.
- Delete obsolete tasks (lead+).
- Resolve who can manage based on role.

---

## 6. What it cannot do

- **No drag-and-drop** — cards advance by click, never by dragging.
- **No `blocked` column** — the backend has a `blocked` task status, but the board only surfaces the four main statuses.
- **No tag editing** — tags are editable via the task Edit modal (add/remove), but there is no tag-based filter on the board.
- **No pagination / "load all"** — the board pulls a large batch and renders all of it.
- **No filters beyond project** — no assignee, priority, or due-date filters.
- **No project/phase change in the Edit modal** — only the detail-level fields are editable after creation.

---

## 7. What it should have been doing (gaps)

- **Drag-and-drop** — the kanban should allow moving cards between columns; today only click-to-advance exists.
- **`blocked` visibility** — with a backend `blocked` status, the board should surface stuck tasks so they are not silently invisible.
- **Timesheet linkage** — hours should be loggable against a task (`task_id` exists in the timesheet model); no such link is exposed here.
- **Board filters** — assignee/priority/due-date filters on the board would help "who is working on what".

---

## 8. Ground rules

- **Backend is the source of truth** for tasks, statuses, and assignees.
- **Statuses are constrained** — the UI only moves a task forward through the four displayed statuses.
- **Manage-gated mutations** — create/advance/delete are role-gated; an employee without manage rights is read-only.
- **Real data only** — no placeholder tasks; loading/empty/error states are explicit.

---

## 9. Backend capabilities not used in the UI

- **`GET /tasks`** — full list with `search`, `assignee`, `status`, `project_id`, pagination; only the Dashboard uses it (assignee filter). There is no tasks list/table page.
- **`parent_task_id`** — sub-task support exists in the data model; no UI for it.
- **`TaskUpdate.project_id` / `phase_id`** — accepted by `PATCH /tasks/{id}` but not offered in the task Edit modal.
- **`priority: urgent`** — now used by the board (red dot/accent) and the priority pickers.

## 10. How to get more out of it

**Direct (frontend-only):**
- Extend New Task with description, tags, start date, and phase link — **done**.
- Add an Edit mode to the task detail modal (title, assignee, due, priority, description, tags) — **done**; also covers **actual hours** (the est-vs-actual loop).
- Surface `urgent` tasks with the red dot — **done** (red dot + red left accent + overdue flags).

**Indirect (cross-module):**
- Link tasks ↔ timesheets — `TimesheetEntryIn.task_id` and `task_title` are returned, so approved hours could auto-fill `actual_hours`.
- Use `GET /tasks` (assignee + status) for a Dashboard "My work / overdue" list.
