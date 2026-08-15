# OFFSITE Studio ERP --- Navigation System

**Document:** `05-NAVIGATION.md`\
**Status:** Draft --- global navigation contract\
**Parent:** `00-FRONTEND-MASTER.md`\
**Depends on:** `02-UX-RULES.md`, `03-LAYOUT-SYSTEM.md`,
`04-COMPONENT-SYSTEM.md`

------------------------------------------------------------------------

# 1. Purpose

This document defines how users move through the OFFSITE Studio ERP.

The navigation must make a relatively large ERP feel simple for a small
architecture studio.

The goal is:

> **Users should know where a feature lives without having to think
> about the application's internal architecture.**

------------------------------------------------------------------------

# 2. Navigation Philosophy

Navigation should be:

-   stable
-   predictable
-   hierarchical
-   role-aware
-   visually quiet
-   easy to scan

Do not reorganize navigation simply to make the sidebar look shorter.

The sidebar represents the user's mental map of the ERP.

------------------------------------------------------------------------

# 3. Primary Application Navigation

The current primary module structure is:

``` text
Dashboard

Attendance
Leaves

Employees

Projects
Clients
Documents

Finance

Tasks

Reports

Settings
```

This is the current functional navigation baseline.

Individual sub-pages should normally live inside their parent module
rather than becoming additional top-level sidebar items.

------------------------------------------------------------------------

# 4. Recommended Sidebar Grouping

The sidebar may visually group modules into logical sections without
changing their routes.

Recommended conceptual structure:

``` text
OVERVIEW

Dashboard


PEOPLE

Attendance
Leaves
Employees


STUDIO

Projects
Clients
Documents


OPERATIONS

Tasks
Finance


INSIGHTS

Reports


SYSTEM

Settings
```

Section labels are optional.

If they are used, they should be subtle and not consume excessive
vertical space.

------------------------------------------------------------------------

# 5. Sidebar Ordering

Recommended order:

1.  Dashboard
2.  Attendance
3.  Leaves
4.  Employees
5.  Projects
6.  Clients
7.  Documents
8.  Finance
9.  Tasks
10. Reports
11. Settings

The ordering reflects:

-   daily operational frequency
-   primary product purpose
-   studio workflow
-   administration
-   system configuration

Do not alphabetize these modules.

------------------------------------------------------------------------

# 6. Dashboard

Route concept:

``` text
/dashboard
```

Purpose:

-   studio overview
-   immediate attention
-   attendance snapshot
-   project health
-   important activity
-   role-relevant actions

Dashboard is the default landing page after authentication.

------------------------------------------------------------------------

# 7. Attendance

Route concept:

``` text
/attendance
```

Potential sub-pages:

``` text
/attendance
/attendance/calendar
/attendance/my
/attendance/bulk
```

The exact route naming may follow the existing application architecture.

Navigation concept:

``` text
Attendance
├── Daily
├── Calendar
├── My Attendance
└── Bulk Entry
```

Not every user necessarily needs every sub-page.

------------------------------------------------------------------------

# 8. Leaves

Route concept:

``` text
/leaves
```

Potential sub-pages:

``` text
/leaves
/leaves/my
/leaves/requests
/leaves/balance
```

Navigation visibility should depend on role where appropriate.

Employees primarily need their own leave information.

Administrators may need all requests.

------------------------------------------------------------------------

# 9. Employees

Route concept:

``` text
/employees
```

Potential sub-pages:

``` text
/employees
/employees/[id]
```

Employee detail should not become a separate sidebar destination.

Use contextual navigation:

``` text
Employees
   ↓
Employee Detail
```

------------------------------------------------------------------------

# 10. Projects

Route concept:

``` text
/projects
```

Potential project views:

``` text
/projects
/projects/[id]
/projects/[id]/board
/projects/[id]/timeline
/projects/[id]/documents
```

The project area is a major part of the product identity.

Project-specific pages should preserve a clear return path:

``` text
Projects
→ Project
→ Project subsection
```

------------------------------------------------------------------------

# 11. Project View Switching

Where useful, the project list may provide:

``` text
Grid | List | Board
```

These are views of the same conceptual module.

They should not become separate sidebar entries.

Example:

``` text
Projects

[Grid] [List] [Board]
```

------------------------------------------------------------------------

# 12. Clients

Route concept:

``` text
/clients
```

Potential:

``` text
/clients
/clients/[id]
```

Client detail should remain contextual to projects and finance.

Do not create a separate top-level client dashboard unless required
later.

------------------------------------------------------------------------

# 13. Documents

Route concept:

``` text
/documents
```

Documents may be accessed globally and contextually.

For example:

``` text
Documents
    ↓
All Studio Documents

Project
    ↓
Project Documents
```

The user should be able to understand whether they are viewing:

-   global documents
-   project documents
-   personal documents
-   category-specific documents

------------------------------------------------------------------------

# 14. Finance

Route concept:

``` text
/finance
```

Potential structure:

``` text
Finance
├── Overview
├── Invoices
├── Expenses
└── Payments
```

The exact sub-navigation should depend on the implemented finance scope.

Do not overload the primary sidebar with:

``` text
Invoices
Expenses
Payments
Vendors
Receipts
```

as separate top-level items unless the product later proves that
necessary.

------------------------------------------------------------------------

# 15. Tasks

Route concept:

``` text
/tasks
```

Potential views:

``` text
/tasks
/tasks/board
/tasks/calendar
/tasks/[id]
```

Views should remain inside the Tasks module.

Example:

``` text
Tasks

[List] [Board] [Calendar]
```

------------------------------------------------------------------------

# 16. Reports

Route concept:

``` text
/reports
```

Reports may contain:

``` text
Attendance
Projects
Finance
Team
```

The exact report hierarchy should be driven by real business
requirements.

Avoid creating a report for every available database table.

------------------------------------------------------------------------

# 17. Settings

Route concept:

``` text
/settings
```

Settings may contain:

``` text
Organization
Users / Roles
Attendance
Leave
Projects
Finance
Notifications
System
```

Settings is intentionally separated from daily operations.

Do not place frequent daily actions inside Settings.

------------------------------------------------------------------------

# 18. Active Route

The active sidebar item should represent the current module.

Examples:

``` text
Projects
Projects / Sharma Residence
Projects / Sharma Residence / Documents
```

All of these should keep `Projects` visually active.

------------------------------------------------------------------------

# 19. Active Navigation Indicator

Recommended:

``` text
Dark/light surface change
+
slightly stronger text
+
subtle Studio Orange indicator
```

Do not use:

``` text
large orange rectangle
```

as the entire active state.

------------------------------------------------------------------------

# 20. Hover State

Hover should be subtle.

Use:

-   slight surface change
-   text contrast change

Do not make the sidebar visually jump when users move the cursor.

------------------------------------------------------------------------

# 21. Sidebar Collapse

Desktop may support:

``` text
Expanded
Collapsed
```

### Expanded

``` text
Icon + label
```

### Collapsed

``` text
Icon
```

with tooltip support.

The application must preserve the active route clearly in both modes.

------------------------------------------------------------------------

# 22. Mobile Navigation

On mobile:

``` text
Topbar
   ↓
Menu button
   ↓
Navigation drawer
```

The sidebar becomes an overlay/drawer.

Rules:

-   close after navigation where appropriate
-   preserve current route
-   keep important navigation accessible
-   do not permanently consume screen width

------------------------------------------------------------------------

# 23. Breadcrumbs

Breadcrumbs should be used for deeper contextual pages.

Example:

``` text
Projects / Sharma Residence / Documents
```

Not necessary for:

``` text
Dashboard
Attendance
Employees
Projects
```

------------------------------------------------------------------------

# 24. Back Links

Detail pages may use:

``` text
← Back to Projects
```

when this is more useful than a full breadcrumb.

Use one approach consistently within a page family.

------------------------------------------------------------------------

# 25. Navigation Within Detail Pages

A detail page should provide local navigation where required.

Example:

``` text
SHARMA RESIDENCE

Overview | Tasks | Documents | Team | Finance
```

The sidebar remains on `Projects`.

Local tabs handle entity-level navigation.

------------------------------------------------------------------------

# 26. URL / Route Principle

Routes should reflect conceptual hierarchy.

Preferred:

``` text
/projects
/projects/:projectId
/projects/:projectId/documents
```

Avoid unrelated flat routes such as:

``` text
/project-document-view
/project-finance-page
/project-board-special
```

unless technical constraints require them.

------------------------------------------------------------------------

# 27. Deep Linking

Every meaningful page should have a stable URL.

Users should be able to:

-   refresh the page
-   bookmark it
-   navigate directly to it
-   share internally where appropriate

without losing context.

------------------------------------------------------------------------

# 28. Browser Back Behavior

Navigation should cooperate with normal browser behavior.

Opening a detail page and returning should ideally preserve:

-   list location
-   filters
-   search
-   sorting
-   view mode

where technically practical.

------------------------------------------------------------------------

# 29. List-to-Detail Navigation

Typical pattern:

``` text
List
 ↓
Select record
 ↓
Detail
 ↓
Edit / related information
```

Do not force users through unrelated intermediate pages.

------------------------------------------------------------------------

# 30. Context Preservation

When users navigate from a filtered list:

``` text
Projects
Status = Active
Search = Sharma
```

to:

``` text
Sharma Residence
```

and then return, preserve the previous context when practical.

This is especially valuable for operational tables.

------------------------------------------------------------------------

# 31. Role-Aware Navigation

Navigation should respect user permissions.

Potential roles include:

``` text
Super Admin
Admin
Project Lead
Employee
Intern
```

An optional client role is not part of the current release.

The exact role permissions remain a backend/business-logic concern.

Frontend navigation should reflect the approved permission model.

------------------------------------------------------------------------

# 32. Navigation Visibility

General rule:

### Hide

Features the user has no meaningful reason to access.

### Disable

Features that are relevant to the user's workflow but temporarily
unavailable.

### Show

Features the user can actually use.

Do not show dozens of inaccessible modules merely to demonstrate that
the system has them.

------------------------------------------------------------------------

# 33. Permission Security

Navigation visibility is not security.

Even if a route is hidden:

-   backend authorization must still protect the resource
-   API endpoints must validate permissions
-   direct URL access must be handled safely

------------------------------------------------------------------------

# 34. Notification Badges

Sidebar badges may be used for meaningful pending work.

Examples:

``` text
Leaves      3
Documents   2
```

Do not badge every module with arbitrary counts.

Badges should indicate:

> "There is something here that may require your attention."

------------------------------------------------------------------------

# 35. Sidebar Badge Rules

Good:

``` text
Leaves     3 pending
```

Bad:

``` text
Projects   27
Employees  8
Finance    42
```

unless those numbers genuinely represent actionable items.

------------------------------------------------------------------------

# 36. Search in Navigation

Global search should not automatically be added.

If implemented later, it should search meaningful studio entities such
as:

-   projects
-   employees
-   clients
-   documents
-   tasks

It should not simply search every database field.

------------------------------------------------------------------------

# 37. Quick Actions

Frequent actions may appear outside navigation.

Examples:

``` text
Mark Attendance
Request Leave
New Project
Upload Document
Create Task
```

These belong in:

-   dashboard
-   relevant page header
-   quick-action area

not necessarily in the sidebar.

------------------------------------------------------------------------

# 38. Project Context Navigation

Projects should have stronger contextual navigation than administrative
modules.

Example:

``` text
Projects
    ↓
Sharma Residence

Overview
Tasks
Timeline
Documents
Team
Finance
```

This reinforces the concept of the project as a studio workspace.

------------------------------------------------------------------------

# 39. Document Context Navigation

Documents can be reached:

``` text
Global Documents
```

or:

``` text
Project → Documents
```

Both should lead to the same underlying document system where
appropriate.

Avoid creating duplicate document experiences.

------------------------------------------------------------------------

# 40. Mobile Navigation Priority

The mobile navigation should prioritize:

1.  Dashboard
2.  Attendance
3.  Leaves
4.  Projects
5.  Tasks
6.  Notifications/profile
7.  Remaining modules

This is a starting priority and may be adjusted based on actual usage.

Do not create a crowded bottom navigation bar containing all modules.

------------------------------------------------------------------------

# 41. Mobile Navigation Drawer

Recommended structure:

``` text
OFFSITE

Dashboard

People
Attendance
Leaves
Employees

Studio
Projects
Clients
Documents

Operations
Tasks
Finance

Insights
Reports

System
Settings
```

The drawer should be scrollable if necessary.

------------------------------------------------------------------------

# 42. Navigation Labels

Use plain language.

Prefer:

``` text
Attendance
Employees
Projects
Documents
```

Avoid internal technical labels such as:

``` text
HRMS
ProjectOps
DocHub
Resource Management
```

unless those are official product terminology.

------------------------------------------------------------------------

# 43. Navigation Icons

Use one icon family.

Recommended:

``` text
Lucide
```

Possible conceptual mapping:

``` text
Dashboard  → LayoutDashboard
Attendance → Clock
Leaves     → CalendarDays
Employees  → Users
Projects   → Building2
Clients    → BriefcaseBusiness
Documents  → Files
Finance    → Receipt
Tasks      → ListChecks
Reports    → ChartNoAxesCombined
Settings   → Settings
```

The exact icon selection can be refined during implementation.

Icons should support recognition, not carry the entire meaning.

------------------------------------------------------------------------

# 44. Navigation Anti-Patterns

Do not use:

-   more than necessary top-level modules
-   deeply nested sidebar menus
-   unexplained icon-only navigation
-   random module ordering
-   duplicate destinations
-   client navigation in the current release
-   giant notification counts
-   decorative sidebar sections
-   hidden critical pages
-   route names exposed as user-facing labels

------------------------------------------------------------------------

# 45. AI Coding Agent Rules

The coding agent must:

1.  Treat this navigation document as the global navigation contract.
2.  Read the page specification before adding a new route.
3.  Avoid creating new top-level sidebar entries without explicit
    approval.
4.  Keep related pages under their parent module.
5.  Reuse existing navigation components.
6.  Preserve active route behavior.
7.  Preserve list context where practical.
8.  Keep mobile navigation intentional.
9.  Never rely on hidden navigation for security.
10. Never add client portal navigation unless explicitly requested.
11. Use the established icon family.
12. Avoid adding badges unless they represent meaningful actionable
    information.
13. Do not silently reorganize the sidebar because a page was added.
14. If a new module is genuinely required, update this document before
    broadly implementing it.

------------------------------------------------------------------------

# 46. Navigation Approval Gate

Before page-specific implementation, verify:

-   sidebar hierarchy
-   module ordering
-   route hierarchy
-   active states
-   breadcrumbs
-   detail navigation
-   role-aware visibility
-   mobile drawer
-   notification badges
-   project contextual navigation

------------------------------------------------------------------------

## End of Navigation System
