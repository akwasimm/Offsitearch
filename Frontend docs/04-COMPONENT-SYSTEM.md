# OFFSITE Studio ERP --- Component System

**Document:** `04-COMPONENT-SYSTEM.md`\
**Status:** Draft --- reusable UI component contract\
**Parent:** `00-FRONTEND-MASTER.md`\
**Depends on:** `01-DESIGN-SYSTEM.md`, `02-UX-RULES.md`,
`03-LAYOUT-SYSTEM.md`

------------------------------------------------------------------------

# 1. Purpose

This document defines the reusable UI building blocks for OFFSITE Studio
ERP.

The goal is simple:

> Build the interface from a small, consistent component vocabulary
> instead of allowing every page or AI coding pass to invent its own UI.

The coding agent should prefer an existing component over creating a
visually similar new component.

------------------------------------------------------------------------

# 2. Component Philosophy

Components should be:

-   reusable
-   predictable
-   composable
-   accessible
-   responsive
-   visually consistent
-   easy to maintain

A component should solve a repeated UI problem.

Do not create components merely to wrap one line of markup.

------------------------------------------------------------------------

# 3. Component Naming

Use clear semantic names.

Preferred:

``` text
PageHeader
Sidebar
Topbar
Button
Input
Select
StatusBadge
MetricCard
ProjectCard
DataTable
FilterBar
Modal
Drawer
Tabs
Timeline
FilePreview
EmptyState
Skeleton
```

Avoid vague names such as:

``` text
Box
Thing
Widget
Container2
CardNew
CustomSection
```

------------------------------------------------------------------------

# 4. Component Hierarchy

Conceptually:

``` text
Application Shell
├── Sidebar
├── Topbar
└── Page Content
    ├── PageHeader
    ├── FilterBar
    ├── Content
    │   ├── Cards
    │   ├── Tables
    │   ├── Forms
    │   └── Detail sections
    └── Feedback states
```

------------------------------------------------------------------------

# 5. Application Shell Components

## 5.1 Sidebar

### Purpose

Primary application navigation.

### Responsibilities

-   OFFSITE identity
-   module navigation
-   active route
-   optional notification count
-   collapse/expand on supported desktop layouts

### States

-   default
-   hover
-   active
-   collapsed
-   disabled where necessary

### Rules

-   use the global icon family
-   active state must be obvious
-   do not use bright full-orange navigation backgrounds
-   do not create page-specific sidebar variants

------------------------------------------------------------------------

# 6. Topbar

### Purpose

Global application context and utilities.

Possible contents:

-   page/context
-   notifications
-   user profile
-   global utility controls where approved

### Rules

-   keep compact
-   avoid unnecessary controls
-   preserve predictable placement
-   responsive behavior must be defined by the shell

------------------------------------------------------------------------

# 7. PageHeader

### Anatomy

``` text
Title
Description / context
Primary action
Secondary actions
```

Example:

``` text
PROJECTS
Projects, phases and timelines across the studio.

                                      [+ New Project]
```

### Variants

-   standard
-   detail
-   compact
-   visual/project

### Rules

-   one dominant primary action
-   title remains visually strongest
-   avoid overcrowding
-   page-specific headers may add metadata where required

------------------------------------------------------------------------

# 8. Breadcrumbs

### Purpose

Show hierarchy on deep pages.

Example:

``` text
Projects / Sharma Residence / Documents
```

Use when the user benefits from understanding hierarchy.

Do not place breadcrumbs on every simple list page.

------------------------------------------------------------------------

# 9. Button

## Variants

``` text
Primary
Secondary
Ghost
Danger
```

### Primary

Use for the page's main action.

Example:

``` text
+ New Project
```

### Secondary

Use for important supporting actions.

### Ghost

Use for low-emphasis actions.

### Danger

Use for destructive actions.

### States

``` text
default
hover
active
focus
disabled
loading
```

### Loading

Button should preserve its size while showing progress.

Example:

``` text
[ Saving... ]
```

Do not allow layout jumping during submission.

------------------------------------------------------------------------

# 10. IconButton

Use for compact controls where the meaning is obvious.

Examples:

-   close
-   more
-   edit
-   refresh
-   expand

Rules:

-   provide accessible label
-   use tooltip when meaning is not obvious
-   do not hide important actions exclusively behind unexplained icons

------------------------------------------------------------------------

# 11. Input

### Anatomy

``` text
Label
Input
Helper text / error
```

### States

``` text
default
hover
focus
filled
disabled
error
```

### Rules

-   label remains visible
-   placeholder is not the label
-   errors appear near the field
-   input height should be touch-friendly

------------------------------------------------------------------------

# 12. Textarea

Use for:

-   descriptions
-   notes
-   comments
-   addresses
-   long-form information

Rules:

-   reasonable default height
-   resize behavior should be intentional
-   validation follows Input rules

------------------------------------------------------------------------

# 13. Select

Use for:

-   project type
-   status
-   employee
-   client
-   category
-   phase

Rules:

-   searchable select for long datasets
-   normal select for short known lists
-   preserve clear selected state

Do not force users to scroll through hundreds of employees.

------------------------------------------------------------------------

# 14. DatePicker

Use for:

-   project dates
-   attendance dates
-   leave dates
-   invoice dates
-   site visits

Requirements:

-   readable date format
-   keyboard-friendly where possible
-   mobile-friendly
-   clear selected state

------------------------------------------------------------------------

# 15. SearchInput

### Anatomy

``` text
Search icon
Input
Optional clear action
```

Use for dataset retrieval.

Example:

``` text
[ 🔍 Search projects... ]
```

Rules:

-   clear placeholder
-   debounce server-side search where appropriate
-   preserve query during navigation when useful

------------------------------------------------------------------------

# 16. FilterBar

### Purpose

Reduce visible dataset.

Example:

``` text
[Search] [Status] [Type] [Date] [More Filters]
```

### States

-   no active filters
-   active filters
-   expanded
-   mobile drawer

### Requirements

-   active filters are visible
-   reset is available
-   advanced filters may move into a drawer

------------------------------------------------------------------------

# 17. FilterChip

Used to represent active filters.

Example:

``` text
[ Status: Active × ]
```

Rules:

-   removable
-   compact
-   visually secondary to the main content
-   do not use excessive colors

------------------------------------------------------------------------

# 18. StatusBadge

### Purpose

Communicate state.

Variants:

``` text
success
warning
danger
info
neutral
```

Examples:

``` text
Active
Pending
Paid
Overdue
Approved
Draft
```

### Rules

Status badges are not buttons unless explicitly implemented as
interactive filters.

Do not create arbitrary colors for project categories.

------------------------------------------------------------------------

# 19. Avatar

Use for:

-   employee
-   project team
-   user profile
-   client where appropriate

### Variants

``` text
small
medium
large
group
initials fallback
```

If no image exists, use initials or a restrained generated fallback.

Do not use random stock portraits.

------------------------------------------------------------------------

# 20. AvatarGroup

Used for project teams or grouped users.

Example:

``` text
[WA] [RK] [AS] +2
```

Rules:

-   cap visible avatars
-   provide accessible information
-   clicking may open team details where appropriate

------------------------------------------------------------------------

# 21. MetricCard

### Purpose

Show a high-value summary number.

### Anatomy

``` text
Label
Value
Context / trend
```

Example:

``` text
ACTIVE PROJECTS

12

+2 this month
```

### Rules

-   no giant decorative illustration
-   value must dominate
-   supporting information remains secondary
-   use semantic colors only when meaningful

------------------------------------------------------------------------

# 22. Card

Generic content surface.

### Default

``` text
Background: Surface
Border: 1px Border
Radius: 10px
Padding: 16–24px
```

Cards should not be nested unnecessarily.

------------------------------------------------------------------------

# 23. ProjectCard

Specialized visual card.

### Anatomy

``` text
Project image
Project type / status
Project name
Project metadata
Client
Progress
Deadline / financial context
```

### Image

Preferred:

``` text
16:9
```

### Rules

-   visual identity matters
-   image should be meaningful
-   placeholder must be intentional
-   project name should remain readable
-   card should have a clear interaction target

------------------------------------------------------------------------

# 24. ProjectCard Variants

Possible variants:

``` text
grid
compact
list
dashboard
```

Use variants only when information density genuinely differs.

Do not create a new component for every page.

------------------------------------------------------------------------

# 25. ProgressBar

Used for:

-   project progress
-   task progress
-   budget usage
-   completion

### Anatomy

``` text
Label                     66%
██████████████░░░░░
```

Rules:

-   accessible label
-   no fake precision
-   percentage must correspond to actual data
-   semantic color only when meaning requires it

------------------------------------------------------------------------

# 26. ProgressRing

Use sparingly for compact summary values.

Good:

``` text
      72%
    ◯
```

Do not replace every progress bar with a circular chart.

------------------------------------------------------------------------

# 27. DataTable

### Purpose

Operational data.

Possible features:

-   sorting
-   filtering
-   pagination
-   row selection
-   row actions
-   column visibility where useful

### Anatomy

``` text
Header
Rows
Pagination
```

### Rules

-   prioritize important columns
-   avoid unnecessary horizontal density
-   maintain readable row height
-   mobile strategy required

------------------------------------------------------------------------

# 28. TableRowActions

Use a consistent action pattern.

Possible:

``` text
View
Edit
More
```

For destructive actions, use a menu or explicit danger action.

Do not place five brightly styled buttons in every row.

------------------------------------------------------------------------

# 29. Pagination

Used for large datasets.

Should communicate:

-   current page
-   total or approximate total where available
-   previous
-   next
-   page size where useful

Avoid pagination controls that dominate the page.

------------------------------------------------------------------------

# 30. Tabs

### Purpose

Switch between closely related content.

Example:

``` text
Overview | Tasks | Documents | Team | Finance
```

### States

``` text
active
inactive
hover
disabled
```

Do not use tabs as a replacement for unrelated navigation.

------------------------------------------------------------------------

# 31. Accordion

Use for secondary expandable information.

Good examples:

-   advanced filters
-   FAQ/help
-   secondary project metadata
-   long settings sections

Do not hide critical information behind accordions.

------------------------------------------------------------------------

# 32. Modal

### Use for

-   confirmation
-   short focused forms
-   important focused actions

### Avoid for

-   complex workflows
-   long forms
-   large data tables
-   multi-step project editing

### States

-   open
-   submitting
-   success
-   error

Modal must have:

-   clear title
-   clear close mechanism
-   clear primary action

------------------------------------------------------------------------

# 33. Drawer

### Use for

-   contextual detail
-   quick edit
-   filters
-   secondary information

### Desktop

Approximately:

``` text
360px–520px
```

### Mobile

Near full width.

Do not put a complete application workflow into a drawer.

------------------------------------------------------------------------

# 34. Dropdown / Menu

Use for:

-   row actions
-   secondary actions
-   profile menu
-   compact utility actions

Rules:

-   predictable placement
-   keyboard accessible
-   close on appropriate outside interaction
-   do not hide critical primary actions in menus

------------------------------------------------------------------------

# 35. Tooltip

Use for:

-   icon-only controls
-   unfamiliar symbols
-   truncated information where useful

Do not use tooltips for essential information that should always be
visible.

Tooltips must not be the only way to understand a critical action.

------------------------------------------------------------------------

# 36. Toast

Use for short-lived feedback.

Variants:

``` text
success
error
warning
info
```

Examples:

``` text
Project created successfully.
Invoice updated.
Upload failed. Try again.
```

Do not use toasts for information that requires prolonged attention.

------------------------------------------------------------------------

# 37. Alert

Use for persistent contextual information.

Example:

``` text
⚠ 3 projects have deadlines within 7 days.
```

Unlike a toast, the alert remains visible until resolved/dismissed.

------------------------------------------------------------------------

# 38. EmptyState

### Anatomy

``` text
Title
Explanation
Primary action
Optional minimal graphic
```

Example:

``` text
No projects yet.

Create your first project to begin tracking
phases, tasks and documents.

[Create Project]
```

Do not overuse illustrations.

------------------------------------------------------------------------

# 39. Skeleton

Use to preserve page structure during loading.

Variants:

``` text
text
card
table
avatar
image
metric
```

Skeleton should approximately match the final layout.

Do not animate excessively.

------------------------------------------------------------------------

# 40. Spinner

Use for short localized operations.

Examples:

-   button submission
-   small refresh
-   file action

Do not replace entire page content with a spinner if skeleton loading is
possible.

------------------------------------------------------------------------

# 41. ErrorState

### Anatomy

``` text
What happened
Recovery action
Optional secondary action
```

Example:

``` text
We couldn't load projects.

[Retry]
```

Avoid technical details.

------------------------------------------------------------------------

# 42. ConfirmationDialog

Specialized modal for important actions.

### Anatomy

``` text
Title
Consequence
Cancel
Confirm
```

Example:

``` text
Delete invoice?

This action cannot be undone.

[Cancel] [Delete Invoice]
```

------------------------------------------------------------------------

# 43. FileUpload

Used for:

-   documents
-   project images
-   receipts
-   invoices
-   attachments

Should support:

-   drag/drop where appropriate
-   file picker
-   validation
-   upload progress
-   success
-   failure
-   retry

Do not assume every page needs drag/drop.

------------------------------------------------------------------------

# 44. FilePreview

Used for:

-   documents
-   drawings
-   images
-   PDFs where supported

Possible information:

``` text
Preview
Filename
Version
Type
Size
Uploaded by
Date
Actions
```

The component should gracefully fall back when preview is unavailable.

------------------------------------------------------------------------

# 45. Timeline

Used for:

-   project phases
-   milestones
-   activity
-   site history
-   important events

Example:

``` text
✓ Concept
│
✓ Schematic
│
● Design Development
│
○ Construction Documents
```

Timeline should make current state obvious.

------------------------------------------------------------------------

# 46. ActivityFeed

Used for recent operational events.

Example:

``` text
09:42  Rahul uploaded Floor Plan v3
09:18  Meera approved invoice #104
08:56  Amit checked in
```

Rules:

-   chronological
-   concise
-   meaningful
-   link to relevant object where appropriate

Do not log every backend event.

------------------------------------------------------------------------

# 47. Calendar

Used for:

-   attendance
-   leave
-   deadlines
-   meetings
-   site visits

Calendar should not be used when a list/table is faster for the task.

------------------------------------------------------------------------

# 48. DateRangePicker

Use for:

-   reports
-   attendance analysis
-   finance reports
-   project timeline filtering

Should provide:

-   start date
-   end date
-   clear state
-   sensible presets where useful

------------------------------------------------------------------------

# 49. Chart Components

Possible base chart components:

``` text
LineChart
BarChart
DonutChart
AreaChart
```

Rules:

-   use only when analytical value exists
-   use design-system colors
-   provide labels/tooltips
-   maintain readable legends
-   avoid decorative chart junk

------------------------------------------------------------------------

# 50. ChartCard

A chart should normally sit inside a context-rich section:

``` text
Attendance Trend
Last 30 days

[Chart]
```

Do not show charts without explaining what they represent.

------------------------------------------------------------------------

# 51. SectionHeader

Used inside complex pages.

Anatomy:

``` text
Section title
Optional description
Optional action
```

Example:

``` text
Recent Documents                         View all →
```

Use consistently across dashboard and detail pages.

------------------------------------------------------------------------

# 52. Divider

Use subtle dividers to separate content.

Prefer spacing over excessive lines.

A divider should clarify structure, not decorate it.

------------------------------------------------------------------------

# 53. Command / Quick Action Pattern

A quick action area may be used for frequent tasks.

Example:

``` text
Quick actions

[Mark Attendance]
[Request Leave]
[New Task]
[Upload Document]
```

Use only where it improves daily workflow.

------------------------------------------------------------------------

# 54. NotificationBell

Global notification trigger.

Requirements:

-   unread state
-   accessible label
-   predictable placement
-   opens notification list/panel

Do not display a notification badge for every low-priority event.

------------------------------------------------------------------------

# 55. UserMenu

Global profile menu may contain:

-   profile
-   preferences
-   role information where appropriate
-   logout

Do not put unrelated application settings here.

------------------------------------------------------------------------

# 56. FormSection

Reusable grouping for forms.

Example:

``` text
PROJECT INFORMATION
Description

CLIENT
Contact information

TIMELINE
Dates
```

Rules:

-   clear heading
-   consistent spacing
-   avoid excessive visual containers

------------------------------------------------------------------------

# 57. FieldGroup

Used to group related fields horizontally.

Example:

``` text
Start Date             End Date
[________]             [________]
```

On mobile:

``` text
Start Date
[________]

End Date
[________]
```

------------------------------------------------------------------------

# 58. StickyActionBar

Optional component for long forms.

Example:

``` text
────────────────────────────────────────────
Changes are unsaved

[Cancel]                         [Save]
────────────────────────────────────────────
```

Use only when the form is long enough to justify it.

------------------------------------------------------------------------

# 59. Responsive Component Rules

Every component must have intentional behavior at:

``` text
Desktop
Tablet
Mobile
```

Examples:

### DataTable

Desktop → full table\
Tablet → fewer columns / horizontal scroll\
Mobile → prioritized columns / alternate list

### ProjectCard

Desktop → 2--3 columns\
Tablet → 2 columns\
Mobile → 1 column

### Drawer

Desktop → side panel\
Mobile → near full screen

------------------------------------------------------------------------

# 60. Component Composition

Prefer composing existing components.

Example:

``` text
ProjectCard
├── Image
├── StatusBadge
├── Typography
├── ProgressBar
└── AvatarGroup
```

Do not duplicate those implementations inside every project page.

------------------------------------------------------------------------

# 61. Component Variants

Variants should represent meaningful differences.

Good:

``` text
Button:
primary
secondary
danger
```

Bad:

``` text
Button:
blue
orange
green
purple
dark
special
special2
```

Variants should describe **semantic purpose**, not arbitrary visual
preferences.

------------------------------------------------------------------------

# 62. Component State Standard

Interactive components should consider:

``` text
default
hover
focus
active
disabled
loading
error
success
```

Only include states relevant to the component.

------------------------------------------------------------------------

# 63. Accessibility Requirements

Reusable components must support:

-   keyboard interaction where applicable
-   visible focus
-   accessible labels
-   correct semantic HTML
-   sufficient contrast
-   meaningful error messages
-   touch-friendly interaction

Do not make accessibility a page-by-page afterthought.

------------------------------------------------------------------------

# 64. Component Documentation Rule

Every new global component should document:

``` text
Name
Purpose
Anatomy
Variants
States
Usage
Responsive behavior
Accessibility
Do not use when...
```

------------------------------------------------------------------------

# 65. When NOT to Create a Component

Do not create a reusable component when:

-   it is used only once
-   it has no independent behavior
-   it only wraps a few elements
-   an existing component already solves the problem

Use local page composition when appropriate.

------------------------------------------------------------------------

# 66. When TO Create a Component

Create a reusable component when:

-   it appears on multiple pages
-   it has reusable behavior
-   it establishes a global visual pattern
-   it needs consistent accessibility
-   it contains meaningful interaction logic

------------------------------------------------------------------------

# 67. Component Anti-Patterns

Avoid:

-   duplicate card components
-   duplicate button systems
-   page-specific versions of global controls
-   hard-coded colors
-   hard-coded spacing
-   inconsistent icon libraries
-   giant "God components"
-   components that contain unrelated business logic
-   components that secretly make API calls without clear boundaries

------------------------------------------------------------------------

# 68. Business Logic Boundary

Visual components should generally not own unrelated business logic.

Prefer:

``` text
Page / feature logic
        ↓
Data / state
        ↓
Reusable UI component
```

Example:

``` text
Project page
    ↓
Project data
    ↓
ProjectCard
```

ProjectCard should display project data and handle UI interaction, not
decide financial rules or permission policy.

------------------------------------------------------------------------

# 69. Data Loading Boundary

Reusable components should support loading/error/empty states where
relevant, but data-fetching strategy should remain controlled by the
page/feature architecture unless there is a deliberate shared data
pattern.

Avoid hidden network calls inside simple visual components.

------------------------------------------------------------------------

# 70. AI Coding Agent Rules

The coding agent must:

1.  Search for an existing component before creating a new one.
2.  Reuse design tokens.
3.  Reuse interaction patterns.
4.  Avoid duplicating components with minor visual differences.
5.  Keep components focused.
6.  Avoid putting business rules inside purely visual components.
7.  Keep API/data fetching boundaries explicit.
8.  Implement responsive states intentionally.
9.  Implement accessibility at the component level.
10. Document approved new global components.
11. Do not add component variants without a real semantic reason.
12. Do not create page-specific copies of global components unless there
    is a documented reason.

------------------------------------------------------------------------

# 71. Suggested Component Directory

The exact structure depends on the existing frontend architecture, but a
possible organization is:

``` text
components/
├── layout/
│   ├── Sidebar
│   ├── Topbar
│   └── PageHeader
│
├── ui/
│   ├── Button
│   ├── Input
│   ├── Select
│   ├── Modal
│   ├── Drawer
│   ├── Tabs
│   └── Tooltip
│
├── data-display/
│   ├── DataTable
│   ├── MetricCard
│   ├── StatusBadge
│   ├── ProgressBar
│   └── Timeline
│
├── project/
│   ├── ProjectCard
│   ├── ProjectHeader
│   └── ProjectPhase
│
├── documents/
│   ├── FileUpload
│   └── FilePreview
│
└── feedback/
    ├── Toast
    ├── Alert
    ├── EmptyState
    ├── ErrorState
    └── Skeleton
```

Do not restructure the actual project solely to match this example if
the existing architecture is already sound.

------------------------------------------------------------------------

# 72. Component Approval Gate

Before page-specific implementation, verify:

-   shell components
-   buttons
-   inputs
-   filters
-   badges
-   cards
-   project cards
-   tables
-   tabs
-   modal/drawer
-   feedback components
-   document components
-   progress/timeline
-   responsive behavior

Once these are stable, page specifications can assemble them without
reinventing UI.

------------------------------------------------------------------------

## End of Component System
