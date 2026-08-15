# OFFSITE Studio ERP — Projects User Guide

**File:** `usage/projects.md`\
**Routes:** `/projects` · `/projects/:id` · `/projects/board`\
**Sidebar:** Studio → Projects\
**Access:** Everyone can view; creating and managing = `project_lead` and above

---

## 1. What this page is for

Projects is the studio's core business module. It holds every client job as a
first-class record: creation, status tracking, phases, team, and timeline. The
board view makes phase progress tangible by advancing cards across a kanban.

---

## 2. Routes & access

| Route            | Access | What it is                        |
|------------------|--------|-----------------------------------|
| `/projects`      | all    | List/search/filter + create       |
| `/projects/:id`  | all    | Full project workspace            |
| `/projects/board`| all    | Phase kanban across projects      |

Manage actions (create, edit phases, team changes) = `project_lead` +.

---

## 3. What it provides

### Projects list (`/projects`)
- **Tabs** — All Projects / Kanban switch; primary **New Project** action (orange).
- **Search** by name or code; **type** and **status** filters with a live count chip and **Clear filters**.
- **Project cards** with a hierarchy: status badge (with status color) → name → `code · type` → client → location → progress bar (green when > 0, neutral track when 0) → studio fee (formatted).
- **States** — skeleton while loading, friendly empty state, error + **Retry**.
- **Pagination** with chevron controls.
- **Create modal** — name, code, client, type, location, start/end dates, studio fee, and a status picker; phases are auto-generated from the selected template.

### Project detail (`/projects/:id`)
- **Header** — name, code, status badge, priority.
- **Metric cards** — Progress, Studio Fee, Timeline (with days remaining).
- **Tabs: Overview / Phases / Team / Timeline.**
  - **Overview** — description and full details.
  - **Phases** — each phase with its status, completion %, and **Add Phase**; update status/completion inline.
  - **Team** — member list with **Add Member / Remove Member** (lead+).
  - **Timeline** — schedule view of phases/dates.

### Project board (`/projects/board`)
- Project chip selector; **phase kanban** columns (e.g. Not Started / In Progress / Completed) with dot indicators.
- Overall progress % per project.
- **Click a card to advance** it through the phase flow.

---

## 4. How to use it

1. **Create a project** — on the list, click **New Project**, fill the modal (name, code, client, type, dates, fee, status), save. Phases are generated from the template.
2. **Find it later** — search by name/code or filter by type/status; use **Clear filters** to reset.
3. **Drive a project** — open its detail page:
   - **Phases** — update each phase's status/completion as work proceeds; **Add Phase** for new scope.
   - **Team** — add the right people, remove those no longer involved.
   - **Timeline** — keep schedule dates accurate.
4. **Run the board** — switch to the Kanban tab, pick a project, and **click a phase card to advance** it; the board reflects progress immediately.

---

## 5. What it can do

- Create projects with client, type, location, dates, fee, and status.
- Search and multi-filter the list, with an honest empty state.
- Show real progress with a green success bar and formatted studio fee.
- Manage phases (add, change status/completion) and the team (add/remove) with lead+ rights.
- Visualize progress across phases on a kanban board.
- Paginate large project lists.

---

## 6. What it cannot do

- **No editing of core fields after creation** — the create-only modal means you cannot change name/code/client/fee later in the UI.
- **No current-phase on list cards** — the card hierarchy deliberately stops at fee; the backend list model has no phase field to show.
- **No delete/archive** — projects are never removed or archived from the UI.
- **No finance linkage here** — invoices/expenses live in the Finance module.
- **No drag-and-drop on the board** — cards advance by click only.
- **No project documents inside the workspace** — files belong to the Documents module.

---

## 7. What it should have been doing (gaps)

- **Edit project details** — the spec expects updating name/code/client/fee/status; today only create exists. This is the largest gap.
- **Phase on the card** — surfacing the active phase in the list requires a backend field that is not present.
- **Archive/deactivate** — finished projects should be closable without deleting.
- **Inline phase updates** — the board advances by click, but there is no direct "set to X%" control from the card.
- **Workspace integration** — linking the project's documents and invoices into the detail page would make the workspace complete (currently separate modules).

---

## 8. Ground rules

- **Backend computes progress** — the frontend renders `progress_pct`, never derives it.
- **Fee is shown formatted** (e.g. `₹1,20,000`) and only when present.
- **Real data only** — no placeholder projects; empty and error states are explicit.
- **Manage actions are lead-gated** — an employee sees the workspace but cannot mutate phases or team.
- **Design consistency** — statuses use their semantic colors; progress green only when work has begun.

---

## 9. Backend capabilities not used in the UI

- **`PATCH /projects/{project_id}`** — full edit: name, description, type, category, client, location, plot/built-up area, floors, coordinates, budget, studio fee, `fee_type`/`fee_percent`, dates, status, `project_lead_id`, priority. The frontend helper `updateProject()` exists but **no page calls it** — the "can't edit after creation" gap is purely UI.
- **`DELETE /projects/{project_id}`** — soft delete (`super_admin`); there is no frontend API function for it at all.
- **`hours_logged`** — the backend computes total logged hours on every `ProjectListItem`/`ProjectOut`, but the frontend type doesn't model it and cards don't show it.
- **`budget`, `fee_type`, `fee_percent`** — budget exists on cards (hidden when null); fee fields only appear on detail.
- **List filters `client_id` + `lead_id`** — supported by the API and the frontend `ProjectFilters` type, but the UI only exposes search/type/status.
- **`phase_id` on documents and tasks** — the backend can attach documents/tasks to a specific project *phase*, but the UI never offers a phase picker when creating them.

## 10. How to get more out of it

**Direct (frontend-only):**
- Add an "Edit" modal on the project detail wired to `PATCH /projects/{id}` — the biggest single win, zero backend work.
- Show `hours_logged` vs budget/fee on cards (e.g. `₹1,20,000 · 340h logged`) to surface effort vs fee.
- Add client/lead filters to the list (already supported).
- Expose the `delayed` phase status on the board — the backend enum exists, but the board only advances through three states.

**Indirect (cross-module):**
- Expenses (`/expenses`, project-linked) + invoices (`/invoices`, client-linked) enable a per-project P&L card.
- Phase-linked documents (upload with `phase_id`) turn the project workspace into the natural place to see drawings by stage.
