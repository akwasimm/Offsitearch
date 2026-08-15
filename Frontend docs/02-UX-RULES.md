# OFFSITE Studio ERP --- UX Rules

**Document:** `02-UX-RULES.md`\
**Status:** Draft --- global interaction and information architecture
rules\
**Parent:** `00-FRONTEND-MASTER.md`\
**Visual foundation:** `01-DESIGN-SYSTEM.md`

------------------------------------------------------------------------

# 1. Purpose

This document defines how the OFFSITE Studio ERP should behave from a
user's perspective.

The goal is to make the product:

-   predictable
-   fast to understand
-   efficient for daily studio operations
-   consistent across modules
-   easy to use for a small team
-   appropriate for desktop, tablet and mobile web

Visual styling belongs primarily to the design system. This document
governs **interaction, hierarchy and behavior**.

------------------------------------------------------------------------

# 2. Core UX Principle

> **Show users what matters now, then make deeper information easy to
> reach.**

Do not expose every available field, action and relationship at the same
level.

The ERP contains a large amount of information. The UI must
progressively reveal complexity.

------------------------------------------------------------------------

# 3. Product UX Personality

The application should feel:

-   calm
-   direct
-   predictable
-   efficient
-   professional
-   intentional

It should not feel:

-   noisy
-   gamified
-   overly animated
-   bureaucratic
-   complicated for the sake of being powerful

------------------------------------------------------------------------

# 4. The Five Questions Every Page Should Answer

When a user lands on a page, they should quickly understand:

1.  **Where am I?**
2.  **What am I looking at?**
3.  **What matters here?**
4.  **What can I do?**
5.  **Where can I go next?**

If a page cannot answer these clearly, its information hierarchy needs
improvement.

------------------------------------------------------------------------

# 5. Page Hierarchy

A standard page should generally follow:

``` text
Page identity
    ↓
Context / description
    ↓
Primary action or key summary
    ↓
Filters / controls where relevant
    ↓
Primary content
    ↓
Supporting content
```

Do not force every page into exactly this structure.

The hierarchy should follow the user's task.

------------------------------------------------------------------------

# 6. One Primary Action

A page should normally have **one visually dominant primary action**.

Examples:

  Page          Primary action
  ------------- --------------------------
  Projects      New Project
  Employees     Add Employee
  Attendance    Mark / Manage Attendance
  Documents     Upload
  Invoices      Create Invoice
  Vendors       Add Vendor
  Site Visits   Log Site Visit

Secondary actions should remain visually secondary.

If a page genuinely has no primary action, do not invent one merely to
satisfy this rule.

------------------------------------------------------------------------

# 7. Action Hierarchy

Use three levels:

### Primary

The main task users are expected to perform.

Example:

``` text
+ New Project
```

### Secondary

Useful but less important actions.

Example:

``` text
Export
Filter
View Board
```

### Tertiary

Low-emphasis actions.

Example:

``` text
View details →
```

Do not make every button look equally important.

------------------------------------------------------------------------

# 8. Destructive Actions

Destructive actions include:

-   delete
-   permanently remove
-   revoke
-   reject where irreversible
-   reset destructive data

Rules:

1.  Never make destructive actions visually dominant.
2.  Use the Danger semantic color.
3.  Require confirmation for irreversible actions.
4.  Explain what will happen.
5.  Clearly identify the affected object.
6.  Prefer archive/deactivate when appropriate instead of permanent
    deletion.

Example:

``` text
Delete project?

This will permanently remove the project and
its associated data.

[Cancel] [Delete Project]
```

Do not use vague confirmations such as:

``` text
Are you sure?
```

------------------------------------------------------------------------

# 9. Confirmation Rules

Not every action requires a confirmation dialog.

### Usually confirm

-   destructive actions
-   irreversible changes
-   bulk deletion
-   important status changes
-   actions with significant financial consequences

### Usually do not confirm

-   navigation
-   opening details
-   filtering
-   saving normal edits
-   non-destructive status changes that can easily be reversed

Too many confirmations create friction.

------------------------------------------------------------------------

# 10. Navigation Philosophy

The user should always know where they are.

Navigation must communicate:

-   current module
-   current page
-   deeper context where relevant

For example:

``` text
Projects
  → Sharma Residence
      → Documents
```

Use breadcrumbs on deeper pages where they genuinely help.

Do not add breadcrumbs to every simple page.

------------------------------------------------------------------------

# 11. Sidebar Rules

The sidebar is the primary application navigation.

It should provide access to the major ERP modules.

Current major areas include:

-   Dashboard
-   Attendance
-   Leaves
-   Employees
-   Projects
-   Clients
-   Documents
-   Finance
-   Tasks
-   Reports
-   Settings

The exact navigation structure may evolve with the product.

### Rules

-   Keep module names understandable.
-   Keep ordering stable.
-   Use one icon family.
-   Highlight the active destination.
-   Avoid excessive nested levels.
-   Do not hide important destinations behind unexplained icons.

------------------------------------------------------------------------

# 12. Active Navigation

The active navigation item must communicate:

> "This is where I am."

Use:

-   surface contrast
-   text weight
-   subtle accent indicator

Do not rely only on orange color.

------------------------------------------------------------------------

# 13. Back Navigation

On detail/create/edit screens where users entered from a list:

Prefer:

``` text
← Back to Projects
```

or a breadcrumb.

Do not force users to repeatedly use browser back navigation to escape a
workflow.

------------------------------------------------------------------------

# 14. Search

Search should be used when a dataset becomes difficult to scan manually.

Examples:

-   projects
-   employees
-   clients
-   documents
-   vendors
-   invoices

Search should:

-   be easy to locate
-   have a clear placeholder
-   support relevant identifiers/names
-   update results predictably
-   preserve the user's query when possible

Do not add global search merely because modern applications have it.

Add it when it solves a real retrieval problem.

------------------------------------------------------------------------

# 15. Filtering

Filters should answer:

> "How can I reduce this dataset to what I care about?"

Common filters:

-   status
-   date
-   department
-   project
-   phase
-   employee
-   category
-   payment state

### Rules

-   Keep common filters visible.
-   Put advanced filters behind an appropriate control.
-   Clearly show active filters.
-   Allow users to remove filters individually.
-   Provide a clear way to reset filters.

Example:

``` text
Search projects...

[Status: Active] [Type: Residential] [Reset]
```

------------------------------------------------------------------------

# 16. Sorting

Sorting should be available where users naturally need comparison.

Examples:

-   project deadline
-   employee name
-   invoice amount
-   attendance date
-   vendor rating

Default sorting should reflect the user's most likely task.

Do not choose arbitrary defaults.

------------------------------------------------------------------------

# 17. Pagination vs Infinite Scroll

Prefer pagination or controlled loading for operational datasets.

Use pagination when:

-   users need predictable navigation
-   datasets are large
-   tables are involved
-   users may need to return to a known page

Infinite scrolling should not be used simply because it looks modern.

------------------------------------------------------------------------

# 18. Tables

Tables are for comparison and scanning.

A table should prioritize:

1.  identifier
2.  status
3.  important value
4.  key metadata
5.  actions

Secondary details belong in:

-   detail pages
-   drawers
-   expandable rows
-   contextual views

Do not create 15-column default tables when 6 useful columns would solve
the task.

------------------------------------------------------------------------

# 19. Table Row Interaction

If the entire row is clickable:

-   communicate that it is clickable
-   preserve normal button interactions inside the row
-   do not make nested actions trigger row navigation accidentally

If only a name is clickable, make that clear.

------------------------------------------------------------------------

# 20. Cards vs Tables

Use **cards** when:

-   visual identity matters
-   comparing a small number of entities
-   content has mixed structure
-   imagery is valuable
-   the user is scanning summaries

Use **tables** when:

-   comparing many records
-   precise values matter
-   sorting/filtering matters
-   operational processing is the goal

### Projects

Can use cards/grid because projects are visual.

### Attendance

Prefer table/list structures because operational comparison matters.

### Finance

Prefer tables and structured summaries.

------------------------------------------------------------------------

# 21. Detail Pages

Detail pages should answer:

> "Tell me everything important about this entity without overwhelming
> me."

Typical hierarchy:

``` text
Entity identity
    ↓
Key summary
    ↓
Primary status
    ↓
Important relationships
    ↓
Detailed sections / tabs
```

Example project:

``` text
Project identity
↓
Progress / phase / deadline
↓
Team / financial summary
↓
Tasks / milestones / documents
```

------------------------------------------------------------------------

# 22. Tabs

Use tabs when multiple related categories belong to the same entity.

Example:

``` text
Overview | Tasks | Documents | Team | Finance
```

Rules:

-   Tabs must belong to the same conceptual entity.
-   Do not use tabs as a substitute for page hierarchy.
-   Keep the number of primary tabs manageable.
-   Preserve tab state when useful.

Do not create tabs merely to hide poor information architecture.

------------------------------------------------------------------------

# 23. Drawers

Use a drawer when:

-   the user needs contextual information
-   the task is relatively short
-   leaving the current page would be disruptive

Good examples:

-   quick employee details
-   project quick view
-   notification details
-   filter panel on smaller screens

Do not put large complex workflows into tiny drawers.

------------------------------------------------------------------------

# 24. Forms

Forms should follow the user's mental model.

Group related fields.

Example:

``` text
PROJECT INFORMATION

Project name
Project code
Project type

CLIENT

Client
Contact

TIMELINE

Start date
Expected completion
```

Avoid one giant unstructured field list.

------------------------------------------------------------------------

# 25. Form Labels

Every input needs a clear label.

Do not rely solely on placeholders.

Bad:

``` text
[ Enter project name... ]
```

Better:

``` text
Project name
[ Enter project name... ]
```

------------------------------------------------------------------------

# 26. Required Fields

Clearly communicate required fields.

Do not mark every field as required if the backend can legitimately
accept missing information.

Use:

``` text
Project name *
```

or an equivalent consistent convention.

------------------------------------------------------------------------

# 27. Validation

Validation should be:

-   immediate where helpful
-   understandable
-   close to the relevant field
-   non-technical

Bad:

``` text
ValidationError: project_name cannot be null
```

Better:

``` text
Project name is required.
```

Do not clear valid user input because another field failed validation.

------------------------------------------------------------------------

# 28. Save Behavior

For normal forms:

-   clearly identify Save
-   show saving state
-   prevent accidental duplicate submissions
-   provide success feedback
-   handle failure without losing data

Example:

``` text
[Cancel] [Save Project]
```

During submission:

``` text
[Cancel] [Saving...]
```

------------------------------------------------------------------------

# 29. Unsaved Changes

If a user is about to leave a form with meaningful unsaved changes:

-   warn them
-   explain that changes may be lost
-   allow them to stay

Do not show warnings when there are no meaningful changes.

------------------------------------------------------------------------

# 30. Notifications

Notifications should communicate useful events.

Potential examples:

-   leave request pending
-   invoice overdue
-   project deadline approaching
-   document awaiting approval
-   attendance issue
-   assigned task

Notifications should not become a generic stream of every system event.

Prioritize actionable information.

------------------------------------------------------------------------

# 31. Notification Priority

Use three conceptual levels:

### Informational

Something happened.

### Attention

User may need to act.

### Critical

Immediate or significant action is required.

The visual system should communicate priority without overwhelming the
user.

------------------------------------------------------------------------

# 32. Toasts

Toasts are appropriate for short-lived feedback.

Good:

``` text
Project created successfully.
```

Bad:

``` text
Project created successfully. The system has also
updated multiple associated entities and performed...
```

Use persistent UI for information the user needs to keep seeing.

------------------------------------------------------------------------

# 33. Loading

Loading should preserve layout where possible.

Prefer skeletons for:

-   dashboard cards
-   tables
-   project cards
-   detail pages

Use spinners for:

-   short button actions
-   small localized operations

Avoid replacing the entire application with a spinner for every request.

------------------------------------------------------------------------

# 34. Empty States

Every major collection should have a meaningful empty state.

Example:

``` text
No projects yet

Create your first project to start tracking
phases, tasks and documents.

[Create Project]
```

An empty state should answer:

-   what is missing
-   why it matters
-   what the user can do

------------------------------------------------------------------------

# 35. Error States

Errors should provide:

1.  what happened
2.  what the user can do
3.  a recovery action where possible

Example:

``` text
We couldn't load attendance.

Please try again.

[Retry]
```

Do not expose implementation details.

------------------------------------------------------------------------

# 36. Offline / Network Failure

For actions that require a network connection:

-   clearly communicate failure
-   preserve entered data when practical
-   allow retry
-   avoid falsely showing success

The UI must never claim an operation succeeded when the server has not
confirmed it.

------------------------------------------------------------------------

# 37. Permission UX

Permissions determine what a user can see or do.

General principle:

> **Do not expose irrelevant controls just to tell the user they cannot
> use them.**

Hide inaccessible functionality when discovery is unnecessary.

Use disabled states when:

-   the feature is relevant
-   the user should know it exists
-   the reason for unavailable access is useful

Never treat frontend hiding as security.

Backend authorization remains authoritative.

------------------------------------------------------------------------

# 38. Role-Based Dashboard

Dashboards should be role-aware where required.

Do not show the same information to every role merely for consistency.

For example:

### Studio admin

Prioritize:

-   attendance
-   leave requests
-   employee status
-   operational alerts

### Project lead

Prioritize:

-   assigned projects
-   project progress
-   tasks
-   deadlines
-   team workload

### Employee

Prioritize:

-   own attendance
-   tasks
-   leave
-   assigned projects
-   relevant documents

The exact role dashboards should be specified later in page-specific
documentation.

------------------------------------------------------------------------

# 39. Attendance UX

Attendance is a primary product requirement.

For an employee, the experience should immediately answer:

``` text
Am I checked in?
When did I check in?
How long have I worked?
What action can I take?
```

For administration:

``` text
Who is present?
Who is absent?
Who is late?
Who is on leave?
What requires attention?
```

Attendance should optimize for speed.

A common daily action should not require navigating through multiple
pages.

------------------------------------------------------------------------

# 40. Project UX

Projects are the main visual opportunity for the architecture-studio
identity.

Project UX should expose:

-   project identity
-   project type
-   client
-   phase
-   progress
-   deadline
-   team
-   milestones
-   documents
-   financial information where authorized

The project experience should feel like a studio workspace.

------------------------------------------------------------------------

# 41. Project Phases

Architecture projects may use phase-based workflows.

The UI should make the current phase obvious.

Possible conceptual sequence:

``` text
Concept
↓
Schematic Design
↓
Design Development
↓
Construction Documents
↓
Site / Construction
```

Do not hard-code this exact sequence into every project.

Project phases may vary by studio/project type.

------------------------------------------------------------------------

# 42. Documents UX

Documents are critical to an architecture practice.

The interface should distinguish:

-   file identity
-   version
-   project
-   document type
-   uploader
-   date
-   approval/status where applicable

Document previews should be used when available.

Avoid treating every document as an undifferentiated file row.

------------------------------------------------------------------------

# 43. Finance UX

Finance should prioritize accuracy and clarity over visual decoration.

Important information:

-   amount
-   status
-   date
-   client/vendor
-   project
-   outstanding amount
-   payment state

Do not add architecture imagery to financial screens simply to maintain
the brand theme.

------------------------------------------------------------------------

# 44. Bulk Actions

Bulk actions are useful for:

-   attendance
-   employee records
-   documents
-   invoices
-   task management

Rules:

-   show selection state clearly
-   show how many records are selected
-   make destructive bulk actions explicit
-   avoid accidental execution

Example:

``` text
12 selected

[Export] [Assign] [Delete]
```

------------------------------------------------------------------------

# 45. Mobile UX

Mobile should prioritize frequent operational actions.

Likely priorities:

1.  attendance
2.  leave
3.  tasks
4.  notifications
5.  project overview
6.  basic documents

Complex workflows may require simplified mobile versions rather than
direct desktop duplication.

------------------------------------------------------------------------

# 46. Touch Targets

Interactive controls must be comfortable on touch devices.

Avoid tiny clickable icons on mobile.

Important actions should have adequate spacing and touch area.

------------------------------------------------------------------------

# 47. Responsive Tables

Do not simply shrink desktop tables until text becomes unreadable.

For mobile, choose intentionally between:

-   horizontal scrolling
-   card transformation
-   prioritized columns
-   row expansion
-   alternate list presentation

The page specification will determine the appropriate pattern.

------------------------------------------------------------------------

# 48. Search + Filters on Mobile

On mobile:

-   search may become full-width
-   filters may move into a drawer/sheet
-   active filter count should remain visible
-   reset should remain easy

Do not force a desktop filter toolbar into a narrow viewport.

------------------------------------------------------------------------

# 49. Feedback Principle

Every meaningful user action should have an appropriate response.

Examples:

``` text
Create → success confirmation
Save → saving → saved
Delete → confirmation → success
Upload → progress → completed
Failed request → error + retry
```

The user should never wonder whether an action happened.

------------------------------------------------------------------------

# 50. Avoid Over-Feedback

Do not notify users about trivial actions.

Examples that usually do not need a toast:

-   opening a dropdown
-   changing a tab
-   navigating
-   focusing an input

Feedback should correspond to meaningful state changes.

------------------------------------------------------------------------

# 51. Performance UX

The frontend should feel fast.

Prioritize:

-   fast initial shell
-   skeleton loading
-   pagination
-   lazy loading of heavy content
-   optimized images
-   avoiding unnecessary API requests
-   avoiding expensive re-renders

Do not use animations to disguise slow performance.

------------------------------------------------------------------------

# 52. Image Performance

Project imagery must be optimized.

Use:

-   appropriate dimensions
-   modern image formats where supported
-   lazy loading for below-the-fold images
-   responsive image sizing

Do not load a 5MB original architectural render into a tiny 240px card.

------------------------------------------------------------------------

# 53. Consistency Rule

If two pages perform similar tasks, they should behave similarly.

For example:

-   all list pages should have comparable filtering behavior
-   all forms should use comparable validation
-   all detail pages should use comparable navigation
-   all destructive actions should use comparable confirmation patterns

Users should learn the system once.

------------------------------------------------------------------------

# 54. Progressive Disclosure

Do not show every detail immediately.

Use:

-   expandable sections
-   tabs
-   drawers
-   detail pages
-   "View all"
-   advanced filters

Example:

Dashboard:

``` text
3 projects need attention
[View all]
```

not a 40-row project table.

------------------------------------------------------------------------

# 55. Dashboard UX Philosophy

The dashboard is not a database dump.

Its purpose is:

> **Help the user understand the current state of the studio and
> identify what needs attention.**

Prioritize:

-   important metrics
-   urgent actions
-   project health
-   attendance status
-   deadlines
-   recent activity
-   relevant role-specific information

Do not display every available module just because data exists.

------------------------------------------------------------------------

# 56. Dashboard Information Priority

General order:

``` text
1. Immediate attention
2. Current studio state
3. Active projects
4. Deadlines / tasks
5. Recent activity
6. Secondary analytics
```

Exact layout will be defined in `pages/dashboard.md`.

------------------------------------------------------------------------

# 57. Client Portal

The current release does not include a client portal.

Therefore:

-   do not design client-facing navigation
-   do not add client dashboards
-   do not expose external sharing workflows
-   do not create client authentication UX

The architecture should remain extensible for a future client portal.

------------------------------------------------------------------------

# 58. Do Not Invent Business Logic

The frontend agent must not invent:

-   approval rules
-   financial calculations
-   attendance policies
-   leave policies
-   project phase rules
-   payroll rules
-   permission rules
-   notification triggers

unless they are explicitly defined elsewhere.

The frontend should represent approved business logic, not create it.

------------------------------------------------------------------------

# 59. Do Not Hide Business Problems

If backend data indicates:

-   overdue
-   missing
-   rejected
-   failed
-   incomplete

the UI should communicate the state honestly.

Do not make problematic data look healthy merely to preserve visual
aesthetics.

------------------------------------------------------------------------

# 60. UX Anti-Patterns

Do not introduce:

-   unnecessary wizard flows
-   excessive confirmation dialogs
-   hidden actions
-   unexplained icon-only controls
-   giant dashboards
-   excessive modals
-   nested modals
-   infinite scroll for operational tables
-   tiny text to fit more data
-   decorative animations
-   fake progress
-   fake loading
-   invented business logic

------------------------------------------------------------------------

# 61. AI Coding Agent Rules

When implementing UX:

1.  Read this document before changing interaction behavior.
2.  Read the relevant page specification.
3.  Reuse existing interaction patterns.
4.  Do not invent new workflows without explicit approval.
5.  Do not change business rules in frontend code.
6.  Do not assume frontend validation replaces backend validation.
7.  Do not silently change navigation.
8.  Do not add client-facing functionality.
9.  Preserve user-entered data during recoverable errors where
    practical.
10. Ensure meaningful actions provide feedback.
11. Ensure destructive actions are appropriately protected.
12. Keep mobile behavior intentional rather than automatically shrinking
    desktop layouts.
13. When requirements are ambiguous, prefer the simplest behavior
    consistent with the existing product and document the ambiguity
    rather than inventing complex behavior.
14. If a new global UX pattern is approved, document it before broadly
    applying it.

------------------------------------------------------------------------

# 62. UX Approval Gate

Before page-specific implementation, verify:

-   navigation hierarchy
-   action hierarchy
-   search/filter behavior
-   form behavior
-   table behavior
-   detail-page behavior
-   loading/error/empty states
-   mobile strategy
-   role-based behavior

After approval, page specifications become the implementation-level
source of truth.

------------------------------------------------------------------------

## End of UX Rules
