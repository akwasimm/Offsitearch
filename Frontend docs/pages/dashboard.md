# OFFSITE Studio ERP --- Dashboard Page Specification

**Document:** `dashboard.md`\
**Status:** Page-specific redesign specification\
**Page:** Dashboard\
**Route:** `/dashboard`

------------------------------------------------------------------------

# 1. Purpose

The Dashboard is the first authenticated screen users see.

Its job is not to display every piece of information in the ERP.

Its job is to answer, within a few seconds:

1.  What is happening in the studio?
2.  What needs my attention?
3.  How are projects doing?
4.  What is happening with the team?
5.  What should I do next?

The current implementation is a functional prototype. It contains useful
structural information, but it still exposes development/sprint
information and authentication details that should not appear in the
client-facing production dashboard.

The redesigned dashboard should feel like an **architecture studio
command center**, not a generic admin template.

------------------------------------------------------------------------

# 2. Current Screenshot Assessment

The current screen contains:

``` text
Topbar
    ↓
Dashboard title
    ↓
4 metric cards
    ↓
What's Next
    ↓
Auth Status
```

Current metrics:

-   Total Employees
-   Present Today
-   Active Projects
-   Revenue This Month

Current lower sections:

-   What's Next
-   Auth Status

------------------------------------------------------------------------

# 3. What Should Stay

The following concepts are useful:

-   Total Employees
-   Present Today
-   Active Projects
-   Revenue This Month
-   greeting
-   current date
-   clear sidebar
-   compact metric cards

The four metrics provide a good top-level summary.

------------------------------------------------------------------------

# 4. What Must Change

## Remove from production dashboard

### "What's Next"

The current content:

``` text
Sprint 1 — Attendance module
Sprint 2 — Leave management & employee profiles
Sprint 3 — Projects & clients
Sprint 4 — Tasks, timesheets & document management
Sprint 5+ — Finance, reports...
```

is developer/project-management information.

It tells the client how the software is being built rather than helping
them operate the studio.

This must not be visible in the production ERP.

------------------------------------------------------------------------

## Remove from production dashboard

### "Auth Status"

The current section exposes:

``` text
Signed in as
admin@studioerp.dev

Role
super_admin

Designation
Principal Architect

API summary
connected
```

This is useful during development/debugging.

It is not useful as a major dashboard section.

The user's role can remain available through the profile menu or account
area.

API connectivity should never be presented as a normal business
dashboard metric.

------------------------------------------------------------------------

# 5. Target Dashboard Concept

The redesigned dashboard should follow this hierarchy:

``` text
Greeting
        ↓
Today's studio snapshot
        ↓
Key metrics
        ↓
Attention / action area
        ↓
Projects
        ↓
Team / attendance
        ↓
Recent activity
```

The exact lower sections can evolve as backend data becomes available.

------------------------------------------------------------------------

# 6. Target Visual Structure

Desktop concept:

``` text
┌─────────────────────────────────────────────────────────────────┐
│ Good morning, Studio 👋                         15 Aug 2026     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ Good morning, Studio                                           │
│ Here's what needs your attention today.                        │
│                                                                 │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐               │
│ │ Team    │ │ Present │ │Projects │ │Revenue  │               │
│ │ 8       │ │ 7       │ │ 4       │ │₹8.5L    │               │
│ └─────────┘ └─────────┘ └─────────┘ └─────────┘               │
│                                                                 │
│ ┌───────────────────────────────────┐ ┌──────────────────────┐ │
│ │ TODAY / ATTENTION                 │ │ PROJECT HEALTH        │ │
│ │                                   │ │                       │ │
│ │ Leave requests                    │ │ Project list          │ │
│ │ Late check-ins                    │ │ progress              │ │
│ │ Pending tasks                     │ │ status                 │ │
│ └───────────────────────────────────┘ └──────────────────────┘ │
│                                                                 │
│ ┌───────────────────────────────────┐ ┌──────────────────────┐ │
│ │ RECENT PROJECT ACTIVITY           │ │ RECENT ACTIVITY       │ │
│ │                                   │ │                       │ │
│ │ project thumbnails + updates      │ │ studio events         │ │
│ └───────────────────────────────────┘ └──────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

This is a conceptual hierarchy, not a requirement to use every section
immediately.

------------------------------------------------------------------------

# 7. Dashboard Personality

The dashboard should communicate:

``` text
Architecture studio
+
professional operations
+
calm confidence
```

It should not communicate:

``` text
generic SaaS admin template
```

Avoid excessive:

-   gradients
-   colorful charts
-   floating illustrations
-   giant icons
-   decorative blobs
-   glassmorphism
-   neon colors

------------------------------------------------------------------------

# 8. Greeting Area

The top content area should retain the existing greeting concept.

Current:

``` text
Good morning, Studio 👋
```

Recommended supporting line:

``` text
Here's what needs your attention today.
```

Alternative:

``` text
A quick view of the studio today.
```

The exact copy may vary according to user role.

------------------------------------------------------------------------

# 9. Date

The current date shown in the top-right is useful.

Preferred display:

``` text
Saturday, 15 August 2026
```

The date should be generated dynamically.

Never hard-code the date.

------------------------------------------------------------------------

# 10. Greeting Time Logic

Greeting should reflect local time:

``` text
Good morning
Good afternoon
Good evening
```

Do not use greeting logic based on the user's browser language alone.

Use the application's configured timezone where applicable.

------------------------------------------------------------------------

# 11. Metric Row

The four-card row should remain the primary summary area.

Recommended metrics:

``` text
Total Employees
Present Today
Active Projects
Revenue This Month
```

These should remain compact.

------------------------------------------------------------------------

# 12. Metric Card Anatomy

Each metric card:

``` text
┌──────────────────────────────┐
│ [icon]                       │
│                              │
│ 8                            │
│ Total Employees              │
│                              │
│ optional contextual change   │
└──────────────────────────────┘
```

The number is the strongest element.

Label is secondary.

Icon is supportive.

------------------------------------------------------------------------

# 13. Metric Icons

Use the established icon family.

Suggested:

``` text
Total Employees → Users
Present Today   → CircleCheck
Active Projects → Building2 / FolderKanban
Revenue         → IndianRupee
```

Do not use large decorative illustrations.

------------------------------------------------------------------------

# 14. Metric Colors

Default metric cards should remain mostly neutral.

Use semantic color only for meaningful context.

For example:

``` text
Present Today
```

may use a subtle success accent.

Do not make each metric card a different bright color.

------------------------------------------------------------------------

# 15. Metric Trends

If backend data supports useful comparisons, a secondary line may be
added:

``` text
+2 this month
```

or:

``` text
7 of 8 employees
```

Do not invent trends.

If there is no meaningful comparison, omit the secondary line.

------------------------------------------------------------------------

# 16. Active Projects Metric

"Active Projects" should have a clear business definition.

The frontend must use the backend's approved project status rules.

Do not simply count every project record unless that is the actual
business rule.

------------------------------------------------------------------------

# 17. Revenue Metric

"Revenue This Month" requires an agreed financial definition.

Possible interpretations include:

-   invoices issued
-   payments received
-   recognized revenue

The dashboard must use the actual backend definition.

Do not calculate a financial metric in the frontend based on
assumptions.

------------------------------------------------------------------------

# 18. Attention Section

This should replace the current "What's Next" section.

Recommended title:

``` text
Needs Attention
```

or:

``` text
Today's Attention
```

Its job is to surface actionable information.

Possible items:

``` text
3 leave requests waiting for approval
2 employees haven't checked in
1 project is behind schedule
4 tasks due today
```

Only show categories supported by real data.

------------------------------------------------------------------------

# 19. Attention Item Anatomy

``` text
[small semantic indicator]

3 leave requests
Awaiting approval                         View →
```

The item should communicate:

-   what needs attention
-   quantity
-   short context
-   action

------------------------------------------------------------------------

# 20. Attention Priority

Order by importance:

1.  urgent issues
2.  overdue items
3.  pending approvals
4.  today's deadlines
5.  informational items

Do not show low-value notifications just to make the dashboard look
busy.

------------------------------------------------------------------------

# 21. Empty Attention State

If nothing requires attention:

``` text
All caught up.

Nothing needs your attention right now.
```

This is a positive state.

Do not show an empty card with no explanation.

------------------------------------------------------------------------

# 22. Project Health Section

Projects are the studio's core business entity.

The dashboard should eventually provide a compact project-health view.

Suggested content:

``` text
Project
Phase
Progress
Status
```

Example:

``` text
Sharma Residence
Construction
72%
On Track

Kaveri Gallery Interiors
Design Development
66%
Under Review
```

------------------------------------------------------------------------

# 23. Project Health Layout

Desktop:

``` text
┌──────────────────────────────────────┐
│ PROJECT HEALTH                  View all → │
│                                      │
│ Sharma Residence       72%           │
│ ███████████████░░░░     On Track     │
│                                      │
│ Kaveri Gallery         66%           │
│ █████████████░░░░░      Review       │
└──────────────────────────────────────┘
```

This should be compact.

Do not turn the dashboard into a duplicate of the Projects page.

------------------------------------------------------------------------

# 24. Project Thumbnail

A small thumbnail may be used beside a project.

Recommended:

``` text
56–72px wide
```

The thumbnail provides visual recognition.

Do not use large project covers inside this compact dashboard widget.

------------------------------------------------------------------------

# 25. Project Health Status

Status should use the existing semantic badge system.

Examples:

``` text
On Track
Under Review
At Risk
Delayed
Completed
```

The exact statuses must come from the approved project domain model.

------------------------------------------------------------------------

# 26. Recent Project Activity

This section connects the dashboard to the actual work happening in the
studio.

Possible events:

``` text
Floor Plan v3 uploaded
Design phase completed
Site visit recorded
Project status changed
Task completed
Document approved
```

Each item should identify the project.

------------------------------------------------------------------------

# 27. Activity Item Anatomy

``` text
[project thumbnail/avatar]

Sharma Residence
Floor Plan v3 uploaded

12 min ago
```

Keep descriptions concise.

------------------------------------------------------------------------

# 28. General Recent Activity

A separate studio activity feed may include:

``` text
Rahul checked in
Meera requested leave
Amit completed a task
New document uploaded
Invoice recorded
```

Do not expose every backend event.

Only meaningful business activity belongs on the dashboard.

------------------------------------------------------------------------

# 29. Attendance Snapshot

Because attendance is a major reason the ERP is being adopted, it
deserves strong dashboard visibility.

Possible summary:

``` text
Today's Attendance

7 Present
1 On Leave
0 Late
0 Absent
```

The exact categories depend on the attendance model.

------------------------------------------------------------------------

# 30. Attendance Visualization

Do not automatically use a large chart.

A compact distribution may be more useful:

``` text
Present       7
On Leave      1
Late          0
Absent        0
```

A small visual indicator may accompany it.

The dashboard should prioritize operational usefulness over decorative
analytics.

------------------------------------------------------------------------

# 31. Quick Actions

The dashboard may include a compact quick-action section.

Possible actions:

``` text
Mark Attendance
New Project
Create Task
Upload Document
Review Leaves
```

Only show actions relevant to the current user's role.

------------------------------------------------------------------------

# 32. Quick Action Placement

Quick actions may appear:

-   inside the greeting area
-   inside the attention section
-   as a compact card
-   inside page header

Do not create a large "Quick Actions" dashboard block if the same
actions are already obvious elsewhere.

------------------------------------------------------------------------

# 33. Role-Based Dashboard

The dashboard should eventually adapt to user role.

For a studio owner/admin:

Prioritize:

``` text
attendance
projects
financial health
pending approvals
team activity
```

For an employee:

Prioritize:

``` text
attendance
my tasks
my projects
leave
recent activity
```

The page specification should not hard-code a single universal dashboard
if the backend supports roles.

------------------------------------------------------------------------

# 34. Studio Owner Dashboard

For the primary client/admin user, the dashboard should feel like a
studio overview.

Suggested hierarchy:

``` text
Studio snapshot
↓
Needs attention
↓
Project health
↓
Attendance
↓
Recent activity
```

Financial information can be visible but should not dominate the entire
dashboard.

------------------------------------------------------------------------

# 35. Employee Dashboard

Employee-specific dashboards should avoid exposing:

-   studio-wide financial details
-   other employees' private information
-   admin-only approvals

The exact permission model belongs to the backend.

------------------------------------------------------------------------

# 36. Current Prototype Values

The screenshot currently shows:

``` text
Total Employees: 5
Present Today: 1
Active Projects: 0
Revenue This Month: ₹0
```

These appear to be development/test values.

The production dashboard must use live backend data.

Do not preserve these values as defaults.

------------------------------------------------------------------------

# 37. Current Prototype Auth Data

The screenshot contains:

``` text
admin@studioerp.dev
super_admin
Principal Architect
connected
```

This should not be rendered as a major dashboard block.

The role/designation may appear in the account/profile area if useful.

The API connection status belongs in development tooling/health
monitoring, not the normal business dashboard.

------------------------------------------------------------------------

# 38. Dashboard Background

The dashboard should **not** use a large architectural photograph as its
background.

This is a dense operational screen.

Preferred:

``` text
warm off-white / cream base
+
subtle architectural grid or geometry
```

The background should remain almost invisible.

------------------------------------------------------------------------

# 39. Architectural Grid

A subtle grid may appear behind selected dashboard areas.

Suggested characteristics:

-   very low contrast
-   thin lines
-   large spacing
-   geometric
-   static
-   CSS/SVG preferred

Example conceptual pattern:

``` text
┼────────┼────────┼────────
│        │        │
│        │        │
┼────────┼────────┼────────
│        │        │
```

It should feel like architectural drawing structure without looking like
blueprint wallpaper.

------------------------------------------------------------------------

# 40. Dashboard Cards

Cards should use:

-   warm/neutral surfaces
-   subtle border
-   restrained shadow
-   consistent radius
-   generous but controlled padding

Do not use heavy shadows.

------------------------------------------------------------------------

# 41. Dashboard Grid

Desktop target:

``` text
Metric row:
4 columns

Primary content:
2 columns

Supporting content:
2 columns / full width depending on information
```

The layout should remain flexible.

Do not force every section into equal-width cards.

------------------------------------------------------------------------

# 42. Recommended Desktop Structure

``` text
Page Header

Metric Row
────────────────────────────────────────────

┌───────────────────────────┬─────────────────────┐
│ Needs Attention           │ Attendance Today    │
└───────────────────────────┴─────────────────────┘

┌───────────────────────────┬─────────────────────┐
│ Project Health            │ Recent Activity     │
└───────────────────────────┴─────────────────────┘
```

This is the preferred initial structure.

A project visual strip may be introduced later if it adds real value.

------------------------------------------------------------------------

# 43. Why This Structure

It creates a clear hierarchy:

``` text
"What is the state?"
        ↓
"What needs action?"
        ↓
"How are projects doing?"
        ↓
"What happened recently?"
```

This is much more useful to a studio owner than:

``` text
"What sprint is the developer currently building?"
```

------------------------------------------------------------------------

# 44. Dashboard Density

The dashboard should not become excessively dense.

Target:

-   4 summary cards
-   2 major operational blocks
-   2 supporting blocks

Additional widgets should only be introduced when the underlying
workflow justifies them.

------------------------------------------------------------------------

# 45. Dashboard Scrolling

The first viewport should contain:

``` text
Greeting
Metrics
At least the beginning of attention/project information
```

Users should not need to scroll just to discover whether something
requires attention.

Additional activity may continue below the fold.

------------------------------------------------------------------------

# 46. Responsive Behavior

## Desktop

``` text
4 metric columns
2-column content sections
```

## Tablet

``` text
2 metric columns
2-column or stacked sections
```

## Mobile

``` text
1 metric column
1-column content
```

On mobile, the most important order is:

``` text
Metrics
↓
Needs Attention
↓
Attendance
↓
Project Health
↓
Activity
```

------------------------------------------------------------------------

# 47. Mobile Metric Cards

Do not make four metric cards extremely short just to fit them
horizontally.

Use:

``` text
1 column
```

or:

``` text
2 columns
```

depending on available width.

The number must remain easy to read.

------------------------------------------------------------------------

# 48. Mobile Attention

Attention items should become full-width tappable rows.

Example:

``` text
┌─────────────────────────────┐
│ ● 3 Leave Requests          │
│   Awaiting approval     →   │
└─────────────────────────────┘
```

------------------------------------------------------------------------

# 49. Mobile Project Health

Project health may become a compact list.

Do not attempt to preserve a complex desktop table.

------------------------------------------------------------------------

# 50. Dashboard Interactions

Recommended:

### Metric cards

May link to their relevant module.

Examples:

``` text
Total Employees → Employees
Present Today → Attendance
Active Projects → Projects
Revenue → Finance
```

### Attention items

Should link directly to the relevant action/list.

### Project health items

Should open project detail.

### Activity items

Should open the associated entity where useful.

------------------------------------------------------------------------

# 51. Hover Behavior

Desktop:

-   cards may have a subtle hover surface/elevation change if clickable
-   non-clickable cards should not pretend to be interactive

Do not make every card lift dramatically.

------------------------------------------------------------------------

# 52. Loading States

Dashboard sections should load independently where practical.

Example:

``` text
Metrics → loaded
Attendance → loading
Projects → loaded
Activity → loading
```

Do not block the entire dashboard because one widget is slow.

------------------------------------------------------------------------

# 53. Empty States

Examples:

### No projects

``` text
No active projects yet.
```

with:

``` text
[View Projects]
```

or:

``` text
[Create Project]
```

depending on permission.

### No activity

``` text
No recent activity.
```

Do not insert fake activity.

------------------------------------------------------------------------

# 54. Error States

A failed widget should fail locally.

Example:

``` text
Project health

Couldn't load project data.

[Retry]
```

The rest of the dashboard remains usable.

------------------------------------------------------------------------

# 55. Permission States

If the current user cannot access finance:

Do not show:

``` text
Revenue This Month
₹0
```

because that could be misleading.

Either:

-   remove the metric
-   replace it with a permitted metric

depending on the approved role model.

------------------------------------------------------------------------

# 56. Data Rules

All dashboard numbers must come from real backend data.

Do not:

-   calculate business metrics from arbitrary frontend lists
-   use placeholder values in production
-   hard-code test values
-   invent trends
-   show fake progress
-   display stale authentication information as business data

------------------------------------------------------------------------

# 57. Performance Rules

The dashboard is the most frequently visited page.

It should avoid unnecessary requests.

Prefer a clear dashboard data strategy such as:

``` text
dashboard summary endpoint
+
targeted supporting endpoints
```

rather than firing many unrelated API requests for every small widget.

The exact backend architecture is outside this page document.

------------------------------------------------------------------------

# 58. Visual Hierarchy

Priority order:

``` text
1. Page identity / greeting
2. Key metrics
3. Attention
4. Projects
5. Attendance
6. Activity
7. Secondary information
```

Financial information should not visually dominate unless the user
role/workflow requires it.

------------------------------------------------------------------------

# 59. Typography

Use global typography tokens.

Recommended hierarchy:

``` text
Dashboard title
→ large page heading

Metric number
→ strong display value

Metric label
→ secondary text

Section title
→ medium heading

Supporting text
→ muted body text
```

Do not introduce dashboard-specific fonts.

------------------------------------------------------------------------

# 60. Color Usage

Use the global OFFSITE palette.

General dashboard:

``` text
Warm cream/off-white background
Deep navy/charcoal text
Muted gray secondary text
Studio Orange for primary actions
Semantic green/yellow/red only for status
```

Do not introduce a new dashboard color palette.

------------------------------------------------------------------------

# 61. Icon Treatment

Icons should sit inside restrained containers when used in metric cards.

Example:

``` text
┌──────┐
│  ◉   │
└──────┘
```

Avoid oversized standalone icons.

------------------------------------------------------------------------

# 62. Architectural Detail

The dashboard may include one subtle architectural visual cue:

-   grid
-   measured line
-   geometric corner
-   project thumbnail

Choose one.

Do not combine:

``` text
grid
+
blueprint
+
building illustration
+
architecture photo
+
floor plan
```

That would become visual noise.

------------------------------------------------------------------------

# 63. Do Not Turn Dashboard Into Portfolio

The studio's architecture identity should come from:

-   typography
-   spacing
-   material-like colors
-   subtle geometry
-   project imagery where useful

It should not come from filling the dashboard with project photography.

------------------------------------------------------------------------

# 64. Production Copy

Remove development language such as:

``` text
Sprint 0 foundation
modules land from Sprint 1 onward
API summary connected
```

The user should see business language.

Possible page subtitle:

``` text
A quick view of your studio today.
```

or:

``` text
Your studio at a glance.
```

------------------------------------------------------------------------

# 65. Recommended Initial Production Dashboard

For the first production-quality implementation, build:

``` text
1. Greeting/header

2. Four metrics
   - Total Employees
   - Present Today
   - Active Projects
   - Revenue This Month

3. Needs Attention

4. Attendance Today

5. Project Health

6. Recent Activity
```

Do not build ten widgets immediately.

Start with the highest-value information.

------------------------------------------------------------------------

# 66. Future Dashboard Extensions

Possible later additions:

-   upcoming deadlines
-   project financial health
-   task workload
-   leave calendar
-   site visit summary
-   document activity
-   monthly revenue chart
-   utilization/timesheet insights

These should only be added after the underlying modules and data are
stable.

------------------------------------------------------------------------

# 67. Explicitly Do Not Build Yet

Unless separately requested, do not add:

-   sprint tracker
-   API status card
-   developer health panel
-   portfolio carousel
-   weather widget
-   inspirational quote
-   random architecture image carousel
-   fake analytics
-   fake charts
-   AI assistant panel
-   client-facing portal widgets

The dashboard must remain operational.

------------------------------------------------------------------------

# 68. Component Reuse

Use the existing global components:

``` text
PageHeader
MetricCard
StatusBadge
ProgressBar
ProjectCard / compact project representation
ActivityFeed
SectionHeader
EmptyState
ErrorState
Skeleton
Button
```

Do not create dashboard-only versions of these without a documented
reason.

------------------------------------------------------------------------

# 69. Page-Specific Components

If the final implementation needs them, acceptable dashboard-specific
components include:

``` text
DashboardAttention
DashboardAttendance
DashboardProjectHealth
DashboardActivity
```

These should compose global UI components rather than recreate them.

------------------------------------------------------------------------

# 70. Implementation Order

The AI coding agent should implement the dashboard in this order:

``` text
1. Existing application shell
2. Page header
3. Metric row
4. Attention section
5. Attendance section
6. Project health
7. Activity
8. Loading states
9. Empty states
10. Error states
11. Responsive behavior
12. Accessibility
```

Do not build decorative imagery before the information hierarchy works.

------------------------------------------------------------------------

# 71. Acceptance Criteria

The dashboard is complete only when:

-   no development/sprint information is visible
-   no API status information is visible to normal users
-   metrics use real data
-   financial definition is confirmed
-   attention items are actionable
-   project health is useful
-   attendance is visible
-   activity is meaningful
-   loading states exist
-   empty states exist
-   errors are localized
-   permissions are respected
-   desktop layout is balanced
-   tablet layout works
-   mobile layout works
-   no fake data is used
-   no decorative imagery competes with business information

------------------------------------------------------------------------

# 72. AI Coding Agent Instruction

**Do not simply modify the current screenshot's layout.**

Treat the screenshot as the current prototype/reference.

Use:

``` text
00-FRONTEND-MASTER.md
01-DESIGN-SYSTEM.md
02-UX-RULES.md
03-LAYOUT-SYSTEM.md
04-COMPONENT-SYSTEM.md
05-NAVIGATION.md
06-IMAGERY.md
07-DATA-DISPLAY.md
08-STATES-AND-FEEDBACK.md
```

as the global design contract.

Then implement this document as the Dashboard-specific contract.

If an implementation decision is not covered here:

1.  prefer an existing global rule;
2.  prefer an existing component;
3.  avoid inventing a new visual pattern;
4.  keep the decision consistent with the architecture-studio identity;
5.  document a genuinely new global pattern before reusing it elsewhere.

------------------------------------------------------------------------

## End of Dashboard Page Specification
